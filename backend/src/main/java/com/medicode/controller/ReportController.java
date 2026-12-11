package com.medicode.controller;

import com.medicode.model.ClinicalReport;
import com.medicode.service.ReportService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/generate-code")
    public ResponseEntity<?> generateReportCode() {
        return ResponseEntity.ok(Map.of("reportCode", reportService.generateUniqueReportCode()));
    }

    @GetMapping("/check-code")
    public ResponseEntity<?> checkCodeAvailability(@RequestParam String code) {
        boolean available = reportService.isReportCodeAvailable(code);
        return ResponseEntity.ok(Map.of("code", code, "available", available));
    }

    @PostMapping
    public ResponseEntity<?> createReport(@RequestBody Map<String, Object> payload) {
        try {
            ClinicalReport report = new ClinicalReport();
            if (payload.containsKey("id") && payload.get("id") != null && !((String) payload.get("id")).trim().isEmpty()) {
                report.setId(((String) payload.get("id")).trim());
                report.setReportNumber(((String) payload.get("id")).trim());
            } else if (payload.containsKey("reportNumber") && payload.get("reportNumber") != null && !((String) payload.get("reportNumber")).trim().isEmpty()) {
                report.setId(((String) payload.get("reportNumber")).trim());
                report.setReportNumber(((String) payload.get("reportNumber")).trim());
            }
            report.setPatientId((String) payload.get("patientId"));
            report.setEncounterId((String) payload.get("encounterId"));
            report.setDoctorId((String) payload.get("doctorId"));
            report.setUploaderId((String) payload.get("uploaderId"));
            report.setReportType((String) payload.get("reportType"));
            report.setTitle((String) payload.get("title"));
            String content = (String) payload.get("content");
            String attachmentFileName = (String) payload.get("attachmentFileName");
            if ((content == null || content.trim().isEmpty()) && attachmentFileName != null && !attachmentFileName.trim().isEmpty()) {
                content = "[Clinical documentation provided in attached file: " + attachmentFileName.trim() + "]";
            }
            report.setContent(content != null ? content : "");

            if (payload.containsKey("requiresCoding")) {
                report.setRequiresCoding((Boolean) payload.get("requiresCoding"));
            }
            if (payload.containsKey("attachmentFileName")) {
                report.setAttachmentFileName((String) payload.get("attachmentFileName"));
            }
            if (payload.containsKey("attachmentFileType")) {
                report.setAttachmentFileType((String) payload.get("attachmentFileType"));
            }
            if (payload.containsKey("attachmentData")) {
                report.setAttachmentData((String) payload.get("attachmentData"));
            }
            if (payload.containsKey("assignedCoderId") && payload.get("assignedCoderId") != null) {
                report.setAssignedCoderId((String) payload.get("assignedCoderId"));
            }

            boolean submitForCoding = Boolean.TRUE.equals(payload.get("submitForCoding"));
            String userRole = (String) payload.getOrDefault("userRole", "DOCTOR");

            ClinicalReport created = reportService.createReport(report, submitForCoding, userRole);
            return ResponseEntity.status(HttpStatus.CREATED).body(created);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping
    public ResponseEntity<?> getReports(@RequestParam(required = false) String doctorId,
                                        @RequestParam(required = false) String uploaderId) {
        if (doctorId != null && !doctorId.isEmpty()) {
            return ResponseEntity.ok(reportService.getReportsByDoctor(doctorId));
        }
        if (uploaderId != null && !uploaderId.isEmpty()) {
            return ResponseEntity.ok(reportService.getReportsByUploader(uploaderId));
        }
        return ResponseEntity.ok(reportService.getAllReports());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getReportById(@PathVariable String id) {
        return reportService.getReportById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateReport(@PathVariable String id, @RequestBody Map<String, Object> payload) {
        try {
            String updatedTitle = (String) payload.get("title");
            String updatedContent = (String) payload.get("content");
            String attachmentFileName = (String) payload.get("attachmentFileName");
            if ((updatedContent == null || updatedContent.trim().isEmpty()) && attachmentFileName != null && !attachmentFileName.trim().isEmpty()) {
                updatedContent = "[Clinical documentation provided in attached file: " + attachmentFileName.trim() + "]";
            }
            String modifiedBy = (String) payload.get("modifiedBy");
            String userRole = (String) payload.getOrDefault("userRole", "DOCTOR");
            String reason = (String) payload.get("reason");
            boolean submitNow = Boolean.TRUE.equals(payload.get("submitNow"));
            String reportType = (String) payload.get("reportType");
            Boolean requiresCoding = payload.containsKey("requiresCoding") ? (Boolean) payload.get("requiresCoding") : null;
            String assignedCoderId = (String) payload.get("assignedCoderId");
            String attachmentFileType = (String) payload.get("attachmentFileType");
            String attachmentData = (String) payload.get("attachmentData");

            ClinicalReport updated = reportService.updateReport(
                    id, updatedTitle, updatedContent, modifiedBy, userRole, reason, submitNow,
                    reportType, requiresCoding, assignedCoderId,
                    attachmentFileName, attachmentFileType, attachmentData
            );
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}/versions")
    public ResponseEntity<?> getVersions(@PathVariable String id) {
        return ResponseEntity.ok(reportService.getReportVersions(id));
    }

    @PostMapping("/{id}/assign-coder")
    public ResponseEntity<?> assignCoder(@PathVariable String id, @RequestBody Map<String, String> body) {
        String coderId = body.get("coderId");
        String performedBy = body.get("performedBy");
        String userRole = body.getOrDefault("userRole", "CODER");
        return ResponseEntity.ok(reportService.assignCoder(id, coderId, performedBy, userRole));
    }

    @GetMapping("/templates")
    public ResponseEntity<?> getTemplates() {
        Map<String, String> templates = new HashMap<>();
        templates.put("OUTPATIENT_CONSULTATION",
                "Chief Complaint:\n" +
                "History of Present Illness:\n" +
                "Review of Systems:\n" +
                "Physical Examination:\n" +
                "  - General:\n" +
                "  - Cardiovascular:\n" +
                "  - Respiratory:\n" +
                "Assessment & Clinical Impressions:\n" +
                "  1. \n" +
                "Plan & Medications:\n");

        templates.put("ADMISSION_HP",
                "Reason for Admission:\n" +
                "History of Present Illness (HPI):\n" +
                "Past Medical History:\n" +
                "Medications & Allergies:\n" +
                "Physical Examination:\n" +
                "  - Vitals: BP:    HR:    RR:    SpO2:\n" +
                "  - Systemic Findings:\n" +
                "Diagnostic Results / Labs:\n" +
                "Primary Working Diagnosis:\n" +
                "Secondary Comorbidities:\n" +
                "Inpatient Care Plan:\n");

        templates.put("PROGRESS_NOTE",
                "Subjective:\n" +
                "  - Patient symptoms, overnight events, pain levels:\n" +
                "Objective:\n" +
                "  - Vitals, physical exam, latest laboratory/imaging:\n" +
                "Assessment:\n" +
                "  - Clinical progress on active diagnoses:\n" +
                "Plan:\n" +
                "  - Active interventions, medication adjustments, discharge planning:\n");

        templates.put("DISCHARGE_SUMMARY",
                "Admission Date:\n" +
                "Discharge Date:\n" +
                "Primary Discharge Diagnosis:\n" +
                "Secondary Diagnoses / Comorbidities:\n" +
                "Hospital Course Summary:\n" +
                "Procedures Performed:\n" +
                "Condition at Discharge:\n" +
                "Discharge Medications & Follow-up Instructions:\n");

        templates.put("SPECIALIST_CONSULTATION",
                "Reason for Consultation:\n" +
                "Consulting Specialty:\n" +
                "Clinical History:\n" +
                "Specialized Examination Findings:\n" +
                "Expert Diagnostic Assessment:\n" +
                "Recommendations / Procedural Needs:\n");

        templates.put("EMERGENCY_EVALUATION",
                "Triage Acuity Level:\n" +
                "Emergency Presentation:\n" +
                "Time of Arrival:\n" +
                "Immediate Resuscitation / Stabilizing Interventions:\n" +
                "Emergency Physician Exam:\n" +
                "Emergency Assessment & Rule-Outs:\n" +
                "Disposition (Admit / Discharge / Transfer):\n");

        return ResponseEntity.ok(templates);
    }
}
