package com.zenkodyazilim.langfella.books;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/**
 * Builds small EPUB files for the tests. The package file is OPS/book.opf.
 */
public class TestEpub {
    private final Map<String, String> files = new LinkedHashMap<>();
    private final StringBuilder manifest = new StringBuilder();
    private final StringBuilder spine = new StringBuilder();
    private String metadata = """
            <dc:title>A Small Book</dc:title><dc:creator>Jane Q. Writer</dc:creator><dc:language>en-GB</dc:language>
            """;
    private String tocId = "";

    public TestEpub metadata(String metadata) {
        this.metadata = metadata;
        return this;
    }

    public TestEpub page(String name, String body) {
        manifest.append("<item id=\"%s\" href=\"%s\" media-type=\"application/xhtml+xml\"/>".formatted(name, name));
        spine.append("<itemref idref=\"%s\"/>".formatted(name));
        return file("OPS/" + name.replace("%20", " "), """
                <?xml version="1.0" encoding="utf-8"?>
                <html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
                <head><title/><style>p { color: red }</style></head><body>%s</body></html>""".formatted(body));
    }

    public TestEpub nav(String links) {
        manifest.append("<item id=\"nav\" href=\"nav.xhtml\" properties=\"nav\" media-type=\"application/xhtml+xml\"/>");
        return file("OPS/nav.xhtml", """
                <html xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc"><ol>%s</ol></nav></body></html>
                """.formatted(links));
    }

    public TestEpub ncx(String points) {
        manifest.append("<item id=\"ncx\" href=\"toc.ncx\" media-type=\"application/x-dtbncx+xml\"/>");
        tocId = " toc=\"ncx\"";
        return file("OPS/toc.ncx", "<ncx><navMap>%s</navMap></ncx>".formatted(points));
    }

    public TestEpub file(String path, String content) {
        files.put(path, content);
        return this;
    }

    public byte[] build() throws IOException {
        file("META-INF/container.xml", """
                <container><rootfiles><rootfile full-path="OPS/book.opf"/></rootfiles></container>""");
        file("OPS/book.opf", """
                <package xmlns:dc="http://purl.org/dc/elements/1.1/"><metadata>%s</metadata>
                <manifest>%s</manifest><spine%s>%s</spine></package>""".formatted(metadata, manifest, tocId, spine));

        var bytes = new ByteArrayOutputStream();
        try (var zip = new ZipOutputStream(bytes)) {
            for (var file : files.entrySet()) {
                zip.putNextEntry(new ZipEntry(file.getKey()));
                zip.write(file.getValue().getBytes(StandardCharsets.UTF_8));
            }
        }
        return bytes.toByteArray();
    }
}
