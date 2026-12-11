package com.medicode.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "coding_reviews", indexes = {
    @Index(name = "idx_review_report", columnList = "report_id"),
    @Index(name = "idx_review_supervisor", columnList = "supervisor_id")
})
public class CodingReview {

    @Id
    @Column(name = "id", length = 32, nullable = false, unique = true)
    private String id; // REV-XXXXX

    @Column(name = "report_id", length = 32, nullable = false)
    private String reportId;

    @Column(name = "coding_record_id", length = 32, nullable = false)
    private String codingRecordId;

    @Column(name = "supervisor_id", length = 32, nullable = false)
    private String supervisorId;

    @Column(name = "decision", length = 40, nullable = false)
    private String decision; // APPROVED, RETURNED_FOR_CORRECTION

    @Lob
    @Column(name = "review_notes", columnDefinition = "TEXT")
    private String reviewNotes;

    @Lob
    @Column(name = "correction_reasons", columnDefinition = "TEXT")
    private String correctionReasons;

    @Column(name = "reviewed_at", nullable = false)
    private LocalDateTime reviewedAt = LocalDateTime.now();

    public CodingReview() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getReportId() { return reportId; }
    public void setReportId(String reportId) { this.reportId = reportId; }

    public String getCodingRecordId() { return codingRecordId; }
    public void setCodingRecordId(String codingRecordId) { this.codingRecordId = codingRecordId; }

    public String getSupervisorId() { return supervisorId; }
    public void setSupervisorId(String supervisorId) { this.supervisorId = supervisorId; }

    public String getDecision() { return decision; }
    public void setDecision(String decision) { this.decision = decision; }

    public String getReviewNotes() { return reviewNotes; }
    public void setReviewNotes(String reviewNotes) { this.reviewNotes = reviewNotes; }

    public String getCorrectionReasons() { return correctionReasons; }
    public void setCorrectionReasons(String correctionReasons) { this.correctionReasons = correctionReasons; }

    public LocalDateTime getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(LocalDateTime reviewedAt) { this.reviewedAt = reviewedAt; }
}
