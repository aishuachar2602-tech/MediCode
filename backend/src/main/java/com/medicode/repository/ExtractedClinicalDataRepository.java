package com.medicode.repository;

import com.medicode.model.ExtractedClinicalData;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ExtractedClinicalDataRepository extends JpaRepository<ExtractedClinicalData, Long> {
    Optional<ExtractedClinicalData> findByReportId(String reportId);
}
