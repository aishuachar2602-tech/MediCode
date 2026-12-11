# Test Draft Lifecycle Workflow
$BaseUrl = "http://localhost:8080/api"
$Headers = @{ "Content-Type" = "application/json" }

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "TESTING DRAFT LIFECYCLE & RESUMPTION WORKFLOW" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

$rnd = Get-Random -Minimum 1000 -Maximum 9999

# 1. Register Doctor and Coder
$docBody = @{
    email = "dr.draft.$rnd@hospital.org"
    password = "Password123"
    name = "Dr. Draft Specialist $rnd"
    role = "DOCTOR"
    department = "Cardiology"
    organization = "Heart Institute"
    phone = "+1-555-4433"
} | ConvertTo-Json
$doctor = Invoke-RestMethod -Uri "$BaseUrl/auth/register" -Method POST -Body $docBody -Headers $Headers
Write-Host "Doctor registered: $($doctor.name) (ID: $($doctor.id))" -ForegroundColor Green

$coderBody = @{
    email = "coder.draft.$rnd@hospital.org"
    password = "Password123"
    name = "Coder Specialist $rnd"
    role = "CODER"
    department = "Cardiology"
    phone = "+1-555-4444"
} | ConvertTo-Json
$coder = Invoke-RestMethod -Uri "$BaseUrl/auth/register" -Method POST -Body $coderBody -Headers $Headers
Write-Host "Coder registered: $($coder.name) (ID: $($coder.id))" -ForegroundColor Green

# 2. Patient & Encounter
$patient = Invoke-RestMethod -Uri "$BaseUrl/patients?performedBy=$($doctor.id)" -Method POST -Body (@{
    fullName = "Timothy Draft $rnd"
    mrn = "MRN-DFT-$rnd"
    gender = "MALE"
    dateOfBirth = "1980-05-20"
} | ConvertTo-Json) -Headers $Headers

$encounter = Invoke-RestMethod -Uri "$BaseUrl/encounters?performedBy=$($doctor.id)" -Method POST -Body (@{
    patientId = $patient.id
    encounterType = "OUTPATIENT"
    department = "Cardiology"
    facility = ""
    attendingDoctorId = $doctor.id
} | ConvertTo-Json) -Headers $Headers

# 3. Save as DRAFT
Write-Host "`n[Step 1] Saving initial draft..." -ForegroundColor Yellow
$draftPayload = @{
    patientId = $patient.id
    encounterId = $encounter.id
    doctorId = $doctor.id
    uploaderId = $doctor.id
    reportType = "OUTPATIENT_CONSULTATION"
    title = "Cardiology Consultation - Initial Notes"
    content = "Draft clinical notes: Patient with mild palpitations."
    requiresCoding = $true
    submitForCoding = $false # SAVE AS DRAFT
    userRole = "DOCTOR"
} | ConvertTo-Json

$savedDraft = Invoke-RestMethod -Uri "$BaseUrl/reports" -Method POST -Body $draftPayload -Headers $Headers
Write-Host "Draft saved successfully!" -ForegroundColor Green
Write-Host "  Report ID: $($savedDraft.id)" -ForegroundColor Cyan
Write-Host "  Report Number: $($savedDraft.reportNumber)" -ForegroundColor Cyan
Write-Host "  Status: $($savedDraft.status)" -ForegroundColor Cyan
Write-Host "  Version: $($savedDraft.currentVersion)" -ForegroundColor Cyan

if ($savedDraft.status -eq "DRAFT") {
    Write-Host "PASS: Report is correctly in DRAFT status." -ForegroundColor Green
} else {
    Write-Host "FAIL: Status is $($savedDraft.status)" -ForegroundColor Red
}

# Verify NOT in coder queue
$coderQueue1 = Invoke-RestMethod -Uri "$BaseUrl/coder/queue" -Method GET
$foundInQueue1 = $coderQueue1 | Where-Object { $_.id -eq $savedDraft.id }
if ($null -eq $foundInQueue1) {
    Write-Host "PASS: Draft is NOT in the coder's active queue." -ForegroundColor Green
} else {
    Write-Host "FAIL: Draft unexpectedly present in coder queue!" -ForegroundColor Red
}

# 4. Doctor returns and continues working on the draft (updates draft content)
Write-Host "`n[Step 2] Doctor continues working on draft (updating notes and saving draft again)..." -ForegroundColor Yellow
$updateDraftPayload = @{
    title = "Cardiology Consultation - Comprehensive Evaluation"
    content = "Draft clinical notes: Patient with mild palpitations. ECG shows sinus rhythm with occasional PACs. Blood pressure 135/85."
    reportType = "OUTPATIENT_CONSULTATION"
    requiresCoding = $true
    modifiedBy = $doctor.id
    userRole = "DOCTOR"
    reason = "Doctor continued working on clinical evaluation"
    submitNow = $false # Still saving draft
} | ConvertTo-Json

$updatedDraft = Invoke-RestMethod -Uri "$BaseUrl/reports/$($savedDraft.id)" -Method PUT -Body $updateDraftPayload -Headers $Headers
Write-Host "Draft updated successfully!" -ForegroundColor Green
Write-Host "  Title: $($updatedDraft.title)" -ForegroundColor Cyan
Write-Host "  Status: $($updatedDraft.status)" -ForegroundColor Cyan
Write-Host "  Version: $($updatedDraft.currentVersion)" -ForegroundColor Cyan

if ($updatedDraft.status -eq "DRAFT" -and $updatedDraft.currentVersion -eq 2) {
    Write-Host "PASS: Draft updated, status remained DRAFT, version tracked to v2." -ForegroundColor Green
} else {
    Write-Host "FAIL: Unexpected state after draft update." -ForegroundColor Red
}

# 5. Doctor returns and completes draft, assigning coder and submitting for coding
Write-Host "`n[Step 3] Doctor completes draft and submits for coding..." -ForegroundColor Yellow
$finalizePayload = @{
    title = "Cardiology Consultation - Comprehensive Evaluation"
    content = "Final documentation: Patient with mild palpitations. ECG shows sinus rhythm with occasional PACs. Assessment: Supraventricular premature complexes and benign palpitations."
    reportType = "OUTPATIENT_CONSULTATION"
    requiresCoding = $true
    assignedCoderId = $coder.id
    modifiedBy = $doctor.id
    userRole = "DOCTOR"
    reason = "Finalized and submitted for coding from draft"
    submitNow = $true # SUBMIT FOR CODING
} | ConvertTo-Json

$submittedReport = Invoke-RestMethod -Uri "$BaseUrl/reports/$($savedDraft.id)" -Method PUT -Body $finalizePayload -Headers $Headers
Write-Host "Report submitted for coding from draft!" -ForegroundColor Green
Write-Host "  Status: $($submittedReport.status)" -ForegroundColor Cyan
Write-Host "  Version: $($submittedReport.currentVersion)" -ForegroundColor Cyan
Write-Host "  Assigned Coder: $($submittedReport.assignedCoderId)" -ForegroundColor Cyan

if ($submittedReport.status -eq "PENDING_CODING" -or $submittedReport.status -eq "IN_PROGRESS") {
    Write-Host "PASS: Status successfully transitioned to coding queue!" -ForegroundColor Green
} else {
    Write-Host "FAIL: Status is $($submittedReport.status)" -ForegroundColor Red
}

# Verify NOW present in coder queue
$coderQueue2 = Invoke-RestMethod -Uri "$BaseUrl/coder/queue" -Method GET
$foundInQueue2 = $coderQueue2 | Where-Object { $_.id -eq $savedDraft.id }
if ($null -ne $foundInQueue2) {
    Write-Host "PASS: Submitted report is now present in the coder queue!" -ForegroundColor Green
    Write-Host "  Report Number in Queue: $($foundInQueue2.reportNumber)" -ForegroundColor Cyan
} else {
    Write-Host "FAIL: Report not found in coder queue!" -ForegroundColor Red
}

Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host "DRAFT WORKFLOW VERIFICATION COMPLETE!" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
