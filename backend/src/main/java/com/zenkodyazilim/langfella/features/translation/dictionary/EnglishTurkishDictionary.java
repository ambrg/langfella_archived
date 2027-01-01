package com.zenkodyazilim.langfella.features.translation.dictionary;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/**
 * The built-in dictionary. It needs no account and no internet, but knows only words and common phrases.
 * The files are in resources/dictionary.
 */
@Component
public class EnglishTurkishDictionary {
    private static final int MAX_TRANSLATIONS = 4;
    private static final int MAX_TRANSLATIONS_OF_BASE_FORM = 3;

    private final Map<String, List<String>> entries = read("en-tr.tsv");
    private final Map<String, List<String>> corrections = read("en-tr-corrections.tsv");
    private final Map<String, List<String>> irregularForms = read("en-irregular.tsv");

    public boolean supports(String sourceLanguage, String targetLanguage) {
        return isLanguage(sourceLanguage, "en") && isLanguage(targetLanguage, "tr");
    }

    /**
     * The most common translations of a word, or nothing if the dictionary doesn't have it.
     */
    public List<String> lookUp(String text) {
        var word = normalize(text);
        if (corrections.containsKey(word)) {
            return corrections.get(word);
        }

        if (word.endsWith("'s") || word.endsWith("s'")) {
            return lookUp(word.substring(0, word.lastIndexOf('\'')));
        }

        var translations = new LinkedHashSet<String>();
        // "saw" is more often a form of "see" than the tool, so the base form comes first
        if (irregularForms.containsKey(word) || BaseForms.isInflected(word)) {
            baseEntry(word).stream().limit(MAX_TRANSLATIONS_OF_BASE_FORM).forEach(translations::add);
        }
        translations.addAll(entry(word));
        if (translations.isEmpty()) {
            translations.addAll(baseEntry(word));
        }
        return translations.stream().limit(MAX_TRANSLATIONS).toList();
    }

    /**
     * The other forms of an English word, to find it in a text: "garden" and "gardens", or "go", "goes" and "went".
     * Comparatives and adverbs are not included, and neither are the forms of phrases.
     */
    public Set<String> otherForms(String text, String language) {
        var word = normalize(text);
        if (!isLanguage(language, "en") || word.isEmpty() || word.contains(" ")) {
            return Set.of();
        }

        var forms = new LinkedHashSet<String>();
        for (var base : baseForms(word)) {
            forms.add(base);
            irregularForms.forEach((form, bases) -> {
                if (bases.contains(base)) {
                    forms.add(form);
                }
            });
            BaseForms.possibleFormsOf(base).stream().filter(form -> baseForms(form).contains(base)).forEach(forms::add);
        }
        forms.remove(word);
        return forms;
    }

    private List<String> baseForms(String word) {
        if (irregularForms.containsKey(word)) {
            return irregularForms.get(word);
        }
        // The corrections contain words that only look like a form, such as "evening"
        if (corrections.containsKey(word) || !BaseForms.isInflected(word)) {
            return List.of(word);
        }
        return BaseForms.of(word).stream().filter(form -> !entry(form).isEmpty()).findFirst().map(List::of).orElse(List.of(word));
    }

    private List<String> baseEntry(String word) {
        return irregularForms.getOrDefault(word, BaseForms.of(word)).stream()
                .map(this::entry)
                .filter(found -> !found.isEmpty())
                .findFirst()
                .orElse(List.of());
    }

    private List<String> entry(String word) {
        return corrections.getOrDefault(word, entries.getOrDefault(word, List.of()));
    }

    private static String normalize(String text) {
        return text.toLowerCase(Locale.ENGLISH)
                .replace('’', '\'')
                .replaceAll("\\s+", " ")
                .replaceAll("^[^\\p{L}\\p{N}]+|[^\\p{L}\\p{N}']+$", "");
    }

    private static boolean isLanguage(String code, String language) {
        return Locale.forLanguageTag(Objects.requireNonNullElse(code, "")).getLanguage().equals(language);
    }

    private static Map<String, List<String>> read(String file) {
        try {
            var content = new ClassPathResource("dictionary/" + file).getContentAsString(StandardCharsets.UTF_8);
            var entries = new HashMap<String, List<String>>();
            content.lines()
                    .filter(line -> !line.startsWith("#"))
                    .map(line -> line.split("\t"))
                    .forEach(columns -> entries.put(columns[0], List.of(columns[1].split("\\|"))));
            return entries;
        } catch (IOException e) {
            throw new IllegalStateException("The dictionary file " + file + " can't be read", e);
        }
    }
}
