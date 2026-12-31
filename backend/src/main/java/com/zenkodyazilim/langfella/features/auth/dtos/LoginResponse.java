package com.zenkodyazilim.langfella.features.auth.dtos;

public record LoginResponse(long userId, String email, String userName, String jwt) {
}
