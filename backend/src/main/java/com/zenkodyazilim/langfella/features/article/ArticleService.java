package com.zenkodyazilim.langfella.features.article;

import com.zenkodyazilim.langfella.common.exceptions.EntityNotFoundException;
import com.zenkodyazilim.langfella.features.article.books.Book;
import com.zenkodyazilim.langfella.features.article.dtos.AddWordToArticleDTO;
import com.zenkodyazilim.langfella.features.article.dtos.ArticleDTO;
import com.zenkodyazilim.langfella.features.article.dtos.ArticleDetailDTO;
import com.zenkodyazilim.langfella.features.article.dtos.CreateArticleDTO;
import com.zenkodyazilim.langfella.features.article.entities.*;
import com.zenkodyazilim.langfella.features.article.exceptions.ArticleMustContainAtLeastOneChapterException;
import com.zenkodyazilim.langfella.features.word.WordService;
import com.zenkodyazilim.langfella.features.word.dtos.CreateWordDTO;
import com.zenkodyazilim.langfella.features.word.dtos.WordDTO;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class ArticleService {
    private final ArticleRepository articleRepository;
    private final WordService wordService;

    public ArticleService(ArticleRepository articleRepository, WordService wordService) {
        this.articleRepository = articleRepository;
        this.wordService = wordService;
    }

    /**
     * The library: articles that everyone can read.
     */
    @Transactional(readOnly = true)
    public List<ArticleDTO> getLibraryArticles() {
        return articleRepository.findByOwnerIdIsNullOrderById()
                .stream().map(ArticleDTO::of)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ArticleDTO> getArticlesOf(long userId) {
        return articleRepository.findByOwnerIdOrderByIdDesc(userId)
                .stream().map(ArticleDTO::of)
                .toList();
    }

    @Transactional(readOnly = true)
    public ArticleDetailDTO getArticleById(long userId, long articleId) {
        return ArticleDetailDTO.of(findReadable(userId, articleId));
    }

    @Transactional
    public void deleteArticle(long userId, long articleId) {
        var article = articleRepository.findByIdAndOwnerId(articleId, userId)
                .orElseThrow(() -> articleNotFound(articleId));
        articleRepository.delete(article);
    }

    @Transactional
    public ArticleDTO createArticle(long userId, CreateArticleDTO createArticleDTO) {
        // create article
        var article = Article.CreateByAuthors(
                createArticleDTO.languageCode(),
                createArticleDTO.levelCode().orElse(Level.Unabdridged.code()),
                createArticleDTO.title().orElse("No Title")
        );

        article.setOwnerId(userId);

        if (createArticleDTO.chapters() == null || createArticleDTO.chapters().isEmpty()) {
            throw new ArticleMustContainAtLeastOneChapterException();
        }

        // create and link chapters
        AtomicInteger chapterCount = new AtomicInteger(1);
        article.setChapters(createArticleDTO.chapters().stream()
                .map(createChapterDTO -> Chapter.of(
//                        article,
                        createChapterDTO.title().orElse("Chapter " + chapterCount.getAndIncrement()),
                        List.of(ContentItem.Create(ContentTag.P, createChapterDTO.storyLine())))
                )
                .toList());

        // create and link authors
        if (createArticleDTO.authors().isPresent()) {
            article.setAuthors(createArticleDTO.authors().get().stream()
                    .map(a -> Author.Create(a.firstName(), a.lastName())).toList());
        }


        var created = articleRepository.save(article);
        return ArticleDTO.of(created);
    }

    /**
     * Saves a book that only this user can read.
     */
    @Transactional
    public ArticleDTO importBook(long userId, Book book) {
        return save(book, userId);
    }

    /**
     * Adds a book that everyone can read, unless it is there already.
     */
    @Transactional
    public void addToLibrary(Book book) {
        if (!articleRepository.existsByOwnerIdIsNullAndTitle(book.title())) {
            save(book, null);
        }
    }

    private ArticleDTO save(Book book, Long ownerId) {
        var article = Article.CreateByAuthors(book.languageCode(), book.levelCode(), book.title());
        article.setOwnerId(ownerId);
        article.setSource(book.source());
        article.setAuthors(book.authors().stream().map(a -> Author.Create(a.firstName(), a.lastName())).toList());
        article.setChapters(book.chapters().stream()
                .map(chapter -> Chapter.of(chapter.title(), chapter.sections().stream()
                        .map(section -> ContentItem.Create(section.tag(), section.text()))
                        .toList()))
                .toList());
        return ArticleDTO.of(articleRepository.save(article));
    }

    @Transactional
    public WordDTO addWordToArticle(long userId, long articleId, AddWordToArticleDTO addWordToArticleDTO) {
        var article = findReadable(userId, articleId);

        return wordService.createWord(userId, new CreateWordDTO(
                addWordToArticleDTO.text(),
                article.getLanguageCode(),
                addWordToArticleDTO.targetLanguageCode(),
                addWordToArticleDTO.translations(),
                addWordToArticleDTO.exampleSentence(),
                addWordToArticleDTO.familiarity(),
                Optional.of(articleId),
                Optional.of(addWordToArticleDTO.chapterId())
        ));
    }

    public List<WordDTO> getArticleWords(long userId, long articleId) {
        return wordService.getWordsByArticleId(userId, articleId);
    }

    private Article findReadable(long userId, long articleId) {
        return articleRepository.findReadable(articleId, userId)
                .orElseThrow(() -> articleNotFound(articleId));
    }

    private static EntityNotFoundException articleNotFound(long articleId) {
        return new EntityNotFoundException(Article.class.getSimpleName(), String.valueOf(articleId));
    }
}
