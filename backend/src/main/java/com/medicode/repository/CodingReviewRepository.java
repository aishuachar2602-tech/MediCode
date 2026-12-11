package com.medicode.repository;

import com.medicode.model.CodingReview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CodingReviewRepository extends JpaRepository<CodingReview, String> {
    List<CodingReview> findByReportId(String reportId);
    List<CodingReview> findBySupervisorId(String supervisorId);
    List<CodingReview> findAllByOrderByReviewedAtDesc();
}
