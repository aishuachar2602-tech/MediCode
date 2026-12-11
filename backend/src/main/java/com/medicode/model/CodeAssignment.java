package com.medicode.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "code_assignments", indexes = {
    @Index(name = "idx_assignment_record", columnList = "coding_record_id")
})
public class CodeAssignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "coding_record_id", length = 32, nullable = false)
    private String codingRecordId;

    @Column(name = "code", length = 20, nullable = false)
    private String code;

    @Column(name = "code_type", length = 30, nullable = false)
    private String codeType; // PRINCIPAL, SECONDARY

    @Column(name = "description", length = 350, nullable = false)
    private String description;

    @Lob
    @Column(name = "clinical_evidence_excerpt", columnDefinition = "TEXT")
    private String clinicalEvidenceExcerpt; // Excerpt from doctor's documentation supporting the code

    @Column(name = "is_supported", nullable = false)
    private boolean isSupported = true;

    @Column(name = "sequence_order", nullable = false)
    private int sequenceOrder = 1;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public CodeAssignment() {}

    public CodeAssignment(String codingRecordId, String code, String codeType, String description, String clinicalEvidenceExcerpt, boolean isSupported, int sequenceOrder) {
        this.codingRecordId = codingRecordId;
        this.code = code;
        this.codeType = codeType;
        this.description = description;
        this.clinicalEvidenceExcerpt = clinicalEvidenceExcerpt;
        this.isSupported = isSupported;
        this.sequenceOrder = sequenceOrder;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCodingRecordId() { return codingRecordId; }
    public void setCodingRecordId(String codingRecordId) { this.codingRecordId = codingRecordId; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getCodeType() { return codeType; }
    public void setCodeType(String codeType) { this.codeType = codeType; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getClinicalEvidenceExcerpt() { return clinicalEvidenceExcerpt; }
    public void setClinicalEvidenceExcerpt(String clinicalEvidenceExcerpt) { this.clinicalEvidenceExcerpt = clinicalEvidenceExcerpt; }

    public boolean isSupported() { return isSupported; }
    public void setSupported(boolean supported) { isSupported = supported; }

    public int getSequenceOrder() { return sequenceOrder; }
    public void setSequenceOrder(int sequenceOrder) { this.sequenceOrder = sequenceOrder; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
