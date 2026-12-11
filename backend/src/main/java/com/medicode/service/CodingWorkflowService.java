package com.medicode.service;

import com.medicode.dto.ValidationResult;
import com.medicode.model.*;
import com.medicode.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class CodingWorkflowService {

    private final CodingRecordRepository codingRecordRepository;
    private final CodeAssignmentRepository codeAssignmentRepository;
    private final ClinicalReportRepository reportRepository;
    private final ClarificationQueryRepository queryRepository;
    private final CodingReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final IcdCatalogueService icdCatalogueService;
    private final IdGeneratorService idGeneratorService;
    private final AuditService auditService;

    public CodingWorkflowService(CodingRecordRepository codingRecordRepository,
                                 CodeAssignmentRepository codeAssignmentRepository,
                                 ClinicalReportRepository reportRepository,
                                 ClarificationQueryRepository queryRepository,
                                 CodingReviewRepository reviewRepository,
                                 UserRepository userRepository,
                                 IcdCatalogueService icdCatalogueService,
                                 IdGeneratorService idGeneratorService,
                                 AuditService auditService) {
        this.codingRecordRepository = codingRecordRepository;
        this.codeAssignmentRepository = codeAssignmentRepository;
        this.reportRepository = reportRepository;
        this.queryRepository = queryRepository;
        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
        this.icdCatalogueService = icdCatalogueService;
        this.idGeneratorService = idGeneratorService;
        this.auditService = auditService;
    }

    @Transactional
    public CodingRecord getOrCreateCodingRecord(String reportId, String coderId) {
        return codingRecordRepository.findByReportId(reportId).orElseGet(() -> {
            String recordId = idGeneratorService.generateCodingRecordId();
            CodingRecord record = new CodingRecord(recordId, reportId, coderId);
            CodingRecord saved = codingRecordRepository.save(record);
            auditService.logEvent("CODE_ASSIGNMENT", saved.getId(), "CODING_RECORD_INITIALIZED", coderId, "CODER",
                    "Coding record " + saved.getId() + " initialized for report " + reportId);
            return saved;
        });
    }

    public List<CodeAssignment> getCodeAssignments(String codingRecordId) {
        return codeAssignmentRepository.findByCodingRecordIdOrderBySequenceOrderAsc(codingRecordId);
    }

    @Transactional
    public CodeAssignment addOrUpdateCodeAssignment(String codingRecordId, CodeAssignment assignment, String coderId) {
        // Validate ICD format
        if (!icdCatalogueService.isValidCodeFormat(assignment.getCode())) {
            throw new IllegalArgumentException("Invalid ICD-10 code format: " + assignment.getCode());
        }

        // Validate Clinical Relevance with the Report
        CodingRecord record = codingRecordRepository.findById(codingRecordId).orElse(null);
        if (record != null) {
            ClinicalReport report = reportRepository.findById(record.getReportId()).orElse(null);
            if (report != null) {
                if (!isCodeRelatedToReport(assignment.getCode(), assignment.getDescription(), report, assignment.getClinicalEvidenceExcerpt())) {
                    throw new IllegalArgumentException(
                        "Cannot assign ICD code " + assignment.getCode() + " (" + assignment.getDescription() + 
                        "): This code is not clinically related to or supported by this report's findings (" + report.getTitle() + 
                        "). You cannot assign diagnosis codes unrelated to the clinical documentation."
                    );
                }
            }
        }

        // Determine if supported by clinical documentation
        boolean hasEvidence = assignment.getClinicalEvidenceExcerpt() != null &&
                !assignment.getClinicalEvidenceExcerpt().trim().isEmpty();
        assignment.setSupported(hasEvidence);
        assignment.setCodingRecordId(codingRecordId);

        CodeAssignment saved = codeAssignmentRepository.save(assignment);
        auditService.logEvent("CODE_ASSIGNMENT", codingRecordId, "CODE_ASSIGNED", coderId, "CODER",
                "Assigned code " + saved.getCode() + " (" + saved.getCodeType() + ") with documentation support: " + saved.isSupported());
        return saved;
    }

    public static boolean isCodeRelatedToReport(String code, String description, ClinicalReport report, String clinicalExcerpt) {
        if (report == null) return true;
        
        String title = report.getTitle() != null ? report.getTitle().toLowerCase() : "";
        String content = report.getContent() != null ? report.getContent().toLowerCase() : "";
        String excerpt = clinicalExcerpt != null ? clinicalExcerpt.toLowerCase() : "";
        String fullReport = title + " " + content + " " + excerpt;

        if (code != null) {
            String codeClean = code.toLowerCase().replace(".", "");
            if (codeClean.length() >= 3 && fullReport.contains(codeClean)) {
                return true;
            }
        }

        if (description != null) {
            String descClean = description.toLowerCase().replaceAll("[^a-z0-9 ]", " ");
            String[] words = descClean.split("\\s+");
            java.util.Set<String> stopWords = java.util.Set.of(
                "unspecified", "specified", "without", "with", "other", "initial", "encounter", "subsequent",
                "sequela", "closed", "open", "type", "stage", "site", "chronic", "acute", "primary", "secondary",
                "and", "the", "for", "due", "organism", "part", "side", "cause", "unilateral", "bilateral"
            );

            for (String w : words) {
                if (w.length() >= 4 && !stopWords.contains(w)) {
                    if (fullReport.contains(w)) return true;
                    if (w.startsWith("hyperten") && (fullReport.contains("hypertens") || fullReport.contains("bp") || fullReport.contains("blood pressure") || fullReport.contains("htn"))) return true;
                    if (w.startsWith("infarct") && (fullReport.contains("infarct") || fullReport.contains("heart attack") || fullReport.contains("mi") || fullReport.contains("stemi") || fullReport.contains("troponin") || fullReport.contains("cardiac"))) return true;
                    if (w.startsWith("coronary") && (fullReport.contains("coronary") || fullReport.contains("cad") || fullReport.contains("angina") || fullReport.contains("chest pain"))) return true;
                    if (w.startsWith("fractur") && (fullReport.contains("fractur") || fullReport.contains("broken") || fullReport.contains("bone"))) return true;
                    if (w.startsWith("pneumon") && (fullReport.contains("pneumon") || fullReport.contains("infiltrate") || fullReport.contains("consolidation") || fullReport.contains("pna") || fullReport.contains("lung"))) return true;
                    if (w.startsWith("diabet") && (fullReport.contains("diabet") || fullReport.contains("glucose") || fullReport.contains("a1c") || fullReport.contains("dm"))) return true;
                    if (w.startsWith("asthma") && (fullReport.contains("asthma") || fullReport.contains("wheez") || fullReport.contains("bronch"))) return true;
                    if (w.startsWith("appendic") && (fullReport.contains("appendic") || fullReport.contains("appendix") || fullReport.contains("rlq"))) return true;
                    if (w.startsWith("cholecyst") && (fullReport.contains("cholecyst") || fullReport.contains("gallbladder") || fullReport.contains("biliary"))) return true;
                    if (w.startsWith("sepsis") && (fullReport.contains("sepsis") || fullReport.contains("septic") || fullReport.contains("bacterem"))) return true;
                    if (w.startsWith("fever") && (fullReport.contains("fever") || fullReport.contains("febrile") || fullReport.contains("temp"))) return true;
                    if (w.startsWith("cough") && (fullReport.contains("cough") || fullReport.contains("sputum") || fullReport.contains("respir"))) return true;
                    if (w.startsWith("dyspnea") && (fullReport.contains("dyspnea") || fullReport.contains("shortness of breath") || fullReport.contains("sob"))) return true;
                    if (w.startsWith("arthrit") && (fullReport.contains("arthrit") || fullReport.contains("joint") || fullReport.contains("knee") || fullReport.contains("hip"))) return true;
                    if (w.startsWith("kidney") && (fullReport.contains("kidney") || fullReport.contains("renal") || fullReport.contains("ckd") || fullReport.contains("creatinine"))) return true;
                    if (w.startsWith("renal") && (fullReport.contains("renal") || fullReport.contains("kidney") || fullReport.contains("ckd") || fullReport.contains("creatinine"))) return true;
                    if (w.startsWith("stroke") && (fullReport.contains("stroke") || fullReport.contains("cerebrovascular") || fullReport.contains("cva") || fullReport.contains("infarct"))) return true;
                    if (w.startsWith("ulcer") && (fullReport.contains("ulcer") || fullReport.contains("gastric") || fullReport.contains("peptic"))) return true;
                }
            }
        }

        // If excerpt is non-empty and excerpt actually exists in the report content
        if (clinicalExcerpt != null && clinicalExcerpt.trim().length() >= 12 && content.contains(clinicalExcerpt.trim().toLowerCase())) {
            return true;
        }

        return false;
    }

    @Transactional
    public void removeCodeAssignment(Long assignmentId, String coderId) {
        Optional<CodeAssignment> opt = codeAssignmentRepository.findById(assignmentId);
        if (opt.isPresent()) {
            CodeAssignment ca = opt.get();
            codeAssignmentRepository.deleteById(assignmentId);
            auditService.logEvent("CODE_ASSIGNMENT", ca.getCodingRecordId(), "CODE_REMOVED", coderId, "CODER",
                    "Removed code " + ca.getCode());
        }
    }

    public ValidationResult validateCodingCompliance(String reportId) {
        ValidationResult result = new ValidationResult();
        result.setValid(true);

        ClinicalReport report = reportRepository.findById(reportId)
                .orElse(null);
        if (report == null) {
            result.addBlockingError("Requirement 5: Report not found.");
            return result;
        }

        CodingRecord record = codingRecordRepository.findByReportId(reportId).orElse(null);
        if (record == null) {
            result.addBlockingError("Requirement 1: No coding record initiated for this report.");
            return result;
        }

        // 1. Coding completed by authorized coder
        Optional<User> coderOpt = userRepository.findById(record.getCoderId());
        if (coderOpt.isEmpty() || !"CODER".equalsIgnoreCase(coderOpt.get().getRole())) {
            result.addBlockingError("Requirement 1: Coding must be performed by an authorized medical coder.");
        }

        // Check assigned codes
        List<CodeAssignment> assignments = codeAssignmentRepository.findByCodingRecordIdOrderBySequenceOrderAsc(record.getId());
        if (assignments.isEmpty()) {
            result.addBlockingError("Requirement 2: At least one diagnosis code must be assigned.");
        }

        long principalCount = 0;
        for (CodeAssignment ca : assignments) {
            // 2. Assigned codes must be supported by clinical documentation
            if (ca.getClinicalEvidenceExcerpt() == null || ca.getClinicalEvidenceExcerpt().trim().isEmpty()) {
                result.addBlockingError("Requirement 2: Code " + ca.getCode() + " is unsupported. Missing clinical documentation excerpt.");
            }
            // 4. Code format
            if (!icdCatalogueService.isValidCodeFormat(ca.getCode())) {
                result.addBlockingError("Requirement 4: Code " + ca.getCode() + " violates standard ICD-10 format rules.");
            }
            if ("PRINCIPAL".equalsIgnoreCase(ca.getCodeType())) {
                principalCount++;
            }
        }

        // 4. Sequencing: Exactly one principal diagnosis required
        if (principalCount == 0) {
            result.addBlockingError("Requirement 4: A Principal Diagnosis must be designated.");
        } else if (principalCount > 1) {
            result.addBlockingError("Requirement 4: Only one Principal Diagnosis can be assigned (found " + principalCount + ").");
        }

        // 3. Clinical documentation sufficient (via text notes or attached document file)
        boolean hasTextContent = report.getContent() != null && report.getContent().trim().length() >= 10;
        boolean hasAttachment = report.getAttachmentFileName() != null && !report.getAttachmentFileName().trim().isEmpty();
        if (!hasTextContent && !hasAttachment) {
            result.addBlockingError("Requirement 3: Clinical report documentation is incomplete or insufficient (neither text notes nor file provided).");
        }

        // 5. Encounter and patient details consistency
        if (report.getPatientId() == null || report.getPatientId().trim().isEmpty() ||
            report.getEncounterId() == null || report.getEncounterId().trim().isEmpty()) {
            result.addBlockingError("Requirement 5: Encounter or Patient linkage is missing from report.");
        }

        // 6. Mandatory clarification queries must be resolved
        List<ClarificationQuery> queries = queryRepository.findByReportId(reportId);
        for (ClarificationQuery q : queries) {
            if (!"RESOLVED".equalsIgnoreCase(q.getStatus())) {
                result.addBlockingError("Requirement 6: Outstanding clarification query " + q.getId() + " is " + q.getStatus() + ". All queries must be Resolved before completion.");
            }
        }

        // 7. Responsible doctor check for handoff
        if (report.getDoctorId() == null || report.getDoctorId().trim().isEmpty()) {
            result.addBlockingError("Requirement 7: Responsible doctor information is mandatory for submission.");
        }

        // Informational warnings
        if (assignments.size() == 1) {
            result.addWarning("Only a single diagnosis code assigned. Verify if any secondary comorbidities or manifestations exist.");
        }

        return result;
    }
}
