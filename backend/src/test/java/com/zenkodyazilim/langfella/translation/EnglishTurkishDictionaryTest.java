package com.zenkodyazilim.langfella.translation;

import com.zenkodyazilim.langfella.features.translation.dictionary.EnglishTurkishDictionary;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.*;

public class EnglishTurkishDictionaryTest {
    private static final EnglishTurkishDictionary dictionary = new EnglishTurkishDictionary();

    @ParameterizedTest
    @CsvSource({
            "garden, bahçe",
            "SHE, o",
            "“garden”, bahçe",
            "student's, öğrenci",
            "stories, hikâye",
            "boxes, kutu",
            "houses, ev",
            "asked, sormak",
            "hoping, umut",
            "singing, şarkı söylemek",
            "planned, planlamak",
            "stepped, adım",
            "passed, geçmek",
            "travelled, yolculuk",
            "doing, yapmak",
            "died, ölmek",
            "children's, çocuk",
            "words, kelime",
            "waiting, beklemek",
            "recognised, tanımak",
            // Irregular forms, also when the form is a word of its own
            "went, gitmek",
            "children, çocuk",
            "saw, görmek",
            "left, ayrılmak",
            // Corrections
            "couldn’t, '-emedi, -amadı'",
    })
    public void testFindsAWordAndItsForms(String word, String translation) {
        var translations = dictionary.lookUp(word);

        assertTrue(translations.contains(translation), word + ": " + translations);
        assertTrue(translations.size() <= 4, word + ": " + translations);
    }

    @Test
    public void testShowsBothMeaningsOfAnIrregularForm() {
        assertTrue(dictionary.lookUp("saw").contains("testere"));
        assertEquals("gül", dictionary.lookUp("rose").get(0));
    }

    @Test
    public void testUnknownTextHasNoTranslation() {
        assertTrue(dictionary.lookUp("lippity").isEmpty());
        assertTrue(dictionary.lookUp("there is no red rose in all my garden").isEmpty());
        assertTrue(dictionary.lookUp("…").isEmpty());
    }

    @Test
    public void testSupportsOnlyEnglishToTurkish() {
        assertTrue(dictionary.supports("en", "tr"));
        assertTrue(dictionary.supports("en-GB", "tr"));
        assertFalse(dictionary.supports("de", "tr"));
        assertFalse(dictionary.supports("en", "de"));
    }

    @Test
    public void testKnowsTheWordsOfTheLibrary() throws IOException {
        for (var file : new PathMatchingResourcePatternResolver().getResources("classpath:library/*.txt")) {
            var text = file.getContentAsString(StandardCharsets.UTF_8).replace('’', '\'');
            // Words in lower case only, because the others may be names
            var words = Pattern.compile("(?<![\\p{L}'-])[a-z]+(?:'[a-z]+)?(?![\\p{L}-])").matcher(text.substring(text.indexOf("\n#"))).results()
                    .map(match -> match.group())
                    .collect(Collectors.toSet());
            var unknown = words.stream().filter(word -> dictionary.lookUp(word).isEmpty()).sorted().toList();

            assertTrue(unknown.size() < words.size() * 0.03, file.getFilename() + ": " + unknown);
        }
    }
}
