package com.zenkodyazilim.langfella.domainTests.word;

import com.zenkodyazilim.langfella.features.word.entities.Familiarity;
import com.zenkodyazilim.langfella.features.word.entities.Word;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

public class WordReviewTest {
    private final LocalDate today = LocalDate.of(2027, 1, 1);
    private final Word word = new Word(1, "garden", "en", "tr", 0);

    @Test
    public void testNewWordIsDueRightAway() {
        assertTrue(word.isDue(today));
    }

    @Test
    public void testKnownWordComesBackLaterEachTime() {
        var intervals = new ArrayList<Integer>();
        var familiarity = new ArrayList<Familiarity>();
        for (var day = today; intervals.size() < 7; day = word.getNextReview()) {
            word.review(true, day);
            intervals.add(word.getReviewInterval());
            familiarity.add(word.getFamiliarity());
        }

        assertEquals(List.of(3, 7, 16, 35, 90, 180, 180), intervals);
        assertEquals(List.of(Familiarity.FAMILIAR, Familiarity.FAMILIAR, Familiarity.KNOWN), familiarity.subList(0, 3));
    }

    @Test
    public void testKnownWordIsNotDueBeforeItsDay() {
        word.review(true, today);

        assertFalse(word.isDue(today.plusDays(2)));
        assertTrue(word.isDue(today.plusDays(3)));
        assertTrue(word.isDue(today.plusDays(30)));
    }

    @Test
    public void testForgottenWordStartsAgainTomorrow() {
        word.review(true, today);
        word.review(true, today.plusDays(3));
        word.review(false, today.plusDays(10));

        assertEquals(today.plusDays(11), word.getNextReview());
        assertEquals(Familiarity.NEW, word.getFamiliarity());

        word.review(true, today.plusDays(11));
        assertEquals(today.plusDays(14), word.getNextReview());
    }

    @Test
    public void testKnowingAWordBeforeItIsDueChangesNothing() {
        // Forgotten first, then known in the same round
        word.review(false, today);
        word.review(true, today);
        assertEquals(today.plusDays(1), word.getNextReview());
        assertEquals(Familiarity.NEW, word.getFamiliarity());
    }
}
