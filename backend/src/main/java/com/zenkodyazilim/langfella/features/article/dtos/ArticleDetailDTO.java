package com.zenkodyazilim.langfella.features.article.dtos;

import com.zenkodyazilim.langfella.features.article.entities.Article;
import com.zenkodyazilim.langfella.features.article.entities.Chapter;
import com.zenkodyazilim.langfella.features.article.entities.ContentItem;

import java.util.List;
import java.util.Locale;

/**
 * An article with the full text of its chapters, for reading.
 *
 * @param own true for an article of the user, which the user can delete, and false for the library
 */
public record ArticleDetailDTO(
        long id,
        boolean own,
        String languageCode,
        String level,
        String title,
        String source,
        List<AuthorDTO> authors,
        List<ChapterDTO> chapters,
        int wordCount,
        int uniqueWordCount
) {
    public record ChapterDTO(long id, String title, int wordCount, List<ContentDTO> contents) {
        static ChapterDTO of(Chapter chapter) {
            return new ChapterDTO(
                    chapter.getId(),
                    chapter.getTitle(),
                    chapter.getWordCount(),
                    chapter.getContents().stream().map(ContentDTO::of).toList());
        }
    }

    /**
     * @param tag lower case HTML tag name, such as "p" or "h1"
     */
    public record ContentDTO(long id, String tag, String content) {
        static ContentDTO of(ContentItem item) {
            return new ContentDTO(item.getId(), item.getTag().name().toLowerCase(Locale.ROOT), item.getContent());
        }
    }

    public static ArticleDetailDTO of(Article article) {
        return new ArticleDetailDTO(
                article.getId(),
                article.getOwnerId() != null,
                article.getLanguageCode(),
                article.getLevel().code(),
                article.getTitle(),
                article.getSource(),
                article.getAuthors().stream().map(a -> new AuthorDTO(a.getFirstName(), a.getLastName())).toList(),
                article.getChapters().stream().map(ChapterDTO::of).toList(),
                article.getWordCount(),
                article.getUniqueWordCount());
    }
}
