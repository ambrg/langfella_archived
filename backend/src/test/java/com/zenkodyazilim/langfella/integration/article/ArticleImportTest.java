package com.zenkodyazilim.langfella.integration.article;

import com.jayway.jsonpath.JsonPath;
import com.zenkodyazilim.langfella.books.TestEpub;
import com.zenkodyazilim.langfella.common.security.UserRepository;
import com.zenkodyazilim.langfella.db.LibraryInitializer;
import com.zenkodyazilim.langfella.features.article.ArticleService;
import com.zenkodyazilim.langfella.integration.TestUsers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser
@Transactional
@ActiveProfiles("test")
public class ArticleImportTest {
    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private ArticleService articleService;

    @BeforeEach
    public void setUp() {
        TestUsers.save(userRepository, "user");
        TestUsers.save(userRepository, "other");
    }

    @Test
    public void testImportedBookCanBeReadByItsOwnerOnly() throws Exception {
        var epub = new TestEpub().page("a.xhtml", "<h2>One</h2><p>First text.</p><p>Second text.</p>").build();
        var response = mockMvc.perform(multipart("/api/articles/epub").file(new MockMultipartFile("file", "book.epub", null, epub)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("A Small Book"))
                .andExpect(jsonPath("$.wordCount").value(4))
                .andReturn().getResponse().getContentAsString();
        int id = JsonPath.read(response, "$.id");

        mockMvc.perform(get("/api/articles/mine")).andExpect(jsonPath("$[0].id").value(id));
        mockMvc.perform(get("/api/articles/" + id))
                .andExpect(jsonPath("$.chapters[0].title").value("One"))
                .andExpect(jsonPath("$.chapters[0].contents[1].content").value("Second text."));

        mockMvc.perform(get("/api/articles")).andExpect(jsonPath("$[*].id", not(hasItem(id))));
        mockMvc.perform(get("/api/articles/" + id).with(user("other"))).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/articles/mine").with(user("other"))).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    public void testBrokenFileIsRefusedWithAReason() throws Exception {
        mockMvc.perform(multipart("/api/articles/epub").file(new MockMultipartFile("file", "book.epub", null, "text".getBytes())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This file is not a valid EPUB book"));
    }

    @Test
    public void testLibraryIsFilledOnce() throws Exception {
        var initializer = new LibraryInitializer(articleService);
        initializer.run(null);
        initializer.run(null);

        mockMvc.perform(get("/api/articles"))
                .andExpect(jsonPath("$[*].title", contains(
                        "The Tale of Peter Rabbit",
                        "Aesop's Fables",
                        "The Happy Prince and Other Tales",
                        "The Gift of the Magi",
                        "Sherlock Holmes: The Red-Headed League",
                        "The Tell-Tale Heart")))
                .andExpect(jsonPath("$[*].level", contains("A2", "B1", "B1", "B2", "B2", "C1")));
    }
}
