export type UserRole = 'DOCTOR' | 'STAFF' | 'CODER' | 'SUPERVISOR' | 'ADMIN';

export interface User {
  id: string; // DOC-XXXXX, CDR-XXXXX, STF-XXXXX
  email: string;
  name: string;
  role: UserRole;
  department?: string;
  organization?: string;
  phone?: string;
  createdAt: string;
}

export interface Patient {
  id: string; // PAT-XXXXX
  mrn: string;
  fullName: string;
  dateOfBirth?: string;
  gender?: string;
  phone?: string;
  createdAt: string;
}

export interface Encounter {
  id: string; // ENC-XXXXX
  patientId: string;
  encounterType: string;
  admissionDate?: string;
  dischargeDate?: string;
  department?: string;
  facility?: string;
  attendingDoctorId?: string;
  createdAt: string;
}

export type ReportStatus =
  | 'DRAFT'
  | 'PENDING_CODING'
  | 'IN_PROGRESS'
  | 'AWAITING_CLARIFICATION'
  | 'AWAITING_REVIEW'
  | 'RETURNED_FOR_CORRECTION'
  | 'CODING_COMPLETED'
  | 'SUBMITTED'
  | 'SENT_TO_NEXT_STAGE'
  | 'FINALIZED_NO_CODING';

export interface ClinicalReport {
  id: string; // RPT-XXXXX
  reportNumber?: string; // Unique report number RPT-XXXXX
  patientId: string;
  encounterId: string;
  doctorId: string; // Responsible Doctor ID
  uploaderId: string; // Submitting Doctor or Staff ID
  reportType: string;
  title: string;
  content: string;
  requiresCoding: boolean;
  status: ReportStatus;
  assignedCoderId?: string;
  assignedSupervisorId?: string;
  currentVersion: number;
  attachmentFileName?: string;
  attachmentFileType?: string;
  attachmentData?: string;
  createdAt: string;
  submittedAt?: string;
  updatedAt: string;
}

export interface ReportVersion {
  id: number;
  reportId: string;
  versionNumber: number;
  title?: string;
  content: string;
  modifiedBy: string;
  modificationReason?: string;
  createdAt: string;
}

export interface ExtractedClinicalData {
  id?: number;
  reportId: string;
  primaryDiagnoses?: string;
  secondaryDiagnoses?: string;
  symptoms?: string;
  clinicalFindings?: string;
  proceduresPerformed?: string;
  flaggedAmbiguities?: string;
  extractedBy?: string;
  updatedAt?: string;
}

export interface IcdCode {
  code: string;
  description: string;
  version: string;
  category?: string;
  billable: boolean;
}

export interface CodeAssignment {
  id?: number;
  codingRecordId: string;
  code: string;
  codeType: 'PRINCIPAL' | 'SECONDARY';
  description: string;
  clinicalEvidenceExcerpt: string;
  isSupported: boolean;
  sequenceOrder: number;
  createdAt?: string;
}

export interface CodingRecord {
  id: string; // CR-XXXXX
  reportId: string;
  coderId: string;
  status: 'IN_PROGRESS' | 'FINALIZED' | 'RETURNED';
  summaryNotes?: string;
  finalizedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type QueryCategory =
  | 'MISSING_SPECIFICITY'
  | 'CONFLICTING_DOCUMENTATION'
  | 'INSUFFICIENT_PROCEDURAL_DETAIL'
  | 'CAUSE_AND_EFFECT_LINKAGE'
  | 'INCOMPLETE_DOCUMENTATION'
  | 'OTHER';

export type QueryStatus =
  | 'DRAFT'
  | 'SENT'
  | 'AWAITING_DOCTOR_RESPONSE'
  | 'RESPONSE_RECEIVED'
  | 'RESOLVED'
  | 'ESCALATED';

export interface ClarificationQuery {
  id: string; // QRY-XXXXX
  reportId: string;
  doctorId: string;
  coderId: string;
  category: QueryCategory;
  question: string;
  reason: string;
  documentationReference?: string;
  status: QueryStatus;
  doctorResponse?: string;
  doctorResponseAt?: string;
  supplementaryNote?: string;
  resolutionNote?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CodingReview {
  id: string; // REV-XXXXX
  reportId: string;
  codingRecordId: string;
  supervisorId: string;
  decision: 'APPROVED' | 'RETURNED_FOR_CORRECTION';
  reviewNotes?: string;
  correctionReasons?: string;
  reviewedAt: string;
}

export interface HandoffRecord {
  id: string; // HND-XXXXX
  reportId: string;
  codingRecordId: string;
  coderId: string;
  handoffDestination: string;
  handoffStatus: string;
  summarySnapshot: string;
  handoffTimestamp: string;
  notes?: string;
}

export interface AuditEvent {
  id: string; // AUD-XXXXX
  entityType: string;
  entityId: string;
  action: string;
  performedBy: string;
  userRole?: string;
  details?: string;
  timestamp: string;
}

export interface ValidationResult {
  valid: boolean;
  blockingErrors: string[];
  warnings: string[];
}
