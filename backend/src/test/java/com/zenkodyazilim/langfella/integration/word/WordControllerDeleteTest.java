package com.zenkodyazilim.langfella.integration.word;

import org.springframework.security.test.context.support.WithMockUser;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.zenkodyazilim.langfella.features.word.WordRepository;
import com.zenkodyazilim.langfella.features.word.entities.Word;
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

@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser
@ActiveProfiles("test")
@DirtiesContext
public class WordControllerDeleteTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private WordRepository wordRepository;

    private long wordId;

    @BeforeEach
    public void setUp() {
        // Populate the database with a word entry
        Word word = new Word();
        word.setUserId(TestUsers.save(userRepository, "user"));
        word.setText("Test");
        wordId = wordRepository.save(word).getId();
    }

    @Test
    @Transactional
    public void testDeleteWord() throws Exception {
        // Perform the delete request and expect a 204 No Content status
        mockMvc.perform(delete("/api/words/{id}", wordId))
                .andExpect(status().isNoContent());

        // Verify that the word has been deleted from the repository
        boolean wordExists = wordRepository.existsById(wordId);
        assertFalse(wordExists, "The word should have been deleted from the database.");

    }

    @Test
    public void testDeleteNonExistentWord() throws Exception {
        // Assuming this ID does not exist in the database
        long nonExistentWordId = 999L;

        // Perform the delete request and expect a 404 Not Found status
        mockMvc.perform(delete("/api/words/{id}", nonExistentWordId))
                .andExpect(status().isNotFound());
    }
}

