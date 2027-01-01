package com.zenkodyazilim.langfella.features.word.entities;

import com.fasterxml.jackson.annotation.JsonManagedReference;
import com.zenkodyazilim.langfella.common.models.BaseEntity;
import com.zenkodyazilim.langfella.features.word.exceptions.ExampleSentenceMustContainTheWordException;
import com.zenkodyazilim.langfella.features.word.exceptions.WordMustContainTranslationException;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

@Getter
@Setter
@Entity
@NoArgsConstructor
public class Word extends BaseEntity {
    /** How many days pass before a word is asked again, each time the user knew it */
    private static final int[] REVIEW_INTERVALS = {3, 7, 16, 35, 90, 180};
    /** A word that is remembered this long counts as known */
    private static final int KNOWN_INTERVAL = 16;

    @Column(nullable = false)
    private Long userId;
    private String text;
    private String sourceLanguageCode;
    private String targetLanguageCode;
    private Familiarity familiarity;
    private Long articleId;
    private Long chapterId;
    /** When the word should be reviewed. Null for a word that was never reviewed, which is due right away. */
    @Setter(AccessLevel.NONE)
    private LocalDate nextReview;
    /** The days between the last review and the next one */
    @Setter(AccessLevel.NONE)
    private Integer reviewInterval;

    @OneToMany(mappedBy = "word", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    private Set<Translation> translations = new HashSet<>();

    @OneToMany(mappedBy = "word", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    private Set<ExampleSentence> exampleSentences = new HashSet<>();

    public Word(
            long userId,
            String text,
            String sourceLanguageCode,
            String targetLanguageCode,
            int familiarity) {
        this.userId = userId;
        this.text = text;
        this.sourceLanguageCode = sourceLanguageCode;
        this.targetLanguageCode = targetLanguageCode;
        this.familiarity = Familiarity.fromInt(familiarity);
    }

    public boolean isDue(LocalDate today) {
        return nextReview == null || !nextReview.isAfter(today);
    }

    /**
     * Plans the next review. A word that the user knew comes back later each time, a forgotten one tomorrow.
     * Knowing a word before it is due changes nothing, because it says little about remembering it longer.
     */
    public void review(boolean known, LocalDate today) {
        if (known && !isDue(today)) {
            return;
        }

        int last = reviewInterval == null ? 0 : reviewInterval;
        int longest = REVIEW_INTERVALS[REVIEW_INTERVALS.length - 1];
        reviewInterval = known ? Arrays.stream(REVIEW_INTERVALS).filter(days -> days > last).findFirst().orElse(longest) : 1;
        nextReview = today.plusDays(reviewInterval);
        if (known) {
            familiarity = reviewInterval >= KNOWN_INTERVAL ? Familiarity.KNOWN : Familiarity.FAMILIAR;
        } else {
            familiarity = Familiarity.NEW;
        }
    }

    public void addTranslation(Translation translation){
        this.translations.add(translation);
        translation.setWord(this);
    }

    public void setTranslations(Set<Translation> translations){
        if(translations.isEmpty()){
            throw new WordMustContainTranslationException();
        }

        translations.forEach(t -> t.setWord(this));
        this.translations = translations;
    }

    public void addExampleSentence(ExampleSentence exampleSentence){
        this.exampleSentences.add(exampleSentence);
        exampleSentence.setWord(this);
    }

    public void setExampleSentences(Set<ExampleSentence> exampleSentences){
        if(!exampleSentences.stream().allMatch(p -> p.getText().contains(this.getText()))){
            throw new ExampleSentenceMustContainTheWordException();
        }

        exampleSentences.forEach(e -> e.setWord(this));
        this.exampleSentences = exampleSentences;
    }
}
