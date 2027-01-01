package com.zenkodyazilim.langfella.features.word.dtos;

import com.zenkodyazilim.langfella.features.word.entities.ExampleSentence;
import com.zenkodyazilim.langfella.features.word.entities.Familiarity;
import com.zenkodyazilim.langfella.features.word.entities.Translation;
import com.zenkodyazilim.langfella.features.word.entities.Word;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.stream.Collectors;

@Data
@Builder
@AllArgsConstructor
public class WordDTO {
    private long id;
    private String text;
    private String sourceLanguageCode;
    private String targetLanguageCode;
    private Familiarity familiarity;
    private Long articleId;
    private Long chapterId;
    private Set<TranslationDTO> translations;
    private Set<ExampleSentenceDTO> exampleSentences;

    public static WordDTO of(Word word) {
        return WordDTO.builder()
                .id(word.getId())
                .articleId(word.getArticleId())
                .chapterId(word.getChapterId())
                .text(word.getText())
                .sourceLanguageCode(word.getSourceLanguageCode())
                .targetLanguageCode(word.getTargetLanguageCode())
                .familiarity(word.getFamiliarity())
                .translations(word.getTranslations().stream()
                        .sorted(Comparator.comparing(Translation::getId))
                        .map(TranslationDTO::of)
                        .collect(Collectors.toCollection(LinkedHashSet::new)))
                // The newest sentence comes last
                .exampleSentences(word.getExampleSentences().stream()
                        .sorted(Comparator.comparing(ExampleSentence::getId))
                        .map(ExampleSentenceDTO::of)
                        .collect(Collectors.toCollection(LinkedHashSet::new)))
                .build();
    }
}