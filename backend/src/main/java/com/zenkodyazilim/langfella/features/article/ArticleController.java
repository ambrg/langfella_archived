package com.zenkodyazilim.langfella.features.article;

import com.zenkodyazilim.langfella.common.security.CurrentUser;
import com.zenkodyazilim.langfella.features.article.books.EpubReader;
import com.zenkodyazilim.langfella.features.article.dtos.AddWordToArticleDTO;
import com.zenkodyazilim.langfella.features.article.dtos.ArticleDTO;
import com.zenkodyazilim.langfella.features.article.dtos.ArticleDetailDTO;
import com.zenkodyazilim.langfella.features.article.dtos.CreateArticleDTO;
import com.zenkodyazilim.langfella.features.article.entities.Level;
import com.zenkodyazilim.langfella.features.word.dtos.WordDTO;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.util.List;
import java.util.Objects;

@RestController
@RequestMapping("/api/articles")
public class ArticleController {

    private final ArticleService articleService;
    private final CurrentUser currentUser;
    private final EpubReader epubReader;

    public ArticleController(ArticleService articleService, CurrentUser currentUser, EpubReader epubReader) {
        this.articleService = articleService;
        this.epubReader = epubReader;
        this.currentUser = currentUser;
    }

    @GetMapping
    public ResponseEntity<List<ArticleDTO>> getArticles() {
        return ResponseEntity.ok(articleService.getLibraryArticles());
    }

    @GetMapping("mine")
    public ResponseEntity<List<ArticleDTO>> getMyArticles() {
        return ResponseEntity.ok(articleService.getArticlesOf(currentUser.id()));
    }

    @PostMapping
    public ResponseEntity<ArticleDTO> createArticle(@Valid @RequestBody CreateArticleDTO createArticleDTO) {
        var created = articleService.createArticle(currentUser.id(), createArticleDTO);
        return ResponseEntity.ok(created);
    }

    @PostMapping("epub")
    public ResponseEntity<ArticleDTO> importEpub(@RequestParam MultipartFile file) throws IOException {
        var userId = currentUser.id();
        var path = Files.createTempFile("langfella", ".epub");
        try {
            file.transferTo(path);
            var fallbackTitle = Objects.requireNonNullElse(StringUtils.stripFilenameExtension(file.getOriginalFilename()), "Untitled book");
            return ResponseEntity.ok(articleService.importBook(userId, epubReader.read(path, fallbackTitle)));
        } finally {
            Files.delete(path);
        }
    }

    @GetMapping("{id}")
    public ResponseEntity<ArticleDetailDTO> getArticleById(@PathVariable long id) {
        var article = articleService.getArticleById(currentUser.id(), id);
        return ResponseEntity.ok(article);
    }

    @DeleteMapping("{id}")
    public ResponseEntity<Void> deleteArticle(@PathVariable long id) {
        articleService.deleteArticle(currentUser.id(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("languageLevels")
    public ResponseEntity<List<Level>> getAllLevels() {
        return ResponseEntity.ok(Level.AllLevels);
    }

    @GetMapping("{id}/words")
    public ResponseEntity<List<WordDTO>> getArticleWords(@PathVariable long id) {
        return ResponseEntity.ok(articleService.getArticleWords(currentUser.id(), id));
    }

    @PostMapping("{id}/words")
    public ResponseEntity<WordDTO> addWordToArticle(@PathVariable long id,
                                                 @Valid @RequestBody AddWordToArticleDTO addWordToArticleDTO) {
        var addedWord = articleService.addWordToArticle(currentUser.id(), id, addWordToArticleDTO);
        return ResponseEntity.ok(addedWord);
    }
}
