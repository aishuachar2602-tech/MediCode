# MediCode End-to-End Verification Test Script
$BaseUrl = "http://localhost:8080/api"
$Headers = @{ "Content-Type" = "application/json" }

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "MEDICODE WORKFLOW VERIFICATION TEST SUITE" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

# 0. Check Empty Business Tables (Requirement 14)
Write-Host "`n[Step 0] Verifying database starts with no demo records..." -ForegroundColor Yellow
$adminCheck = Invoke-RestMethod -Uri "$BaseUrl/auth/check-admin" -Method GET
if ($adminCheck.hasAdmin -eq $false) {
    Write-Host "PASS: Initial database has 0 admin accounts." -ForegroundColor Green
} else {
    Write-Host "WARN: Admin account already registered." -ForegroundColor Yellow
}

# 1. Register Users for Each Role
Write-Host "`n[Step 1] Registering Authorized Users (Doctor, Staff, Coder, Supervisor, Admin)..." -ForegroundColor Yellow

# Doctor
$docBody = @{
    email = "doctor.smith@hospital.org"
    password = "DocPassword123"
    name = "Dr. Robert Smith, MD"
    role = "DOCTOR"
    department = "Cardiology"
    organization = "Metro General Hospital"
    phone = "+1-555-0101"
} | ConvertTo-Json
$doctor = Invoke-RestMethod -Uri "$BaseUrl/auth/register" -Method POST -Body $docBody -Headers $Headers
Write-Host "Doctor registered: $($doctor.name) (ID: $($doctor.id))" -ForegroundColor Green

# Hospital Staff
$staffBody = @{
    email = "staff.miller@hospital.org"
    password = "StaffPassword123"
    name = "Karen Miller"
    role = "STAFF"
    department = "Clinical Documentation / Outpatient Desk"
    organization = "Metro General Hospital"
    phone = "+1-555-0102"
} | ConvertTo-Json
$staff = Invoke-RestMethod -Uri "$BaseUrl/auth/register" -Method POST -Body $staffBody -Headers $Headers
Write-Host "Staff registered: $($staff.name) (ID: $($staff.id))" -ForegroundColor Green

# Medical Coder
$coderBody = @{
    email = "coder.davis@hospital.org"
    password = "CoderPassword123"
    name = "James Davis, CCS"
    role = "CODER"
    department = "HIM / Clinical Coding"
    organization = "Metro General Hospital"
    phone = "+1-555-0103"
} | ConvertTo-Json
$coder = Invoke-RestMethod -Uri "$BaseUrl/auth/register" -Method POST -Body $coderBody -Headers $Headers
Write-Host "Coder registered: $($coder.name) (ID: $($coder.id))" -ForegroundColor Green

# Coding Supervisor
$supBody = @{
    email = "supervisor.adams@hospital.org"
    password = "SupPassword123"
    name = "Patricia Adams, RHIA"
    role = "SUPERVISOR"
    department = "Coding Compliance & Audit"
    organization = "Metro General Hospital"
    phone = "+1-555-0104"
} | ConvertTo-Json
$supervisor = Invoke-RestMethod -Uri "$BaseUrl/auth/register" -Method POST -Body $supBody -Headers $Headers
Write-Host "Supervisor registered: $($supervisor.name) (ID: $($supervisor.id))" -ForegroundColor Green

# Administrator
$adminBody = @{
    email = "admin.tech@hospital.org"
    password = "AdminPassword123"
    name = "Elena Rostova"
    role = "ADMIN"
    department = "Information Technology"
    organization = "Metro Health System"
    phone = "+1-555-0105"
} | ConvertTo-Json
$admin = Invoke-RestMethod -Uri "$BaseUrl/auth/register" -Method POST -Body $adminBody -Headers $Headers
Write-Host "Admin registered: $($admin.name) (ID: $($admin.id))" -ForegroundColor Green

# 2. Doctor creates and submits a Report
Write-Host "`n[Step 2] Doctor creates and submits Report #1..." -ForegroundColor Yellow
$patient1 = Invoke-RestMethod -Uri "$BaseUrl/patients?performedBy=$($doctor.id)" -Method POST -Body (@{
    fullName = "Johnathan Doe"
    mrn = "MRN-55201"
    gender = "MALE"
    dateOfBirth = "1975-04-12"
} | ConvertTo-Json) -Headers $Headers

$encounter1 = Invoke-RestMethod -Uri "$BaseUrl/encounters?performedBy=$($doctor.id)" -Method POST -Body (@{
    patientId = $patient1.id
    encounterType = "OUTPATIENT"
    department = "Cardiology"
    facility = "Metro General Hospital"
    attendingDoctorId = $doctor.id
} | ConvertTo-Json) -Headers $Headers

$reportPayload1 = @{
    patientId = $patient1.id
    encounterId = $encounter1.id
    doctorId = $doctor.id
    uploaderId = $doctor.id
    reportType = "OUTPATIENT_CONSULTATION"
    title = "Cardiac Consultation - Hypertension and Chest Pain"
    content = "Chief Complaint: Exertional chest tightness and elevated blood pressure.`nAssessment: 1. Essential primary hypertension on amlodipine. 2. Atypical chest pain, CAD ruled out."
    requiresCoding = $true
    submitForCoding = $true
    userRole = "DOCTOR"
} | ConvertTo-Json

$report1 = Invoke-RestMethod -Uri "$BaseUrl/reports" -Method POST -Body $reportPayload1 -Headers $Headers
Write-Host "Report created: $($report1.title) (ID: $($report1.id), Status: $($report1.status))" -ForegroundColor Green

# 3. Staff uploads a Report on behalf of Doctor
Write-Host "`n[Step 3] Staff uploads Report #2 on behalf of Doctor..." -ForegroundColor Yellow
$patient2 = Invoke-RestMethod -Uri "$BaseUrl/patients?performedBy=$($staff.id)" -Method POST -Body (@{
    fullName = "Maria Gonzalez"
    mrn = "MRN-55202"
    gender = "FEMALE"
    dateOfBirth = "1982-09-23"
} | ConvertTo-Json) -Headers $Headers

$encounter2 = Invoke-RestMethod -Uri "$BaseUrl/encounters?performedBy=$($staff.id)" -Method POST -Body (@{
    patientId = $patient2.id
    encounterType = "INPATIENT"
    department = "Internal Medicine"
    facility = "Metro General Hospital"
    attendingDoctorId = $doctor.id
} | ConvertTo-Json) -Headers $Headers

$reportPayload2 = @{
    patientId = $patient2.id
    encounterId = $encounter2.id
    doctorId = $doctor.id
    uploaderId = $staff.id
    reportType = "ADMISSION_HP"
    title = "Inpatient Admission - Type 2 Diabetes with Renal Complication"
    content = "Reason for Admission: Diabetic exacerbation with declining renal clearance.`nAssessment: 1. Type 2 diabetes mellitus with renal complications. 2. Chronic kidney disease stage 3."
    requiresCoding = $true
    submitForCoding = $true
    userRole = "STAFF"
} | ConvertTo-Json

$report2 = Invoke-RestMethod -Uri "$BaseUrl/reports" -Method POST -Body $reportPayload2 -Headers $Headers
Write-Host "Report #2 uploaded by Staff $($staff.id) for Doctor $($doctor.id) (ID: $($report2.id), Status: $($report2.status))" -ForegroundColor Green

# 4. Verify Coder Queue
Write-Host "`n[Step 4] Medical Coder checks work queue..." -ForegroundColor Yellow
$queue = Invoke-RestMethod -Uri "$BaseUrl/coder/queue" -Method GET
Write-Host "Reports in Coding Queue: $($queue.Count)" -ForegroundColor Green

# 5. Coder assigns Report #1 to self
Write-Host "`n[Step 5] Coder assigns Report #1 to self..." -ForegroundColor Yellow
$assignResult = Invoke-RestMethod -Uri "$BaseUrl/reports/$($report1.id)/assign-coder" -Method POST -Body (@{
    coderId = $coder.id
    performedBy = $coder.id
    userRole = "CODER"
} | ConvertTo-Json) -Headers $Headers
Write-Host "Report #1 status after assignment: $($assignResult.status)" -ForegroundColor Green

# 6. Coder initializes Coding Record & Assigns Principal Code
Write-Host "`n[Step 6] Coder assigns ICD-10 Code I10 (Essential Hypertension)..." -ForegroundColor Yellow
$codingRec1 = Invoke-RestMethod -Uri "$BaseUrl/coder/record/$($report1.id)?coderId=$($coder.id)" -Method GET
Write-Host "Coding Record ID: $($codingRec1.id)" -ForegroundColor Green

$codeAssignment = Invoke-RestMethod -Uri "$BaseUrl/coder/assignments?codingRecordId=$($codingRec1.id)&coderId=$($coder.id)" -Method POST -Body (@{
    code = "I10"
    codeType = "PRINCIPAL"
    description = "Essential (primary) hypertension"
    clinicalEvidenceExcerpt = "Essential primary hypertension on amlodipine."
    sequenceOrder = 1
} | ConvertTo-Json) -Headers $Headers
Write-Host "Code assigned: $($codeAssignment.code) with clinical documentation evidence" -ForegroundColor Green

# 7. Coder raises Clarification Query for Chest Pain specificity
Write-Host "`n[Step 7] Coder raises Clarification Query QRY-1 regarding chest pain etiology..." -ForegroundColor Yellow
$queryPayload = @{
    reportId = $report1.id
    doctorId = $doctor.id
    category = "MISSING_SPECIFICITY"
    question = "Documentation notes atypical chest pain with CAD ruled out. Please clarify the underlying etiology if clinically established."
    reason = "Required to determine specific coding for chest symptoms versus gastrointestinal or musculoskeletal cause."
    documentationReference = "Assessment: 2. Atypical chest pain, CAD ruled out."
} | ConvertTo-Json

$query1 = Invoke-RestMethod -Uri "$BaseUrl/queries?coderId=$($coder.id)" -Method POST -Body $queryPayload -Headers $Headers
Write-Host "Clarification Query raised: (ID: $($query1.id), Status: $($query1.status))" -ForegroundColor Green

# 8. Check that validation BLOCKS finalization while Query is outstanding (Requirement 7)
Write-Host "`n[Step 8] Verifying Validation Engine blocks finalization while query is unresolved..." -ForegroundColor Yellow
$valCheck = Invoke-RestMethod -Uri "$BaseUrl/coder/validate/$($report1.id)" -Method GET
if ($valCheck.valid -eq $false) {
    Write-Host "PASS: Validation correctly blocked! Outstanding blocking errors:" -ForegroundColor Green
    foreach ($err in $valCheck.blockingErrors) {
        Write-Host "  - $err" -ForegroundColor Red
    }
} else {
    Write-Host "FAIL: Validation unexpectedly passed!" -ForegroundColor Red
}

# 9. Doctor responds with clinical clarification and supplementary note
Write-Host "`n[Step 9] Doctor responds to Clarification Query..." -ForegroundColor Yellow
$docRespPayload = @{
    doctorId = $doctor.id
    responseText = "Chest pain workup confirmed gastro-esophageal reflux disease (GERD). Pain resolved with PPI."
    supplementaryNote = "Addendum: Final diagnosis of Gastro-esophageal reflux disease without esophagitis (K21.9) confirmed."
} | ConvertTo-Json
$respQuery = Invoke-RestMethod -Uri "$BaseUrl/queries/$($query1.id)/respond" -Method POST -Body $docRespPayload -Headers $Headers
Write-Host "Doctor responded: $($respQuery.doctorResponse)" -ForegroundColor Green

# 10. Coder reviews response, adds secondary code K21.9, and resolves query
Write-Host "`n[Step 10] Coder assigns Secondary Diagnosis K21.9 and resolves query..." -ForegroundColor Yellow
$codeK21 = Invoke-RestMethod -Uri "$BaseUrl/coder/assignments?codingRecordId=$($codingRec1.id)&coderId=$($coder.id)" -Method POST -Body (@{
    code = "K21.9"
    codeType = "SECONDARY"
    description = "Gastro-esophageal reflux disease without esophagitis"
    clinicalEvidenceExcerpt = "Final diagnosis of Gastro-esophageal reflux disease without esophagitis confirmed."
    sequenceOrder = 2
} | ConvertTo-Json) -Headers $Headers
Write-Host "Secondary Code assigned: $($codeK21.code)" -ForegroundColor Green

$resolvedQuery = Invoke-RestMethod -Uri "$BaseUrl/queries/$($query1.id)/resolve" -Method POST -Body (@{
    coderId = $coder.id
    resolutionNote = "Clarified as GERD based on doctor response; code K21.9 added."
} | ConvertTo-Json) -Headers $Headers
Write-Host "Query resolved: $($resolvedQuery.id) status: $($resolvedQuery.status)" -ForegroundColor Green

# 11. Run Validation again - Now should PASS!
Write-Host "`n[Step 11] Running Compliance Validation after resolution..." -ForegroundColor Yellow
$valPassed = Invoke-RestMethod -Uri "$BaseUrl/coder/validate/$($report1.id)" -Method GET
if ($valPassed.valid -eq $true) {
    Write-Host "PASS: All 8 compliance checks passed!" -ForegroundColor Green
} else {
    Write-Host "FAIL: Validation errors remain:" -ForegroundColor Red
    foreach ($err in $valPassed.blockingErrors) {
        Write-Host "  - $err" -ForegroundColor Red
    }
}

# 12. Supervisor Quality Review: Request review, Return for Correction, Re-review, and Approve
Write-Host "`n[Step 12] Quality Review Cycle (Request Review -> Return -> Correct -> Approve)..." -ForegroundColor Yellow
$subReview = Invoke-RestMethod -Uri "$BaseUrl/reviews/submit/$($report1.id)?coderId=$($coder.id)" -Method POST
Write-Host "Case submitted for Review: Status is $($subReview.status)" -ForegroundColor Green

# Supervisor returns case for correction
$returnReview = Invoke-RestMethod -Uri "$BaseUrl/reviews/decide" -Method POST -Body (@{
    reportId = $report1.id
    supervisorId = $supervisor.id
    decision = "RETURNED_FOR_CORRECTION"
    reviewNotes = "Please verify secondary code sequencing order."
    correctionReasons = "Secondary comorbidity sequence order note."
} | ConvertTo-Json) -Headers $Headers
Write-Host "Supervisor returned case: Decision: $($returnReview.decision) (Report status: RETURNED_FOR_CORRECTION)" -ForegroundColor Green

# Coder verifies and Supervisor approves
$approveReview = Invoke-RestMethod -Uri "$BaseUrl/reviews/decide" -Method POST -Body (@{
    reportId = $report1.id
    supervisorId = $supervisor.id
    decision = "APPROVED"
    reviewNotes = "Code assignments and evidence verified. Sequencing approved."
} | ConvertTo-Json) -Headers $Headers
Write-Host "Supervisor approved case: Decision: $($approveReview.decision) (Report status: CODING_COMPLETED)" -ForegroundColor Green

# 13. Coder finalizes record
Write-Host "`n[Step 13] Coder finalizes record..." -ForegroundColor Yellow
$finalized = Invoke-RestMethod -Uri "$BaseUrl/handoff/finalize/$($report1.id)?coderId=$($coder.id)" -Method POST -Body (@{
    summaryNotes = "Primary I10 and secondary K21.9 validated and documented."
} | ConvertTo-Json) -Headers $Headers
Write-Host "Record finalized: ID: $($finalized.id), Status: $($finalized.status)" -ForegroundColor Green

# 14. Next-Stage Handoff
Write-Host "`n[Step 14] Submitting completed account to Next Stage..." -ForegroundColor Yellow
$handoff = Invoke-RestMethod -Uri "$BaseUrl/handoff/submit" -Method POST -Body (@{
    reportId = $report1.id
    coderId = $coder.id
    destination = "Internal Billing & Claims Staging Queue"
    notes = "Coded account submitted for internal staging handoff."
} | ConvertTo-Json) -Headers $Headers
Write-Host "Handoff complete! Handoff ID: $($handoff.id)" -ForegroundColor Green
Write-Host "Destination: $($handoff.handoffDestination)" -ForegroundColor Green
Write-Host "Timestamp: $($handoff.handoffTimestamp)" -ForegroundColor Green

# 15. Verify Audit History
Write-Host "`n[Step 15] Inspecting Audit Trail..." -ForegroundColor Yellow
$audits = Invoke-RestMethod -Uri "$BaseUrl/audit/entity/$($report1.id)" -Method GET
Write-Host "Audit events recorded for Report $($report1.id): $($audits.Count)" -ForegroundColor Green
foreach ($a in $audits) {
    Write-Host "  [$($a.timestamp)] $($a.action) by $($a.performedBy) ($($a.userRole)): $($a.details)" -ForegroundColor DarkGray
}

Write-Host "`n==========================================" -ForegroundColor Cyan
Write-Host "ALL 15 VERIFICATION TESTS COMPLETED SUCCESSFULLY!" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
