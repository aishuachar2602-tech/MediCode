package com.medicode.controller;

import com.medicode.model.Encounter;
import com.medicode.model.Patient;
import com.medicode.repository.EncounterRepository;
import com.medicode.repository.PatientRepository;
import com.medicode.service.AuditService;
import com.medicode.service.IdGeneratorService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class PatientEncounterController {

    private final PatientRepository patientRepository;
    private final EncounterRepository encounterRepository;
    private final IdGeneratorService idGeneratorService;
    private final AuditService auditService;
    private final com.medicode.repository.UserRepository userRepository;

    public PatientEncounterController(PatientRepository patientRepository,
                                     EncounterRepository encounterRepository,
                                     IdGeneratorService idGeneratorService,
                                     AuditService auditService,
                                     com.medicode.repository.UserRepository userRepository) {
        this.patientRepository = patientRepository;
        this.encounterRepository = encounterRepository;
        this.idGeneratorService = idGeneratorService;
        this.auditService = auditService;
        this.userRepository = userRepository;
    }

    @GetMapping("/patients")
    public ResponseEntity<?> getPatients(@RequestParam(required = false) String search) {
        if (search != null && !search.trim().isEmpty()) {
            return ResponseEntity.ok(patientRepository.findByFullNameContainingIgnoreCase(search.trim()));
        }
        return ResponseEntity.ok(patientRepository.findAll());
    }

    @PostMapping("/patients")
    public ResponseEntity<?> createPatient(@RequestBody Patient patient, @RequestParam(required = false) String performedBy) {
        try {
            // Check if MRN is provided and already exists in database
            if (patient.getMrn() != null && !patient.getMrn().trim().isEmpty()) {
                java.util.Optional<Patient> existing = patientRepository.findByMrn(patient.getMrn().trim());
                if (existing.isPresent()) {
                    Patient found = existing.get();
                    if (patient.getFullName() != null && !patient.getFullName().trim().isEmpty()) {
                        found.setFullName(patient.getFullName().trim());
                    }
                    if (patient.getDateOfBirth() != null && !patient.getDateOfBirth().trim().isEmpty()) {
                        found.setDateOfBirth(patient.getDateOfBirth().trim());
                    }
                    if (patient.getGender() != null && !patient.getGender().trim().isEmpty()) {
                        found.setGender(patient.getGender().trim());
                    }
                    Patient updated = patientRepository.save(found);
                    return ResponseEntity.ok(updated);
                }
            }

            if (patient.getId() == null || patient.getId().isEmpty()) {
                patient.setId(idGeneratorService.generatePatientId());
            }
            if (patient.getMrn() == null || patient.getMrn().trim().isEmpty()) {
                patient.setMrn("MRN-" + (10000 + (int)(Math.random() * 90000)));
            }
            patient.setCreatedAt(LocalDateTime.now());
            Patient saved = patientRepository.save(patient);

            auditService.logEvent("PATIENT", saved.getId(), "PATIENT_CREATED", performedBy != null ? performedBy : "USER", "STAFF_OR_DOCTOR",
                    "Patient record created: " + saved.getFullName() + " (MRN: " + saved.getMrn() + ")");

            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Failed to process patient record: " + e.getMessage()));
        }
    }

    @GetMapping("/encounters")
    public ResponseEntity<?> getEncounters(@RequestParam(required = false) String patientId) {
        if (patientId != null && !patientId.isEmpty()) {
            return ResponseEntity.ok(encounterRepository.findByPatientId(patientId));
        }
        return ResponseEntity.ok(encounterRepository.findAll());
    }

    @PostMapping("/encounters")
    public ResponseEntity<?> createEncounter(@RequestBody Encounter encounter, @RequestParam(required = false) String performedBy) {
        try {
            if (encounter.getId() == null || encounter.getId().isEmpty()) {
                encounter.setId(idGeneratorService.generateEncounterId());
            }
            if (encounter.getAdmissionDate() == null) {
                encounter.setAdmissionDate(LocalDateTime.now());
            }
            if ((encounter.getFacility() == null || encounter.getFacility().trim().isEmpty()) && performedBy != null) {
                userRepository.findById(performedBy).ifPresent(u -> {
                    if (u.getOrganization() != null && !u.getOrganization().trim().isEmpty()) {
                        encounter.setFacility(u.getOrganization().trim());
                    }
                });
            }
            if (encounter.getFacility() == null || encounter.getFacility().trim().isEmpty()) {
                encounter.setFacility("Hospital Facility");
            }
            encounter.setCreatedAt(LocalDateTime.now());
            Encounter saved = encounterRepository.save(encounter);

            auditService.logEvent("ENCOUNTER", saved.getId(), "ENCOUNTER_CREATED", performedBy != null ? performedBy : "USER", "STAFF_OR_DOCTOR",
                    "Encounter " + saved.getId() + " created for patient " + saved.getPatientId() + " (" + saved.getEncounterType() + ")");

            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Failed to create encounter record: " + e.getMessage()));
        }
    }
}
