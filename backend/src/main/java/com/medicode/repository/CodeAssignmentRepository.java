package com.medicode.repository;

import com.medicode.model.CodeAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CodeAssignmentRepository extends JpaRepository<CodeAssignment, Long> {
    List<CodeAssignment> findByCodingRecordIdOrderBySequenceOrderAsc(String codingRecordId);
    void deleteByCodingRecordId(String codingRecordId);
}
