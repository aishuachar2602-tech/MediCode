package com.medicode.controller;

import com.medicode.model.CodingReview;
import com.medicode.service.QualityReviewService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/reviews")
public class QualityReviewController {

    private final QualityReviewService reviewService;

    public QualityReviewController(QualityReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping("/queue")
    public ResponseEntity<?> getReviewQueue() {
        return ResponseEntity.ok(reviewService.getSupervisorReviewQueue());
    }

    @PostMapping("/submit/{reportId}")
    public ResponseEntity<?> submitForReview(@PathVariable String reportId,
                                            @RequestParam String coderId,
                                            @RequestParam(required = false) String supervisorId) {
        try {
            return ResponseEntity.ok(reviewService.submitForReview(reportId, coderId, supervisorId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/decide")
    public ResponseEntity<?> completeReview(@RequestBody Map<String, String> body) {
        String reportId = body.get("reportId");
        String supervisorId = body.get("supervisorId");
        String decision = body.get("decision"); // APPROVED, RETURNED_FOR_CORRECTION
        String reviewNotes = body.get("reviewNotes");
        String correctionReasons = body.get("correctionReasons");

        try {
            CodingReview review = reviewService.completeReview(reportId, supervisorId, decision, reviewNotes, correctionReasons);
            return ResponseEntity.ok(review);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/report/{reportId}")
    public ResponseEntity<?> getReviewsForReport(@PathVariable String reportId) {
        return ResponseEntity.ok(reviewService.getReviewsForReport(reportId));
    }
}
