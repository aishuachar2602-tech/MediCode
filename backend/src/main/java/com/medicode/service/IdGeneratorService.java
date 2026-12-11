package com.medicode.service;

import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class IdGeneratorService {

    private final SecureRandom random = new SecureRandom();
    private final AtomicInteger counter = new AtomicInteger(1000);

    public String generateId(String prefix) {
        int r = 10000 + random.nextInt(90000);
        int c = counter.incrementAndGet() % 1000;
        return String.format("%s-%d%03d", prefix, r, c);
    }

    public String generateDoctorId() { return generateId("DOC"); }
    public String generateCoderId() { return generateId("CDR"); }
    public String generateStaffId() { return generateId("STF"); }
    public String generateSupervisorId() { return generateId("SUP"); }
    public String generateAdminId() { return generateId("ADM"); }

    public String generatePatientId() { return generateId("PAT"); }
    public String generateEncounterId() { return generateId("ENC"); }
    public String generateReportId() { return generateId("RPT"); }
    public String generateCodingRecordId() { return generateId("CR"); }
    public String generateQueryId() { return generateId("QRY"); }
    public String generateReviewId() { return generateId("REV"); }
    public String generateHandoffId() { return generateId("HND"); }
    public String generateAuditId() { return generateId("AUD"); }
}
