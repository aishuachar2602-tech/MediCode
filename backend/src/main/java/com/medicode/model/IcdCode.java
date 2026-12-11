package com.medicode.model;

import jakarta.persistence.*;

@Entity
@Table(name = "icd_codes", indexes = {
    @Index(name = "idx_icd_code", columnList = "code"),
    @Index(name = "idx_icd_desc", columnList = "description")
})
public class IcdCode {

    @Id
    @Column(name = "code", length = 20, nullable = false, unique = true)
    private String code; // e.g. I10, E11.9, J44.1

    @Column(name = "description", length = 350, nullable = false)
    private String description;

    @Column(name = "version", length = 30, nullable = false)
    private String version = "ICD-10-WHO";

    @Column(name = "category", length = 100)
    private String category;

    @Column(name = "is_billable", nullable = false)
    private boolean isBillable = true;

    public IcdCode() {}

    public IcdCode(String code, String description, String version, String category, boolean isBillable) {
        this.code = code;
        this.description = description;
        this.version = version;
        this.category = category;
        this.isBillable = isBillable;
    }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getVersion() { return version; }
    public void setVersion(String version) { this.version = version; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public boolean isBillable() { return isBillable; }
    public void setBillable(boolean billable) { isBillable = billable; }
}
