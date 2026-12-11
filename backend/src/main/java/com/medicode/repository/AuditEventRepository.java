package com.medicode.repository;

import com.medicode.model.AuditEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AuditEventRepository extends JpaRepository<AuditEvent, String> {
    List<AuditEvent> findByEntityIdOrderByTimestampDesc(String entityId);
    List<AuditEvent> findAllByOrderByTimestampDesc();
}
