package com.zenkodyazilim.langfella.db;

import com.zenkodyazilim.langfella.features.learner.entities.Translator;
import com.zenkodyazilim.langfella.features.learner.repositories.TranslatorRepository;
import lombok.AllArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@AllArgsConstructor
@Profile("!test")
public class DatabaseInitializer implements ApplicationRunner {
    private final TranslatorRepository translatorRepository;

    @Override
    public void run(ApplicationArguments args) {
        // The database survives restarts, so only fill it the first time.
        if (translatorRepository.count() > 0) {
            return;
        }
        translatorRepository.saveAll(List.of(
                Translator.of("google", "Google Translator"),
                Translator.of("deepl", "DeepL Translator")));
    }
}
