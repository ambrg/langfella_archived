package com.zenkodyazilim.langfella.features.word;

import com.zenkodyazilim.langfella.common.exceptions.EntityNotFoundException;
import com.zenkodyazilim.langfella.features.translation.dictionary.EnglishTurkishDictionary;
import com.zenkodyazilim.langfella.features.word.dtos.CreateWordDTO;
import com.zenkodyazilim.langfella.features.word.dtos.UpdateWordDTO;
import com.zenkodyazilim.langfella.features.word.dtos.WordDTO;
import com.zenkodyazilim.langfella.features.word.entities.ExampleSentence;
import com.zenkodyazilim.langfella.features.word.entities.Translation;
import com.zenkodyazilim.langfella.features.word.entities.Word;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class WordService {
    private final WordRepository wordRepository;
    private final EnglishTurkishDictionary dictionary;

    public WordService(WordRepository wordRepository, EnglishTurkishDictionary dictionary) {
        this.wordRepository = wordRepository;
        this.dictionary = dictionary;
    }

    @Transactional(readOnly = true)
    public List<WordDTO> getWords(long userId) {
        return wordRepository.findByUserIdOrderByIdDesc(userId).stream().map(this::toDTO).toList();
    }

    @Transactional(readOnly = true)
    public WordDTO getWordById(long userId, long id) {
        return toDTO(findWord(userId, id));
    }

    /**
     * Saves a new word. If the user already has it, adds the new translations and sentence to it instead.
     */
    @Transactional
    public WordDTO createWord(long userId, CreateWordDTO createWordDTO) {
        var existing = wordRepository.findFirstByUserIdAndTextIgnoreCaseAndSourceLanguageCodeAndTargetLanguageCode(
                userId, createWordDTO.text(), createWordDTO.sourceLanguageCode(), createWordDTO.targetLanguageCode());
        if (existing.isPresent()) {
            var word = existing.get();
            addTranslations(word, createWordDTO.translations());
            createWordDTO.exampleSentence().ifPresent(s -> addExampleSentences(word, Set.of(s)));
            return toDTO(wordRepository.saveAndFlush(word));
        }

        Word word = new Word(
                userId,
                createWordDTO.text(),
                createWordDTO.sourceLanguageCode(),
                createWordDTO.targetLanguageCode(),
                createWordDTO.familiarity().orElse(0));
        // In the given order, because the most common translation comes first
        word.setTranslations(createWordDTO.translations().stream().map(Translation::new)
                .collect(Collectors.toCollection(LinkedHashSet::new)));

        if (createWordDTO.articleId().isPresent()) {
            word.setArticleId(createWordDTO.articleId().get());
        }
        if (createWordDTO.chapterId().isPresent()) {
            word.setChapterId(createWordDTO.chapterId().get());
        }

        createWordDTO.exampleSentence().ifPresent(s ->
                word.setExampleSentences(new HashSet<>(Set.of(new ExampleSentence(s)))));

        return toDTO(wordRepository.save(word));
    }

    @Transactional
    public WordDTO updateWord(long userId, long id, UpdateWordDTO updateWordDTO) {
        var word = findWord(userId, id);
        updateWordDTO.familiarity().ifPresent(word::setFamiliarity);
        updateWordDTO.translationsToAdd().ifPresent(translations -> addTranslations(word, translations));
        updateWordDTO.exampleSentencesToAdd().ifPresent(sentences -> addExampleSentences(word, sentences));
        return toDTO(wordRepository.saveAndFlush(word));
    }

    @Transactional
    public WordDTO reviewWord(long userId, long id, boolean known) {
        var word = findWord(userId, id);
        word.review(known, LocalDate.now());
        return toDTO(wordRepository.save(word));
    }

    @Transactional
    public void deleteWord(long userId, long id) {
        wordRepository.delete(findWord(userId, id));
    }

    @Transactional(readOnly = true)
    public List<WordDTO> getWordsByArticleId(long userId, long articleId) {
        return wordRepository.findByUserIdAndArticleId(userId, articleId).stream().map(this::toDTO).toList();
    }

    private WordDTO toDTO(Word word) {
        return WordDTO.of(word, dictionary.otherForms(word.getText(), word.getSourceLanguageCode()));
    }

    // A word of another user is reported as missing, so that its id reveals nothing.
    private Word findWord(long userId, long id) {
        return wordRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new EntityNotFoundException(Word.class.getSimpleName(), String.valueOf(id)));
    }

    private static void addTranslations(Word word, Set<String> translations) {
        var known = word.getTranslations().stream().map(Translation::getText).collect(Collectors.toSet());
        translations.stream()
                .filter(t -> !known.contains(t))
                .forEach(t -> word.addTranslation(new Translation(t)));
    }

    private static void addExampleSentences(Word word, Set<String> sentences) {
        var known = word.getExampleSentences().stream().map(ExampleSentence::getText).collect(Collectors.toSet());
        sentences.stream()
                .filter(s -> !known.contains(s))
                .forEach(s -> word.addExampleSentence(new ExampleSentence(s)));
    }
}
