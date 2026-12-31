package com.zenkodyazilim.langfella.features.learner;

import com.zenkodyazilim.langfella.common.security.CurrentUser;
import com.zenkodyazilim.langfella.features.learner.entities.Translator;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("api/learner")
@AllArgsConstructor
public class LearnerController {
    private final LearnerService learnerService;
    private final CurrentUser currentUser;

    @PostMapping("/translators/{translatorId}")
    ResponseEntity<Void> addTranslator(@PathVariable long translatorId) {
        learnerService.addTranslator(currentUser.id(), translatorId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/translators/{translatorId}")
    ResponseEntity<Void> removeTranslator(@PathVariable long translatorId) {
        learnerService.removeTranslator(currentUser.id(), translatorId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/translators")
    ResponseEntity<List<Translator>> getTranslators(){
        var translators = learnerService.getAvailableTranslators();
        return ResponseEntity.ok(translators);
    }
}
