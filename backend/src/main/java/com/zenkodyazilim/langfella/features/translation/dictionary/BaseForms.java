package com.zenkodyazilim.langfella.features.translation.dictionary;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Finds the forms of an English word that a dictionary may list: "stories" is listed as "story".
 */
final class BaseForms {
    private BaseForms() {
    }

    /**
     * Whether the word looks like a plural or a verb form, such as "words" or "waiting". Comparatives and adverbs
     * don't count, because too many other words end like them ("water", "family").
     */
    static boolean isInflected(String word) {
        return word.endsWith("s") || word.endsWith("ed") || word.endsWith("ing");
    }

    /**
     * The possible base forms of a regular word, the most likely one first. Not all of them are real words.
     */
    static List<String> of(String word) {
        var forms = new ArrayList<String>();
        if (word.endsWith("ies") || word.endsWith("ied") || word.endsWith("ier") || word.endsWith("ily")) {
            forms.add(cut(word, 3) + "y");
            // "died" comes from "die"
            forms.add(cut(word, 1));
        } else if (word.endsWith("iest")) {
            forms.add(cut(word, 4) + "y");
        } else if (word.endsWith("es")) {
            forms.add(cut(word, 1));
            forms.add(cut(word, 2));
        } else if (word.endsWith("s") && !word.endsWith("ss")) {
            forms.add(cut(word, 1));
        } else if (word.endsWith("ed") || word.endsWith("er")) {
            addStem(forms, cut(word, 2));
        } else if (word.endsWith("ing") || word.endsWith("est")) {
            addStem(forms, cut(word, 3));
        } else if (word.endsWith("ly")) {
            forms.add(cut(word, 2));
            forms.add(cut(word, 1) + "e");
        }
        // British spelling: "recognised"
        for (var form : List.copyOf(forms)) {
            if (form.endsWith("ise")) {
                forms.add(cut(form, 3) + "ize");
            }
        }
        forms.removeIf(form -> form.length() < 3);
        return forms;
    }

    /**
     * Everything that could be a plural or a verb form of a word. Most of it isn't: only what leads back to the word
     * through {@link #of} is a form of it.
     */
    static Set<String> possibleFormsOf(String base) {
        var stems = new ArrayList<>(List.of(base, base + base.charAt(base.length() - 1), cut(base, 1)));
        if (base.endsWith("y")) {
            stems.add(cut(base, 1) + "i");
        }
        // British spelling: "recognised"
        if (base.endsWith("ize")) {
            stems.add(cut(base, 3) + "is");
        }

        var forms = new LinkedHashSet<String>();
        for (var stem : stems) {
            for (var ending : List.of("s", "es", "ed", "ing")) {
                forms.add(stem + ending);
            }
        }
        return forms;
    }

    private static void addStem(List<String> forms, String stem) {
        // "stepped" comes from "step", but "passed" from "pass"
        if (stem.matches(".*([^aeioulsfz])\\1")) {
            forms.add(cut(stem, 1));
        }
        // "hoping" comes from "hope", but "singing" from "sing" and not from "singe"
        if (stem.matches(".*[aeiouy][^aeiouy]") && !stem.matches(".*[aeiou]{2}[^aeiouy]")) {
            forms.add(stem + "e");
            forms.add(stem);
        } else {
            forms.add(stem);
            forms.add(stem + "e");
        }
        // "travelled" comes from "travel"
        if (stem.matches(".*([lsz])\\1")) {
            forms.add(cut(stem, 1));
        }
    }

    private static String cut(String word, int letters) {
        return word.substring(0, word.length() - letters);
    }
}
