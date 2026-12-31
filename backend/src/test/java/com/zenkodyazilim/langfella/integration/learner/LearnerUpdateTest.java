package com.zenkodyazilim.langfella.integration.learner;

import org.springframework.security.test.context.support.WithMockUser;
import com.zenkodyazilim.langfella.features.learner.LearnerService;
import com.zenkodyazilim.langfella.features.learner.dtos.LearnerCreateDTO;
import com.zenkodyazilim.langfella.features.learner.entities.Subscription;
import com.zenkodyazilim.langfella.features.learner.entities.Translator;
import com.zenkodyazilim.langfella.features.learner.repositories.LearnerRepository;
import com.zenkodyazilim.langfella.features.learner.repositories.TranslatorRepository;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import com.zenkodyazilim.langfella.common.security.UserRepository;
import com.zenkodyazilim.langfella.integration.TestUsers;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser
@ActiveProfiles("test")
public class LearnerUpdateTest {
    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private LearnerRepository learnerRepository;
    @Autowired
    private LearnerService learnerService;

    @Autowired
    private TranslatorRepository translatorRepository;

    private long userId;
    private long translatorId;

    @BeforeEach
    public void setUp() {
        // add learner
        userId = TestUsers.save(userRepository, "user");
        learnerService.createNewLearner(new LearnerCreateDTO(userId, "en", Subscription.BASIC));

        // add a translator
        Translator translator = new Translator();
        translator.setName("Google");
        translator.setDescription("Google Translator");
        translatorId = translatorRepository.save(translator).getId();
    }

    @Test
    @Transactional
    @DirtiesContext
    public void AddAndRemoveTranslatorToLearner() throws Exception {
        // perform adding translator
        mockMvc.perform(post("/api/learner/translators/" + translatorId))
                .andExpect(status().isNoContent());

        // verify
        var learner = learnerRepository.findByUserId(userId).orElseThrow();
        assertEquals(1, learner.getTranslators().size());
        assertEquals("Google", learner.getTranslators().getFirst().getName());

        // perform removing translator
        mockMvc.perform(delete("/api/learner/translators/" + translatorId));

        // verify
        var learner2 = learnerRepository.findByUserId(userId).orElseThrow();
        assertEquals(0, learner2.getTranslators().size());
    }
}
