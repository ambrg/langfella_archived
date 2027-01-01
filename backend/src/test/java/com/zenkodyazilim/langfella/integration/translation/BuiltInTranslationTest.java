package com.zenkodyazilim.langfella.integration.translation;

import com.zenkodyazilim.langfella.common.security.UserRepository;
import com.zenkodyazilim.langfella.features.learner.LearnerService;
import com.zenkodyazilim.langfella.features.learner.dtos.LearnerCreateDTO;
import com.zenkodyazilim.langfella.features.learner.entities.Subscription;
import com.zenkodyazilim.langfella.integration.TestUsers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Translations without any API key.
 */
@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser("reader")
@Transactional
@ActiveProfiles("test")
public class BuiltInTranslationTest {
    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private LearnerService learnerService;

    @BeforeEach
    public void setUp() {
        learnerService.createNewLearner(new LearnerCreateDTO(TestUsers.save(userRepository, "reader"), "tr", Subscription.BASIC));
    }

    @Test
    public void testTranslatesAWord() throws Exception {
        translate("saw", "en")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].translation", contains("görmek", "anlamak", "bak", "testere")));
    }

    @Test
    public void testHasNoTranslationForOtherLanguages() throws Exception {
        translate("Hand", "de").andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    public void testTooLongTextIsRefused() throws Exception {
        translate("a".repeat(200), "en").andExpect(status().isOk());
        translate("a".repeat(201), "en").andExpect(status().isBadRequest());
        translate("'s".repeat(50_000), "en").andExpect(status().isBadRequest());
    }

    @Test
    public void testSavedWordKeepsTheOrderOfItsTranslations() throws Exception {
        mockMvc.perform(post("/api/words").contentType(MediaType.APPLICATION_JSON).content("""
                        {"text": "garden", "sourceLanguageCode": "en", "targetLanguageCode": "tr",
                         "translations": ["bahçe", "park", "arkabahçe", "bostan"]}
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.translations[*].text", contains("bahçe", "park", "arkabahçe", "bostan")));
    }

    private ResultActions translate(String word, String sourceLanguage) throws Exception {
        return mockMvc.perform(post("/api/translations").contentType(MediaType.APPLICATION_JSON).content("""
                {"word": "%s", "sourceLanguage": "%s", "targetLanguage": "tr"}
                """.formatted(word, sourceLanguage)));
    }
}
