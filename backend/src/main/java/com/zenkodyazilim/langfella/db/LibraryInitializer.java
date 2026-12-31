package com.zenkodyazilim.langfella.db;

import com.zenkodyazilim.langfella.features.article.ArticleService;
import com.zenkodyazilim.langfella.features.article.books.LibraryReader;
import lombok.AllArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Comparator;

/**
 * Adds the texts in resources/library that are not in the database yet.
 */
@Component
@AllArgsConstructor
@Profile("!test")
public class LibraryInitializer implements ApplicationRunner {
    private final ArticleService articleService;

    @Override
    public void run(ApplicationArguments args) throws IOException {
        var files = new PathMatchingResourcePatternResolver().getResources("classpath:library/*.txt");
        Arrays.sort(files, Comparator.comparing(Resource::getFilename));
        for (var file : files) {
            articleService.addToLibrary(LibraryReader.read(file.getContentAsString(StandardCharsets.UTF_8)));
        }
    }
}
