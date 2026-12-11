package com.medicode.controller;

import com.medicode.model.ClarificationQuery;
import com.medicode.service.ClarificationQueryService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/queries")
public class QueryController {

    private final ClarificationQueryService queryService;

    public QueryController(ClarificationQueryService queryService) {
        this.queryService = queryService;
    }

    @PostMapping
    public ResponseEntity<?> createQuery(@RequestParam String coderId, @RequestBody ClarificationQuery query) {
        try {
            ClarificationQuery created = queryService.createQuery(query, coderId);
            return ResponseEntity.status(HttpStatus.CREATED).body(created);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/respond")
    public ResponseEntity<?> respondToQuery(@PathVariable String id, @RequestBody Map<String, String> body) {
        String doctorId = body.get("doctorId");
        String responseText = body.get("responseText");
        String supplementaryNote = body.get("supplementaryNote");

        if (responseText == null || responseText.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Clarification response text is required."));
        }

        try {
            ClarificationQuery updated = queryService.respondToQuery(id, doctorId, responseText, supplementaryNote);
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/resolve")
    public ResponseEntity<?> resolveQuery(@PathVariable String id, @RequestBody Map<String, String> body) {
        String coderId = body.get("coderId");
        String resolutionNote = body.get("resolutionNote");

        try {
            ClarificationQuery resolved = queryService.resolveQuery(id, coderId, resolutionNote != null ? resolutionNote : "Resolved by coder");
            return ResponseEntity.ok(resolved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/re-clarify")
    public ResponseEntity<?> reClarify(@PathVariable String id, @RequestBody Map<String, String> body) {
        String coderId = body.get("coderId");
        String followUpQuestion = body.get("followUpQuestion");

        try {
            ClarificationQuery updated = queryService.reClarify(id, coderId, followUpQuestion);
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping
    public ResponseEntity<?> getAllQueries(@RequestParam(required = false) String doctorId,
                                           @RequestParam(required = false) String coderId,
                                           @RequestParam(required = false) String reportId) {
        if (reportId != null && !reportId.isEmpty()) {
            return ResponseEntity.ok(queryService.getQueriesForReport(reportId));
        }
        if (doctorId != null && !doctorId.isEmpty()) {
            return ResponseEntity.ok(queryService.getQueriesForDoctor(doctorId));
        }
        if (coderId != null && !coderId.isEmpty()) {
            return ResponseEntity.ok(queryService.getQueriesForCoder(coderId));
        }
        return ResponseEntity.ok(queryService.getAllQueries());
    }

    @GetMapping("/report/{reportId}")
    public ResponseEntity<?> getQueriesForReport(@PathVariable String reportId) {
        return ResponseEntity.ok(queryService.getQueriesForReport(reportId));
    }
}
