package com.medicode.repository;

import com.medicode.model.ClarificationQuery;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ClarificationQueryRepository extends JpaRepository<ClarificationQuery, String> {
    List<ClarificationQuery> findByReportId(String reportId);
    List<ClarificationQuery> findByDoctorId(String doctorId);
    List<ClarificationQuery> findByCoderId(String coderId);
    List<ClarificationQuery> findByStatus(String status);
    List<ClarificationQuery> findAllByOrderByCreatedAtDesc();
}
