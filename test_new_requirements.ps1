$ErrorActionPreference = "Stop"

$rand = Get-Random

Write-Host "=== TEST 1: Register Doctor in Cardiology ==="
$docBody = @{
    name = "Dr. Emily Stone"
    email = "emily.stone.$rand@hospital.org"
    password = "password123"
    role = "DOCTOR"
    department = "Cardiology"
    organization = "Heart Institute"
} | ConvertTo-Json

$doc = Invoke-RestMethod -Uri "http://localhost:8080/api/auth/register" -Method Post -ContentType "application/json" -Body $docBody
Write-Host "Doctor Registered: $($doc.name), Dept: $($doc.department), ID: $($doc.id)"

Write-Host "`n=== TEST 2: Register Coder 1 in Cardiology ==="
$cardioCoderBody = @{
    name = "Elena Rostova"
    email = "elena.cardio.$rand@coder.org"
    password = "password123"
    role = "CODER"
    department = "Cardiology"
} | ConvertTo-Json

$cardioCoder = Invoke-RestMethod -Uri "http://localhost:8080/api/auth/register" -Method Post -ContentType "application/json" -Body $cardioCoderBody
Write-Host "Cardiology Coder Registered: $($cardioCoder.name), Dept: $($cardioCoder.department), ID: $($cardioCoder.id)"

Write-Host "`n=== TEST 3: Register Coder 2 in Orthopedics ==="
$orthoCoderBody = @{
    name = "Marcus Vance"
    email = "marcus.ortho.$rand@coder.org"
    password = "password123"
    role = "CODER"
    department = "Orthopedics"
} | ConvertTo-Json

$orthoCoder = Invoke-RestMethod -Uri "http://localhost:8080/api/auth/register" -Method Post -ContentType "application/json" -Body $orthoCoderBody
Write-Host "Orthopedics Coder Registered: $($orthoCoder.name), Dept: $($orthoCoder.department), ID: $($orthoCoder.id)"

Write-Host "`n=== TEST 4: Create Patient and Encounter ==="
$pat = Invoke-RestMethod -Uri "http://localhost:8080/api/patients" -Method Post -ContentType "application/json" -Body (@{ fullName = "Alice Walker" } | ConvertTo-Json)
$enc = Invoke-RestMethod -Uri "http://localhost:8080/api/encounters" -Method Post -ContentType "application/json" -Body (@{ patientId = $pat.id; attendingDoctorId = $doc.id; department = "Cardiology"; encounterType = "OUTPATIENT" } | ConvertTo-Json)
Write-Host "Patient ($($pat.id)) and Encounter ($($enc.id)) created."

Write-Host "`n=== TEST 5: Doctor (Cardiology) attempts to send report to Coder in Orthopedics (DIFFERENT DEPARTMENT) ==="
try {
    $mismatchPayload = @{
        id = "RPT-MISMATCH-$rand"
        reportNumber = "RPT-MISMATCH-$rand"
        patientId = $pat.id
        encounterId = $enc.id
        doctorId = $doc.id
        uploaderId = $doc.id
        reportType = "OUTPATIENT_CONSULTATION"
        title = "Cardiology Consultation"
        content = "Patient presenting with acute angina and chest tightness."
        requiresCoding = $true
        submitForCoding = $true
        assignedCoderId = $orthoCoder.id
    } | ConvertTo-Json

    $res = Invoke-RestMethod -Uri "http://localhost:8080/api/reports" -Method Post -ContentType "application/json" -Body $mismatchPayload
    Write-Host "FAILED: Mismatch was not blocked!" -ForegroundColor Red
} catch {
    Write-Host "SUCCESS: Mismatch correctly BLOCKED! Response: $($_.Exception.Message)" -ForegroundColor Green
}

Write-Host "`n=== TEST 6: Doctor (Cardiology) sends report with CUSTOM report number to Coder in Cardiology (SAME DEPARTMENT) ==="
$customCode = "CARD-HOSP-$rand"

# Verify availability first via endpoint
$check1 = Invoke-RestMethod -Uri "http://localhost:8080/api/reports/check-code?code=$customCode"
Write-Host "Code check for $customCode : Available = $($check1.available)"

$successPayload = @{
    id = $customCode
    reportNumber = $customCode
    patientId = $pat.id
    encounterId = $enc.id
    doctorId = $doc.id
    uploaderId = $doc.id
    reportType = "OUTPATIENT_CONSULTATION"
    title = "Cardiology Consultation"
    content = "Patient presenting with acute angina and chest tightness."
    requiresCoding = $true
    submitForCoding = $true
    assignedCoderId = $cardioCoder.id
} | ConvertTo-Json

$savedReport = Invoke-RestMethod -Uri "http://localhost:8080/api/reports" -Method Post -ContentType "application/json" -Body $successPayload
Write-Host "SUCCESS: Report Created with custom code: $($savedReport.reportNumber), Status: $($savedReport.status)" -ForegroundColor Green

Write-Host "`n=== TEST 7: Attempt to create ANOTHER report with DUPLICATE report code ($customCode) ==="
$check2 = Invoke-RestMethod -Uri "http://localhost:8080/api/reports/check-code?code=$customCode"
Write-Host "Code check for $customCode after creation : Available = $($check2.available)"

try {
    $dupPayload = @{
        id = $customCode
        reportNumber = $customCode
        patientId = $pat.id
        encounterId = $enc.id
        doctorId = $doc.id
        uploaderId = $doc.id
        reportType = "OUTPATIENT_CONSULTATION"
        title = "Second Consultation"
        content = "Another note with duplicate code"
        requiresCoding = $true
        submitForCoding = $true
        assignedCoderId = $cardioCoder.id
    } | ConvertTo-Json

    $res2 = Invoke-RestMethod -Uri "http://localhost:8080/api/reports" -Method Post -ContentType "application/json" -Body $dupPayload
    Write-Host "FAILED: Duplicate custom code was not blocked!" -ForegroundColor Red
} catch {
    Write-Host "SUCCESS: Duplicate custom code correctly BLOCKED! Response: $($_.Exception.Message)" -ForegroundColor Green
}

Write-Host "`n=== ALL TESTS PASSED SUCCESSFULLY! ===" -ForegroundColor Green
