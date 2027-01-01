package com.zenkodyazilim.langfella.features.word.dtos;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.zenkodyazilim.langfella.features.word.entities.ExampleSentence;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.LinkedHashSet;
import java.util.Optional;
import java.util.Set;

public record CreateWordDTO(
        @NotNull String text,
        @NotNull String sourceLanguageCode,
        @NotNull String targetLanguageCode,
        // Keeps the order of the request
        @NotNull @NotEmpty @JsonDeserialize(as = LinkedHashSet.class) Set<String> translations,
        Optional<@Size(max = ExampleSentence.MAX_LENGTH) String> exampleSentence,
        Optional<Integer> familiarity,
        Optional<Long> articleId,
        Optional<Long> chapterId
) {
}
