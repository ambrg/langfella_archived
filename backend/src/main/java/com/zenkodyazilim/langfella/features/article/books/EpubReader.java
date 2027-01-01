package com.zenkodyazilim.langfella.features.article.books;

import com.zenkodyazilim.langfella.features.article.books.Book.BookChapter;
import com.zenkodyazilim.langfella.features.article.books.Book.Section;
import com.zenkodyazilim.langfella.features.article.entities.ContentTag;
import com.zenkodyazilim.langfella.features.article.entities.Level;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.nodes.Node;
import org.jsoup.nodes.TextNode;
import org.jsoup.parser.Parser;
import org.jsoup.select.NodeFilter;
import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.io.EOFException;
import java.io.IOException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.zip.ZipException;
import java.util.zip.ZipFile;

/**
 * Takes the text out of an EPUB 2 or 3 book. Images and styles are left out.
 * <p>
 * An EPUB is a ZIP file. META-INF/container.xml points to the package file, which lists the metadata, the files and
 * their reading order (the spine). Chapters start where the table of contents points to.
 */
@Component
public class EpubReader {
    /**
     * Only the text of the book is unpacked, never the images. This stops small files that unpack to a huge size.
     */
    private static final int MAX_UNPACKED_BYTES = 30 * 1024 * 1024;

    /**
     * For the files that describe the book. They are searched several times, so they have to be small and flat.
     */
    private static final int MAX_DESCRIPTION_BYTES = 2 * 1024 * 1024;
    private static final int MAX_DEPTH = 200;

    private static final int MAX_PATH_LENGTH = 1000;

    private static final int MAX_TITLE_LENGTH = 255;
    private static final int MAX_AUTHORS = 20;

    private static final Set<String> SKIPPED = Set.of("head", "script", "style", "nav", "svg", "math");
    private static final Set<String> SKIPPED_TYPES = Set.of("noteref", "pagebreak");
    private static final Set<String> BLOCKS = Set.of(
            "address", "article", "aside", "blockquote", "body", "dd", "div", "dl", "dt", "figcaption", "figure",
            "footer", "h1", "h2", "h3", "h4", "h5", "h6", "header", "hr", "li", "main", "ol", "p", "pre", "section",
            "table", "tr", "ul");

    /**
     * Font obfuscation. Any other encryption means that the text itself is protected.
     */
    private static final Set<String> FONT_ENCRYPTION = Set.of(
            "http://www.idpf.org/2008/embedding", "http://ns.adobe.com/pdf/enc#RC");

    public Book read(Path file, String fallbackTitle) throws IOException {
        try (var zip = new ZipFile(file.toFile())) {
            return new Reading(zip).read(fallbackTitle);
        } catch (ZipException | EOFException | IllegalArgumentException e) {
            throw damaged();
        }
    }

    private static UnreadableBookException damaged() {
        return new UnreadableBookException("This file is not a valid EPUB book");
    }

    private static class Reading {
        private final ZipFile zip;
        private int remainingBytes = MAX_UNPACKED_BYTES;

        Reading(ZipFile zip) {
            this.zip = zip;
        }

        Book read(String fallbackTitle) throws IOException {
            refuseProtectedBook();

            var packagePath = all(required("META-INF/container.xml"), "rootfile").stream()
                    .map(e -> e.attr("full-path"))
                    .findFirst()
                    .orElseThrow(EpubReader::damaged);
            var packageFile = required(packagePath);

            var items = new HashMap<String, Element>();
            all(packageFile, "item").forEach(item -> items.put(item.attr("id"), item));

            // A set, because a file that is listed many times would multiply the size of the book
            var paths = new LinkedHashSet<String>();
            for (var reference : all(packageFile, "itemref")) {
                var item = items.get(reference.attr("idref"));
                if (item != null && !reference.attr("linear").equals("no")) {
                    paths.add(resolve(packagePath, item.attr("href")));
                }
            }

            var pages = new ArrayList<Page>();
            for (var path : paths) {
                var document = parse(path, remainingBytes);
                if (document != null) {
                    pages.add(new Page(path, document));
                }
            }

            var chapters = split(pages, tableOfContents(packagePath, packageFile, items));
            if (chapters.size() < 2 && pages.size() > 1) {
                // The table of contents is missing or useless
                chapters = split(pages, Map.of());
            }
            if (chapters.isEmpty()) {
                throw new UnreadableBookException("There is no text in this book");
            }

            return new Book(
                    limit(first(packageFile, "title", fallbackTitle)),
                    languageCode(first(packageFile, "language", "en")),
                    Level.Unabdridged.code(),
                    null,
                    all(packageFile, "creator").stream()
                            .map(EpubReader::title)
                            .filter(name -> !name.isEmpty())
                            .limit(MAX_AUTHORS)
                            .map(Book::author)
                            .toList(),
                    chapters);
        }

        private void refuseProtectedBook() throws IOException {
            var encryption = optional("META-INF/encryption.xml");
            if (encryption != null && all(encryption, "encryptionmethod").stream()
                    .filter(method -> hasName(method.parent(), "encrypteddata"))
                    .anyMatch(method -> !FONT_ENCRYPTION.contains(method.attr("Algorithm")))) {
                throw new UnreadableBookException("This book is copy-protected (DRM) and can't be opened");
            }
        }

        /**
         * Chapter titles by the place where they start: "path" or "path#id".
         */
        private Map<String, String> tableOfContents(String packagePath, Document packageFile, Map<String, Element> items)
                throws IOException {
            var titles = new HashMap<String, String>();

            // EPUB 3. A book has exactly one navigation file with one table of contents.
            var navigation = items.values().stream()
                    .filter(item -> List.of(item.attr("properties").split("\\s+")).contains("nav"))
                    .findFirst();
            if (navigation.isPresent()) {
                var path = resolve(packagePath, navigation.get().attr("href"));
                var document = optional(path);
                if (document != null) {
                    all(document, "nav").stream()
                            .filter(nav -> nav.attr("epub:type").equals("toc"))
                            .findFirst()
                            .ifPresent(nav -> all(nav, "a").forEach(a ->
                                    titles.computeIfAbsent(resolve(path, a.attr("href")), key -> title(a))));
                }
            }
            if (!titles.isEmpty()) {
                return titles;
            }

            // EPUB 2
            var ncx = all(packageFile, "spine").stream()
                    .map(spine -> items.get(spine.attr("toc")))
                    .filter(Objects::nonNull)
                    .findFirst();
            if (ncx.isPresent()) {
                var path = resolve(packagePath, ncx.get().attr("href"));
                var document = optional(path);
                if (document != null) {
                    for (var point : all(document, "navpoint")) {
                        // Only the direct children, because entries can contain other entries
                        var label = child(point, "navlabel");
                        var target = child(point, "content");
                        if (label != null && target != null) {
                            titles.computeIfAbsent(resolve(path, target.attr("src")), key -> title(label));
                        }
                    }
                }
            }
            return titles;
        }

        private Document required(String path) throws IOException {
            var document = optional(path);
            if (document == null) {
                throw damaged();
            }
            return document;
        }

        private Document optional(String path) throws IOException {
            return parse(path, Math.min(remainingBytes, MAX_DESCRIPTION_BYTES));
        }

        private Document parse(String path, int maxBytes) throws IOException {
            // Every link in a file is joined with the path of the file
            var entry = path.length() > MAX_PATH_LENGTH ? null : zip.getEntry(path);
            if (entry == null || entry.isDirectory()) {
                return null;
            }
            try (var stream = zip.getInputStream(entry)) {
                var bytes = stream.readNBytes(maxBytes + 1);
                if (bytes.length > maxBytes) {
                    throw new UnreadableBookException("This book is too long");
                }
                remainingBytes -= bytes.length;
                // jsoup doesn't load external entities, so a book can't make the server read other files
                return Jsoup.parse(new ByteArrayInputStream(bytes), null, "", Parser.xmlParser().setMaxDepth(MAX_DEPTH));
            }
        }
    }

    private record Page(String path, Document document) {
    }

    private static List<BookChapter> split(List<Page> pages, Map<String, String> titles) {
        var chapters = new Chapters();
        for (var page : pages) {
            if (titles.isEmpty()) {
                chapters.start(null);
            } else if (titles.containsKey(page.path())) {
                chapters.start(titles.get(page.path()));
            }
            page.document().filter(new TextCollector(page.path(), titles, chapters));
            chapters.endSection();
        }
        return chapters.finish();
    }

    /**
     * Walks through a page. Every block element, such as a paragraph or a list item, becomes one section.
     */
    private record TextCollector(String path, Map<String, String> titles, Chapters chapters) implements NodeFilter {
        @Override
        public FilterResult head(Node node, int depth) {
            if (node instanceof TextNode text) {
                chapters.text.append(text.getWholeText());
            } else if (node instanceof Element element) {
                var name = element.normalName();
                if (SKIPPED.contains(name) || element.hasAttr("hidden")
                        || SKIPPED_TYPES.contains(element.attr("epub:type"))) {
                    return FilterResult.SKIP_ENTIRELY;
                }
                if (BLOCKS.contains(name)) {
                    chapters.endSection();
                } else if (name.equals("br") || name.equals("td") || name.equals("th")) {
                    chapters.text.append(' ');
                }
                var title = element.id().isEmpty() ? null : titles.get(path + "#" + element.id());
                if (title != null) {
                    chapters.start(title);
                }
                if (isHeading(name)) {
                    chapters.tag = ContentTag.valueOf(name.toUpperCase(Locale.ROOT));
                }
            }
            return FilterResult.CONTINUE;
        }

        @Override
        public FilterResult tail(Node node, int depth) {
            if (node instanceof Element element && BLOCKS.contains(element.normalName())) {
                chapters.endSection();
                if (isHeading(element.normalName())) {
                    chapters.tag = ContentTag.P;
                }
            }
            return FilterResult.CONTINUE;
        }

        private static boolean isHeading(String name) {
            return name.length() == 2 && name.charAt(0) == 'h' && Character.isDigit(name.charAt(1));
        }
    }

    private static class Chapters {
        private final List<BookChapter> chapters = new ArrayList<>();
        private final StringBuilder text = new StringBuilder();
        private ContentTag tag = ContentTag.P;

        void start(String title) {
            endSection();
            chapters.add(new BookChapter(title, new ArrayList<>()));
        }

        void endSection() {
            var section = clean(text.toString());
            text.setLength(0);
            if (section.isEmpty()) {
                return;
            }
            if (chapters.isEmpty()) {
                start(null);
            }
            chapters.getLast().sections().add(new Section(tag, section));
        }

        List<BookChapter> finish() {
            var result = new ArrayList<BookChapter>();
            String part = null;
            for (var chapter : chapters) {
                var sections = chapter.sections();
                var heading = !sections.isEmpty() && sections.getFirst().tag() != ContentTag.P
                        ? sections.getFirst().text() : null;
                var title = chapter.title() == null || chapter.title().isEmpty() ? heading : chapter.title();

                // The title is shown above the text, so don't repeat it
                if (heading != null && letters(heading).equals(letters(title))) {
                    sections = sections.subList(1, sections.size());
                }
                // Title pages, part headings and printed tables of contents are not worth a chapter
                if (title != null && letters(title).matches("(tableof)?contents")) {
                    continue;
                }
                if (sections.stream().noneMatch(s -> s.tag() == ContentTag.P)) {
                    part = title == null ? null : limit(title);
                    continue;
                }
                // "II." says nothing without the name of the part it belongs to
                if (title != null && letters(title).matches("[ivxlc]+|\\p{N}+")) {
                    title = part == null ? title : part + " – " + title;
                } else {
                    part = null;
                }
                result.add(new BookChapter(limit(title == null ? "Chapter " + (result.size() + 1) : title), sections));
            }
            return result;
        }

        private static String letters(String text) {
            return text.toLowerCase(Locale.ROOT).replaceAll("[^\\p{L}\\p{N}]", "");
        }
    }

    /**
     * Elements by their name without a prefix, because some books write "opf:item" instead of "item".
     */
    private static List<Element> all(Element parent, String name) {
        return parent.getAllElements().stream()
                .filter(e -> hasName(e, name))
                .toList();
    }

    private static Element child(Element parent, String name) {
        return parent.children().stream().filter(e -> hasName(e, name)).findFirst().orElse(null);
    }

    private static boolean hasName(Element element, String name) {
        return element != null && (element.normalName().equals(name) || element.normalName().endsWith(":" + name));
    }

    /**
     * The start of the text in an element. Stops early, because elements inside each other would be read many times.
     */
    private static String title(Element element) {
        var text = new StringBuilder();
        element.filter(new NodeFilter() {
            private int nodes;

            @Override
            public FilterResult head(Node node, int depth) {
                if (node instanceof TextNode part) {
                    var whole = part.getWholeText();
                    text.append(whole, 0, Math.min(whole.length(), 4 * MAX_TITLE_LENGTH));
                } else if (node.nameIs("br") || BLOCKS.contains(node.normalName())) {
                    text.append(' ');
                }
                return ++nodes > MAX_TITLE_LENGTH || text.length() > 4 * MAX_TITLE_LENGTH
                        ? FilterResult.STOP : FilterResult.CONTINUE;
            }
        });
        return limit(clean(text.toString()));
    }

    private static String first(Document document, String name, String fallback) {
        return all(document, name).stream()
                .map(EpubReader::title)
                .filter(text -> !text.isEmpty())
                .findFirst()
                .orElse(fallback);
    }

    /**
     * "en-US" to "en"
     */
    private static String languageCode(String language) {
        return language.split("[-_]")[0].toLowerCase(Locale.ROOT);
    }

    /**
     * Turns a link in the file at the base path into a path from the root of the ZIP file. Keeps the "#id" part.
     */
    static String resolve(String base, String link) {
        var decoded = URLDecoder.decode(link.replace("+", "%2B"), StandardCharsets.UTF_8);
        if (decoded.startsWith("#")) {
            return base + decoded;
        }
        var parts = new ArrayDeque<String>();
        for (var part : (base.substring(0, base.lastIndexOf('/') + 1) + decoded).split("/")) {
            if (part.equals("..")) {
                parts.pollLast();
            } else if (!part.isEmpty() && !part.equals(".")) {
                parts.addLast(part);
            }
        }
        return String.join("/", parts);
    }

    /**
     * Removes line breaks, repeated spaces and invisible hyphens.
     */
    private static String clean(String text) {
        return text.replace("\u00AD", "").replaceAll("[\\s\\u00A0]+", " ").strip();
    }

    private static String limit(String text) {
        return text.length() <= MAX_TITLE_LENGTH ? text : text.substring(0, MAX_TITLE_LENGTH);
    }
}
