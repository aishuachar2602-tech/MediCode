package com.medicode.controller;

import com.medicode.service.AuditService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/audit")
public class AuditController {

    private final AuditService auditService;

    public AuditController(AuditService auditService) {
        this.auditService = auditService;
    }

    @GetMapping("/entity/{entityId}")
    public ResponseEntity<?> getAuditForEntity(@PathVariable String entityId) {
        return ResponseEntity.ok(auditService.getEventsForEntity(entityId));
    }

    @GetMapping("/all")
    public ResponseEntity<?> getAllAuditEvents() {
        return ResponseEntity.ok(auditService.getAllEvents());
    }
}
