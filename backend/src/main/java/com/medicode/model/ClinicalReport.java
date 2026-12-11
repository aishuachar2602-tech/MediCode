package com.medicode.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "clinical_reports", indexes = {
    @Index(name = "idx_report_status", columnList = "status"),
    @Index(name = "idx_report_doctor", columnList = "doctor_id"),
    @Index(name = "idx_report_coder", columnList = "assigned_coder_id"),
    @Index(name = "idx_report_patient", columnList = "patient_id")
})
public class ClinicalReport {

    @Id
    @Column(name = "id", length = 32, nullable = false, unique = true)
    private String id; // RPT-XXXXX

    @Column(name = "report_number", length = 32)
    private String reportNumber; // Unique report number RPT-XXXXX

    @Column(name = "patient_id", length = 32, nullable = false)
    private String patientId;

    @Column(name = "encounter_id", length = 32, nullable = false)
    private String encounterId;

    @Column(name = "doctor_id", length = 32, nullable = false)
    private String doctorId; // Responsible Doctor ID

    @Column(name = "uploader_id", length = 32, nullable = false)
    private String uploaderId; // Submitting Doctor or Staff ID

    @Column(name = "report_type", length = 60, nullable = false)
    private String reportType; // OUTPATIENT_CONSULTATION, ADMISSION_HP, PROGRESS_NOTE, DISCHARGE_SUMMARY, SPECIALIST_CONSULTATION, EMERGENCY_EVALUATION

    @Column(name = "title", length = 200, nullable = false)
    private String title;

    @Lob
    @Column(name = "content", columnDefinition = "LONGTEXT")
    private String content;

    @Column(name = "requires_coding", nullable = false)
    private boolean requiresCoding = true;

    @Column(name = "status", length = 40, nullable = false)
    private String status = "DRAFT";
    // DRAFT, PENDING_CODING, IN_PROGRESS, AWAITING_CLARIFICATION, AWAITING_REVIEW, RETURNED_FOR_CORRECTION, CODING_COMPLETED, SENT_TO_NEXT_STAGE

    @Column(name = "assigned_coder_id", length = 32)
    private String assignedCoderId;

    @Column(name = "assigned_supervisor_id", length = 32)
    private String assignedSupervisorId;

    @Column(name = "current_version", nullable = false)
    private int currentVersion = 1;

    @Column(name = "attachment_file_name", length = 255)
    private String attachmentFileName;

    @Column(name = "attachment_file_type", length = 100)
    private String attachmentFileType;

    @Lob
    @Column(name = "attachment_data", columnDefinition = "LONGTEXT")
    private String attachmentData; // Base64 data if uploaded

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "submitted_at")
    private LocalDateTime submittedAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    public ClinicalReport() {}

    public String getId() { return id; }
    public void setId(String id) {
        this.id = id;
        if (this.reportNumber == null || this.reportNumber.isEmpty()) {
            this.reportNumber = id;
        }
    }

    public String getReportNumber() { return reportNumber != null ? reportNumber : id; }
    public void setReportNumber(String reportNumber) { this.reportNumber = reportNumber; }

    public String getPatientId() { return patientId; }
    public void setPatientId(String patientId) { this.patientId = patientId; }

    public String getEncounterId() { return encounterId; }
    public void setEncounterId(String encounterId) { this.encounterId = encounterId; }

    public String getDoctorId() { return doctorId; }
    public void setDoctorId(String doctorId) { this.doctorId = doctorId; }

    public String getUploaderId() { return uploaderId; }
    public void setUploaderId(String uploaderId) { this.uploaderId = uploaderId; }

    public String getReportType() { return reportType; }
    public void setReportType(String reportType) { this.reportType = reportType; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public boolean isRequiresCoding() { return requiresCoding; }
    public void setRequiresCoding(boolean requiresCoding) { this.requiresCoding = requiresCoding; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getAssignedCoderId() { return assignedCoderId; }
    public void setAssignedCoderId(String assignedCoderId) { this.assignedCoderId = assignedCoderId; }

    public String getAssignedSupervisorId() { return assignedSupervisorId; }
    public void setAssignedSupervisorId(String assignedSupervisorId) { this.assignedSupervisorId = assignedSupervisorId; }

    public int getCurrentVersion() { return currentVersion; }
    public void setCurrentVersion(int currentVersion) { this.currentVersion = currentVersion; }

    public String getAttachmentFileName() { return attachmentFileName; }
    public void setAttachmentFileName(String attachmentFileName) { this.attachmentFileName = attachmentFileName; }

    public String getAttachmentFileType() { return attachmentFileType; }
    public void setAttachmentFileType(String attachmentFileType) { this.attachmentFileType = attachmentFileType; }

    public String getAttachmentData() { return attachmentData; }
    public void setAttachmentData(String attachmentData) { this.attachmentData = attachmentData; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getSubmittedAt() { return submittedAt; }
    public void setSubmittedAt(LocalDateTime submittedAt) { this.submittedAt = submittedAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
