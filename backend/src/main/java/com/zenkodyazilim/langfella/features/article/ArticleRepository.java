package com.zenkodyazilim.langfella.features.article;

import com.zenkodyazilim.langfella.features.article.entities.Article;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;


@Repository
public interface ArticleRepository extends JpaRepository<Article, Long> {
    List<Article> findByOwnerIdIsNullOrderById();

    List<Article> findByOwnerIdOrderByIdDesc(long ownerId);

    boolean existsByOwnerIdIsNullAndTitle(String title);

    Optional<Article> findByIdAndOwnerId(long id, long ownerId);

    @Query("select a from Article a where a.id = :id and (a.ownerId is null or a.ownerId = :userId)")
    Optional<Article> findReadable(long id, long userId);
}
