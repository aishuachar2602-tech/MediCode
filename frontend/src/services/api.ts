import type {
  User,
  Patient,
  Encounter,
  ClinicalReport,
  ReportVersion,
  ExtractedClinicalData,
  IcdCode,
  CodingRecord,
  CodeAssignment,
  ClarificationQuery,
  CodingReview,
  HandoffRecord,
  AuditEvent,
  ValidationResult
} from '../types';

const rawApiUrl = (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '').trim();
const normalizedBase = rawApiUrl.replace(/\/+$/, '');
const BASE_URL = normalizedBase
  ? (normalizedBase.endsWith('/api') ? normalizedBase : `${normalizedBase}/api`)
  : '/api';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!res.ok) {
    let errMessage = 'Request failed';
    try {
      const errData = await res.json();
      errMessage = errData.error || errData.message || JSON.stringify(errData);
    } catch {
      errMessage = await res.text();
    }
    throw new Error(errMessage || `HTTP ${res.status}`);
  }

  return res.json();
}

export const api = {
  // Auth
  checkAdmin: () => request<{ hasAdmin: boolean }>('/auth/check-admin'),
  login: (credentials: { email: string; password: string }) =>
    request<User>('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (data: {
    email: string;
    password: string;
    name: string;
    role: string;
    department?: string;
    organization?: string;
    phone?: string;
  }) => request<User>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  getUsers: (role?: string) =>
    request<User[]>(`/auth/users${role ? `?role=${role}` : ''}`),
  getUserById: (id: string) => request<User>(`/auth/users/${id}`),

  // Patients & Encounters
  getPatients: (search?: string) =>
    request<Patient[]>(`/patients${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  createPatient: (patient: Partial<Patient>, performedBy?: string) =>
    request<Patient>(`/patients${performedBy ? `?performedBy=${performedBy}` : ''}`, {
      method: 'POST',
      body: JSON.stringify(patient),
    }),
  getEncounters: (patientId?: string) =>
    request<Encounter[]>(`/encounters${patientId ? `?patientId=${patientId}` : ''}`),
  createEncounter: (encounter: Partial<Encounter>, performedBy?: string) =>
    request<Encounter>(`/encounters${performedBy ? `?performedBy=${performedBy}` : ''}`, {
      method: 'POST',
      body: JSON.stringify(encounter),
    }),

  // Reports
  getReports: (doctorId?: string, uploaderId?: string) => {
    const params = new URLSearchParams();
    if (doctorId) params.append('doctorId', doctorId);
    if (uploaderId) params.append('uploaderId', uploaderId);
    const qs = params.toString();
    return request<ClinicalReport[]>(`/reports${qs ? `?${qs}` : ''}`);
  },
  getReportById: (id: string) => request<ClinicalReport>(`/reports/${id}`),
  createReport: (payload: any) =>
    request<ClinicalReport>('/reports', { method: 'POST', body: JSON.stringify(payload) }),
  updateReport: (id: string, payload: any) =>
    request<ClinicalReport>(`/reports/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  getReportVersions: (id: string) => request<ReportVersion[]>(`/reports/${id}/versions`),
  assignCoder: (id: string, coderId: string, performedBy: string, userRole: string) =>
    request<ClinicalReport>(`/reports/${id}/assign-coder`, {
      method: 'POST',
      body: JSON.stringify({ coderId, performedBy, userRole }),
    }),
  getTemplates: () => request<Record<string, string>>('/reports/templates'),
  generateReportCode: () => request<{ reportCode: string }>('/reports/generate-code'),
  checkReportCode: (code: string) =>
    request<{ code: string; available: boolean }>(`/reports/check-code?code=${encodeURIComponent(code)}`),

  // Coder Workspace
  getCodingQueue: (coderId?: string) =>
    request<ClinicalReport[]>(`/coder/queue${coderId ? `?coderId=${encodeURIComponent(coderId)}` : ''}`),
  getOrCreateCodingRecord: (reportId: string, coderId: string) =>
    request<CodingRecord>(`/coder/record/${reportId}?coderId=${coderId}`),
  getExtractedData: (reportId: string) => request<ExtractedClinicalData>(`/coder/extract/${reportId}`),
  saveExtractedData: (data: ExtractedClinicalData) =>
    request<ExtractedClinicalData>('/coder/extract', { method: 'POST', body: JSON.stringify(data) }),
  analyzeDocumentationGaps: (content: string) =>
    request<{ gaps: string[] }>('/coder/analyze-gaps', { method: 'POST', body: JSON.stringify({ content }) }),
  searchIcdCodes: (query: string) =>
    request<IcdCode[]>(`/coder/icd-search?query=${encodeURIComponent(query)}`),
  searchInternetIcdCodes: async (query: string): Promise<IcdCode[]> => {
    if (!query || !query.trim()) {
      return api.searchIcdCodes('');
    }
    try {
      const url = `https://clinicaltables.nlm.nih.gov/api/icd10cm/v3/search?terms=${encodeURIComponent(query.trim())}&sf=code,name&df=code,name&maxList=30`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        // data format: [count, codesArray, null, [[code, name], ...]]
        if (Array.isArray(data) && Array.isArray(data[3]) && data[3].length > 0) {
          const internetCodes: IcdCode[] = data[3].map((item: [string, string]) => ({
            code: item[0],
            description: item[1],
            version: 'ICD-10-CM',
            billable: true,
          }));
          return internetCodes;
        }
      }
    } catch (e) {
      console.warn('Internet ICD search fallback to local catalogue:', e);
    }
    // Fallback to local DB catalogue
    return api.searchIcdCodes(query);
  },
  saveIcdCode: (code: IcdCode) =>
    request<IcdCode>('/coder/save-icd', { method: 'POST', body: JSON.stringify(code) }),
  getCodeAssignments: (recordId: string) => request<CodeAssignment[]>(`/coder/assignments/${recordId}`),
  addOrUpdateCodeAssignment: (codingRecordId: string, coderId: string, assignment: Partial<CodeAssignment>) =>
    request<CodeAssignment>(`/coder/assignments?codingRecordId=${codingRecordId}&coderId=${coderId}`, {
      method: 'POST',
      body: JSON.stringify(assignment),
    }),
  removeCodeAssignment: (assignmentId: number, coderId: string) =>
    request<{ message: string }>(`/coder/assignments/${assignmentId}?coderId=${coderId}`, {
      method: 'DELETE',
    }),
  validateCoding: (reportId: string) => request<ValidationResult>(`/coder/validate/${reportId}`),
  submitCoding: (reportId: string, coderId: string, summaryNotes?: string) =>
    request<CodingRecord>(`/coder/submit-coding/${reportId}?coderId=${coderId}`, {
      method: 'POST',
      body: JSON.stringify({ summaryNotes }),
    }),

  // Queries
  createQuery: (coderId: string, query: Partial<ClarificationQuery>) =>
    request<ClarificationQuery>(`/queries?coderId=${coderId}`, {
      method: 'POST',
      body: JSON.stringify(query),
    }),
  respondToQuery: (queryId: string, doctorId: string, responseText: string, supplementaryNote?: string) =>
    request<ClarificationQuery>(`/queries/${queryId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ doctorId, responseText, supplementaryNote }),
    }),
  resolveQuery: (queryId: string, coderId: string, resolutionNote?: string) =>
    request<ClarificationQuery>(`/queries/${queryId}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ coderId, resolutionNote }),
    }),
  reClarifyQuery: (queryId: string, coderId: string, followUpQuestion: string) =>
    request<ClarificationQuery>(`/queries/${queryId}/re-clarify`, {
      method: 'POST',
      body: JSON.stringify({ coderId, followUpQuestion }),
    }),
  getAllQueries: (doctorId?: string, coderId?: string, reportId?: string) => {
    const params = new URLSearchParams();
    if (doctorId) params.append('doctorId', doctorId);
    if (coderId) params.append('coderId', coderId);
    if (reportId) params.append('reportId', reportId);
    const qs = params.toString();
    return request<ClarificationQuery[]>(`/queries${qs ? `?${qs}` : ''}`);
  },

  // Reviews
  getReviewQueue: () => request<ClinicalReport[]>('/reviews/queue'),
  submitForReview: (reportId: string, coderId: string, supervisorId?: string) =>
    request<ClinicalReport>(`/reviews/submit/${reportId}?coderId=${coderId}${supervisorId ? `&supervisorId=${supervisorId}` : ''}`, {
      method: 'POST',
    }),
  completeReview: (payload: {
    reportId: string;
    supervisorId: string;
    decision: string;
    reviewNotes?: string;
    correctionReasons?: string;
  }) => request<CodingReview>('/reviews/decide', { method: 'POST', body: JSON.stringify(payload) }),
  getReviewsForReport: (reportId: string) => request<CodingReview[]>(`/reviews/report/${reportId}`),

  // Handoff
  finalizeCoding: (reportId: string, coderId: string, summaryNotes?: string) =>
    request<CodingRecord>(`/handoff/finalize/${reportId}?coderId=${coderId}`, {
      method: 'POST',
      body: JSON.stringify({ summaryNotes }),
    }),
  submitToNextStage: (payload: {
    reportId: string;
    coderId: string;
    destination?: string;
    notes?: string;
  }) => request<HandoffRecord>('/handoff/submit', { method: 'POST', body: JSON.stringify(payload) }),
  getHandoffForReport: (reportId: string) => request<HandoffRecord>(`/handoff/report/${reportId}`),
  getAllHandoffs: () => request<HandoffRecord[]>('/handoff/list'),

  // Audit
  getAuditForEntity: (entityId: string) => request<AuditEvent[]>(`/audit/entity/${entityId}`),
  getAllAuditEvents: () => request<AuditEvent[]>('/audit/all'),
};
