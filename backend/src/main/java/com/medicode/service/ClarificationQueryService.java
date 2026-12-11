package com.medicode.service;

import com.medicode.model.ClarificationQuery;
import com.medicode.model.ClinicalReport;
import com.medicode.repository.ClarificationQueryRepository;
import com.medicode.repository.ClinicalReportRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class ClarificationQueryService {

    private final ClarificationQueryRepository queryRepository;
    private final ClinicalReportRepository reportRepository;
    private final ReportService reportService;
    private final IdGeneratorService idGeneratorService;
    private final AuditService auditService;

    public ClarificationQueryService(ClarificationQueryRepository queryRepository,
                                     ClinicalReportRepository reportRepository,
                                     ReportService reportService,
                                     IdGeneratorService idGeneratorService,
                                     AuditService auditService) {
        this.queryRepository = queryRepository;
        this.reportRepository = reportRepository;
        this.reportService = reportService;
        this.idGeneratorService = idGeneratorService;
        this.auditService = auditService;
    }

    @Transactional
    public ClarificationQuery createQuery(ClarificationQuery query, String coderId) {
        if (query.getId() == null || query.getId().isEmpty()) {
            query.setId(idGeneratorService.generateQueryId());
        }
        query.setCoderId(coderId);
        query.setStatus("AWAITING_DOCTOR_RESPONSE");
        query.setCreatedAt(LocalDateTime.now());
        query.setUpdatedAt(LocalDateTime.now());

        ClarificationQuery saved = queryRepository.save(query);

        // Update report status to AWAITING_CLARIFICATION
        Optional<ClinicalReport> reportOpt = reportRepository.findById(query.getReportId());
        if (reportOpt.isPresent()) {
            ClinicalReport r = reportOpt.get();
            r.setStatus("AWAITING_CLARIFICATION");
            r.setUpdatedAt(LocalDateTime.now());
            reportRepository.save(r);
        }

        auditService.logEvent("QUERY", saved.getId(), "QUERY_RAISED", coderId, "CODER",
                "Clarification query " + saved.getId() + " raised for Report " + query.getReportId() + " (Category: " + query.getCategory() + ")");
        return saved;
    }

    @Transactional
    public ClarificationQuery respondToQuery(String queryId, String doctorId, String responseText, String supplementaryNote) {
        ClarificationQuery query = queryRepository.findById(queryId)
                .orElseThrow(() -> new IllegalArgumentException("Query not found: " + queryId));

        query.setDoctorResponse(responseText);
        query.setDoctorResponseAt(LocalDateTime.now());
        query.setSupplementaryNote(supplementaryNote);
        query.setStatus("RESPONSE_RECEIVED");
        query.setUpdatedAt(LocalDateTime.now());

        // If doctor provided supplementary documentation, also create a new version of the clinical report
        if (supplementaryNote != null && !supplementaryNote.trim().isEmpty()) {
            Optional<ClinicalReport> reportOpt = reportRepository.findById(query.getReportId());
            if (reportOpt.isPresent()) {
                ClinicalReport r = reportOpt.get();
                String amendedContent = r.getContent() + "\n\n--- CLINICAL ADDENDUM (Dr. " + doctorId + " via Query " + queryId + ") ---\n" + supplementaryNote.trim();
                reportService.updateReport(r.getId(), r.getTitle(), amendedContent, doctorId, "DOCTOR",
                        "Supplementary clinical documentation added in response to query " + queryId, false);
            }
        }

        ClarificationQuery saved = queryRepository.save(query);
        auditService.logEvent("QUERY", queryId, "QUERY_RESPONDED", doctorId, "DOCTOR",
                "Doctor responded to query " + queryId + " with clarification and supplementary notes.");
        return saved;
    }

    @Transactional
    public ClarificationQuery resolveQuery(String queryId, String coderId, String resolutionNotes) {
        ClarificationQuery query = queryRepository.findById(queryId)
                .orElseThrow(() -> new IllegalArgumentException("Query not found: " + queryId));

        query.setStatus("RESOLVED");
        query.setResolutionNote(resolutionNotes);
        query.setResolvedAt(LocalDateTime.now());
        query.setResolvedBy(coderId);
        query.setUpdatedAt(LocalDateTime.now());

        ClarificationQuery saved = queryRepository.save(query);

        // Check if all queries for this report are resolved; if so, return report to IN_PROGRESS
        List<ClarificationQuery> allReportQueries = queryRepository.findByReportId(query.getReportId());
        boolean hasUnresolved = allReportQueries.stream().anyMatch(q -> !"RESOLVED".equalsIgnoreCase(q.getStatus()));

        if (!hasUnresolved) {
            Optional<ClinicalReport> reportOpt = reportRepository.findById(query.getReportId());
            if (reportOpt.isPresent()) {
                ClinicalReport r = reportOpt.get();
                if ("AWAITING_CLARIFICATION".equals(r.getStatus())) {
                    r.setStatus("IN_PROGRESS");
                    r.setUpdatedAt(LocalDateTime.now());
                    reportRepository.save(r);
                }
            }
        }

        auditService.logEvent("QUERY", queryId, "QUERY_RESOLVED", coderId, "CODER",
                "Query " + queryId + " resolved by coder " + coderId + ". Reason: " + resolutionNotes);
        return saved;
    }

    @Transactional
    public ClarificationQuery reClarify(String queryId, String coderId, String followUpQuestion) {
        ClarificationQuery query = queryRepository.findById(queryId)
                .orElseThrow(() -> new IllegalArgumentException("Query not found: " + queryId));

        query.setStatus("AWAITING_DOCTOR_RESPONSE");
        query.setQuestion(query.getQuestion() + "\n\n[Follow-up question by Coder]: " + followUpQuestion);
        query.setUpdatedAt(LocalDateTime.now());

        // Update report status
        Optional<ClinicalReport> reportOpt = reportRepository.findById(query.getReportId());
        if (reportOpt.isPresent()) {
            ClinicalReport r = reportOpt.get();
            r.setStatus("AWAITING_CLARIFICATION");
            reportRepository.save(r);
        }

        ClarificationQuery saved = queryRepository.save(query);
        auditService.logEvent("QUERY", queryId, "QUERY_RE_CLARIFIED", coderId, "CODER",
                "Follow-up clarification requested by coder for query " + queryId);
        return saved;
    }

    public List<ClarificationQuery> getQueriesForReport(String reportId) {
        return queryRepository.findByReportId(reportId);
    }

    public List<ClarificationQuery> getQueriesForDoctor(String doctorId) {
        return queryRepository.findByDoctorId(doctorId);
    }

    public List<ClarificationQuery> getQueriesForCoder(String coderId) {
        return queryRepository.findByCoderId(coderId);
    }

    public List<ClarificationQuery> getAllQueries() {
        return queryRepository.findAllByOrderByCreatedAtDesc();
    }
}
