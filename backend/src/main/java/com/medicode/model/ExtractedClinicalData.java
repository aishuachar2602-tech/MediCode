package com.medicode.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "extracted_clinical_data", indexes = {
    @Index(name = "idx_extracted_report", columnList = "report_id")
})
public class ExtractedClinicalData {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "report_id", length = 32, nullable = false, unique = true)
    private String reportId;

    @Lob
    @Column(name = "primary_diagnoses", columnDefinition = "TEXT")
    private String primaryDiagnoses;

    @Lob
    @Column(name = "secondary_diagnoses", columnDefinition = "TEXT")
    private String secondaryDiagnoses;

    @Lob
    @Column(name = "symptoms", columnDefinition = "TEXT")
    private String symptoms;

    @Lob
    @Column(name = "clinical_findings", columnDefinition = "TEXT")
    private String clinicalFindings;

    @Lob
    @Column(name = "procedures_performed", columnDefinition = "TEXT")
    private String proceduresPerformed;

    @Lob
    @Column(name = "flagged_ambiguities", columnDefinition = "TEXT")
    private String flaggedAmbiguities; // JSON or text list of detected documentation ambiguities

    @Column(name = "extracted_by", length = 32)
    private String extractedBy; // Coder ID

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    public ExtractedClinicalData() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getReportId() { return reportId; }
    public void setReportId(String reportId) { this.reportId = reportId; }

    public String getPrimaryDiagnoses() { return primaryDiagnoses; }
    public void setPrimaryDiagnoses(String primaryDiagnoses) { this.primaryDiagnoses = primaryDiagnoses; }

    public String getSecondaryDiagnoses() { return secondaryDiagnoses; }
    public void setSecondaryDiagnoses(String secondaryDiagnoses) { this.secondaryDiagnoses = secondaryDiagnoses; }

    public String getSymptoms() { return symptoms; }
    public void setSymptoms(String symptoms) { this.symptoms = symptoms; }

    public String getClinicalFindings() { return clinicalFindings; }
    public void setClinicalFindings(String clinicalFindings) { this.clinicalFindings = clinicalFindings; }

    public String getProceduresPerformed() { return proceduresPerformed; }
    public void setProceduresPerformed(String proceduresPerformed) { this.proceduresPerformed = proceduresPerformed; }

    public String getFlaggedAmbiguities() { return flaggedAmbiguities; }
    public void setFlaggedAmbiguities(String flaggedAmbiguities) { this.flaggedAmbiguities = flaggedAmbiguities; }

    public String getExtractedBy() { return extractedBy; }
    public void setExtractedBy(String extractedBy) { this.extractedBy = extractedBy; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
