package com.medicode.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "coding_records", indexes = {
    @Index(name = "idx_coding_record_report", columnList = "report_id"),
    @Index(name = "idx_coding_record_coder", columnList = "coder_id")
})
public class CodingRecord {

    @Id
    @Column(name = "id", length = 32, nullable = false, unique = true)
    private String id; // CR-XXXXX

    @Column(name = "report_id", length = 32, nullable = false)
    private String reportId;

    @Column(name = "coder_id", length = 32, nullable = false)
    private String coderId;

    @Column(name = "status", length = 30, nullable = false)
    private String status = "IN_PROGRESS"; // IN_PROGRESS, FINALIZED, RETURNED

    @Lob
    @Column(name = "summary_notes", columnDefinition = "TEXT")
    private String summaryNotes;

    @Column(name = "finalized_at")
    private LocalDateTime finalizedAt;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    public CodingRecord() {}

    public CodingRecord(String id, String reportId, String coderId) {
        this.id = id;
        this.reportId = reportId;
        this.coderId = coderId;
        this.status = "IN_PROGRESS";
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getReportId() { return reportId; }
    public void setReportId(String reportId) { this.reportId = reportId; }

    public String getCoderId() { return coderId; }
    public void setCoderId(String coderId) { this.coderId = coderId; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getSummaryNotes() { return summaryNotes; }
    public void setSummaryNotes(String summaryNotes) { this.summaryNotes = summaryNotes; }

    public LocalDateTime getFinalizedAt() { return finalizedAt; }
    public void setFinalizedAt(LocalDateTime finalizedAt) { this.finalizedAt = finalizedAt; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
