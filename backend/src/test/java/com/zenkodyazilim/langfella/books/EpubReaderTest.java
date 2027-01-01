package com.zenkodyazilim.langfella.books;

import com.zenkodyazilim.langfella.features.article.books.Book;
import com.zenkodyazilim.langfella.features.article.books.Book.BookChapter;
import com.zenkodyazilim.langfella.features.article.books.Book.Section;
import com.zenkodyazilim.langfella.features.article.books.EpubReader;
import com.zenkodyazilim.langfella.features.article.books.UnreadableBookException;
import com.zenkodyazilim.langfella.features.article.dtos.AuthorDTO;
import com.zenkodyazilim.langfella.features.article.entities.ContentTag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

public class EpubReaderTest {
    @TempDir
    private Path folder;

    @Test
    public void testMetadata() throws IOException {
        var book = read(new TestEpub().page("one.xhtml", "<p>Text</p>").build());

        assertEquals("A Small Book", book.title());
        assertEquals("en", book.languageCode());
        assertEquals(List.of(new AuthorDTO("Jane Q.", "Writer")), book.authors());
    }

    @Test
    public void testMissingMetadata() throws IOException {
        var book = read(new TestEpub().metadata("").page("one.xhtml", "<p>Text</p>").build());

        assertEquals("file name", book.title());
        assertEquals("en", book.languageCode());
        assertEquals(List.of(), book.authors());
    }

    @Test
    public void testChaptersStartWhereTheTableOfContentsPoints() throws IOException {
        var book = read(new TestEpub()
                .page("a%20b.xhtml", """
                        <h1>A Small Book</h1>
                        <div id="c1"><h2>ONE.</h2><p>First.</p></div>
                        <h2 id="c2">Two</h2><p>Second.</p>""")
                .page("c.xhtml", "<p>Still second.</p>")
                .page("d.xhtml", "<p>Third.</p>")
                .nav("""
                        <li><a href="a%20b.xhtml#c1">One</a></li>
                        <li><a href="a%20b.xhtml#c2">Two</a></li>
                        <li><a href="./d.xhtml">Three</a></li>""")
                .build());

        assertEquals(List.of(
                new BookChapter("One", List.of(p("First."))),
                new BookChapter("Two", List.of(p("Second."), p("Still second."))),
                new BookChapter("Three", List.of(p("Third.")))), book.chapters());
    }

    @Test
    public void testEpub2TableOfContents() throws IOException {
        var book = read(new TestEpub()
                .page("a.xhtml", "<p>First.</p>")
                .page("b.xhtml", "<p>Second.</p>")
                .ncx("""
                        <navPoint><navLabel><text>One</text></navLabel><content src="a.xhtml"/></navPoint>
                        <navPoint><navLabel><text>Two</text></navLabel><content src="b.xhtml"/></navPoint>""")
                .build());

        assertEquals(List.of("One", "Two"), book.chapters().stream().map(BookChapter::title).toList());
    }

    @Test
    public void testWithoutATableOfContentsEveryFileIsAChapter() throws IOException {
        var book = read(new TestEpub()
                .page("title.xhtml", "<h1>A Small Book</h1>")
                .page("contents.xhtml", "<h2>Contents</h2><p>One</p>")
                .page("a.xhtml", "<h2>One</h2><p>First.</p>")
                .page("b.xhtml", "<p>Second.</p>")
                .build());

        assertEquals(List.of(
                new BookChapter("One", List.of(p("First."))),
                new BookChapter("Chapter 2", List.of(p("Second.")))), book.chapters());
    }

    @Test
    public void testNumberedChaptersGetTheNameOfTheirPart() throws IOException {
        var book = read(new TestEpub()
                .page("part.xhtml", "<h1>The Journey</h1>")
                .page("a.xhtml", "<h2>I.</h2><p>First.</p>")
                .page("b.xhtml", "<h2>II.</h2><p>Second.</p>")
                .page("c.xhtml", "<h2>The Return</h2><p>Third.</p>")
                .page("d.xhtml", "<h2>4</h2><p>Fourth.</p>")
                .build());

        assertEquals(List.of("The Journey – I.", "The Journey – II.", "The Return", "4"),
                book.chapters().stream().map(BookChapter::title).toList());
    }

    @Test
    public void testTextIsKeptAndCleaned() throws IOException {
        var book = read(new TestEpub().page("a.xhtml", """
                <h2>Title</h2>
                <p>A <i>slanted</i>
                   word&nbsp;and a hy&#173;phen<a epub:type="noteref" href="#n">1</a>.<br/>New line &amp; more.</p>
                <div>Text without a paragraph<ul><li>Item</li></ul>after it</div>
                <h3>Small heading</h3>
                <script>alert(1)</script><p><img src="x.png"/></p>""").build());

        assertEquals(List.of(
                p("A slanted word and a hyphen. New line & more."),
                p("Text without a paragraph"),
                p("Item"),
                p("after it"),
                new Section(ContentTag.H3, "Small heading")), book.chapters().getFirst().sections());
    }

    @Test
    public void testExternalEntitiesAreNotLoaded() throws IOException {
        var secret = Files.writeString(folder.resolve("secret.txt"), "secret content");
        var book = read(new TestEpub()
                .page("a.xhtml", "<p>Text</p>")
                .file("OPS/a.xhtml", """
                        <!DOCTYPE html [<!ENTITY x SYSTEM "%s">]><html><body><p>Text &x;</p></body></html>
                        """.formatted(secret.toUri()))
                .build());

        assertFalse(book.toString().contains("secret content"));
    }

    @Test
    public void testFilesThatCannotBeRead() throws IOException {
        assertRefused("This file is not a valid EPUB book", "not a zip file".getBytes());
        assertRefused("There is no text in this book", new TestEpub().page("a.xhtml", "<img src=\"x.png\"/>").build());
        assertRefused("This book is copy-protected (DRM) and can't be opened", new TestEpub()
                .page("a.xhtml", "<p>Text</p>")
                .file("META-INF/encryption.xml", """
                        <encryption><enc:EncryptedData xmlns:enc="http://www.w3.org/2001/04/xmlenc#">
                        <enc:EncryptionMethod Algorithm="http://www.w3.org/2001/04/xmlenc#aes256-cbc"/>
                        </enc:EncryptedData></encryption>""").build());
    }

    @Test
    public void testObfuscatedFontsAreNotDrm() throws IOException {
        read(new TestEpub()
                .page("a.xhtml", "<p>Text</p>")
                .file("META-INF/encryption.xml", """
                        <encryption><EncryptedData><EncryptionMethod Algorithm="http://www.idpf.org/2008/embedding"/>
                        </EncryptedData></encryption>""").build());
    }

    @Test
    public void testSmallFileThatUnpacksToAHugeSize() throws IOException {
        var bomb = new TestEpub().page("a.xhtml", "<p>" + " ".repeat(40 * 1024 * 1024) + "</p>").build();

        assertTrue(bomb.length < 100_000);
        assertRefused("This book is too long", bomb);
    }

    @Test
    public void testDeeplyNestedFilesAreReadQuickly() throws IOException {
        var depth = 15_000;
        var nested = new TestEpub()
                .page("a.xhtml", "<div>".repeat(depth) + "Text" + "</div>".repeat(depth))
                .ncx("<navPoint><navLabel><text>One</text></navLabel><content src=\"a.xhtml\"/>".repeat(depth)
                        + "</navPoint>".repeat(depth))
                .file("META-INF/encryption.xml", "<EncryptedData>".repeat(depth) + "</EncryptedData>".repeat(depth))
                .build();

        var book = assertTimeoutPreemptively(Duration.ofSeconds(10), () -> read(nested));
        assertEquals("One", book.chapters().getFirst().title());
    }

    @Test
    public void testNestedTablesOfContentsAreReadQuickly() throws IOException {
        var links = "<a href=\"b.xhtml#" + "x".repeat(20) + "\">Two</a>";
        var nested = new TestEpub()
                .page("a.xhtml", "<p>Text</p>")
                .nav("<li><a href=\"a.xhtml\">One</a></li>"
                        + "<nav epub:type=\"toc\"><a href=\"a.xhtml\">".repeat(90)
                        + links.repeat(40_000)
                        + "</a></nav>".repeat(90))
                .build();

        var book = assertTimeoutPreemptively(Duration.ofSeconds(5), () -> read(nested));
        assertEquals("One", book.chapters().getFirst().title());
    }

    private void assertRefused(String message, byte[] file) {
        assertEquals(message, assertThrows(UnreadableBookException.class, () -> read(file)).getMessage());
    }

    private Book read(byte[] file) throws IOException {
        return new EpubReader().read(Files.write(folder.resolve("book.epub"), file), "file name");
    }

    private static Section p(String text) {
        return new Section(ContentTag.P, text);
    }
}
