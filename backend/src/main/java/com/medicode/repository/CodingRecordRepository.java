package com.medicode.repository;

import com.medicode.model.CodingRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CodingRecordRepository extends JpaRepository<CodingRecord, String> {
    Optional<CodingRecord> findByReportId(String reportId);
}
