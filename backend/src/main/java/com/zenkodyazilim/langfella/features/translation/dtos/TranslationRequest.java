package com.zenkodyazilim.langfella.features.translation.dtos;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class TranslationRequest {
    @NotNull
    @NotEmpty
    private String sourceLanguage;
    @NotNull
    @NotEmpty
    private String targetLanguage;
    @NotNull
    @NotEmpty
    // Looking up a very long text would take too much time
    @Size(max = 200)
    private String word;
}
