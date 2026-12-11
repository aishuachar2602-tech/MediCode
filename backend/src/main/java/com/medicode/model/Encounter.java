package com.medicode.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "encounters", indexes = {
    @Index(name = "idx_encounter_patient", columnList = "patient_id"),
    @Index(name = "idx_encounter_type", columnList = "encounter_type")
})
public class Encounter {

    @Id
    @Column(name = "id", length = 32, nullable = false, unique = true)
    private String id; // ENC-XXXXX

    @Column(name = "patient_id", length = 32, nullable = false)
    private String patientId;

    @Column(name = "encounter_type", length = 50, nullable = false)
    private String encounterType; // OUTPATIENT, INPATIENT, EMERGENCY, SPECIALIST, SURGICAL

    @Column(name = "admission_date")
    private LocalDateTime admissionDate;

    @Column(name = "discharge_date")
    private LocalDateTime dischargeDate;

    @Column(name = "department", length = 100)
    private String department;

    @Column(name = "facility", length = 150)
    private String facility;

    @Column(name = "attending_doctor_id", length = 32)
    private String attendingDoctorId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Encounter() {}

    public Encounter(String id, String patientId, String encounterType, LocalDateTime admissionDate, LocalDateTime dischargeDate, String department, String facility, String attendingDoctorId) {
        this.id = id;
        this.patientId = patientId;
        this.encounterType = encounterType;
        this.admissionDate = admissionDate;
        this.dischargeDate = dischargeDate;
        this.department = department;
        this.facility = facility;
        this.attendingDoctorId = attendingDoctorId;
        this.createdAt = LocalDateTime.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getPatientId() { return patientId; }
    public void setPatientId(String patientId) { this.patientId = patientId; }

    public String getEncounterType() { return encounterType; }
    public void setEncounterType(String encounterType) { this.encounterType = encounterType; }

    public LocalDateTime getAdmissionDate() { return admissionDate; }
    public void setAdmissionDate(LocalDateTime admissionDate) { this.admissionDate = admissionDate; }

    public LocalDateTime getDischargeDate() { return dischargeDate; }
    public void setDischargeDate(LocalDateTime dischargeDate) { this.dischargeDate = dischargeDate; }

    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }

    public String getFacility() { return facility; }
    public void setFacility(String facility) { this.facility = facility; }

    public String getAttendingDoctorId() { return attendingDoctorId; }
    public void setAttendingDoctorId(String attendingDoctorId) { this.attendingDoctorId = attendingDoctorId; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
