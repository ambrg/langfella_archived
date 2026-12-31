package com.zenkodyazilim.langfella.features.word;

import com.zenkodyazilim.langfella.features.word.entities.Word;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WordRepository extends JpaRepository<Word, Long> {
    List<Word> findByUserIdOrderByIdDesc(long userId);

    List<Word> findByUserIdAndArticleId(long userId, long articleId);

    Optional<Word> findByIdAndUserId(long id, long userId);

    Optional<Word> findFirstByUserIdAndTextIgnoreCaseAndSourceLanguageCodeAndTargetLanguageCode(
            long userId, String text, String sourceLanguageCode, String targetLanguageCode);
}
