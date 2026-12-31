package com.zenkodyazilim.langfella.integration;

import com.zenkodyazilim.langfella.common.security.CustomUser;
import com.zenkodyazilim.langfella.common.security.UserRepository;

public class TestUsers {
    /**
     * Saves the account behind @WithMockUser, whose name is "user" by default, and returns its id.
     */
    public static long save(UserRepository repository, String email) {
        return repository.findByEmail(email).orElseGet(() -> {
            var user = new CustomUser();
            user.setEmail(email);
            user.setUsername(email);
            user.setPassword("not a valid hash");
            user.setRole("ROLE_USER");
            user.setEnabled(true);
            return repository.save(user);
        }).getId();
    }
}
