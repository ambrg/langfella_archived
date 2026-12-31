package com.zenkodyazilim.langfella.features.auth;

import com.zenkodyazilim.langfella.common.models.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * Keeps one device logged in. Only the hash is stored, so a leaked database can't be used to log in.
 */
@Entity
@Table(name = "refresh_tokens")
@Getter
@Setter
@NoArgsConstructor
class RefreshToken extends BaseEntity {
    @Column(nullable = false, unique = true)
    private String tokenHash;
    @Column(nullable = false)
    private Long userId;
    @Column(nullable = false)
    private Instant expiresAt;
}
