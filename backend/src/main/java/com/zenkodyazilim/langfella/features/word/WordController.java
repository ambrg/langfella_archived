package com.zenkodyazilim.langfella.features.word;

import com.zenkodyazilim.langfella.common.security.CurrentUser;
import com.zenkodyazilim.langfella.features.word.dtos.CreateWordDTO;
import com.zenkodyazilim.langfella.features.word.dtos.ReviewDTO;
import com.zenkodyazilim.langfella.features.word.dtos.UpdateWordDTO;
import com.zenkodyazilim.langfella.features.word.dtos.WordDTO;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/words")
public class WordController {
    private final WordService wordService;
    private final CurrentUser currentUser;

    public WordController(WordService wordService, CurrentUser currentUser) {
        this.wordService = wordService;
        this.currentUser = currentUser;
    }

    @GetMapping
    public ResponseEntity<List<WordDTO>> getWords() {
        return ResponseEntity.ok(wordService.getWords(currentUser.id()));
    }

    @GetMapping("{id}")
    public ResponseEntity<WordDTO> getWordById(@PathVariable("id") long id) {
        return ResponseEntity.ok(wordService.getWordById(currentUser.id(), id));
    }

    @PostMapping
    public ResponseEntity<WordDTO> createWord(@Valid @RequestBody CreateWordDTO createWordDTO) {
        var word = wordService.createWord(currentUser.id(), createWordDTO);
        return new ResponseEntity<>(word, HttpStatus.CREATED);
    }

    @PutMapping("{id}")
    public ResponseEntity<WordDTO> updateWord(@PathVariable("id") long id,
                                           @Valid @RequestBody UpdateWordDTO updateWordDTO) {
        var updatedWord = wordService.updateWord(currentUser.id(), id, updateWordDTO);
        return ResponseEntity.ok(updatedWord);
    }

    @PostMapping("{id}/reviews")
    public ResponseEntity<WordDTO> reviewWord(@PathVariable("id") long id, @Valid @RequestBody ReviewDTO review) {
        return ResponseEntity.ok(wordService.reviewWord(currentUser.id(), id, review.known()));
    }

    @DeleteMapping("{id}")
    public ResponseEntity<Void> deleteWord(@PathVariable("id") long id) {
        wordService.deleteWord(currentUser.id(), id);
        return ResponseEntity.noContent().build();
    }
}