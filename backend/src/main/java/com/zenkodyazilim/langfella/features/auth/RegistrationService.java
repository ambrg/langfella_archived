package com.zenkodyazilim.langfella.features.auth;

import com.zenkodyazilim.langfella.common.exceptions.EntityDomainException;
import com.zenkodyazilim.langfella.common.security.CustomUser;
import com.zenkodyazilim.langfella.common.security.UserRepository;
import com.zenkodyazilim.langfella.features.auth.dtos.RegisterRequest;
import com.zenkodyazilim.langfella.features.learner.api.LearnerServiceApi;
import com.zenkodyazilim.langfella.features.learner.dtos.LearnerCreateDTO;
import com.zenkodyazilim.langfella.features.learner.entities.Subscription;
import lombok.AllArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
@AllArgsConstructor
class RegistrationService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final LearnerServiceApi learnerService;

    @Transactional
    CustomUser register(RegisterRequest request) {
        var email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new EntityDomainException("This email address is already registered");
        }

        var user = new CustomUser();
        user.setEmail(email);
        user.setUsername(request.userName().trim());
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole("ROLE_USER");
        user.setEnabled(true);
        userRepository.save(user);

        learnerService.createNewLearner(new LearnerCreateDTO(user.getId(), request.languageCode(), Subscription.BASIC));
        return user;
    }

    static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
