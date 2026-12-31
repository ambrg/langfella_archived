package com.zenkodyazilim.langfella.features.learner.api;

import com.zenkodyazilim.langfella.features.learner.LearnerService;
import com.zenkodyazilim.langfella.features.learner.dtos.LearnerCreateDTO;
import com.zenkodyazilim.langfella.features.learner.repositories.LearnerRepository;
import jakarta.transaction.Transactional;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@AllArgsConstructor
public class LearnerServiceApi {
    private final LearnerRepository learnerRepository;
    private final LearnerService learnerService;

    public List<Translator> getLearnerTranslators(long userId) {
        var learner = learnerRepository.findByUserId(userId).orElseThrow();
        return learner.getTranslators().stream().map(t -> new Translator(t.getName())).toList();
    }

    @Transactional
    public void createNewLearner(LearnerCreateDTO dto){
        learnerService.createNewLearner(dto);
    }
}
