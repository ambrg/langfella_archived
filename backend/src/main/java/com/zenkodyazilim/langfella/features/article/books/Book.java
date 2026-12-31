package com.zenkodyazilim.langfella.features.article.books;

import com.zenkodyazilim.langfella.features.article.dtos.AuthorDTO;
import com.zenkodyazilim.langfella.features.article.entities.ContentTag;

import java.util.List;

/**
 * The text of a book, before it is saved as an article.
 */
public record Book(
        String title,
        String languageCode,
        String levelCode,
        String source,
        List<AuthorDTO> authors,
        List<BookChapter> chapters
) {
    public record BookChapter(String title, List<Section> sections) {
    }

    public record Section(ContentTag tag, String text) {
    }

    /**
     * Splits "Arthur Conan Doyle" into "Arthur Conan" and "Doyle".
     */
    static AuthorDTO author(String name) {
        var space = name.lastIndexOf(' ');
        return space < 0 ? new AuthorDTO("", name) : new AuthorDTO(name.substring(0, space), name.substring(space + 1));
    }
}
