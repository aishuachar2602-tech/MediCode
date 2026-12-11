import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { notifySync, subscribeSync } from '../services/sync';
import type { ClinicalReport, ClarificationQuery, ReportVersion, User, Patient } from '../types';
import {
  PlusCircle,
  AlertCircle,
  CheckCircle2,
  Building2,
  Send,
  Edit3,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

interface DoctorStaffWorkspaceProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onOpenReportAudit?: (reportId: string) => void;
}

export const DoctorStaffWorkspace: React.FC<DoctorStaffWorkspaceProps> = ({
  activeTab,
  onTabChange,
}) => {
  const { user } = useAuth();
  const isSubmittingRef = useRef(false);
  const [reports, setReports] = useState<ClinicalReport[]>([]);
  const [queries, setQueries] = useState<ClarificationQuery[]>([]);
  const [doctorsList, setDoctorsList] = useState<User[]>([]);
  const [codersList, setCodersList] = useState<User[]>([]);
  const [patientsList, setPatientsList] = useState<Patient[]>([]);
  const [templates, setTemplates] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Selected report for view/versions
  const [selectedReport, setSelectedReport] = useState<ClinicalReport | null>(null);
  const [reportVersions, setReportVersions] = useState<ReportVersion[]>([]);

  // Selected query for response
  const [selectedQuery, setSelectedQuery] = useState<ClarificationQuery | null>(null);
  const [doctorResponseText, setDoctorResponseText] = useState('');
  const [supplementaryNoteText, setSupplementaryNoteText] = useState('');

  // Auto-Generated Unique Report Code
  const [generatedReportCode, setGeneratedReportCode] = useState<string>('');

  // Form states for Create/Upload
  const [reportType, setReportType] = useState('OUTPATIENT_CONSULTATION');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [requiresCoding, setRequiresCoding] = useState(true);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [selectedCoderId, setSelectedCoderId] = useState('');

  // Patient states
  const [isNewPatient, setIsNewPatient] = useState(true);
  const [patientFullName, setPatientFullName] = useState('');
  const [patientMrn, setPatientMrn] = useState('');
  const [patientDob, setPatientDob] = useState('');
  const [patientGender, setPatientGender] = useState('MALE');
  const [selectedPatientId, setSelectedPatientId] = useState('');

  // Encounter states
  const [encounterType, setEncounterType] = useState('OUTPATIENT');
  const [department, setDepartment] = useState('General Medicine');

  // File upload state
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileData, setFileData] = useState<string | null>(null);

  // Draft Resumption State
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [editingDraftReportNumber, setEditingDraftReportNumber] = useState<string | null>(null);

  // Submitter Inbox Filter
  const [reportInboxFilter, setReportInboxFilter] = useState<'ALL' | 'DRAFTS' | 'COMPLETED'>('ALL');

  // Option to generate unique report code or provide custom unique code
  const [reportCodeMode, setReportCodeMode] = useState<'AUTO' | 'CUSTOM'>('AUTO');
  const [customReportCode, setCustomReportCode] = useState('');
  const [isCheckingCustomCode, setIsCheckingCustomCode] = useState(false);
  const [customCodeAvailable, setCustomCodeAvailable] = useState<boolean | null>(null);
  const [customCodeMessage, setCustomCodeMessage] = useState<string | null>(null);

  const generateFreshReportCode = async () => {
    try {
      const res = await api.generateReportCode();
      setGeneratedReportCode(res.reportCode);
    } catch {
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const rand = Math.floor(1000 + Math.random() * 9000);
      setGeneratedReportCode(`RPT-${dateStr}-${rand}`);
    }
  };

  const loadData = async (silent = false) => {
    if (!user) return;
    if (!silent) setLoading(true);
    try {
      const isDoctor = user.role === 'DOCTOR';
      const fetchedReports = await api.getReports(
        isDoctor ? user.id : undefined,
        !isDoctor ? user.id : undefined
      );
      setReports(fetchedReports);

      const fetchedQueries = await api.getAllQueries(isDoctor ? user.id : undefined);
      setQueries(fetchedQueries);
      if (selectedQuery) {
        const freshQ = fetchedQueries.find(q => q.id === selectedQuery.id);
        if (freshQ) setSelectedQuery(freshQ);
      }
      if (selectedReport) {
        const freshR = fetchedReports.find(r => r.id === selectedReport.id);
        if (freshR) setSelectedReport(freshR);
      }

      const docs = await api.getUsers('DOCTOR');
      setDoctorsList(docs);

      const coders = await api.getUsers('CODER');
      setCodersList(coders);
      if (coders.length > 0 && (!selectedCoderId || !coders.some(c => c.id === selectedCoderId))) {
        setSelectedCoderId(coders[0].id);
      }

      const patients = await api.getPatients();
      setPatientsList(patients);

      const tpls = await api.getTemplates();
      setTemplates(tpls);
    } catch (err: any) {
      console.error(err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    // Cross-tab real-time event subscription
    const unsubscribe = subscribeSync(() => {
      loadData(true);
    });

    // Fast polling every 1 second
    const interval = setInterval(() => {
      loadData(true);
    }, 1000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [user, selectedQuery?.id, selectedReport?.id]);

  const isDepartmentMatch = (dept1?: string, dept2?: string) => {
    if (!dept1 || !dept2) return false;
    const s1 = dept1.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const s2 = dept2.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    if (s1 === s2) return true;
    if (s1.includes(s2) || s2.includes(s1)) return true;
    if (s1.includes('general') && s2.includes('general')) return true;
    return false;
  };

  const submitterDepartment = user?.department || 'General Clinical Coding';
  const matchingCoders = codersList.filter(c => isDepartmentMatch(c.department, submitterDepartment));

  useEffect(() => {
    if (matchingCoders.length > 0 && (!selectedCoderId || !matchingCoders.some(c => c.id === selectedCoderId))) {
      setSelectedCoderId(matchingCoders[0].id);
    }
  }, [matchingCoders, selectedCoderId]);

  useEffect(() => {
    if (reportCodeMode !== 'CUSTOM') {
      setCustomCodeAvailable(null);
      setCustomCodeMessage(null);
      return;
    }
    const trimmed = customReportCode.trim();
    if (!trimmed) {
      setCustomCodeAvailable(null);
      setCustomCodeMessage('Please enter a custom report number.');
      return;
    }

    const timer = setTimeout(async () => {
      setIsCheckingCustomCode(true);
      try {
        const res = await api.checkReportCode(trimmed);
        setCustomCodeAvailable(res.available);
        if (res.available) {
          setCustomCodeMessage(`Report number "${trimmed}" is unique and available.`);
        } else {
          setCustomCodeMessage(`Report number "${trimmed}" is already in use. Please enter a different unique code.`);
        }
      } catch {
        setCustomCodeAvailable(null);
      } finally {
        setIsCheckingCustomCode(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [customReportCode, reportCodeMode]);

  useEffect(() => {
    if (activeTab === 'new-report' && !editingDraftId && !generatedReportCode) {
      generateFreshReportCode();
    }
  }, [activeTab, editingDraftId]);

  const selectedCoder = codersList.find(c => c.id === selectedCoderId);

  const handleTemplateSelect = (type: string) => {
    setReportType(type);
    if (templates[type]) {
      setContent(templates[type]);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = () => {
        setFileData(reader.result as string);
        if (!content.trim() && (file.type.startsWith('text/') || file.name.match(/\.(txt|md|log|csv)$/i))) {
          try {
            const textReader = new FileReader();
            textReader.onload = () => {
              if (typeof textReader.result === 'string') {
                setContent(textReader.result);
              }
            };
            textReader.readAsText(file);
          } catch (_) {}
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleResumeDraft = (report: ClinicalReport) => {
    setEditingDraftId(report.id);
    setEditingDraftReportNumber(report.reportNumber || report.id);
    setTitle(report.title || '');
    setContent(report.content || '');
    setReportType(report.reportType || 'OUTPATIENT_CONSULTATION');
    setRequiresCoding(report.requiresCoding);
    setSelectedDoctorId(report.doctorId || '');
    setSelectedCoderId(report.assignedCoderId || '');
    setSelectedPatientId(report.patientId || '');
    setIsNewPatient(false);
    setFileName(report.attachmentFileName || null);
    setFileData(report.attachmentData || null);
    setSelectedReport(null);
    onTabChange('new-report');
  };

  const handleCancelEditingDraft = () => {
    setEditingDraftId(null);
    setEditingDraftReportNumber(null);
    setTitle('');
    setContent('');
    setSelectedCoderId('');
    setFileName(null);
    setFileData(null);
    setCustomReportCode('');
    setCustomCodeAvailable(null);
    setCustomCodeMessage(null);
    setReportCodeMode('AUTO');
    generateFreshReportCode();
    onTabChange('reports');
  };

  const handleStartNewReport = () => {
    setEditingDraftId(null);
    setEditingDraftReportNumber(null);
    setTitle('');
    setContent('');
    setSelectedCoderId('');
    setFileName(null);
    setFileData(null);
    setCustomReportCode('');
    setCustomCodeAvailable(null);
    setCustomCodeMessage(null);
    setReportCodeMode('AUTO');
    generateFreshReportCode();
    onTabChange('new-report');
  };

  const handleSubmitReport = async (submitForCoding: boolean) => {
    if (!user) return;
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    if (!title.trim()) {
      setStatusMessage({ type: 'error', text: 'Report title is required.' });
      isSubmittingRef.current = false;
      return;
    }
    if (!content.trim() && !fileData && !fileName) {
      setStatusMessage({
        type: 'error',
        text: 'Please write clinical notes or attach a file.',
      });
      isSubmittingRef.current = false;
      return;
    }

    if (submitForCoding) {
      if (!selectedCoderId) {
        setStatusMessage({
          type: 'error',
          text: `Please select a medical coder from your department (${submitterDepartment}) to receive and code this report.`,
        });
        isSubmittingRef.current = false;
        return;
      }
      if (!matchingCoders.some(c => c.id === selectedCoderId)) {
        setStatusMessage({
          type: 'error',
          text: `The selected coder does not belong to your department (${submitterDepartment}). The report submitter can only send reports to a coder in the same department.`,
        });
        isSubmittingRef.current = false;
        return;
      }
    }

    if (!editingDraftId && reportCodeMode === 'CUSTOM') {
      const trimmedCustom = customReportCode.trim();
      if (!trimmedCustom) {
        setStatusMessage({ type: 'error', text: 'Please enter your custom unique report number.' });
        isSubmittingRef.current = false;
        return;
      }
      if (customCodeAvailable === false) {
        setStatusMessage({ type: 'error', text: `Report number "${trimmedCustom}" is already in use. It must be unique.` });
        isSubmittingRef.current = false;
        return;
      }
    }

    const effectiveContent =
      content.trim() ||
      (fileName ? `[Clinical documentation provided in attached file: ${fileName}]` : '');

    const doctorId = user.role === 'DOCTOR' ? user.id : selectedDoctorId;
    if (!doctorId) {
      setStatusMessage({ type: 'error', text: 'Please select the responsible Attending Doctor.' });
      isSubmittingRef.current = false;
      return;
    }

    setLoading(true);

    if (editingDraftId) {
      try {
        const updatedReport = await api.updateReport(editingDraftId, {
          title: title.trim(),
          content: effectiveContent,
          reportType,
          requiresCoding,
          assignedCoderId: selectedCoderId || null,
          attachmentFileName: fileName || null,
          attachmentFileType: fileName ? fileName.split('.').pop() : null,
          attachmentData: fileData || null,
          modifiedBy: user.id,
          userRole: user.role,
          reason: submitForCoding ? 'Finalized and submitted for coding' : 'Draft updated',
          submitNow: submitForCoding,
        });

        setStatusMessage({
          type: 'success',
          text: `Report ${updatedReport.reportNumber || updatedReport.id} saved.`,
        });

        notifySync('REPORTS_CHANGED');

        setEditingDraftId(null);
        setEditingDraftReportNumber(null);
        setTitle('');
        setContent('');
        setSelectedCoderId('');
        setFileName(null);
        setFileData(null);
        await loadData();
        generateFreshReportCode();
        onTabChange('reports');
      } catch (err: any) {
        setStatusMessage({ type: 'error', text: err.message || 'Failed to update draft.' });
      } finally {
        setLoading(false);
        isSubmittingRef.current = false;
      }
      return;
    }

    try {
      let pId = selectedPatientId;
      if (isNewPatient || !pId) {
        if (!patientFullName.trim()) {
          setStatusMessage({ type: 'error', text: 'Patient Full Name is required.' });
          setLoading(false);
          isSubmittingRef.current = false;
          return;
        }
        const createdPat = await api.createPatient(
          {
            fullName: patientFullName.trim(),
            mrn: patientMrn.trim() || undefined,
            dateOfBirth: patientDob || undefined,
            gender: patientGender,
          },
          user.id
        );
        pId = createdPat.id;
      }

      const submitterHospital = user.organization || 'Metro Health Hospital';
      const createdEnc = await api.createEncounter(
        {
          patientId: pId,
          encounterType,
          department,
          facility: submitterHospital,
          attendingDoctorId: doctorId,
        },
        user.id
      );

      let reportUniqueCode: string | undefined = undefined;
      if (reportCodeMode === 'CUSTOM') {
        reportUniqueCode = customReportCode.trim();
      } else {
        reportUniqueCode = generatedReportCode || undefined;
      }

      const payload = {
        id: reportUniqueCode,
        reportNumber: reportUniqueCode,
        patientId: pId,
        encounterId: createdEnc.id,
        doctorId,
        uploaderId: user.id,
        reportType,
        title: title.trim(),
        content: effectiveContent,
        requiresCoding,
        submitForCoding,
        userRole: user.role,
        assignedCoderId: selectedCoderId || undefined,
        attachmentFileName: fileName || undefined,
        attachmentFileType: fileName ? fileName.split('.').pop() : undefined,
        attachmentData: fileData || undefined,
      };

      const savedReport = await api.createReport(payload);
      setStatusMessage({
        type: 'success',
        text: `Report ${savedReport.reportNumber || savedReport.id} created and sent to coder ${selectedCoder?.name || ''}.`,
      });

      notifySync('REPORTS_CHANGED');

      setTitle('');
      setContent('');
      setSelectedCoderId('');
      setFileName(null);
      setFileData(null);
      setPatientFullName('');
      setPatientMrn('');
      setPatientDob('');
      setSelectedPatientId('');
      setIsNewPatient(true);
      setCustomReportCode('');
      setCustomCodeAvailable(null);
      setCustomCodeMessage(null);
      setReportCodeMode('AUTO');
      await loadData();
      generateFreshReportCode();
      onTabChange('reports');
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to create report.' });
    } finally {
      setLoading(false);
      isSubmittingRef.current = false;
    }
  };

  const handleRespondToQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuery || !user) return;
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    if (!doctorResponseText.trim()) {
      setStatusMessage({ type: 'error', text: 'Response text is required.' });
      isSubmittingRef.current = false;
      return;
    }

    try {
      setLoading(true);
      await api.respondToQuery(
        selectedQuery.id,
        user.id,
        doctorResponseText.trim(),
        supplementaryNoteText.trim() || undefined
      );

      setStatusMessage({
        type: 'success',
        text: `Response sent to coder for query ${selectedQuery.id}.`,
      });

      notifySync('QUERIES_CHANGED');

      setSelectedQuery(null);
      setDoctorResponseText('');
      setSupplementaryNoteText('');
      await loadData();
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to submit response.' });
    } finally {
      setLoading(false);
      isSubmittingRef.current = false;
    }
  };

  const handleViewReport = async (report: ClinicalReport) => {
    setSelectedReport(report);
    try {
      const vers = await api.getReportVersions(report.id);
      setReportVersions(vers);
    } catch (e) {
      console.error(e);
    }
  };

  const filteredReports = reports.filter((r) => {
    if (reportInboxFilter === 'DRAFTS') return r.status === 'DRAFT';
    if (reportInboxFilter === 'COMPLETED')
      return (
        r.status === 'SUBMITTED' ||
        r.status === 'CODING_COMPLETED' ||
        r.status === 'SENT_TO_NEXT_STAGE' ||
        r.status === 'FINALIZED_NO_CODING'
      );
    return true;
  });

  const draftsCount = reports.filter((r) => r.status === 'DRAFT').length;
  const completedCount = reports.filter(
    (r) =>
      r.status === 'SUBMITTED' ||
      r.status === 'CODING_COMPLETED' ||
      r.status === 'SENT_TO_NEXT_STAGE' ||
      r.status === 'FINALIZED_NO_CODING'
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 text-slate-800">
      {statusMessage && (
        <div
          className={`mb-6 p-4 rounded-xl border text-xs font-medium flex items-center justify-between ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-slate-700 text-sm font-bold px-2">
            &times;
          </button>
        </div>
      )}

      {/* TAB 1: REPORTS LIST */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">Clinical Reports Dashboard</h1>
            </div>
            <button
              onClick={handleStartNewReport}
              className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-blue-500/20 self-start sm:self-auto"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Create Report</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold w-fit">
            <button
              onClick={() => setReportInboxFilter('ALL')}
              className={`px-3.5 py-2 rounded-lg transition ${
                reportInboxFilter === 'ALL' ? 'bg-white text-blue-700 shadow-sm border border-slate-200' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Reports ({reports.length})
            </button>
            <button
              onClick={() => setReportInboxFilter('DRAFTS')}
              className={`px-3.5 py-2 rounded-lg transition flex items-center gap-1.5 ${
                reportInboxFilter === 'DRAFTS'
                  ? 'bg-white text-amber-700 shadow-sm border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Drafts ({draftsCount})</span>
            </button>
            <button
              onClick={() => setReportInboxFilter('COMPLETED')}
              className={`px-3.5 py-2 rounded-lg transition flex items-center gap-1.5 ${
                reportInboxFilter === 'COMPLETED'
                  ? 'bg-white text-emerald-700 shadow-sm border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Completed ({completedCount})</span>
            </button>
          </div>

          <div className="bg-white border border-blue-100 rounded-2xl overflow-hidden shadow-sm">
            {filteredReports.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs">
                No clinical reports found in this view.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase font-semibold">
                    <tr>
                      <th className="py-3 px-4">Report Code & Title</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Doctor</th>
                      <th className="py-3 px-4">Assigned Coder</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredReports.map((r) => (
                      <tr key={r.id} className="hover:bg-blue-50/30 transition">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                              {r.reportNumber || r.id}
                            </span>
                            <span className="font-semibold text-slate-900 line-clamp-1">{r.title}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-500">{r.reportType?.replace(/_/g, ' ')}</td>
                        <td className="py-3 px-4 font-mono">{r.doctorId}</td>
                        <td className="py-3 px-4 font-mono text-slate-700">
                          {r.assignedCoderId || 'Unassigned'}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                              r.status === 'SUBMITTED' || r.status === 'CODING_COMPLETED' || r.status === 'SENT_TO_NEXT_STAGE'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : r.status === 'DRAFT'
                                ? 'bg-slate-100 text-slate-700 border-slate-200'
                                : 'bg-blue-50 text-blue-800 border-blue-200'
                            }`}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-500 font-mono">
                          {new Date(r.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {r.status === 'DRAFT' && (
                              <button
                                onClick={() => handleResumeDraft(r)}
                                className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-bold transition"
                              >
                                Edit Draft
                              </button>
                            )}
                            <button
                              onClick={() => handleViewReport(r)}
                              className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold transition"
                            >
                              View
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {selectedReport && (
            <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white border border-blue-100 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-blue-100">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-sm font-bold px-2.5 py-1 rounded-lg bg-blue-600 text-white">
                      {selectedReport.reportNumber || selectedReport.id}
                    </span>
                    <h2 className="text-base font-bold text-slate-900">{selectedReport.title}</h2>
                  </div>
                  <button
                    onClick={() => setSelectedReport(null)}
                    className="text-slate-400 hover:text-slate-700 font-bold text-lg px-2"
                  >
                    &times;
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-blue-50/50 p-3.5 rounded-xl text-xs text-slate-700 border border-blue-100">
                  <div>
                    <span className="text-slate-400 block text-[10px] font-semibold uppercase">Doctor</span>
                    <span className="font-bold text-slate-900">{selectedReport.doctorId}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] font-semibold uppercase">Patient ID</span>
                    <span className="font-bold text-slate-900">{selectedReport.patientId}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] font-semibold uppercase">Status</span>
                    <span className="font-bold text-blue-700">{selectedReport.status}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] font-semibold uppercase">Version</span>
                    <span className="font-bold text-slate-900">v{selectedReport.currentVersion}</span>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Clinical Content</h3>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs font-mono text-slate-800 whitespace-pre-wrap max-h-60 overflow-y-auto">
                    {selectedReport.content}
                  </div>
                </div>

                {reportVersions.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Versions</h3>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {reportVersions.map((v) => (
                        <div key={v.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs flex items-center justify-between">
                          <div>
                            <span className="font-bold text-blue-700 font-mono">v{v.versionNumber}</span>: {v.modificationReason || 'Update'}
                          </div>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {new Date(v.createdAt).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CREATE / UPLOAD REPORT */}
      {activeTab === 'new-report' && (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-blue-100">
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                {editingDraftId ? `Editing Draft ${editingDraftReportNumber}` : 'Create Clinical Report'}
              </h1>
            </div>
            {editingDraftId && (
              <button
                onClick={handleCancelEditingDraft}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
              >
                Cancel Draft
              </button>
            )}
          </div>

          <div className="bg-white border border-blue-100 rounded-2xl p-7 shadow-sm space-y-6">
            {/* Unique Report Code Card (Requirement: Option to generate unique code or provide custom unique code) */}
            <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-blue-700 tracking-wider block">
                    Report Identifier (Unique Code)
                  </span>
                  <span className="text-xs text-slate-500">
                    {editingDraftId
                      ? 'Report code assigned to this draft'
                      : 'Choose to auto-generate a unique code or enter your hospital custom unique report number'}
                  </span>
                </div>

                {!editingDraftId && (
                  <div className="flex items-center gap-1 p-1 bg-white border border-blue-200 rounded-xl shadow-sm">
                    <button
                      type="button"
                      onClick={() => setReportCodeMode('AUTO')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                        reportCodeMode === 'AUTO'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Auto-Generate Code</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setReportCodeMode('CUSTOM')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                        reportCodeMode === 'CUSTOM'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50'
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Custom Unique Code</span>
                    </button>
                  </div>
                )}
              </div>

              {editingDraftId ? (
                <div className="bg-white border border-blue-100 rounded-xl p-3 flex items-center justify-between">
                  <span className="text-base font-mono font-extrabold text-blue-900">
                    {editingDraftReportNumber}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">Locked to Draft</span>
                </div>
              ) : reportCodeMode === 'AUTO' ? (
                <div className="bg-white border border-blue-100 rounded-xl p-3.5 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      System Generated Unique Code
                    </span>
                    <span className="text-base font-mono font-extrabold text-blue-900">
                      {generatedReportCode || 'Generating...'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={generateFreshReportCode}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-lg border border-blue-200 transition"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Generate New</span>
                  </button>
                </div>
              ) : (
                <div className="bg-white border border-blue-100 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700">
                      Enter Custom Unique Report Number <span className="text-rose-500">*</span>
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={customReportCode}
                      onChange={(e) => setCustomReportCode(e.target.value.toUpperCase())}
                      placeholder="e.g. CARD-2026-001, HOSP-RPT-889"
                      className="w-full text-xs font-mono bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                    />
                  </div>

                  {customReportCode.trim() && (
                    <div className="text-xs pt-0.5">
                      {isCheckingCustomCode ? (
                        <span className="text-slate-500 flex items-center gap-1.5">
                          <RefreshCw className="w-3 h-3 animate-spin text-blue-600" /> Checking code uniqueness...
                        </span>
                      ) : customCodeAvailable === true ? (
                        <span className="text-emerald-700 font-semibold flex items-center gap-1.5 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 w-fit">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          ✓ Report number "{customReportCode.trim()}" is unique and available.
                        </span>
                      ) : customCodeAvailable === false ? (
                        <span className="text-rose-700 font-semibold flex items-center gap-1.5 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200 w-fit">
                          <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                          ✗ Report number "{customReportCode.trim()}" is already in use. Please enter a different unique code.
                        </span>
                      ) : null}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Patient */}
            <div className="border-b border-slate-100 pb-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-900">Patient</h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsNewPatient(true)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      isNewPatient ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    New Patient
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsNewPatient(false)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      !isNewPatient ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    Existing Patient
                  </button>
                </div>
              </div>

              {isNewPatient ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={patientFullName}
                      onChange={(e) => setPatientFullName(e.target.value)}
                      placeholder="e.g. John Doe"
                      className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">MRN</label>
                    <input
                      type="text"
                      value={patientMrn}
                      onChange={(e) => setPatientMrn(e.target.value)}
                      placeholder="MRN-XXXXX"
                      className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth</label>
                    <input
                      type="date"
                      value={patientDob}
                      onChange={(e) => setPatientDob(e.target.value)}
                      className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                    <select
                      value={patientGender}
                      onChange={(e) => setPatientGender(e.target.value)}
                      className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Select Patient</label>
                  <select
                    value={selectedPatientId}
                    onChange={(e) => setSelectedPatientId(e.target.value)}
                    className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    <option value="">-- Choose Patient --</option>
                    {patientsList.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName} ({p.id})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Encounter */}
            <div className="border-b border-slate-100 pb-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-900">Encounter</h2>
                <div className="flex items-center gap-1.5 text-xs text-blue-800 bg-blue-50 px-3 py-1 rounded-lg border border-blue-200">
                  <Building2 className="w-3.5 h-3.5 text-blue-600" />
                  <span>Hospital: <strong>{user?.organization || 'Metro Health Hospital'}</strong></span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Encounter Type</label>
                  <select
                    value={encounterType}
                    onChange={(e) => setEncounterType(e.target.value)}
                    className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    <option value="OUTPATIENT">Outpatient Consultation</option>
                    <option value="INPATIENT">Inpatient Admission</option>
                    <option value="EMERGENCY">Emergency Evaluation</option>
                    <option value="SPECIALIST">Specialist Referral</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>
              </div>

              {user?.role === 'STAFF' && (
                <div className="mt-3">
                  <label className="block text-xs font-bold text-blue-900 mb-1">
                    Attending Physician *
                  </label>
                  <select
                    required
                    value={selectedDoctorId}
                    onChange={(e) => setSelectedDoctorId(e.target.value)}
                    className="w-full text-xs bg-white border border-blue-300 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    <option value="">-- Select Attending Doctor --</option>
                    {doctorsList.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.id})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Content */}
            <div className="space-y-4 border-b border-slate-100 pb-5">
              <h2 className="text-sm font-bold text-slate-900">Clinical Report</h2>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Template</label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'OUTPATIENT_CONSULTATION', label: 'Outpatient Note' },
                    { id: 'ADMISSION_HP', label: 'Admission H&P' },
                    { id: 'PROGRESS_NOTE', label: 'Progress Note' },
                    { id: 'DISCHARGE_SUMMARY', label: 'Discharge Summary' },
                    { id: 'SPECIALIST_CONSULTATION', label: 'Specialist Note' },
                    { id: 'EMERGENCY_EVALUATION', label: 'Emergency Eval' },
                  ].map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleTemplateSelect(tpl.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition border ${
                        reportType === tpl.id
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Report Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Acute Myocardial Infarction Discharge Summary"
                  className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Clinical Notes
                </label>
                <textarea
                  rows={8}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Clinical documentation..."
                  className="w-full text-xs font-mono bg-white border border-slate-300 rounded-xl p-3.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Attach File
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    onChange={handleFileUpload}
                    className="text-xs text-slate-500 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                  />
                  {fileName && (
                    <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                      ✓ {fileName}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Medical Coder Selection (Requirement 1: Submitter sends report to coder with same department) */}
            <div className="border-b border-slate-100 pb-5">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-bold text-slate-900">Send to Medical Coder *</h2>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                  Your Department: {submitterDepartment}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <select
                    value={selectedCoderId}
                    onChange={(e) => setSelectedCoderId(e.target.value)}
                    className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    <option value="">-- Choose Coder in {submitterDepartment} --</option>
                    {matchingCoders.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.id}) - {c.department || 'General'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {matchingCoders.length === 0 ? (
                <div className="mt-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  <span>
                    No medical coder registered in your department (<strong>{submitterDepartment}</strong>) yet. You can only send reports to coders with the same department as you.
                  </span>
                </div>
              ) : (
                <div className="mt-2 text-[11px] text-emerald-700 font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Showing {matchingCoders.length} coder(s) matching your department ({submitterDepartment}).</span>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={
                  loading ||
                  isSubmittingRef.current ||
                  (reportCodeMode === 'CUSTOM' && (!customReportCode.trim() || customCodeAvailable === false))
                }
                onClick={() => handleSubmitReport(false)}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition disabled:opacity-50 disabled:pointer-events-none"
              >
                Save Draft
              </button>
              <button
                type="button"
                disabled={
                  loading ||
                  isSubmittingRef.current ||
                  !selectedCoderId ||
                  matchingCoders.length === 0 ||
                  (reportCodeMode === 'CUSTOM' && (!customReportCode.trim() || customCodeAvailable === false))
                }
                onClick={() => handleSubmitReport(true)}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-xs font-bold transition shadow-md shadow-blue-500/20 disabled:opacity-50 disabled:pointer-events-none flex items-center gap-2"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>{loading ? 'Submitting...' : 'Submit to Coder'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CLARIFICATION QUERIES */}
      {activeTab === 'queries' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Clarification Queries</h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-3">
              {queries.length === 0 ? (
                <div className="bg-white border border-blue-100 rounded-2xl p-12 text-center text-slate-400 text-xs">
                  No clarification queries.
                </div>
              ) : (
                queries.map((q) => {
                  const isSelected = selectedQuery?.id === q.id;
                  return (
                    <div
                      key={q.id}
                      onClick={() => {
                        setSelectedQuery(q);
                        setDoctorResponseText(q.doctorResponse || '');
                        setSupplementaryNoteText(q.supplementaryNote || '');
                      }}
                      className={`p-4 rounded-xl border text-left cursor-pointer transition ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-500 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-mono text-xs font-bold text-blue-700">{q.id}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            q.status === 'RESOLVED'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : q.status === 'RESPONSE_RECEIVED'
                              ? 'bg-purple-50 text-purple-800 border-purple-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {q.status}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-900 line-clamp-2 mb-1">
                        {q.question}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Coder: {q.coderId} &bull; Report: {q.reportId}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="lg:col-span-7">
              {selectedQuery ? (
                <div className="bg-white border border-blue-100 rounded-2xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-blue-100">
                    <div>
                      <span className="font-mono text-xs font-bold text-blue-700">{selectedQuery.id}</span>
                      <h2 className="text-sm font-bold text-slate-900 mt-0.5">
                        {selectedQuery.category}
                      </h2>
                    </div>
                    <span className="text-xs text-slate-500 font-mono">Report: {selectedQuery.reportId}</span>
                  </div>

                  {selectedQuery.documentationReference && (
                    <div className="p-3 bg-blue-50/60 border border-blue-100 rounded-xl text-xs text-slate-700">
                      <div className="italic font-mono">&ldquo;{selectedQuery.documentationReference}&rdquo;</div>
                    </div>
                  )}

                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900">
                    <div className="font-semibold text-sm">{selectedQuery.question}</div>
                  </div>

                  <form onSubmit={handleRespondToQuery} className="space-y-4 pt-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Response *
                      </label>
                      <textarea
                        rows={4}
                        required
                        value={doctorResponseText}
                        onChange={(e) => setDoctorResponseText(e.target.value)}
                        placeholder="Clinical response..."
                        className="w-full text-xs bg-white border border-slate-300 rounded-xl p-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Supplementary Addendum
                      </label>
                      <input
                        type="text"
                        value={supplementaryNoteText}
                        onChange={(e) => setSupplementaryNoteText(e.target.value)}
                        placeholder="Optional note..."
                        className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading || isSubmittingRef.current}
                      className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition shadow-md shadow-blue-500/20 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      <span>Send Response</span>
                    </button>
                  </form>
                </div>
              ) : (
                <div className="bg-white border border-blue-100 rounded-2xl p-12 text-center text-slate-400 text-xs">
                  Select a query to respond.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
