package com.medicode.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "handoff_records", indexes = {
    @Index(name = "idx_handoff_report", columnList = "report_id"),
    @Index(name = "idx_handoff_record", columnList = "coding_record_id")
})
public class HandoffRecord {

    @Id
    @Column(name = "id", length = 32, nullable = false, unique = true)
    private String id; // HND-XXXXX

    @Column(name = "report_id", length = 32, nullable = false)
    private String reportId;

    @Column(name = "coding_record_id", length = 32, nullable = false)
    private String codingRecordId;

    @Column(name = "coder_id", length = 32, nullable = false)
    private String coderId;

    @Column(name = "handoff_destination", length = 100, nullable = false)
    private String handoffDestination = "Internal Billing & Claims Staging Queue";

    @Column(name = "handoff_status", length = 40, nullable = false)
    private String handoffStatus = "COMPLETED";

    @Lob
    @Column(name = "summary_snapshot", columnDefinition = "LONGTEXT", nullable = false)
    private String summarySnapshot;

    @Column(name = "handoff_timestamp", nullable = false)
    private LocalDateTime handoffTimestamp = LocalDateTime.now();

    @Lob
    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    public HandoffRecord() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getReportId() { return reportId; }
    public void setReportId(String reportId) { this.reportId = reportId; }

    public String getCodingRecordId() { return codingRecordId; }
    public void setCodingRecordId(String codingRecordId) { this.codingRecordId = codingRecordId; }

    public String getCoderId() { return coderId; }
    public void setCoderId(String coderId) { this.coderId = coderId; }

    public String getHandoffDestination() { return handoffDestination; }
    public void setHandoffDestination(String handoffDestination) { this.handoffDestination = handoffDestination; }

    public String getHandoffStatus() { return handoffStatus; }
    public void setHandoffStatus(String handoffStatus) { this.handoffStatus = handoffStatus; }

    public String getSummarySnapshot() { return summarySnapshot; }
    public void setSummarySnapshot(String summarySnapshot) { this.summarySnapshot = summarySnapshot; }

    public LocalDateTime getHandoffTimestamp() { return handoffTimestamp; }
    public void setHandoffTimestamp(LocalDateTime handoffTimestamp) { this.handoffTimestamp = handoffTimestamp; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
