package com.zenkodyazilim.langfella.integration.word;

import org.springframework.security.test.context.support.WithMockUser;
import com.zenkodyazilim.langfella.features.word.WordRepository;
import com.zenkodyazilim.langfella.features.word.entities.ExampleSentence;
import com.zenkodyazilim.langfella.features.word.entities.Translation;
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

import java.util.Set;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser
@Transactional
@ActiveProfiles("test")
public class WordControllerGetTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private WordRepository wordRepository;

    private long wordId;

    @BeforeEach
    @DirtiesContext
    public void setUp() {
        Word word = new Word();
        word.setUserId(TestUsers.save(userRepository, "user"));
        word.setText("word");
        word.setSourceLanguageCode("en");
        word.setTargetLanguageCode("fr");
        word.setTranslations(Set.of(new Translation("mot")));
        word.setExampleSentences(Set.of(new ExampleSentence("Example sentence for word!")));

        wordId = wordRepository.save(word).getId();
    }

    @Test
    public void testGetWords() throws Exception {
        mockMvc.perform(get("/api/words"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].text").value("word"));
    }

    @Test
    public void testGetExistingWord() throws Exception {
        mockMvc.perform(get("/api/words/" + wordId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(wordId))
                .andExpect(jsonPath("$.text").value("word"))
                .andExpect(jsonPath("$.translations[0].text").value("mot"))
                .andExpect(jsonPath("$.exampleSentences[0].text").value("Example sentence for word!"));
    }
}
