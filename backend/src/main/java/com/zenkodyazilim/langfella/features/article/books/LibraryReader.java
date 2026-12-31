package com.zenkodyazilim.langfella.features.article.books;

import com.zenkodyazilim.langfella.features.article.books.Book.BookChapter;
import com.zenkodyazilim.langfella.features.article.books.Book.Section;
import com.zenkodyazilim.langfella.features.article.entities.ContentTag;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;

/**
 * Reads the texts in resources/library: "name: value" lines, then "# Chapter title" and paragraphs
 * with an empty line between them.
 */
public class LibraryReader {
    public static Book read(String text) {
        var blocks = text.replace("\r\n", "\n").strip().split("\n{2,}");

        var properties = new HashMap<String, String>();
        for (var line : blocks[0].split("\n")) {
            var parts = line.split(": ", 2);
            properties.put(parts[0], parts[1]);
        }

        var chapters = new ArrayList<BookChapter>();
        for (int i = 1; i < blocks.length; i++) {
            if (blocks[i].startsWith("# ")) {
                chapters.add(new BookChapter(blocks[i].substring(2), new ArrayList<>()));
            } else {
                chapters.getLast().sections().add(new Section(ContentTag.P, blocks[i]));
            }
        }

        return new Book(
                properties.get("title"),
                properties.get("language"),
                properties.get("level"),
                properties.get("source"),
                List.of(Book.author(properties.get("author"))),
                chapters);
    }
}
