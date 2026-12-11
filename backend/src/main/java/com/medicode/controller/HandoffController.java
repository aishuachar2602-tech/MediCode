package com.medicode.controller;

import com.medicode.model.CodingRecord;
import com.medicode.model.HandoffRecord;
import com.medicode.service.FinalizationAndHandoffService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/handoff")
public class HandoffController {

    private final FinalizationAndHandoffService handoffService;

    public HandoffController(FinalizationAndHandoffService handoffService) {
        this.handoffService = handoffService;
    }

    @PostMapping("/finalize/{reportId}")
    public ResponseEntity<?> finalizeCoding(@PathVariable String reportId,
                                            @RequestParam String coderId,
                                            @RequestBody(required = false) Map<String, String> body) {
        String summaryNotes = body != null ? body.get("summaryNotes") : null;
        try {
            CodingRecord finalized = handoffService.finalizeCoding(reportId, coderId, summaryNotes);
            return ResponseEntity.ok(finalized);
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/submit")
    public ResponseEntity<?> submitToNextStage(@RequestBody Map<String, String> body) {
        String reportId = body.get("reportId");
        String coderId = body.get("coderId");
        String destination = body.get("destination");
        String notes = body.get("notes");

        try {
            HandoffRecord record = handoffService.submitToNextStage(reportId, coderId, destination, notes);
            return ResponseEntity.ok(record);
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/report/{reportId}")
    public ResponseEntity<?> getHandoffForReport(@PathVariable String reportId) {
        return handoffService.getHandoffByReportId(reportId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/list")
    public ResponseEntity<?> getAllHandoffs() {
        return ResponseEntity.ok(handoffService.getAllHandoffs());
    }
}
