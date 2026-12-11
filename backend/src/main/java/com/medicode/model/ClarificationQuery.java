package com.medicode.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "clarification_queries", indexes = {
    @Index(name = "idx_query_report", columnList = "report_id"),
    @Index(name = "idx_query_doctor", columnList = "doctor_id"),
    @Index(name = "idx_query_coder", columnList = "coder_id"),
    @Index(name = "idx_query_status", columnList = "status")
})
public class ClarificationQuery {

    @Id
    @Column(name = "id", length = 32, nullable = false, unique = true)
    private String id; // QRY-XXXXX

    @Column(name = "report_id", length = 32, nullable = false)
    private String reportId;

    @Column(name = "doctor_id", length = 32, nullable = false)
    private String doctorId;

    @Column(name = "coder_id", length = 32, nullable = false)
    private String coderId;

    @Column(name = "category", length = 60, nullable = false)
    private String category;
    // MISSING_SPECIFICITY, CONFLICTING_DOCUMENTATION, INSUFFICIENT_PROCEDURAL_DETAIL, CAUSE_AND_EFFECT_LINKAGE, INCOMPLETE_DOCUMENTATION, OTHER

    @Lob
    @Column(name = "question", columnDefinition = "TEXT", nullable = false)
    private String question;

    @Lob
    @Column(name = "reason", columnDefinition = "TEXT", nullable = false)
    private String reason;

    @Lob
    @Column(name = "documentation_reference", columnDefinition = "TEXT")
    private String documentationReference; // Excerpt or section from the clinical report

    @Column(name = "status", length = 40, nullable = false)
    private String status = "SENT";
    // DRAFT, SENT, AWAITING_DOCTOR_RESPONSE, RESPONSE_RECEIVED, RESOLVED, ESCALATED

    @Lob
    @Column(name = "doctor_response", columnDefinition = "TEXT")
    private String doctorResponse;

    @Column(name = "doctor_response_at")
    private LocalDateTime doctorResponseAt;

    @Lob
    @Column(name = "supplementary_note", columnDefinition = "TEXT")
    private String supplementaryNote; // Supplementary clinical documentation added by doctor

    @Lob
    @Column(name = "resolution_note", columnDefinition = "TEXT")
    private String resolutionNote;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    @Column(name = "resolved_by", length = 32)
    private String resolvedBy; // Coder ID

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    public ClarificationQuery() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getReportId() { return reportId; }
    public void setReportId(String reportId) { this.reportId = reportId; }

    public String getDoctorId() { return doctorId; }
    public void setDoctorId(String doctorId) { this.doctorId = doctorId; }

    public String getCoderId() { return coderId; }
    public void setCoderId(String coderId) { this.coderId = coderId; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getQuestion() { return question; }
    public void setQuestion(String question) { this.question = question; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public String getDocumentationReference() { return documentationReference; }
    public void setDocumentationReference(String documentationReference) { this.documentationReference = documentationReference; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getDoctorResponse() { return doctorResponse; }
    public void setDoctorResponse(String doctorResponse) { this.doctorResponse = doctorResponse; }

    public LocalDateTime getDoctorResponseAt() { return doctorResponseAt; }
    public void setDoctorResponseAt(LocalDateTime doctorResponseAt) { this.doctorResponseAt = doctorResponseAt; }

    public String getSupplementaryNote() { return supplementaryNote; }
    public void setSupplementaryNote(String supplementaryNote) { this.supplementaryNote = supplementaryNote; }

    public String getResolutionNote() { return resolutionNote; }
    public void setResolutionNote(String resolutionNote) { this.resolutionNote = resolutionNote; }

    public LocalDateTime getResolvedAt() { return resolvedAt; }
    public void setResolvedAt(LocalDateTime resolvedAt) { this.resolvedAt = resolvedAt; }

    public String getResolvedBy() { return resolvedBy; }
    public void setResolvedBy(String resolvedBy) { this.resolvedBy = resolvedBy; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
