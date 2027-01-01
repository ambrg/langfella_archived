package com.zenkodyazilim.langfella.integration.security;

import com.zenkodyazilim.langfella.common.security.UserRepository;
import com.zenkodyazilim.langfella.features.article.ArticleRepository;
import com.zenkodyazilim.langfella.features.article.ArticleService;
import com.zenkodyazilim.langfella.features.article.dtos.ChapterCreateDTO;
import com.zenkodyazilim.langfella.features.article.dtos.CreateArticleDTO;
import com.zenkodyazilim.langfella.features.learner.LearnerService;
import com.zenkodyazilim.langfella.features.learner.dtos.LearnerCreateDTO;
import com.zenkodyazilim.langfella.features.learner.entities.Subscription;
import com.zenkodyazilim.langfella.features.learner.entities.Translator;
import com.zenkodyazilim.langfella.features.learner.repositories.LearnerRepository;
import com.zenkodyazilim.langfella.features.learner.repositories.TranslatorRepository;
import com.zenkodyazilim.langfella.features.word.WordRepository;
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
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * "owner" has a word and an article. The requests come from "intruder".
 */
@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser("intruder")
@Transactional
@ActiveProfiles("test")
public class OwnershipTest {
    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private WordService wordService;
    @Autowired
    private WordRepository wordRepository;
    @Autowired
    private ArticleService articleService;
    @Autowired
    private ArticleRepository articleRepository;
    @Autowired
    private LearnerService learnerService;
    @Autowired
    private LearnerRepository learnerRepository;
    @Autowired
    private TranslatorRepository translatorRepository;

    private long ownerId;
    private long intruderId;
    private long wordId;
    private long articleId;

    @BeforeEach
    public void setUp() {
        ownerId = TestUsers.save(userRepository, "owner");
        intruderId = TestUsers.save(userRepository, "intruder");
        articleId = articleService.createArticle(ownerId, new CreateArticleDTO(
                "en", Optional.of("Private"), Optional.empty(), Optional.empty(),
                List.of(new ChapterCreateDTO(Optional.empty(), "Private text")))).id();
        wordId = wordService.createWord(ownerId, new CreateWordDTO(
                "word", "en", "tr", Set.of("kelime"), Optional.empty(), Optional.empty(),
                Optional.of(articleId), Optional.empty())).getId();
    }

    @Test
    public void testWordsOfOthersAreNotListed() throws Exception {
        mockMvc.perform(get("/api/words"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    public void testWordOfAnotherUserCannotBeReadChangedOrDeleted() throws Exception {
        mockMvc.perform(get("/api/words/" + wordId)).andExpect(status().isNotFound());
        mockMvc.perform(put("/api/words/" + wordId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"translationsToAdd": ["changed"]}
                                """))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/words/" + wordId + "/reviews")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"known\": true}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/words/" + wordId)).andExpect(status().isNotFound());

        var word = wordRepository.findById(wordId).orElseThrow();
        assertEquals(1, word.getTranslations().size());
        assertNull(word.getNextReview());
    }

    @Test
    public void testSavingTheSameWordDoesNotTouchTheWordOfAnotherUser() throws Exception {
        mockMvc.perform(post("/api/words")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"text": "word", "sourceLanguageCode": "en", "targetLanguageCode": "tr", "translations": ["other"]}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.translations.length()").value(1));

        assertEquals(1, wordService.getWordById(ownerId, wordId).getTranslations().size());
    }

    @Test
    public void testArticleOfAnotherUserIsHidden() throws Exception {
        mockMvc.perform(get("/api/articles")).andExpect(jsonPath("$[?(@.id == " + articleId + ")]").isEmpty());
        mockMvc.perform(get("/api/articles/mine")).andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(get("/api/articles/" + articleId)).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/articles/" + articleId + "/words")).andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(post("/api/articles/" + articleId + "/words")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"chapterId": 1, "targetLanguageCode": "tr", "text": "text", "translations": ["metin"]}
                                """))
                .andExpect(status().isNotFound());
    }

    @Test
    public void testArticleOfAnotherUserCannotBeDeleted() throws Exception {
        mockMvc.perform(delete("/api/articles/" + articleId)).andExpect(status().isNotFound());

        assertTrue(articleRepository.existsById(articleId));
    }

    @Test
    public void testLibraryArticleCanBeReadButNotDeleted() throws Exception {
        articleRepository.findById(articleId).orElseThrow().setOwnerId(null);
        articleRepository.flush();

        mockMvc.perform(get("/api/articles/" + articleId)).andExpect(status().isOk());
        mockMvc.perform(delete("/api/articles/" + articleId)).andExpect(status().isNotFound());

        assertTrue(articleRepository.existsById(articleId));
    }

    @Test
    public void testChangingTranslatorsOnlyAffectsTheLoggedInUser() throws Exception {
        var translator = translatorRepository.save(Translator.of("deepl", "DeepL"));
        learnerService.createNewLearner(new LearnerCreateDTO(ownerId, "en", Subscription.BASIC));
        learnerService.createNewLearner(new LearnerCreateDTO(intruderId, "en", Subscription.BASIC));

        mockMvc.perform(delete("/api/learner/translators/" + translator.getId())).andExpect(status().isNoContent());

        assertTrue(learnerRepository.findByUserId(ownerId).orElseThrow().getTranslators().contains(translator));
        assertFalse(learnerRepository.findByUserId(intruderId).orElseThrow().getTranslators().contains(translator));
    }
}
