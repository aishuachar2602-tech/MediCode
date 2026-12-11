package com.medicode.service;

import com.medicode.model.ClinicalReport;
import com.medicode.model.CodingRecord;
import com.medicode.model.CodingReview;
import com.medicode.repository.ClinicalReportRepository;
import com.medicode.repository.CodingRecordRepository;
import com.medicode.repository.CodingReviewRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class QualityReviewService {

    private final CodingReviewRepository reviewRepository;
    private final ClinicalReportRepository reportRepository;
    private final CodingRecordRepository codingRecordRepository;
    private final IdGeneratorService idGeneratorService;
    private final AuditService auditService;

    public QualityReviewService(CodingReviewRepository reviewRepository,
                                ClinicalReportRepository reportRepository,
                                CodingRecordRepository codingRecordRepository,
                                IdGeneratorService idGeneratorService,
                                AuditService auditService) {
        this.reviewRepository = reviewRepository;
        this.reportRepository = reportRepository;
        this.codingRecordRepository = codingRecordRepository;
        this.idGeneratorService = idGeneratorService;
        this.auditService = auditService;
    }

    @Transactional
    public ClinicalReport submitForReview(String reportId, String coderId, String supervisorId) {
        ClinicalReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new IllegalArgumentException("Report not found: " + reportId));
        report.setStatus("AWAITING_REVIEW");
        if (supervisorId != null && !supervisorId.isEmpty()) {
            report.setAssignedSupervisorId(supervisorId);
        }
        report.setUpdatedAt(LocalDateTime.now());
        ClinicalReport saved = reportRepository.save(report);

        auditService.logEvent("REVIEW", reportId, "SUBMITTED_FOR_REVIEW", coderId, "CODER",
                "Case submitted for second-level quality review (Supervisor: " + supervisorId + ")");
        return saved;
    }

    @Transactional
    public CodingReview completeReview(String reportId, String supervisorId, String decision, String reviewNotes, String correctionReasons) {
        ClinicalReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new IllegalArgumentException("Report not found: " + reportId));
        CodingRecord record = codingRecordRepository.findByReportId(reportId)
                .orElseThrow(() -> new IllegalArgumentException("Coding record not found for report: " + reportId));

        String reviewId = idGeneratorService.generateReviewId();
        CodingReview review = new CodingReview();
        review.setId(reviewId);
        review.setReportId(reportId);
        review.setCodingRecordId(record.getId());
        review.setSupervisorId(supervisorId);
        review.setDecision(decision);
        review.setReviewNotes(reviewNotes);
        review.setCorrectionReasons(correctionReasons);
        review.setReviewedAt(LocalDateTime.now());

        CodingReview saved = reviewRepository.save(review);

        if ("APPROVED".equalsIgnoreCase(decision)) {
            report.setStatus("CODING_COMPLETED");
            record.setStatus("FINALIZED");
            codingRecordRepository.save(record);
        } else if ("RETURNED_FOR_CORRECTION".equalsIgnoreCase(decision)) {
            report.setStatus("RETURNED_FOR_CORRECTION");
            record.setStatus("RETURNED");
            codingRecordRepository.save(record);
        }
        report.setUpdatedAt(LocalDateTime.now());
        reportRepository.save(report);

        auditService.logEvent("REVIEW", reviewId, "REVIEW_COMPLETED", supervisorId, "SUPERVISOR",
                "Quality review completed with decision: " + decision + ". Notes: " + reviewNotes);

        return saved;
    }

    public List<CodingReview> getReviewsForReport(String reportId) {
        return reviewRepository.findByReportId(reportId);
    }

    public List<ClinicalReport> getSupervisorReviewQueue() {
        return reportRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(r -> "AWAITING_REVIEW".equalsIgnoreCase(r.getStatus()))
                .toList();
    }
}
