package com.zenkodyazilim.langfella.features.word.dtos;

import com.zenkodyazilim.langfella.features.word.entities.ExampleSentence;
import com.zenkodyazilim.langfella.features.word.entities.Familiarity;
import jakarta.validation.constraints.Size;

import java.util.Optional;
import java.util.Set;

public record UpdateWordDTO(
        Optional<Familiarity> familiarity,
        Optional<Set<String>> translationsToAdd,
        Optional<Set<@Size(max = ExampleSentence.MAX_LENGTH) String>> exampleSentencesToAdd) {
}
