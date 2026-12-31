package com.zenkodyazilim.langfella.features.article.books;

import com.zenkodyazilim.langfella.common.exceptions.EntityDomainException;

public class UnreadableBookException extends EntityDomainException {
    public UnreadableBookException(String message) {
        super(message);
    }
}
