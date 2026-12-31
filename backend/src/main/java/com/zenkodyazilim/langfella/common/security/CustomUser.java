package com.zenkodyazilim.langfella.common.security;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "USERS")
@Getter
@Setter
public class CustomUser {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    /**
     * What people log in with. Always stored in lower case.
     */
    @Column(nullable = false, unique = true)
    private String email;
    /**
     * Display name, not unique.
     */
    private String username;
    private String password;
    private String role;
    private Boolean enabled;
}
