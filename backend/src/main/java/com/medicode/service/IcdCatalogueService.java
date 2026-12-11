package com.medicode.service;

import com.medicode.model.IcdCode;
import com.medicode.repository.IcdCodeRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class IcdCatalogueService {

    private final IcdCodeRepository icdCodeRepository;

    public IcdCatalogueService(IcdCodeRepository icdCodeRepository) {
        this.icdCodeRepository = icdCodeRepository;
    }

    @PostConstruct
    public void initStandardCatalogueIfEmpty() {
        if (icdCodeRepository.count() == 0) {
            List<IcdCode> referenceCodes = new ArrayList<>();

            // Circulatory / Cardiovascular
            referenceCodes.add(new IcdCode("I10", "Essential (primary) hypertension", "ICD-10-WHO", "Circulatory", true));
            referenceCodes.add(new IcdCode("I20.0", "Unstable angina", "ICD-10-WHO", "Circulatory", true));
            referenceCodes.add(new IcdCode("I21.0", "Acute transmural myocardial infarction of anterior wall", "ICD-10-WHO", "Circulatory", true));
            referenceCodes.add(new IcdCode("I21.9", "Acute myocardial infarction, unspecified", "ICD-10-WHO", "Circulatory", true));
            referenceCodes.add(new IcdCode("I25.1", "Atherosclerotic heart disease", "ICD-10-WHO", "Circulatory", true));
            referenceCodes.add(new IcdCode("I50.9", "Heart failure, unspecified", "ICD-10-WHO", "Circulatory", true));
            referenceCodes.add(new IcdCode("I63.9", "Cerebral infarction, unspecified (Ischemic stroke)", "ICD-10-WHO", "Circulatory", true));

            // Endocrine, Nutritional & Metabolic
            referenceCodes.add(new IcdCode("E10.9", "Type 1 diabetes mellitus without complications", "ICD-10-WHO", "Endocrine", true));
            referenceCodes.add(new IcdCode("E11.2", "Type 2 diabetes mellitus with renal complications", "ICD-10-WHO", "Endocrine", true));
            referenceCodes.add(new IcdCode("E11.9", "Type 2 diabetes mellitus without complications", "ICD-10-WHO", "Endocrine", true));
            referenceCodes.add(new IcdCode("E03.9", "Hypothyroidism, unspecified", "ICD-10-WHO", "Endocrine", true));
            referenceCodes.add(new IcdCode("E66.0", "Obesity due to excess calories", "ICD-10-WHO", "Endocrine", true));
            referenceCodes.add(new IcdCode("E87.6", "Hypokalemia", "ICD-10-WHO", "Endocrine", true));

            // Respiratory System
            referenceCodes.add(new IcdCode("J18.9", "Pneumonia, unspecified organism", "ICD-10-WHO", "Respiratory", true));
            referenceCodes.add(new IcdCode("J44.0", "Chronic obstructive pulmonary disease with acute lower respiratory infection", "ICD-10-WHO", "Respiratory", true));
            referenceCodes.add(new IcdCode("J44.1", "Chronic obstructive pulmonary disease with acute exacerbation", "ICD-10-WHO", "Respiratory", true));
            referenceCodes.add(new IcdCode("J44.9", "Chronic obstructive pulmonary disease, unspecified", "ICD-10-WHO", "Respiratory", true));
            referenceCodes.add(new IcdCode("J45.9", "Asthma, unspecified", "ICD-10-WHO", "Respiratory", true));
            referenceCodes.add(new IcdCode("J06.9", "Acute upper respiratory infection, unspecified", "ICD-10-WHO", "Respiratory", true));
            referenceCodes.add(new IcdCode("J96.0", "Acute respiratory failure", "ICD-10-WHO", "Respiratory", true));

            // Digestive System
            referenceCodes.add(new IcdCode("K21.9", "Gastro-esophageal reflux disease without esophagitis", "ICD-10-WHO", "Digestive", true));
            referenceCodes.add(new IcdCode("K25.9", "Gastric ulcer, unspecified as acute or chronic, without hemorrhage or perforation", "ICD-10-WHO", "Digestive", true));
            referenceCodes.add(new IcdCode("K35.8", "Other and unspecified acute appendicitis", "ICD-10-WHO", "Digestive", true));
            referenceCodes.add(new IcdCode("K80.2", "Calculus of gallbladder without cholecystitis", "ICD-10-WHO", "Digestive", true));
            referenceCodes.add(new IcdCode("K92.2", "Gastrointestinal hemorrhage, unspecified", "ICD-10-WHO", "Digestive", true));

            // Genitourinary System
            referenceCodes.add(new IcdCode("N17.9", "Acute kidney failure, unspecified", "ICD-10-WHO", "Genitourinary", true));
            referenceCodes.add(new IcdCode("N18.3", "Chronic kidney disease, stage 3", "ICD-10-WHO", "Genitourinary", true));
            referenceCodes.add(new IcdCode("N18.9", "Chronic kidney disease, unspecified", "ICD-10-WHO", "Genitourinary", true));
            referenceCodes.add(new IcdCode("N39.0", "Urinary tract infection, site not specified", "ICD-10-WHO", "Genitourinary", true));

            // Infectious and Parasitic
            referenceCodes.add(new IcdCode("A41.9", "Sepsis, unspecified organism", "ICD-10-WHO", "Infectious", true));
            referenceCodes.add(new IcdCode("A09", "Infectious gastroenteritis and colitis, unspecified", "ICD-10-WHO", "Infectious", true));
            referenceCodes.add(new IcdCode("B34.9", "Viral infection, unspecified", "ICD-10-WHO", "Infectious", true));

            // Musculoskeletal
            referenceCodes.add(new IcdCode("M54.5", "Low back pain", "ICD-10-WHO", "Musculoskeletal", true));
            referenceCodes.add(new IcdCode("M17.9", "Osteoarthritis of knee, unspecified", "ICD-10-WHO", "Musculoskeletal", true));
            referenceCodes.add(new IcdCode("S72.0", "Fracture of neck of femur (Hip fracture)", "ICD-10-WHO", "Injury", true));

            // Symptoms & Signs (often requiring specificity)
            referenceCodes.add(new IcdCode("R05", "Cough", "ICD-10-WHO", "Symptoms/Signs", false));
            referenceCodes.add(new IcdCode("R06.0", "Dyspnea (Shortness of breath)", "ICD-10-WHO", "Symptoms/Signs", true));
            referenceCodes.add(new IcdCode("R07.9", "Chest pain, unspecified", "ICD-10-WHO", "Symptoms/Signs", true));
            referenceCodes.add(new IcdCode("R50.9", "Fever, unspecified", "ICD-10-WHO", "Symptoms/Signs", true));
            referenceCodes.add(new IcdCode("R53", "Malaise and fatigue", "ICD-10-WHO", "Symptoms/Signs", false));

            icdCodeRepository.saveAll(referenceCodes);
        }
    }

    public List<IcdCode> searchCodes(String query) {
        if (query == null || query.trim().isEmpty()) {
            return icdCodeRepository.findAll();
        }
        String clean = query.trim();
        return icdCodeRepository.findByCodeContainingIgnoreCaseOrDescriptionContainingIgnoreCase(clean, clean);
    }

    public Optional<IcdCode> findByCode(String code) {
        if (code == null) return Optional.empty();
        return icdCodeRepository.findById(code.trim().toUpperCase());
    }

    public IcdCode saveOrUpdateCode(IcdCode code) {
        if (code == null || code.getCode() == null) return null;
        code.setCode(code.getCode().trim().toUpperCase());
        if (code.getVersion() == null || code.getVersion().isEmpty()) {
            code.setVersion("ICD-10-CM");
        }
        return icdCodeRepository.save(code);
    }

    public boolean isValidCodeFormat(String code) {
        if (code == null) return false;
        // Standard ICD-10 format: Letter followed by 2 digits, optional dot and 1-4 characters
        return code.trim().toUpperCase().matches("^[A-Z][0-9]{2}(\\.[0-9A-Z]{1,4})?$");
    }
}
