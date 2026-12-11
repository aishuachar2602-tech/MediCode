package com.medicode.repository;

import com.medicode.model.ClinicalReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ClinicalReportRepository extends JpaRepository<ClinicalReport, String> {
    List<ClinicalReport> findByStatus(String status);
    List<ClinicalReport> findByDoctorId(String doctorId);
    List<ClinicalReport> findByUploaderId(String uploaderId);
    List<ClinicalReport> findByAssignedCoderId(String coderId);
    List<ClinicalReport> findByRequiresCodingTrue();
    List<ClinicalReport> findAllByOrderByCreatedAtDesc();

    boolean existsByIdIgnoreCase(String id);
    boolean existsByReportNumberIgnoreCase(String reportNumber);
}
