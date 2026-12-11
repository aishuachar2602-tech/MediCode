package com.medicode.service;

import com.medicode.model.ClinicalReport;
import com.medicode.model.ReportVersion;
import com.medicode.repository.ClinicalReportRepository;
import com.medicode.repository.ReportVersionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class ReportService {

    private final ClinicalReportRepository reportRepository;
    private final ReportVersionRepository versionRepository;
    private final IdGeneratorService idGeneratorService;
    private final AuditService auditService;
    private final com.medicode.repository.UserRepository userRepository;

    public ReportService(ClinicalReportRepository reportRepository,
                         ReportVersionRepository versionRepository,
                         IdGeneratorService idGeneratorService,
                         AuditService auditService,
                         com.medicode.repository.UserRepository userRepository) {
        this.reportRepository = reportRepository;
        this.versionRepository = versionRepository;
        this.idGeneratorService = idGeneratorService;
        this.auditService = auditService;
        this.userRepository = userRepository;
    }

    public String generateUniqueReportCode() {
        return idGeneratorService.generateReportId();
    }

    public boolean isReportCodeAvailable(String code) {
        if (code == null || code.trim().isEmpty()) return false;
        String trimmed = code.trim();
        return !reportRepository.existsByIdIgnoreCase(trimmed) && !reportRepository.existsByReportNumberIgnoreCase(trimmed);
    }

    @Transactional
    public ClinicalReport createReport(ClinicalReport report, boolean submitForCoding, String userRole) {
        String requestedCode = null;
        if (report.getReportNumber() != null && !report.getReportNumber().trim().isEmpty()) {
            requestedCode = report.getReportNumber().trim();
        } else if (report.getId() != null && !report.getId().trim().isEmpty()) {
            requestedCode = report.getId().trim();
        }

        if (requestedCode != null) {
            if (reportRepository.existsByIdIgnoreCase(requestedCode) || reportRepository.existsByReportNumberIgnoreCase(requestedCode)) {
                throw new IllegalArgumentException("Report number '" + requestedCode + "' is already in use. It must be unique.");
            }
            report.setId(requestedCode);
            report.setReportNumber(requestedCode);
        } else {
            String gen = idGeneratorService.generateReportId();
            report.setId(gen);
            report.setReportNumber(gen);
        }

        if (submitForCoding && report.getAssignedCoderId() != null && !report.getAssignedCoderId().trim().isEmpty()) {
            validateSubmitterCoderDepartmentMatch(report.getUploaderId(), report.getDoctorId(), report.getAssignedCoderId());
        }

        if (submitForCoding) {
            if (report.isRequiresCoding()) {
                report.setStatus("PENDING_CODING");
                report.setSubmittedAt(LocalDateTime.now());
            } else {
                report.setStatus("FINALIZED_NO_CODING");
            }
        } else {
            report.setStatus("DRAFT");
        }

        report.setCurrentVersion(1);
        report.setCreatedAt(LocalDateTime.now());
        report.setUpdatedAt(LocalDateTime.now());

        ClinicalReport saved = reportRepository.save(report);

        // Save initial version
        ReportVersion v1 = new ReportVersion(saved.getId(), 1, saved.getTitle(), saved.getContent(), saved.getUploaderId(), "Initial creation");
        versionRepository.save(v1);

        String action = submitForCoding ? "REPORT_SUBMITTED" : "REPORT_DRAFT_SAVED";
        auditService.logEvent("REPORT", saved.getId(), action, saved.getUploaderId(), userRole,
                "Report " + saved.getId() + " created with type " + saved.getReportType() + " (Doctor: " + saved.getDoctorId() + ", Requires Coding: " + saved.isRequiresCoding() + ")");

        return saved;
    }

    @Transactional
    public ClinicalReport updateReport(String reportId, String updatedTitle, String updatedContent, String modifiedBy, String userRole, String reason, boolean submitNow) {
        return updateReport(reportId, updatedTitle, updatedContent, modifiedBy, userRole, reason, submitNow, null, null, null, null, null, null);
    }

    @Transactional
    public ClinicalReport updateReport(
            String reportId, String updatedTitle, String updatedContent, String modifiedBy, String userRole, String reason, boolean submitNow,
            String reportType, Boolean requiresCoding, String assignedCoderId,
            String attachmentFileName, String attachmentFileType, String attachmentData
    ) {
        ClinicalReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new IllegalArgumentException("Report not found: " + reportId));

        if (updatedTitle != null && !updatedTitle.trim().isEmpty()) {
            report.setTitle(updatedTitle.trim());
        }
        if (updatedContent != null) {
            report.setContent(updatedContent);
        }
        if (reportType != null && !reportType.trim().isEmpty()) {
            report.setReportType(reportType);
        }
        if (requiresCoding != null) {
            report.setRequiresCoding(requiresCoding);
        }
        if (attachmentFileName != null) {
            report.setAttachmentFileName(attachmentFileName);
            report.setAttachmentFileType(attachmentFileType);
            report.setAttachmentData(attachmentData);
        }

        if (assignedCoderId != null) {
            if (!assignedCoderId.trim().isEmpty()) {
                report.setAssignedCoderId(assignedCoderId.trim());
            } else {
                report.setAssignedCoderId(null);
            }
        }

        // Save previous content as historical version
        ReportVersion previousVersion = new ReportVersion(
                report.getId(),
                report.getCurrentVersion(),
                report.getTitle(),
                report.getContent(),
                modifiedBy,
                reason != null && !reason.isEmpty() ? reason : (submitNow ? "Submitted for coding from draft" : "Draft updated")
        );
        versionRepository.save(previousVersion);

        // Increment version
        report.setCurrentVersion(report.getCurrentVersion() + 1);
        report.setUpdatedAt(LocalDateTime.now());

        if (submitNow) {
            if (report.isRequiresCoding()) {
                report.setStatus("PENDING_CODING");
                report.setSubmittedAt(LocalDateTime.now());
            } else {
                report.setStatus("FINALIZED_NO_CODING");
            }
            auditService.logEvent("REPORT", report.getId(), "REPORT_SUBMITTED", modifiedBy, userRole,
                    "Report " + (report.getReportNumber() != null ? report.getReportNumber() : report.getId()) +
                    " submitted for coding from draft. Version: " + report.getCurrentVersion());
        } else {
            auditService.logEvent("REPORT", report.getId(), "REPORT_DRAFT_SAVED", modifiedBy, userRole,
                    "Draft " + (report.getReportNumber() != null ? report.getReportNumber() : report.getId()) +
                    " updated. Version: " + report.getCurrentVersion());
        }

        return reportRepository.save(report);
    }

    public Optional<ClinicalReport> getReportById(String reportId) {
        return reportRepository.findById(reportId);
    }

    public List<ClinicalReport> getAllReports() {
        return reportRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<ClinicalReport> getReportsByDoctor(String doctorId) {
        return reportRepository.findByDoctorId(doctorId);
    }

    public List<ClinicalReport> getReportsByUploader(String uploaderId) {
        return reportRepository.findByUploaderId(uploaderId);
    }

    public List<ClinicalReport> getCodingQueue() {
        return getCodingQueue(null);
    }

    public List<ClinicalReport> getCodingQueue(String coderId) {
        return reportRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(ClinicalReport::isRequiresCoding)
                .filter(r -> !"DRAFT".equals(r.getStatus()) && !"FINALIZED_NO_CODING".equals(r.getStatus()))
                .sorted((a, b) -> {
                    boolean aDone = "SUBMITTED".equalsIgnoreCase(a.getStatus()) || "CODING_COMPLETED".equalsIgnoreCase(a.getStatus()) || "SENT_TO_NEXT_STAGE".equalsIgnoreCase(a.getStatus());
                    boolean bDone = "SUBMITTED".equalsIgnoreCase(b.getStatus()) || "CODING_COMPLETED".equalsIgnoreCase(b.getStatus()) || "SENT_TO_NEXT_STAGE".equalsIgnoreCase(b.getStatus());
                    if (!aDone && bDone) return -1;
                    if (aDone && !bDone) return 1;
                    // Prioritize reports specifically assigned to this coder
                    if (coderId != null && !coderId.trim().isEmpty()) {
                        boolean aMine = coderId.equalsIgnoreCase(a.getAssignedCoderId());
                        boolean bMine = coderId.equalsIgnoreCase(b.getAssignedCoderId());
                        if (aMine && !bMine) return -1;
                        if (!aMine && bMine) return 1;
                    }
                    return b.getCreatedAt().compareTo(a.getCreatedAt());
                })
                .toList();
    }

    public List<ReportVersion> getReportVersions(String reportId) {
        return versionRepository.findByReportIdOrderByVersionNumberDesc(reportId);
    }

    @Transactional
    public ClinicalReport assignCoder(String reportId, String coderId, String performedBy, String userRole) {
        ClinicalReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new IllegalArgumentException("Report not found: " + reportId));

        if (coderId != null && !coderId.trim().isEmpty()) {
            validateSubmitterCoderDepartmentMatch(report.getUploaderId(), report.getDoctorId(), coderId);
        }

        report.setAssignedCoderId(coderId != null && !coderId.trim().isEmpty() ? coderId.trim() : null);
        if ("PENDING_CODING".equals(report.getStatus())) {
            report.setStatus("IN_PROGRESS");
        }
        report.setUpdatedAt(LocalDateTime.now());
        ClinicalReport saved = reportRepository.save(report);

        auditService.logEvent("REPORT", reportId, "CODER_ASSIGNED", performedBy, userRole,
                "Assigned coder " + coderId + " to report " + reportId);
        return saved;
    }

    public void validateSubmitterCoderDepartmentMatch(String uploaderId, String doctorId, String coderId) {
        if (coderId == null || coderId.trim().isEmpty()) return;
        com.medicode.model.User coder = userRepository.findById(coderId.trim())
                .orElseThrow(() -> new IllegalArgumentException("Medical coder not found: " + coderId));

        String coderDept = coder.getDepartment();
        if (coderDept == null || coderDept.trim().isEmpty()) {
            return;
        }

        String submitterId = (uploaderId != null && !uploaderId.trim().isEmpty()) ? uploaderId.trim() : doctorId;
        if (submitterId == null || submitterId.trim().isEmpty()) return;

        com.medicode.model.User submitter = userRepository.findById(submitterId).orElse(null);
        if (submitter == null && doctorId != null) {
            submitter = userRepository.findById(doctorId.trim()).orElse(null);
        }

        if (submitter != null) {
            String submitterDept = submitter.getDepartment();
            if (submitterDept != null && !submitterDept.trim().isEmpty()) {
                if (!isSameDepartment(submitterDept, coderDept)) {
                    throw new IllegalArgumentException("Department mismatch: Report submitter is in '" + submitterDept 
                            + "', but selected coder is in '" + coderDept + "'. The report submitter can only send reports to a coder in the same department.");
                }
            }
        }
    }

    public static boolean isSameDepartment(String d1, String d2) {
        if (d1 == null || d2 == null) return false;
        String s1 = d1.trim().toLowerCase().replaceAll("[^a-z0-9]", "");
        String s2 = d2.trim().toLowerCase().replaceAll("[^a-z0-9]", "");
        if (s1.equals(s2)) return true;
        if (s1.contains(s2) || s2.contains(s1)) return true;
        if (s1.contains("general") && s2.contains("general")) return true;
        return false;
    }
}
