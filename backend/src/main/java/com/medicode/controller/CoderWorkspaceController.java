package com.medicode.controller;

import com.medicode.dto.ValidationResult;
import com.medicode.model.CodeAssignment;
import com.medicode.model.CodingRecord;
import com.medicode.model.ExtractedClinicalData;
import com.medicode.service.ClinicalExtractionService;
import com.medicode.service.CodingWorkflowService;
import com.medicode.service.IcdCatalogueService;
import com.medicode.service.ReportService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import com.medicode.model.IcdCode;
import com.medicode.service.FinalizationAndHandoffService;
import java.util.Map;

@RestController
@RequestMapping("/api/coder")
public class CoderWorkspaceController {

    private final ReportService reportService;
    private final CodingWorkflowService codingWorkflowService;
    private final ClinicalExtractionService extractionService;
    private final IcdCatalogueService icdCatalogueService;
    private final FinalizationAndHandoffService handoffService;

    public CoderWorkspaceController(ReportService reportService,
                                   CodingWorkflowService codingWorkflowService,
                                   ClinicalExtractionService extractionService,
                                   IcdCatalogueService icdCatalogueService,
                                   FinalizationAndHandoffService handoffService) {
        this.reportService = reportService;
        this.codingWorkflowService = codingWorkflowService;
        this.extractionService = extractionService;
        this.icdCatalogueService = icdCatalogueService;
        this.handoffService = handoffService;
    }

    @GetMapping("/queue")
    public ResponseEntity<?> getCodingQueue(@RequestParam(required = false) String coderId) {
        return ResponseEntity.ok(reportService.getCodingQueue(coderId));
    }

    @GetMapping("/record/{reportId}")
    public ResponseEntity<?> getOrCreateRecord(@PathVariable String reportId, @RequestParam(required = false) String coderId) {
        CodingRecord record = codingWorkflowService.getOrCreateCodingRecord(reportId, coderId != null ? coderId : "UNASSIGNED");
        return ResponseEntity.ok(record);
    }

    @GetMapping("/extract/{reportId}")
    public ResponseEntity<?> getExtractedData(@PathVariable String reportId) {
        return extractionService.getByReportId(reportId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.ok(new ExtractedClinicalData()));
    }

    @PostMapping("/extract")
    public ResponseEntity<?> saveExtractedData(@RequestBody ExtractedClinicalData data) {
        return ResponseEntity.ok(extractionService.saveExtraction(data));
    }

    @PostMapping("/analyze-gaps")
    public ResponseEntity<?> analyzeDocumentationGaps(@RequestBody Map<String, String> body) {
        String content = body.get("content");
        List<String> gaps = extractionService.analyzeDocumentationGaps(content);
        return ResponseEntity.ok(Map.of("gaps", gaps));
    }

    @GetMapping("/icd-search")
    public ResponseEntity<?> searchIcdCodes(@RequestParam(required = false, defaultValue = "") String query) {
        return ResponseEntity.ok(icdCatalogueService.searchCodes(query));
    }

    @GetMapping("/assignments/{codingRecordId}")
    public ResponseEntity<?> getAssignments(@PathVariable String codingRecordId) {
        return ResponseEntity.ok(codingWorkflowService.getCodeAssignments(codingRecordId));
    }

    @PostMapping("/assignments")
    public ResponseEntity<?> addOrUpdateAssignment(@RequestParam String codingRecordId,
                                                   @RequestParam String coderId,
                                                   @RequestBody CodeAssignment assignment) {
        try {
            CodeAssignment saved = codingWorkflowService.addOrUpdateCodeAssignment(codingRecordId, assignment, coderId);
            return ResponseEntity.ok(saved);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/assignments/{assignmentId}")
    public ResponseEntity<?> removeAssignment(@PathVariable Long assignmentId, @RequestParam String coderId) {
        codingWorkflowService.removeCodeAssignment(assignmentId, coderId);
        return ResponseEntity.ok(Map.of("message", "Assignment removed"));
    }

    @GetMapping("/validate/{reportId}")
    public ResponseEntity<?> validateCoding(@PathVariable String reportId) {
        ValidationResult result = codingWorkflowService.validateCodingCompliance(reportId);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/submit-coding/{reportId}")
    public ResponseEntity<?> submitCoding(@PathVariable String reportId,
                                         @RequestParam String coderId,
                                         @RequestBody(required = false) Map<String, String> body) {
        String summaryNotes = body != null ? body.get("summaryNotes") : null;
        try {
            CodingRecord result = handoffService.submitCodingByCoder(reportId, coderId, summaryNotes);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/save-icd")
    public ResponseEntity<?> saveIcdCode(@RequestBody IcdCode code) {
        return ResponseEntity.ok(icdCatalogueService.saveOrUpdateCode(code));
    }
}
