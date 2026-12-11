package com.medicode.service;

import com.medicode.model.ExtractedClinicalData;
import com.medicode.repository.ExtractedClinicalDataRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class ClinicalExtractionService {

    private final ExtractedClinicalDataRepository extractedRepository;

    public ClinicalExtractionService(ExtractedClinicalDataRepository extractedRepository) {
        this.extractedRepository = extractedRepository;
    }

    public Optional<ExtractedClinicalData> getByReportId(String reportId) {
        return extractedRepository.findByReportId(reportId);
    }

    public ExtractedClinicalData saveExtraction(ExtractedClinicalData data) {
        data.setUpdatedAt(LocalDateTime.now());
        Optional<ExtractedClinicalData> existing = extractedRepository.findByReportId(data.getReportId());
        if (existing.isPresent()) {
            ExtractedClinicalData toUpdate = existing.get();
            toUpdate.setPrimaryDiagnoses(data.getPrimaryDiagnoses());
            toUpdate.setSecondaryDiagnoses(data.getSecondaryDiagnoses());
            toUpdate.setSymptoms(data.getSymptoms());
            toUpdate.setClinicalFindings(data.getClinicalFindings());
            toUpdate.setProceduresPerformed(data.getProceduresPerformed());
            toUpdate.setFlaggedAmbiguities(data.getFlaggedAmbiguities());
            toUpdate.setExtractedBy(data.getExtractedBy());
            toUpdate.setUpdatedAt(LocalDateTime.now());
            return extractedRepository.save(toUpdate);
        } else {
            return extractedRepository.save(data);
        }
    }

    public List<String> analyzeDocumentationGaps(String reportContent) {
        List<String> gaps = new ArrayList<>();
        if (reportContent == null || reportContent.trim().isEmpty()) {
            gaps.add("Report content is blank or empty.");
            return gaps;
        }

        String lower = reportContent.toLowerCase();

        // Check for unspecified symptoms without documented underlying cause
        if ((lower.contains("chest pain") || lower.contains("angina")) && !lower.contains("infarction") && !lower.contains("coronary") && !lower.contains("ischemic") && !lower.contains("gerd")) {
            gaps.add("Symptom 'chest pain' noted without specified underlying diagnosis or etiology.");
        }

        // Check for missing laterality on fractures or joints
        if ((lower.contains("fracture") || lower.contains("osteoarthritis") || lower.contains("tear")) &&
                !lower.contains("left") && !lower.contains("right") && !lower.contains("bilateral")) {
            gaps.add("Musculoskeletal condition documented without laterality (left, right, or bilateral).");
        }

        // Check for staging in Chronic Kidney Disease
        if (lower.contains("chronic kidney disease") || lower.contains("ckd") || lower.contains("renal failure")) {
            if (!lower.contains("stage 1") && !lower.contains("stage 2") && !lower.contains("stage 3") && !lower.contains("stage 4") && !lower.contains("stage 5") && !lower.contains("esrd")) {
                gaps.add("Chronic kidney disease documented without specific clinical stage (Stage 1-5 / ESRD).");
            }
        }

        // Check for acuity in Heart Failure
        if (lower.contains("heart failure") || lower.contains("chf")) {
            if (!lower.contains("systolic") && !lower.contains("diastolic") && !lower.contains("acute") && !lower.contains("chronic")) {
                gaps.add("Heart failure documented without acuity (acute vs chronic) or type (systolic vs diastolic).");
            }
        }

        // Check for diabetes complications
        if (lower.contains("diabetes") || lower.contains("dm2") || lower.contains("type 2 diabetes")) {
            if (!lower.contains("type 1") && !lower.contains("type 2")) {
                gaps.add("Diabetes type unspecified (Type 1 vs Type 2).");
            }
            if ((lower.contains("neuropathy") || lower.contains("nephropathy") || lower.contains("retinopathy")) && !lower.contains("due to diabetes") && !lower.contains("diabetic")) {
                gaps.add("Possible manifestation (neuropathy/nephropathy) without documented causal relationship to diabetes.");
            }
        }

        return gaps;
    }
}
