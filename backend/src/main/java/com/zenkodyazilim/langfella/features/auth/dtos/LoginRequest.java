package com.zenkodyazilim.langfella.features.auth.dtos;

import jakarta.validation.constraints.NotNull;

public record LoginRequest(@NotNull String email, @NotNull String password) {
}
