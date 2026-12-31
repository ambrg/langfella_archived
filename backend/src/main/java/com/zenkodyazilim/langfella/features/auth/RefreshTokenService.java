package com.zenkodyazilim.langfella.features.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;

@Service
class RefreshTokenService {
    private final RefreshTokenRepository repository;
    private final Duration lifetime;
    private final boolean secureCookie;
    private final SecureRandom random = new SecureRandom();

    RefreshTokenService(RefreshTokenRepository repository,
                        @Value("${spring.app.refreshTokenLifetime}") Duration lifetime,
                        @Value("${spring.app.secureCookie}") boolean secureCookie) {
        this.repository = repository;
        this.lifetime = lifetime;
        this.secureCookie = secureCookie;
    }

    Duration getLifetime() {
        return lifetime;
    }

    boolean isSecureCookie() {
        return secureCookie;
    }

    @Transactional
    String create(long userId) {
        repository.deleteByExpiresAtBefore(Instant.now());

        var bytes = new byte[32];
        random.nextBytes(bytes);
        var token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        var refreshToken = new RefreshToken();
        refreshToken.setTokenHash(hash(token));
        refreshToken.setUserId(userId);
        refreshToken.setExpiresAt(Instant.now().plus(lifetime));
        repository.save(refreshToken);
        return token;
    }

    /**
     * Returns the owner of a valid token and restarts its lifetime.
     */
    @Transactional
    Optional<Long> use(String token) {
        return repository.findByTokenHash(hash(token))
                .filter(t -> t.getExpiresAt().isAfter(Instant.now()))
                .map(t -> {
                    t.setExpiresAt(Instant.now().plus(lifetime));
                    return t.getUserId();
                });
    }

    @Transactional
    void revoke(String token) {
        repository.deleteByTokenHash(hash(token));
    }

    // The token is 256 random bits, so a fast hash is enough here, unlike for passwords.
    private static String hash(String token) {
        try {
            var digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
