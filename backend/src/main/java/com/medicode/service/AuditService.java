package com.medicode.service;

import com.medicode.model.AuditEvent;
import com.medicode.repository.AuditEventRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AuditService {

    private final AuditEventRepository auditEventRepository;
    private final IdGeneratorService idGeneratorService;

    public AuditService(AuditEventRepository auditEventRepository, IdGeneratorService idGeneratorService) {
        this.auditEventRepository = auditEventRepository;
        this.idGeneratorService = idGeneratorService;
    }

    public AuditEvent logEvent(String entityType, String entityId, String action, String performedBy, String userRole, String details) {
        String auditId = idGeneratorService.generateAuditId();
        AuditEvent event = new AuditEvent(auditId, entityType, entityId, action, performedBy != null ? performedBy : "SYSTEM", userRole, details);
        return auditEventRepository.save(event);
    }

    public List<AuditEvent> getEventsForEntity(String entityId) {
        return auditEventRepository.findByEntityIdOrderByTimestampDesc(entityId);
    }

    public List<AuditEvent> getAllEvents() {
        return auditEventRepository.findAllByOrderByTimestampDesc();
    }
}
