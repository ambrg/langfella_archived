package com.zenkodyazilim.langfella.integration.word;

import com.zenkodyazilim.langfella.common.security.UserRepository;
import com.zenkodyazilim.langfella.features.word.WordService;
import com.zenkodyazilim.langfella.features.word.dtos.CreateWordDTO;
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

import java.time.LocalDate;
import java.util.Optional;
import java.util.Set;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser("reader")
@Transactional
@ActiveProfiles("test")
public class WordReviewApiTest {
    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private WordService wordService;

    private long wordId;

    @BeforeEach
    public void setUp() {
        wordId = wordService.createWord(TestUsers.save(userRepository, "reader"), new CreateWordDTO(
                "garden", "en", "tr", Set.of("bahçe"), Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty())).getId();
    }

    @Test
    public void testAnswerPlansTheNextReview() throws Exception {
        mockMvc.perform(get("/api/words")).andExpect(jsonPath("$[0].due").value(true));

        review("{\"known\": true}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.due").value(false))
                .andExpect(jsonPath("$.nextReview").value(LocalDate.now().plusDays(3).toString()))
                .andExpect(jsonPath("$.familiarity").value("FAMILIAR"));

        mockMvc.perform(get("/api/words")).andExpect(jsonPath("$[0].due").value(false));
    }

    @Test
    public void testAnswerIsRequired() throws Exception {
        review("{}").andExpect(status().isBadRequest());
    }

    private ResultActions review(String answer) throws Exception {
        return mockMvc.perform(post("/api/words/" + wordId + "/reviews").contentType(MediaType.APPLICATION_JSON).content(answer));
    }
}
