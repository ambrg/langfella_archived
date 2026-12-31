package com.zenkodyazilim.langfella.features.translation.services;

import com.deepl.api.TextResult;
import com.deepl.api.Translator;
import com.zenkodyazilim.langfella.features.translation.config.DeepLTranslatorConfig;
import com.zenkodyazilim.langfella.features.translation.dtos.TranslationDTO;
import com.zenkodyazilim.langfella.features.translation.dtos.TranslationRequest;
import lombok.AllArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.Optional;

@Service
@AllArgsConstructor
class DeepLTranslationService implements TranslationServiceGateway {
    private static final Logger logger = LoggerFactory.getLogger(DeepLTranslationService.class);
    private final DeepLTranslatorConfig config;

    @Override
    public String getServiceName() {
        return "deepl";
    }

    @Override
    public boolean isConfigured() {
        return StringUtils.hasText(config.getApiKey());
    }

    @Override
    public Optional<TranslationDTO> translate(TranslationRequest translationRequest) {
        Translator translator = new Translator(config.getApiKey());

        try {
            TextResult result = translator.translateText(
                    translationRequest.getWord(),
                    translationRequest.getSourceLanguage(),
                    translationRequest.getTargetLanguage());

            return Optional.of(new TranslationDTO(result.getText()));
        } catch (Exception e) {
            logger.warn("DeepL translation failed: {}", e.getMessage());
            return Optional.empty();
        }
    }
}
