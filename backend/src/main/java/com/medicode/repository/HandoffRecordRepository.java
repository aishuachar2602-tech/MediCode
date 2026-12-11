package com.medicode.repository;

import com.medicode.model.HandoffRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface HandoffRecordRepository extends JpaRepository<HandoffRecord, String> {
    Optional<HandoffRecord> findByReportId(String reportId);
    List<HandoffRecord> findAllByOrderByHandoffTimestampDesc();
}
