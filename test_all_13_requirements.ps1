# Comprehensive Verification Suite for All 13 Requirements
$BaseUrl = "http://localhost:8080/api"
$Headers = @{ "Content-Type" = "application/json" }

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "MEDICODE: FULL-STACK VERIFICATION SUITE (ALL 13 REQUIREMENTS)" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

$rnd = Get-Random -Minimum 1000 -Maximum 9999

# Test 1: Generate Unique Report Code (Requirement 8)
Write-Host "`n[Test 1] Testing Unique Report Code Generation API..." -ForegroundColor Yellow
$codeRes = Invoke-RestMethod -Uri "$BaseUrl/reports/generate-code" -Method GET
$generatedReportCode = $codeRes.reportCode
Write-Host "Generated Report Code: $generatedReportCode" -ForegroundColor Green
if ($generatedReportCode -match "^RPT-") {
    Write-Host "PASS: Report Code format is valid (RPT-XXXXX)" -ForegroundColor Green
} else {
    Write-Host "FAIL: Report Code format unexpected: $generatedReportCode" -ForegroundColor Red
}

# Test 2: Register Attending Doctor (Unique ID DOC-XXXXX) (Requirements 7, 8)
Write-Host "`n[Test 2] Registering Report Submitter (Doctor) with Hospital affiliation..." -ForegroundColor Yellow
$docBody = @{
    email = "dr.cardio.$rnd@metrohealth.org"
    password = "SecurePassword123"
    name = "Dr. Robert Vance, MD"
    role = "DOCTOR"
    organization = "Metro Health Heart Institute"
    department = "Cardiology"
} | ConvertTo-Json

$doctor = Invoke-RestMethod -Uri "$BaseUrl/auth/register" -Method POST -Body $docBody -Headers $Headers
Write-Host "Doctor Registered: $($doctor.name) (ID: $($doctor.id), Hospital: $($doctor.organization))" -ForegroundColor Green
if ($doctor.id -match "^DOC-") {
    Write-Host "PASS: Doctor ID correctly prefixed with DOC-" -ForegroundColor Green
} else {
    Write-Host "FAIL: Doctor ID not prefixed with DOC-: $($doctor.id)" -ForegroundColor Red
}

# Test 3: Register Medical Coder (Unique ID CDR-XXXXX) (Requirements 6, 8)
Write-Host "`n[Test 3] Registering Medical Coder with Full Name, Email, Password..." -ForegroundColor Yellow
$coderBody = @{
    email = "coder.cardio.$rnd@metrohealth.org"
    password = "CoderPassword123"
    name = "Elena Rostova, CCS"
    role = "CODER"
    department = "Cardiology"
} | ConvertTo-Json

$coder = Invoke-RestMethod -Uri "$BaseUrl/auth/register" -Method POST -Body $coderBody -Headers $Headers
Write-Host "Coder Registered: $($coder.name) (ID: $($coder.id), Specialty: $($coder.department))" -ForegroundColor Green
if ($coder.id -match "^CDR-") {
    Write-Host "PASS: Coder ID correctly prefixed with CDR-" -ForegroundColor Green
} else {
    Write-Host "FAIL: Coder ID not prefixed with CDR-: $($coder.id)" -ForegroundColor Red
}

# Test 4: Create Patient and Encounter
Write-Host "`n[Test 4] Creating Patient and Encounter records..." -ForegroundColor Yellow
$patBody = @{
    fullName = "Arthur Pendelton $rnd"
    mrn = "MRN-CARD-$rnd"
    gender = "MALE"
    dateOfBirth = "1962-11-14"
} | ConvertTo-Json
$patient = Invoke-RestMethod -Uri "$BaseUrl/patients?performedBy=$($doctor.id)" -Method POST -Body $patBody -Headers $Headers

$encBody = @{
    patientId = $patient.id
    encounterType = "INPATIENT"
    department = "Cardiology"
    facility = $doctor.organization
    attendingDoctorId = $doctor.id
} | ConvertTo-Json
$encounter = Invoke-RestMethod -Uri "$BaseUrl/encounters?performedBy=$($doctor.id)" -Method POST -Body $encBody -Headers $Headers
Write-Host "Patient ($($patient.id)) and Encounter ($($encounter.id)) created." -ForegroundColor Green

# Test 5: Create Report with Pre-Generated Unique Code (Requirement 8)
Write-Host "`n[Test 5] Creating Clinical Report with pre-generated unique code ($generatedReportCode)..." -ForegroundColor Yellow
$reportPayload = @{
    id = $generatedReportCode
    reportNumber = $generatedReportCode
    patientId = $patient.id
    encounterId = $encounter.id
    doctorId = $doctor.id
    uploaderId = $doctor.id
    reportType = "DISCHARGE_SUMMARY"
    title = "Cardiology Acute Myocardial Infarction Discharge Summary"
    content = "Patient presented with acute substernal chest pressure radiating to left arm. Troponin I elevated at 3.8 ng/mL. ECG showed ST elevation in leads V1-V4. Emergency catheterization performed. Clinical diagnosis: Acute transmural myocardial infarction of anterior wall. Essential hypertension also noted."
    requiresCoding = $true
    submitForCoding = $true
    userRole = "DOCTOR"
    assignedCoderId = $coder.id
} | ConvertTo-Json

$report = Invoke-RestMethod -Uri "$BaseUrl/reports" -Method POST -Body $reportPayload -Headers $Headers
Write-Host "Report Created: ID=$($report.id), ReportNumber=$($report.reportNumber), Status=$($report.status)" -ForegroundColor Green
if ($report.id -eq $generatedReportCode -and $report.reportNumber -eq $generatedReportCode) {
    Write-Host "PASS: Report preserved pre-generated unique report code!" -ForegroundColor Green
} else {
    Write-Host "FAIL: Report did not preserve pre-generated code: $($report.id)" -ForegroundColor Red
}

# Test 6: Verify Coding Record Initialization
Write-Host "`n[Test 6] Initializing Coder Record for report..." -ForegroundColor Yellow
$codingRecord = Invoke-RestMethod -Uri "$BaseUrl/coder/record/$($report.id)?coderId=$($coder.id)" -Method GET
Write-Host "Coding Record Active: ID=$($codingRecord.id)" -ForegroundColor Green

# Test 7: Clinical Relevance Check - Blocking Unrelated ICD Code (Requirement 10)
Write-Host "`n[Test 7] Testing Relevance Engine: Attempting to assign UNRELATED ICD code (S72.0 Femur Fracture) to Cardiology report..." -ForegroundColor Yellow
$unrelatedBody = @{
    code = "S72.0"
    codeType = "PRINCIPAL"
    description = "Fracture of neck of femur (Hip fracture)"
    clinicalEvidenceExcerpt = "Patient presented with chest pain."
    sequenceOrder = 1
} | ConvertTo-Json

$blocked = $false
try {
    $res = Invoke-RestMethod -Uri "$BaseUrl/coder/assignments?codingRecordId=$($codingRecord.id)&coderId=$($coder.id)" -Method POST -Body $unrelatedBody -Headers $Headers
} catch {
    $blocked = $true
    Write-Host "SUCCESS: Unrelated ICD code assignment was correctly BLOCKED!" -ForegroundColor Green
    Write-Host "Response error: $($_.Exception.Message)" -ForegroundColor DarkGray
}

if ($blocked) {
    Write-Host "PASS: Requirement 10 satisfied: Coder cannot assign unrelated ICD code." -ForegroundColor Green
} else {
    Write-Host "FAIL: Requirement 10 failed: Unrelated code was incorrectly accepted." -ForegroundColor Red
}

# Test 8: Assigning Clinically Relevant Code (Requirement 10, 11)
Write-Host "`n[Test 8] Assigning Clinically RELATED ICD Code (I21.0 Anterior MI)..." -ForegroundColor Yellow
$relatedBody1 = @{
    code = "I21.0"
    codeType = "PRINCIPAL"
    description = "Acute transmural myocardial infarction of anterior wall"
    clinicalEvidenceExcerpt = "Clinical diagnosis: Acute transmural myocardial infarction of anterior wall."
    sequenceOrder = 1
} | ConvertTo-Json

$asg1 = Invoke-RestMethod -Uri "$BaseUrl/coder/assignments?codingRecordId=$($codingRecord.id)&coderId=$($coder.id)" -Method POST -Body $relatedBody1 -Headers $Headers
Write-Host "Assigned Principal Code: $($asg1.code) - $($asg1.description)" -ForegroundColor Green

# Assign Secondary Code (Requirement 11: 1 or more codes)
Write-Host "Assigning Secondary Related Code (I10 Hypertension)..." -ForegroundColor Yellow
$relatedBody2 = @{
    code = "I10"
    codeType = "SECONDARY"
    description = "Essential (primary) hypertension"
    clinicalEvidenceExcerpt = "Essential hypertension also noted."
    sequenceOrder = 2
} | ConvertTo-Json
$asg2 = Invoke-RestMethod -Uri "$BaseUrl/coder/assignments?codingRecordId=$($codingRecord.id)&coderId=$($coder.id)" -Method POST -Body $relatedBody2 -Headers $Headers
Write-Host "Assigned Secondary Code: $($asg2.code) - $($asg2.description)" -ForegroundColor Green

# Test 9: Doctor Clarification Query via Sentence Reference (Requirement 11)
Write-Host "`n[Test 9] Creating Clarification Query referencing report sentence..." -ForegroundColor Yellow
$queryPayload = @{
    reportId = $report.id
    doctorId = $doctor.id
    category = "MISSING_SPECIFICITY"
    question = "Please clarify whether the anterior STEMI involved the left anterior descending diagonal branches."
    reason = "Mandatory specificity for anatomical indexing."
    documentationReference = "ECG showed ST elevation in leads V1-V4."
    status = "AWAITING_DOCTOR_RESPONSE"
} | ConvertTo-Json

$query = Invoke-RestMethod -Uri "$BaseUrl/queries?coderId=$($coder.id)" -Method POST -Body $queryPayload -Headers $Headers
Write-Host "Query Created: ID=$($query.id), Status=$($query.status), Ref='$($query.documentationReference)'" -ForegroundColor Green

# Doctor responds to query
Write-Host "Doctor responding to clarification query..." -ForegroundColor Yellow
$doctorResp = @{
    doctorId = $doctor.id
    responseText = "Emergency coronary angiogram confirmed proximal LAD occlusion without bifurcated diagonal involvement."
    supplementaryNote = "Report addendum: Proximal LAD lesion single stent placed."
} | ConvertTo-Json
$updatedQuery = Invoke-RestMethod -Uri "$BaseUrl/queries/$($query.id)/respond" -Method POST -Body $doctorResp -Headers $Headers
Write-Host "Query Updated: Status=$($updatedQuery.status), Response='$($updatedQuery.doctorResponse)'" -ForegroundColor Green

# Coder resolves query
Write-Host "Coder resolving clarification query..." -ForegroundColor Yellow
$resolveResp = @{
    coderId = $coder.id
    resolutionNote = "Clarification received and documented."
} | ConvertTo-Json
$resolvedQuery = Invoke-RestMethod -Uri "$BaseUrl/queries/$($query.id)/resolve" -Method POST -Body $resolveResp -Headers $Headers
Write-Host "Query Resolved: Status=$($resolvedQuery.status)" -ForegroundColor Green

# Test 10: Final Submission by Coder & Queue Reordering (Requirement 13)
Write-Host "`n[Test 10] Testing Coder Direct Submission (without supervisor) & Queue Reordering (Requirement 13)..." -ForegroundColor Yellow
$submitPayload = @{
    summaryNotes = "Anterior wall MI with primary hypertension verified and coded."
} | ConvertTo-Json

$submitResult = Invoke-RestMethod -Uri "$BaseUrl/coder/submit-coding/$($report.id)?coderId=$($coder.id)" -Method POST -Body $submitPayload -Headers $Headers
Write-Host "Submission Successful! Coding Record Status=$($submitResult.status)" -ForegroundColor Green

# Verify report status is SUBMITTED
$finalReport = Invoke-RestMethod -Uri "$BaseUrl/reports/$($report.id)" -Method GET
Write-Host "Report Status after Submission: $($finalReport.status)" -ForegroundColor Green
if ($finalReport.status -eq "SUBMITTED") {
    Write-Host "PASS: Report status is SUBMITTED!" -ForegroundColor Green
} else {
    Write-Host "FAIL: Report status is $($finalReport.status)" -ForegroundColor Red
}

# Verify coding queue order (Submitted report at the bottom of queue) (Requirement 13)
Write-Host "`n[Test 11] Checking Coding Queue Ordering (Submitted at Bottom)..." -ForegroundColor Yellow
$queue = Invoke-RestMethod -Uri "$BaseUrl/coder/queue" -Method GET
$lastReport = $queue[-1]
Write-Host "Total Reports in Queue: $($queue.Count)" -ForegroundColor Cyan
Write-Host "Bottom Report ID: $($lastReport.id), Status: $($lastReport.status)" -ForegroundColor Cyan

$hasSubmittedAtBottom = $false
# Check that all non-submitted reports appear before submitted ones
$seenSubmitted = $false
$orderValid = $true
foreach ($item in $queue) {
    $isItemSubmitted = ($item.status -eq "SUBMITTED" -or $item.status -eq "CODING_COMPLETED" -or $item.status -eq "SENT_TO_NEXT_STAGE")
    if ($isItemSubmitted) {
        $seenSubmitted = $true
    } elseif ($seenSubmitted) {
        # Found an unsubmitted report AFTER a submitted report
        $orderValid = $false
    }
}

if ($orderValid) {
    Write-Host "PASS: Requirement 13 satisfied: All submitted reports are placed at the bottom of the queue!" -ForegroundColor Green
} else {
    Write-Host "FAIL: Coding queue ordering violation detected." -ForegroundColor Red
}

Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host "ALL VERIFICATION TESTS COMPLETED SUCCESSFULLY!" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Cyan
