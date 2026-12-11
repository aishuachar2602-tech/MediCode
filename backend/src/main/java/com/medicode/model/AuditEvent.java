package com.medicode.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "audit_events", indexes = {
    @Index(name = "idx_audit_entity", columnList = "entity_id"),
    @Index(name = "idx_audit_user", columnList = "performed_by"),
    @Index(name = "idx_audit_time", columnList = "timestamp")
})
public class AuditEvent {

    @Id
    @Column(name = "id", length = 32, nullable = false, unique = true)
    private String id; // AUD-XXXXX

    @Column(name = "entity_type", length = 40, nullable = false)
    private String entityType; // REPORT, CODE_ASSIGNMENT, QUERY, REVIEW, HANDOFF, USER

    @Column(name = "entity_id", length = 32, nullable = false)
    private String entityId;

    @Column(name = "action", length = 60, nullable = false)
    private String action;

    @Column(name = "performed_by", length = 32, nullable = false)
    private String performedBy; // User ID

    @Column(name = "user_role", length = 30)
    private String userRole;

    @Lob
    @Column(name = "details", columnDefinition = "TEXT")
    private String details;

    @Column(name = "timestamp", nullable = false)
    private LocalDateTime timestamp = LocalDateTime.now();

    public AuditEvent() {}

    public AuditEvent(String id, String entityType, String entityId, String action, String performedBy, String userRole, String details) {
        this.id = id;
        this.entityType = entityType;
        this.entityId = entityId;
        this.action = action;
        this.performedBy = performedBy;
        this.userRole = userRole;
        this.details = details;
        this.timestamp = LocalDateTime.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getEntityType() { return entityType; }
    public void setEntityType(String entityType) { this.entityType = entityType; }

    public String getEntityId() { return entityId; }
    public void setEntityId(String entityId) { this.entityId = entityId; }

    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }

    public String getPerformedBy() { return performedBy; }
    public void setPerformedBy(String performedBy) { this.performedBy = performedBy; }

    public String getUserRole() { return userRole; }
    public void setUserRole(String userRole) { this.userRole = userRole; }

    public String getDetails() { return details; }
    public void setDetails(String details) { this.details = details; }

    public LocalDateTime getTimestamp() { return timestamp; }
    public void setTimestamp(LocalDateTime timestamp) { this.timestamp = timestamp; }
}
