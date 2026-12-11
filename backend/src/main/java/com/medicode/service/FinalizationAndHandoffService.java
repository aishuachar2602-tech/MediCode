package com.medicode.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medicode.dto.ValidationResult;
import com.medicode.model.*;
import com.medicode.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class FinalizationAndHandoffService {

    private final ClinicalReportRepository reportRepository;
    private final CodingRecordRepository codingRecordRepository;
    private final CodeAssignmentRepository codeAssignmentRepository;
    private final HandoffRecordRepository handoffRecordRepository;
    private final CodingWorkflowService codingWorkflowService;
    private final IdGeneratorService idGeneratorService;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    public FinalizationAndHandoffService(ClinicalReportRepository reportRepository,
                                        CodingRecordRepository codingRecordRepository,
                                        CodeAssignmentRepository codeAssignmentRepository,
                                        HandoffRecordRepository handoffRecordRepository,
                                        CodingWorkflowService codingWorkflowService,
                                        IdGeneratorService idGeneratorService,
                                        AuditService auditService,
                                        ObjectMapper objectMapper) {
        this.reportRepository = reportRepository;
        this.codingRecordRepository = codingRecordRepository;
        this.codeAssignmentRepository = codeAssignmentRepository;
        this.handoffRecordRepository = handoffRecordRepository;
        this.codingWorkflowService = codingWorkflowService;
        this.idGeneratorService = idGeneratorService;
        this.auditService = auditService;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public CodingRecord finalizeCoding(String reportId, String coderId, String summaryNotes) {
        ValidationResult validation = codingWorkflowService.validateCodingCompliance(reportId);
        if (!validation.isValid()) {
            throw new IllegalStateException("Cannot finalize coding. Validation failed: " + String.join(", ", validation.getBlockingErrors()));
        }

        ClinicalReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new IllegalArgumentException("Report not found: " + reportId));
        CodingRecord record = codingRecordRepository.findByReportId(reportId)
                .orElseThrow(() -> new IllegalArgumentException("Coding record not found: " + reportId));

        record.setStatus("FINALIZED");
        record.setFinalizedAt(LocalDateTime.now());
        record.setSummaryNotes(summaryNotes);
        record.setUpdatedAt(LocalDateTime.now());
        CodingRecord savedRecord = codingRecordRepository.save(record);

        report.setStatus("CODING_COMPLETED");
        report.setUpdatedAt(LocalDateTime.now());
        reportRepository.save(report);

        auditService.logEvent("CODE_ASSIGNMENT", record.getId(), "CODING_FINALIZED", coderId, "CODER",
                "Coding record " + record.getId() + " finalized with compliance verification.");
        return savedRecord;
    }

    @Transactional
    public CodingRecord submitCodingByCoder(String reportId, String coderId, String summaryNotes) {
        ValidationResult validation = codingWorkflowService.validateCodingCompliance(reportId);
        if (!validation.isValid()) {
            throw new IllegalStateException("Cannot submit coding. Validation failed: " + String.join(", ", validation.getBlockingErrors()));
        }

        ClinicalReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new IllegalArgumentException("Report not found: " + reportId));
        CodingRecord record = codingRecordRepository.findByReportId(reportId)
                .orElseThrow(() -> new IllegalArgumentException("Coding record not found: " + reportId));

        record.setStatus("SUBMITTED");
        record.setFinalizedAt(LocalDateTime.now());
        record.setSummaryNotes(summaryNotes);
        record.setUpdatedAt(LocalDateTime.now());
        CodingRecord savedRecord = codingRecordRepository.save(record);

        report.setStatus("SUBMITTED");
        report.setUpdatedAt(LocalDateTime.now());
        reportRepository.save(report);

        auditService.logEvent("CODE_ASSIGNMENT", record.getId(), "CODING_SUBMITTED", coderId, "CODER",
                "Report " + (report.getReportNumber() != null ? report.getReportNumber() : report.getId()) + " coding submitted by coder " + coderId);
        return savedRecord;
    }

    @Transactional
    public HandoffRecord submitToNextStage(String reportId, String coderId, String destination, String notes) {
        ClinicalReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new IllegalArgumentException("Report not found: " + reportId));
        CodingRecord record = codingRecordRepository.findByReportId(reportId)
                .orElseThrow(() -> new IllegalArgumentException("Coding record not found: " + reportId));

        if (!"FINALIZED".equalsIgnoreCase(record.getStatus()) && !"CODING_COMPLETED".equalsIgnoreCase(report.getStatus())) {
            throw new IllegalStateException("Account must be finalized before handoff.");
        }

        List<CodeAssignment> assignments = codeAssignmentRepository.findByCodingRecordIdOrderBySequenceOrderAsc(record.getId());

        // Create snapshot payload
        Map<String, Object> snapshot = new HashMap<>();
        snapshot.put("reportId", report.getId());
        snapshot.put("reportTitle", report.getTitle());
        snapshot.put("reportType", report.getReportType());
        snapshot.put("patientId", report.getPatientId());
        snapshot.put("encounterId", report.getEncounterId());
        snapshot.put("doctorId", report.getDoctorId());
        snapshot.put("coderId", coderId);
        snapshot.put("finalizedAt", record.getFinalizedAt() != null ? record.getFinalizedAt().toString() : LocalDateTime.now().toString());
        snapshot.put("assignedCodes", assignments);
        snapshot.put("handoffDestination", destination != null ? destination : "Internal Billing & Claims Staging Queue");

        String snapshotJson;
        try {
            snapshotJson = objectMapper.writeValueAsString(snapshot);
        } catch (Exception e) {
            snapshotJson = snapshot.toString();
        }

        String handoffId = idGeneratorService.generateHandoffId();
        HandoffRecord handoff = new HandoffRecord();
        handoff.setId(handoffId);
        handoff.setReportId(reportId);
        handoff.setCodingRecordId(record.getId());
        handoff.setCoderId(coderId);
        handoff.setHandoffDestination(destination != null && !destination.isEmpty() ? destination : "Internal Billing & Claims Staging Queue");
        handoff.setHandoffStatus("COMPLETED");
        handoff.setSummarySnapshot(snapshotJson);
        handoff.setHandoffTimestamp(LocalDateTime.now());
        handoff.setNotes(notes);

        HandoffRecord saved = handoffRecordRepository.save(handoff);

        // Update report status to SENT_TO_NEXT_STAGE
        report.setStatus("SENT_TO_NEXT_STAGE");
        report.setUpdatedAt(LocalDateTime.now());
        reportRepository.save(report);

        auditService.logEvent("HANDOFF", handoffId, "HANDOFF_SUBMITTED", coderId, "CODER",
                "Coded account handed off to " + handoff.getHandoffDestination() + " (Handoff ID: " + handoffId + ")");

        return saved;
    }

    public Optional<HandoffRecord> getHandoffByReportId(String reportId) {
        return handoffRecordRepository.findByReportId(reportId);
    }

    public List<HandoffRecord> getAllHandoffs() {
        return handoffRecordRepository.findAllByOrderByHandoffTimestampDesc();
    }
}
