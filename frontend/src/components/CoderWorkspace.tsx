import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { notifySync, subscribeSync } from '../services/sync';
import type {
  ClinicalReport,
  CodingRecord,
  CodeAssignment,
  IcdCode,
  ClarificationQuery,
  ValidationResult,
  QueryCategory,
} from '../types';
import {
  Inbox,
  FileCode2,
  MessageSquare,
  ShieldCheck,
  Search,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Clock,
  Send,
  Plus,
  Trash2,
  ExternalLink,
  RefreshCw,
  Globe,
  Database,
  ArrowRight,
  Check,
  HelpCircle,
} from 'lucide-react';

interface CoderWorkspaceProps {
  onOpenReportAudit?: (reportId: string) => void;
}

export const CoderWorkspace: React.FC<CoderWorkspaceProps> = () => {
  const { user } = useAuth();
  const [queue, setQueue] = useState<ClinicalReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<ClinicalReport | null>(null);
  
  // Separate Tab for Each Task (Requirement 5)
  // 'inbox' = Reports Inbox & Reader
  // 'icd' = ICD Code Search & Assignment
  // 'queries' = Doctor Clarification Queries (Sentence Selection)
  // 'submit' = Compliance Review & Final Submit
  const [activeTaskTab, setActiveTaskTab] = useState<'inbox' | 'icd' | 'queries' | 'submit'>('inbox');

  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Coding Record & Assignments
  const [codingRecord, setCodingRecord] = useState<CodingRecord | null>(null);
  const [assignments, setAssignments] = useState<CodeAssignment[]>([]);

  // ICD Search (Internet & Local)
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSource, setSearchSource] = useState<'internet' | 'local'>('internet');
  const [searchResults, setSearchResults] = useState<IcdCode[]>([]);
  const [selectedIcdCodes, setSelectedIcdCodes] = useState<IcdCode[]>([]);
  const [activeCodeForAssignment, setActiveCodeForAssignment] = useState<IcdCode | null>(null);
  const [codeType, setCodeType] = useState<'PRINCIPAL' | 'SECONDARY'>('PRINCIPAL');
  const [evidenceExcerpt, setEvidenceExcerpt] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  // Queries & Sentence Selection
  const [reportQueries, setReportQueries] = useState<ClarificationQuery[]>([]);
  const [selectedSentence, setSelectedSentence] = useState<string>('');
  const [showQueryButtonTooltip, setShowQueryButtonTooltip] = useState<{ x: number; y: number } | null>(null);
  const [queryCategory, setQueryCategory] = useState<QueryCategory>('MISSING_SPECIFICITY');
  const [queryQuestion, setQueryQuestion] = useState('');
  const [queryReason, setQueryReason] = useState('');
  const [queryDocReference, setQueryDocReference] = useState('');
  const [sendingQuery, setSendingQuery] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});

  // Review & Submit
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [summaryNotes, setSummaryNotes] = useState('');
  const [submittingCoding, setSubmittingCoding] = useState(false);
  const isSubmittingRef = useRef(false);
  const selectedReportRef = useRef<ClinicalReport | null>(null);
  selectedReportRef.current = selectedReport;

  const reportContentRef = useRef<HTMLDivElement>(null);

  // When a report is selected
  const handleSelectReport = async (report: ClinicalReport, silent = false) => {
    if (!user) return;
    setSelectedReport(report);
    if (!silent) setAlert(null);
    if (!silent) setLoading(true);

    try {
      const cr = await api.getOrCreateCodingRecord(report.id, user.id);
      setCodingRecord(cr);

      const asg = await api.getCodeAssignments(cr.id);
      setAssignments(asg);

      const qs = await api.getAllQueries(undefined, undefined, report.id);
      setReportQueries(qs);

      const val = await api.validateCoding(report.id);
      setValidationResult(val);

      if (!silent) {
        // Reset selection state
        setSelectedSentence('');
        setShowQueryButtonTooltip(null);
        setSelectedIcdCodes([]);
        setActiveCodeForAssignment(null);
        setEvidenceExcerpt('');
      }
    } catch (e: any) {
      if (!silent) setAlert({ type: 'error', text: e.message || 'Error loading report workbench' });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Load coding queue and sort: Pending at top, SUBMITTED at bottom (Requirement 13)
  const loadQueue = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const q = await api.getCodingQueue(user?.id);
      // Sort: Non-submitted reports at the top, SUBMITTED reports at the bottom
      const sortedQueue = [...q].sort((a, b) => {
        const aIsDone = a.status === 'SUBMITTED' || a.status === 'CODING_COMPLETED' || a.status === 'SENT_TO_NEXT_STAGE';
        const bIsDone = b.status === 'SUBMITTED' || b.status === 'CODING_COMPLETED' || b.status === 'SENT_TO_NEXT_STAGE';
        if (!aIsDone && bIsDone) return -1;
        if (aIsDone && !bIsDone) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
      setQueue(sortedQueue);

      // Auto-select top report if none selected, or update selected report reference
      if (sortedQueue.length > 0) {
        if (!selectedReportRef.current) {
          handleSelectReport(sortedQueue[0], true);
        } else {
          const fresh = sortedQueue.find(r => r.id === selectedReportRef.current?.id);
          if (fresh && fresh.status !== selectedReportRef.current.status) {
            setSelectedReport(fresh);
          }
        }
      }
    } catch (e: any) {
      console.error('Failed to load coding queue', e);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();

    // Cross-tab real-time event synchronization
    const unsubscribe = subscribeSync((event) => {
      if (
        event === 'REPORTS_CHANGED' ||
        event === 'CODING_CHANGED' ||
        event === 'QUERIES_CHANGED' ||
        event === 'USERS_CHANGED'
      ) {
        loadQueue(true);
        const curr = selectedReportRef.current;
        if (curr) {
          api.getReportById(curr.id).then(setSelectedReport).catch(console.error);
          api.getAllQueries(undefined, undefined, curr.id).then(setReportQueries).catch(console.error);
          api.validateCoding(curr.id).then(setValidationResult).catch(console.error);
        }
      }
    });

    // Fast periodic polling every 1 second
    const interval = setInterval(() => {
      loadQueue(true);
      const curr = selectedReportRef.current;
      if (curr) {
        api.getAllQueries(undefined, undefined, curr.id).then(setReportQueries).catch(console.error);
        api.validateCoding(curr.id).then(setValidationResult).catch(console.error);
      }
    }, 1000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [user, selectedReport?.id]);

  // Perform ICD Search (Online Internet or Local Catalogue)
  const handleSearchIcd = async () => {
    if (!searchQuery.trim()) {
      try {
        const local = await api.searchIcdCodes('');
        setSearchResults(local);
      } catch (e) {
        console.error(e);
      }
      return;
    }

    setIsSearching(true);
    try {
      if (searchSource === 'internet') {
        const results = await api.searchInternetIcdCodes(searchQuery);
        setSearchResults(results);
      } else {
        const results = await api.searchIcdCodes(searchQuery);
        setSearchResults(results);
      }
    } catch (e: any) {
      console.error('Search failed, fallback to local', e);
      const fallback = await api.searchIcdCodes(searchQuery);
      setSearchResults(fallback);
    } finally {
      setIsSearching(false);
    }
  };

  // Check Clinical Relevance of ICD Code to the Report (Requirement 10)
  const checkClinicalRelevance = (code: IcdCode, report: ClinicalReport | null): { isRelated: boolean; reason: string } => {
    if (!report) return { isRelated: true, reason: 'No report loaded' };

    const title = (report.title || '').toLowerCase();
    const content = (report.content || '').toLowerCase();
    const fullText = title + ' ' + content;

    const codeStr = (code.code || '').toLowerCase().replace('.', '');
    if (codeStr.length >= 3 && fullText.includes(codeStr)) {
      return { isRelated: true, reason: 'ICD code mentioned directly in report' };
    }

    const descClean = (code.description || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ');
    const words = descClean.split(/\s+/).filter(w => w.length >= 4);

    const stopWords = new Set([
      'unspecified', 'specified', 'without', 'with', 'other', 'initial', 'encounter',
      'subsequent', 'sequela', 'closed', 'open', 'type', 'stage', 'site', 'chronic',
      'acute', 'primary', 'secondary', 'and', 'the', 'for', 'due', 'organism', 'part', 'side'
    ]);

    for (const w of words) {
      if (!stopWords.has(w)) {
        if (fullText.includes(w)) {
          return { isRelated: true, reason: `Matched clinical keyword '${w}' in documentation` };
        }
        // Common Medical Stem checks
        if (w.startsWith('hyperten') && (fullText.includes('hypertens') || fullText.includes('bp') || fullText.includes('blood pressure') || fullText.includes('htn'))) return { isRelated: true, reason: 'Hypertension findings match' };
        if (w.startsWith('infarct') && (fullText.includes('infarct') || fullText.includes('heart attack') || fullText.includes('mi') || fullText.includes('stemi') || fullText.includes('troponin') || fullText.includes('cardiac'))) return { isRelated: true, reason: 'Myocardial infarction findings match' };
        if (w.startsWith('coronary') && (fullText.includes('coronary') || fullText.includes('cad') || fullText.includes('angina') || fullText.includes('chest pain'))) return { isRelated: true, reason: 'Coronary artery disease findings match' };
        if (w.startsWith('fractur') && (fullText.includes('fractur') || fullText.includes('broken') || fullText.includes('bone'))) return { isRelated: true, reason: 'Fracture documentation match' };
        if (w.startsWith('pneumon') && (fullText.includes('pneumon') || fullText.includes('infiltrate') || fullText.includes('consolidation') || fullText.includes('pna') || fullText.includes('lung'))) return { isRelated: true, reason: 'Pneumonia pulmonary findings match' };
        if (w.startsWith('diabet') && (fullText.includes('diabet') || fullText.includes('glucose') || fullText.includes('a1c') || fullText.includes('dm'))) return { isRelated: true, reason: 'Diabetes findings match' };
        if (w.startsWith('asthma') && (fullText.includes('asthma') || fullText.includes('wheez') || fullText.includes('bronch'))) return { isRelated: true, reason: 'Asthma documentation match' };
        if (w.startsWith('appendic') && (fullText.includes('appendic') || fullText.includes('appendix') || fullText.includes('rlq'))) return { isRelated: true, reason: 'Appendicitis documentation match' };
        if (w.startsWith('cholecyst') && (fullText.includes('cholecyst') || fullText.includes('gallbladder') || fullText.includes('biliary'))) return { isRelated: true, reason: 'Gallbladder findings match' };
        if (w.startsWith('sepsis') && (fullText.includes('sepsis') || fullText.includes('septic') || fullText.includes('bacterem'))) return { isRelated: true, reason: 'Sepsis documentation match' };
        if (w.startsWith('fever') && (fullText.includes('fever') || fullText.includes('febrile') || fullText.includes('temp'))) return { isRelated: true, reason: 'Fever symptoms match' };
        if (w.startsWith('cough') && (fullText.includes('cough') || fullText.includes('sputum') || fullText.includes('respir'))) return { isRelated: true, reason: 'Respiratory cough symptoms match' };
        if (w.startsWith('dyspnea') && (fullText.includes('dyspnea') || fullText.includes('shortness of breath') || fullText.includes('sob'))) return { isRelated: true, reason: 'Dyspnea symptoms match' };
        if (w.startsWith('arthrit') && (fullText.includes('arthrit') || fullText.includes('joint') || fullText.includes('knee') || fullText.includes('hip'))) return { isRelated: true, reason: 'Musculoskeletal arthritis findings match' };
        if (w.startsWith('kidney') && (fullText.includes('kidney') || fullText.includes('renal') || fullText.includes('ckd') || fullText.includes('creatinine'))) return { isRelated: true, reason: 'Kidney disease findings match' };
        if (w.startsWith('renal') && (fullText.includes('renal') || fullText.includes('kidney') || fullText.includes('ckd') || fullText.includes('creatinine'))) return { isRelated: true, reason: 'Renal findings match' };
        if (w.startsWith('stroke') && (fullText.includes('stroke') || fullText.includes('cerebrovascular') || fullText.includes('cva') || fullText.includes('infarct'))) return { isRelated: true, reason: 'Stroke neurological findings match' };
        if (w.startsWith('ulcer') && (fullText.includes('ulcer') || fullText.includes('gastric') || fullText.includes('peptic'))) return { isRelated: true, reason: 'Ulcer digestive findings match' };
      }
    }

    return {
      isRelated: false,
      reason: `No documentation of this condition or anatomical site in report title or findings.`
    };
  };

  // Add Code Assignment
  const handleAssignCode = async (icd: IcdCode) => {
    if (!codingRecord || !user || !selectedReport) return;

    // Relevance Check (Requirement 10)
    const relevance = checkClinicalRelevance(icd, selectedReport);
    if (!relevance.isRelated) {
      setAlert({
        type: 'error',
        text: `Cannot assign ICD code ${icd.code} (${icd.description}): This code is not clinically related to or supported by this report ("${selectedReport.title}").`,
      });
      return;
    }

    if (!evidenceExcerpt.trim()) {
      setAlert({
        type: 'error',
        text: 'Clinical evidence documentation excerpt is mandatory to support this diagnosis.',
      });
      return;
    }

    try {
      // Save code in database cache if from internet search
      if (searchSource === 'internet') {
        try {
          await api.saveIcdCode(icd);
        } catch (_) {}
      }

      await api.addOrUpdateCodeAssignment(codingRecord.id, user.id, {
        code: icd.code,
        codeType,
        description: icd.description,
        clinicalEvidenceExcerpt: evidenceExcerpt.trim(),
        sequenceOrder: codeType === 'PRINCIPAL' ? 1 : assignments.length + 1,
      });

      const updatedAsg = await api.getCodeAssignments(codingRecord.id);
      setAssignments(updatedAsg);
      setActiveCodeForAssignment(null);
      setEvidenceExcerpt('');
      setAlert({ type: 'success', text: `ICD Code ${icd.code} successfully assigned to report.` });

      const val = await api.validateCoding(selectedReport.id);
      setValidationResult(val);
      notifySync('CODING_CHANGED');
    } catch (e: any) {
      setAlert({ type: 'error', text: e.message || 'Failed to assign code' });
    }
  };

  // Remove code assignment
  const handleRemoveCode = async (assignmentId: number) => {
    if (!codingRecord || !user || !selectedReport) return;
    try {
      await api.removeCodeAssignment(assignmentId, user.id);
      const updatedAsg = await api.getCodeAssignments(codingRecord.id);
      setAssignments(updatedAsg);
      setAlert({ type: 'success', text: 'Diagnosis code removed.' });

      const val = await api.validateCoding(selectedReport.id);
      setValidationResult(val);
      notifySync('CODING_CHANGED');
    } catch (e: any) {
      setAlert({ type: 'error', text: e.message });
    }
  };

  // Handle Text Selection in Clinical Report (Requirement 11)
  const handleTextSelection = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      setShowQueryButtonTooltip(null);
      return;
    }

    const text = selection.toString().trim();
    if (text.length > 5) {
      setSelectedSentence(text);
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      setShowQueryButtonTooltip({
        x: rect.left + rect.width / 2,
        y: rect.top - 10,
      });
    } else {
      setShowQueryButtonTooltip(null);
    }
  };

  // Action: Launch Query from Selected Sentence
  const handleLaunchQueryFromSentence = () => {
    if (!selectedSentence) return;
    setQueryDocReference(selectedSentence);
    setQueryQuestion(`Please clarify documentation regarding: "${selectedSentence}"`);
    setQueryReason('Sentence in report requires diagnostic or procedural clarification.');
    setShowQueryButtonTooltip(null);
    setActiveTaskTab('queries');
  };

  // Use Selected Sentence as Clinical Evidence Excerpt for ICD Assignment
  const handleUseSentenceAsEvidence = () => {
    if (!selectedSentence) return;
    setEvidenceExcerpt(selectedSentence);
    setShowQueryButtonTooltip(null);
    setActiveTaskTab('icd');
    setAlert({ type: 'success', text: 'Selected clinical excerpt loaded into ICD assignment box.' });
  };

  // Send Clarification Query to Doctor
  const handleSendQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport || !user) return;
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    if (!queryQuestion.trim()) {
      setAlert({ type: 'error', text: 'Question text is required.' });
      isSubmittingRef.current = false;
      return;
    }

    setSendingQuery(true);
    try {
      await api.createQuery(user.id, {
        reportId: selectedReport.id,
        doctorId: selectedReport.doctorId,
        category: queryCategory,
        question: queryQuestion.trim(),
        reason: queryReason.trim() || 'Missing specificity in documentation.',
        documentationReference: queryDocReference.trim() || undefined,
        status: 'AWAITING_DOCTOR_RESPONSE',
      });

      setAlert({ type: 'success', text: `Clarification query sent to Dr. (${selectedReport.doctorId}).` });
      setQueryQuestion('');
      setQueryReason('');
      setQueryDocReference('');

      // Refresh queries
      const qs = await api.getAllQueries(undefined, undefined, selectedReport.id);
      setReportQueries(qs);

      // Re-validate
      const val = await api.validateCoding(selectedReport.id);
      setValidationResult(val);
      notifySync('QUERIES_CHANGED');
    } catch (err: any) {
      setAlert({ type: 'error', text: err.message || 'Failed to send query' });
    } finally {
      setSendingQuery(false);
      isSubmittingRef.current = false;
    }
  };

  // Resolve Doctor's Query Response
  const handleResolveQuery = async (queryId: string) => {
    if (!user || !selectedReport) return;
    const note = resolutionNotes[queryId] || 'Clarification accepted and resolved by coder.';
    try {
      await api.resolveQuery(queryId, user.id, note);
      setAlert({ type: 'success', text: 'Query resolved.' });

      const qs = await api.getAllQueries(undefined, undefined, selectedReport.id);
      setReportQueries(qs);

      const val = await api.validateCoding(selectedReport.id);
      setValidationResult(val);
      notifySync('QUERIES_CHANGED');
    } catch (e: any) {
      setAlert({ type: 'error', text: e.message });
    }
  };

  // Final Submit Coded Report (Requirement 13)
  const handleSubmitCodedReport = async () => {
    if (!selectedReport || !user) return;
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    setSubmittingCoding(true);
    setAlert(null);

    try {
      await api.submitCoding(selectedReport.id, user.id, summaryNotes.trim() || 'Coding finalized and submitted');

      setAlert({
        type: 'success',
        text: `Report ${selectedReport.reportNumber || selectedReport.id} successfully submitted! The status has updated to SUBMITTED and the report has moved to the bottom of your inbox.`,
      });

      // Reload queue: this automatically pushes submitted reports to the bottom
      await loadQueue();

      // Refresh report status in view
      const updatedReport = await api.getReportById(selectedReport.id);
      setSelectedReport(updatedReport);
      notifySync('CODING_CHANGED');
      notifySync('REPORTS_CHANGED');
      setActiveTaskTab('inbox');
    } catch (e: any) {
      setAlert({ type: 'error', text: e.message || 'Submission failed. Please check validation requirements.' });
    } finally {
      setSubmittingCoding(false);
      isSubmittingRef.current = false;
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 text-slate-800 flex flex-col">
      {/* Top Coder Task Tabs Navigation (Requirement 5: Separate tab for each task) */}
      <div className="bg-white border-b border-blue-100 shadow-sm sticky top-16 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between py-2.5">
            {/* Task Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto">
              <button
                onClick={() => setActiveTaskTab('inbox')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  activeTaskTab === 'inbox'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : 'bg-blue-50/70 text-blue-800 hover:bg-blue-100 border border-blue-200'
                }`}
              >
                <Inbox className="w-4 h-4" />
                <span>Inbox ({queue.length})</span>
              </button>

              <button
                onClick={() => {
                  if (!selectedReport && queue.length > 0) handleSelectReport(queue[0]);
                  setActiveTaskTab('icd');
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  activeTaskTab === 'icd'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : 'bg-blue-50/70 text-blue-800 hover:bg-blue-100 border border-blue-200'
                }`}
              >
                <FileCode2 className="w-4 h-4" />
                <span>ICD Assignment {assignments.length > 0 && `(${assignments.length})`}</span>
              </button>

              <button
                onClick={() => {
                  if (!selectedReport && queue.length > 0) handleSelectReport(queue[0]);
                  setActiveTaskTab('queries');
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  activeTaskTab === 'queries'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : 'bg-blue-50/70 text-blue-800 hover:bg-blue-100 border border-blue-200'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                <span>Doctor Queries {reportQueries.length > 0 && `(${reportQueries.length})`}</span>
              </button>

              <button
                onClick={() => {
                  if (!selectedReport && queue.length > 0) handleSelectReport(queue[0]);
                  setActiveTaskTab('submit');
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  activeTaskTab === 'submit'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : 'bg-blue-50/70 text-blue-800 hover:bg-blue-100 border border-blue-200'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Review & Submit</span>
              </button>
            </div>

            {/* Selected Report Indicator */}
            {selectedReport && (
              <div className="hidden lg:flex items-center gap-2 text-xs bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl font-mono">
                <span className="text-slate-500 font-sans">Active Report:</span>
                <span className="font-bold text-blue-700">{selectedReport.reportNumber || selectedReport.id}</span>
                <span className="text-slate-400">&bull;</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  selectedReport.status === 'SUBMITTED'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-blue-100 text-blue-800'
                }`}>
                  {selectedReport.status}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Sentence Action Tooltip (Requirement 11) */}
      {showQueryButtonTooltip && selectedSentence && (
        <div
          style={{
            position: 'fixed',
            left: `${showQueryButtonTooltip.x}px`,
            top: `${showQueryButtonTooltip.y}px`,
            transform: 'translate(-50%, -100%)',
            zIndex: 9999,
          }}
          className="bg-slate-900 text-white rounded-xl shadow-2xl p-2 flex items-center gap-2 animate-in fade-in zoom-in-95 duration-150 border border-slate-700"
        >
          <button
            onClick={handleLaunchQueryFromSentence}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg shadow transition"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Ask Doctor</span>
          </button>
          <button
            onClick={handleUseSentenceAsEvidence}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs font-medium rounded-lg transition"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Use Excerpt</span>
          </button>
        </div>
      )}

      {/* Global Alert Notification */}
      {alert && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full pt-4">
          <div
            className={`p-3.5 rounded-xl text-xs font-medium flex items-center justify-between border ${
              alert.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {alert.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              )}
              <span>{alert.text}</span>
            </div>
            <button
              onClick={() => setAlert(null)}
              className="text-slate-400 hover:text-slate-700 text-sm font-bold px-2"
            >
              &times;
            </button>
          </div>
        </div>
      )}

      {/* Main Workspace Body */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full flex-1">
        {/* ========================================================================= */}
        {/* TAB 1: REPORTS INBOX & DOCUMENTATION READER                                */}
        {/* ========================================================================= */}
        {activeTaskTab === 'inbox' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Reports List (Sorted: Pending at top, SUBMITTED at bottom) */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="bg-white border border-blue-100 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Reports Inbox</h2>
                  </div>
                  <button
                    onClick={() => loadQueue()}
                    disabled={loading}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition border border-blue-200"
                    title="Refresh inbox"
                  >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {queue.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 border-2 border-dashed border-slate-200 rounded-xl p-6">
                    <Inbox className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                    <p className="text-xs font-semibold">No reports in coding queue.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
                    {queue.map((rep) => {
                      const isSelected = selectedReport?.id === rep.id;
                      const isSubmitted =
                        rep.status === 'SUBMITTED' ||
                        rep.status === 'CODING_COMPLETED' ||
                        rep.status === 'SENT_TO_NEXT_STAGE';

                      return (
                        <div
                          key={rep.id}
                          onClick={() => handleSelectReport(rep)}
                          className={`p-4 rounded-xl border text-left cursor-pointer transition flex flex-col justify-between ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20 shadow-sm'
                              : isSubmitted
                              ? 'border-slate-200 bg-slate-50/80 hover:bg-slate-100 opacity-80'
                              : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/30'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="text-xs font-bold font-mono text-blue-700">
                                {rep.reportNumber || rep.id}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                                  isSubmitted
                                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                    : rep.status === 'IN_PROGRESS'
                                    ? 'bg-blue-100 text-blue-800 border-blue-300'
                                    : 'bg-amber-100 text-amber-800 border-amber-300'
                                }`}
                              >
                                {rep.status}
                              </span>
                            </div>
                            <h3 className="text-sm font-semibold text-slate-900 line-clamp-1 mb-1">
                              {rep.title}
                            </h3>
                            <div className="text-[11px] text-slate-500 flex items-center gap-3">
                              <span>Dr: {rep.doctorId}</span>
                              <span>&bull;</span>
                              <span>{new Date(rep.createdAt).toLocaleDateString()}</span>
                            </div>
                          </div>

                          {isSubmitted && (
                            <div className="mt-2 pt-2 border-t border-slate-200/80 text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Submitted</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Full Report Reader with Text Highlight Feature */}
            <div className="lg:col-span-7">
              {selectedReport ? (
                <div className="bg-white border border-blue-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
                  <div>
                    {/* Header Details */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-blue-100">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md">
                            {selectedReport.reportNumber || selectedReport.id}
                          </span>
                          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            {selectedReport.reportType?.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <h2 className="text-lg font-bold text-slate-900 mt-1">{selectedReport.title}</h2>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setActiveTaskTab('icd')}
                          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-lg border border-blue-200 transition"
                        >
                          <span>Assign ICD Codes</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Metadata strip */}
                    <div className="grid grid-cols-3 gap-3 bg-blue-50/50 p-3 rounded-xl mb-4 text-xs text-slate-700 border border-blue-100">
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-semibold">Attending Doctor</span>
                        <span className="font-bold text-slate-900">{selectedReport.doctorId}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-semibold">Patient ID</span>
                        <span className="font-bold text-slate-900">{selectedReport.patientId}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-semibold">Encounter ID</span>
                        <span className="font-bold text-slate-900">{selectedReport.encounterId}</span>
                      </div>
                    </div>

                    {/* Clinical Text Reader */}
                    <div
                      ref={reportContentRef}
                      onMouseUp={handleTextSelection}
                      className="text-xs sm:text-sm text-slate-800 leading-relaxed font-mono bg-slate-50 p-5 rounded-xl border border-slate-200 select-text whitespace-pre-wrap max-h-[460px] overflow-y-auto"
                    >
                      {selectedReport.content || 'No text documentation provided.'}
                    </div>

                    {/* Attachment if present */}
                    {selectedReport.attachmentFileName && (
                      <div className="mt-4 p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <FileCode2 className="w-4 h-4 text-blue-600" />
                          <span className="font-semibold text-slate-800">Attached File: {selectedReport.attachmentFileName}</span>
                        </div>
                        <span className="text-slate-400 text-[11px]">Primary Documentation</span>
                      </div>
                    )}
                  </div>

                  {/* Bottom Navigation */}
                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-end">
                    <button
                      onClick={() => setActiveTaskTab('icd')}
                      className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md transition"
                    >
                      <span>Next: ICD Assignment</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-blue-100 rounded-2xl p-12 text-center text-slate-400">
                  <FileCode2 className="w-12 h-12 mx-auto text-blue-300 mb-3" />
                  <h3 className="text-sm font-bold text-slate-700">No Report Selected</h3>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: ICD CODE SEARCH & ASSIGNMENT                                        */}
        {/* ========================================================================= */}
        {activeTaskTab === 'icd' && (
          <div className="space-y-6">
            {/* Active Report Header Reminder */}
            {selectedReport && (
              <div className="bg-white border border-blue-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-bold px-2.5 py-1 bg-blue-600 text-white rounded-lg">
                    {selectedReport.reportNumber || selectedReport.id}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{selectedReport.title}</h3>
                    <span className="text-xs text-slate-500">Doctor: {selectedReport.doctorId}</span>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTaskTab('inbox')}
                  className="text-xs text-blue-600 hover:text-blue-800 font-semibold underline"
                >
                  View Full Report Text
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: ICD Search (Internet & Local) */}
              <div className="lg:col-span-7 bg-white border border-blue-100 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">ICD-10 Diagnostic Catalogue Search</h2>
                  </div>

                  {/* Search Source Toggle (Requirement 12) */}
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setSearchSource('internet')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        searchSource === 'internet'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>Live Internet</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchSource('local')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        searchSource === 'local'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Database className="w-3.5 h-3.5" />
                      <span>Local DB</span>
                    </button>
                  </div>
                </div>

                {/* Search Box */}
                <div className="flex items-center gap-2 mb-5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSearchIcd()}
                      placeholder={
                        searchSource === 'internet'
                          ? 'Search ICD-10 codes (e.g. myocardial infarction, pneumonia, S72)...'
                          : 'Search local ICD database...'
                      }
                      className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-4 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition"
                    />
                  </div>
                  <button
                    onClick={handleSearchIcd}
                    disabled={isSearching}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition shadow-md shadow-blue-500/20 disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {isSearching ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    <span>Search</span>
                  </button>
                </div>

                {/* Results List */}
                <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                  {searchResults.length === 0 ? (
                    <div className="text-center py-10 text-slate-400 border-2 border-dashed border-slate-200 rounded-xl p-4">
                      <p className="text-xs">No search results.</p>
                    </div>
                  ) : (
                    searchResults.map((code) => {
                      const isSelected = activeCodeForAssignment?.code === code.code;
                      const relevance = checkClinicalRelevance(code, selectedReport);

                      return (
                        <div
                          key={code.code}
                          onClick={() => {
                            setActiveCodeForAssignment(code);
                            // Pre-fill evidence excerpt if not already set
                            if (!evidenceExcerpt && selectedSentence) {
                              setEvidenceExcerpt(selectedSentence);
                            }
                          }}
                          className={`p-3.5 rounded-xl border text-left cursor-pointer transition flex items-center justify-between ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-500'
                              : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex-1 mr-3">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-600 text-white">
                                {code.code}
                              </span>
                              <span className="text-[10px] text-slate-500 font-medium">
                                {code.version || 'ICD-10-CM'}
                              </span>
                              {relevance.isRelated ? (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.2 rounded-full">
                                  ✓ Supported by Findings
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.2 rounded-full flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3 text-rose-600" />
                                  Unrelated Code
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-medium text-slate-800">{code.description}</div>
                          </div>

                          <button
                            type="button"
                            className={`text-xs font-bold px-3 py-1.5 rounded-lg transition ${
                              isSelected
                                ? 'bg-blue-600 text-white'
                                : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                            }`}
                          >
                            {isSelected ? 'Selected' : 'Select'}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right Column: Code Assignment Configuration & Relevance Check */}
              <div className="lg:col-span-5 flex flex-col gap-5">
                {/* Code Assignment Panel */}
                <div className="bg-white border border-blue-100 rounded-2xl p-6 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 mb-3">Assign Selected Diagnosis Code</h3>

                  {activeCodeForAssignment ? (
                    <div className="space-y-4">
                      {/* Code Card */}
                      <div className="p-3.5 bg-blue-50/60 border border-blue-200 rounded-xl">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-mono font-bold text-blue-700">
                            {activeCodeForAssignment.code}
                          </span>
                          <span className="text-xs text-slate-500">&bull;</span>
                          <span className="text-xs font-semibold text-slate-700">
                            {activeCodeForAssignment.description}
                          </span>
                        </div>

                        {/* Relevance Engine Notice (Requirement 10) */}
                        {(() => {
                          const rel = checkClinicalRelevance(activeCodeForAssignment, selectedReport);
                          return rel.isRelated ? (
                            <div className="mt-2 text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 p-2 rounded-lg flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                              <span>Clinical Match Verified: {rel.reason}</span>
                            </div>
                          ) : (
                            <div className="mt-2 text-[11px] text-rose-800 bg-rose-50 border border-rose-200 p-2.5 rounded-lg flex items-start gap-2">
                              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                              <div>
                                <strong className="block font-bold">Assignment Prohibited: Unrelated Code</strong>
                                <span>{rel.reason}</span>
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Diagnosis Type Selection */}
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Sequencing / Diagnosis Type
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setCodeType('PRINCIPAL')}
                            className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                              codeType === 'PRINCIPAL'
                                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            Principal Diagnosis
                          </button>
                          <button
                            type="button"
                            onClick={() => setCodeType('SECONDARY')}
                            className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                              codeType === 'SECONDARY'
                                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            Secondary Diagnosis
                          </button>
                        </div>
                      </div>

                      {/* Clinical Evidence Excerpt */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-semibold text-slate-700">
                            Clinical Evidence Excerpt <span className="text-rose-500">*</span>
                          </label>
                          {selectedSentence && (
                            <button
                              type="button"
                              onClick={() => setEvidenceExcerpt(selectedSentence)}
                              className="text-[10px] text-blue-600 hover:text-blue-800 font-bold underline"
                            >
                              Paste highlighted sentence
                            </button>
                          )}
                        </div>
                        <textarea
                          rows={3}
                          value={evidenceExcerpt}
                          onChange={(e) => setEvidenceExcerpt(e.target.value)}
                          placeholder="Paste or highlight exact clinical statement from report that justifies this code..."
                          className="w-full text-xs bg-white border border-slate-300 rounded-xl p-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                        />
                      </div>

                      {/* Assign Button (Disabled if unrelated) */}
                      {(() => {
                        const rel = checkClinicalRelevance(activeCodeForAssignment, selectedReport);
                        return (
                          <button
                            type="button"
                            onClick={() => handleAssignCode(activeCodeForAssignment)}
                            disabled={!rel.isRelated || !evidenceExcerpt.trim()}
                            className="w-full py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold rounded-xl transition shadow-md shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Assign Code to Report</span>
                          </button>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-400 border-2 border-dashed border-slate-200 rounded-xl p-4 text-xs">
                      Select a code from the search results to configure assignment.
                    </div>
                  )}
                </div>

                {/* Assigned Codes Summary List */}
                <div className="bg-white border border-blue-100 rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-slate-900">
                      Currently Assigned Codes ({assignments.length})
                    </h3>
                  </div>

                  {assignments.length === 0 ? (
                    <div className="text-center py-6 text-slate-400 text-xs">
                      No codes assigned yet. Search and assign at least one principal diagnosis.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {assignments.map((asg) => (
                        <div
                          key={asg.id || asg.code}
                          className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-start justify-between gap-3 text-xs"
                        >
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-mono font-bold px-2 py-0.5 rounded bg-blue-600 text-white">
                                {asg.code}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                  asg.codeType === 'PRINCIPAL'
                                    ? 'bg-blue-100 text-blue-800 border-blue-200'
                                    : 'bg-slate-200 text-slate-700 border-slate-300'
                                }`}
                              >
                                {asg.codeType}
                              </span>
                            </div>
                            <div className="font-medium text-slate-800">{asg.description}</div>
                            {asg.clinicalEvidenceExcerpt && (
                              <div className="text-[11px] text-slate-500 mt-1 italic font-mono">
                                &ldquo;{asg.clinicalEvidenceExcerpt}&rdquo;
                              </div>
                            )}
                          </div>

                          <button
                            onClick={() => asg.id && handleRemoveCode(asg.id)}
                            className="text-slate-400 hover:text-rose-600 p-1"
                            title="Remove assignment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: DOCTOR CLARIFICATION QUERIES                                        */}
        {/* ========================================================================= */}
        {activeTaskTab === 'queries' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Query Creation Form */}
            <div className="lg:col-span-6 bg-white border border-blue-100 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Doctor Clarification Query</h2>
                </div>
              </div>

              <form onSubmit={handleSendQuery} className="space-y-4">
                {/* Highlighted Sentence / Documentation Reference */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Documentation Excerpt / Selected Sentence
                  </label>
                  <input
                    type="text"
                    value={queryDocReference}
                    onChange={(e) => setQueryDocReference(e.target.value)}
                    placeholder="Selected sentence from report (or highlighted text)..."
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                  {selectedSentence && queryDocReference !== selectedSentence && (
                    <button
                      type="button"
                      onClick={() => setQueryDocReference(selectedSentence)}
                      className="text-[10px] text-blue-600 hover:text-blue-800 font-bold underline mt-1"
                    >
                      Use latest highlighted text: &ldquo;{selectedSentence.slice(0, 40)}...&rdquo;
                    </button>
                  )}
                </div>

                {/* Query Category */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Inquiry Category
                  </label>
                  <select
                    value={queryCategory}
                    onChange={(e) => setQueryCategory(e.target.value as QueryCategory)}
                    className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    <option value="MISSING_SPECIFICITY">Missing Specificity / Diagnostic Detail</option>
                    <option value="CONFLICTING_DOCUMENTATION">Conflicting Clinical Documentation</option>
                    <option value="INSUFFICIENT_PROCEDURAL_DETAIL">Insufficient Procedural Detail</option>
                    <option value="CAUSE_AND_EFFECT_LINKAGE">Cause-and-Effect Linkage</option>
                    <option value="INCOMPLETE_DOCUMENTATION">Incomplete Documentation</option>
                    <option value="OTHER">Other Query</option>
                  </select>
                </div>

                {/* Non-Leading Question */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Clarification Question <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={queryQuestion}
                    onChange={(e) => setQueryQuestion(e.target.value)}
                    placeholder="Please specify clinical details regarding this diagnosis without leading the provider..."
                    className="w-full text-xs bg-white border border-slate-300 rounded-xl p-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>

                {/* Compliance Reason */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Clinical Reasoning / Coding Justification
                  </label>
                  <input
                    type="text"
                    value={queryReason}
                    onChange={(e) => setQueryReason(e.target.value)}
                    placeholder="e.g. Specificity required to assign precise ICD-10 subcategory"
                    className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={sendingQuery || !selectedReport}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold rounded-xl transition shadow-md shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>{sendingQuery ? 'Transmitting Query...' : 'Send Query to Doctor'}</span>
                </button>
              </form>
            </div>

            {/* Right Column: Query Tracking & Doctor Responses */}
            <div className="lg:col-span-6 bg-white border border-blue-100 rounded-2xl p-6 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 mb-4">
                Clarification Queries for This Report ({reportQueries.length})
              </h2>

              {reportQueries.length === 0 ? (
                <div className="text-center py-12 text-slate-400 border-2 border-dashed border-slate-200 rounded-xl p-6 text-xs">
                  <MessageSquare className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  No queries sent for this report yet.
                </div>
              ) : (
                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                  {reportQueries.map((q) => (
                    <div
                      key={q.id}
                      className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-blue-700">{q.id}</span>
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                            q.status === 'RESOLVED'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : q.status === 'RESPONSE_RECEIVED'
                              ? 'bg-purple-100 text-purple-800 border-purple-300'
                              : 'bg-amber-100 text-amber-800 border-amber-300'
                          }`}
                        >
                          {q.status}
                        </span>
                      </div>

                      {q.documentationReference && (
                        <div className="text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-200 italic">
                          Ref: &ldquo;{q.documentationReference}&rdquo;
                        </div>
                      )}

                      <div className="text-slate-800 font-semibold">{q.question}</div>

                      {/* Doctor Response Section */}
                      {q.doctorResponse ? (
                        <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1">
                          <span className="text-[10px] font-bold text-emerald-800 uppercase block">
                            Doctor Response (Received)
                          </span>
                          <div className="text-xs text-emerald-950 font-medium">
                            {q.doctorResponse}
                          </div>
                          {q.supplementaryNote && (
                            <div className="text-[11px] text-emerald-700 italic">
                              Addendum: {q.supplementaryNote}
                            </div>
                          )}

                          {q.status !== 'RESOLVED' && (
                            <div className="pt-2">
                              <button
                                onClick={() => handleResolveQuery(q.id)}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg transition shadow-sm"
                              >
                                Accept & Mark Query Resolved
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-[11px] text-amber-700 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Awaiting Attending Doctor response...</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: REVIEW & SUBMIT                                                     */}
        {/* ========================================================================= */}
        {activeTaskTab === 'submit' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-white border border-blue-100 rounded-2xl p-7 shadow-sm">
              <div className="flex items-center justify-between pb-4 mb-6 border-b border-blue-100">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Review & Submit</h2>
                </div>
                {selectedReport && (
                  <span className="text-xs font-mono font-bold px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg">
                    {selectedReport.reportNumber || selectedReport.id}
                  </span>
                )}
              </div>

              {/* Case Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="p-3.5 bg-blue-50/60 border border-blue-100 rounded-xl text-xs">
                  <span className="text-slate-400 block font-semibold text-[10px] uppercase">Clinical Report</span>
                  <span className="font-bold text-slate-900 line-clamp-1">{selectedReport?.title}</span>
                </div>
                <div className="p-3.5 bg-blue-50/60 border border-blue-100 rounded-xl text-xs">
                  <span className="text-slate-400 block font-semibold text-[10px] uppercase">Attending Doctor</span>
                  <span className="font-bold text-slate-900">{selectedReport?.doctorId}</span>
                </div>
                <div className="p-3.5 bg-blue-50/60 border border-blue-100 rounded-xl text-xs">
                  <span className="text-slate-400 block font-semibold text-[10px] uppercase">Assigned Coder</span>
                  <span className="font-bold text-slate-900">{user?.name} ({user?.id})</span>
                </div>
              </div>

              {/* Assigned Codes Table */}
              <div className="mb-6">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
                  Assigned Diagnoses ({assignments.length})
                </h3>
                {assignments.length === 0 ? (
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
                    No diagnosis codes assigned. You must assign at least one Principal Diagnosis before submission.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                    <table className="w-full text-left">
                      <thead className="bg-slate-100 border-b border-slate-200 text-slate-600 font-semibold">
                        <tr>
                          <th className="py-2.5 px-3">Type</th>
                          <th className="py-2.5 px-3">ICD-10 Code</th>
                          <th className="py-2.5 px-3">Description</th>
                          <th className="py-2.5 px-3">Documentation Support</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {assignments.map((asg) => (
                          <tr key={asg.id || asg.code} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-3 font-semibold text-blue-700">{asg.codeType}</td>
                            <td className="py-2.5 px-3 font-mono font-bold">{asg.code}</td>
                            <td className="py-2.5 px-3 font-medium text-slate-800">{asg.description}</td>
                            <td className="py-2.5 px-3 text-slate-500 italic max-w-xs truncate">
                              &ldquo;{asg.clinicalEvidenceExcerpt}&rdquo;
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Compliance Engine Check */}
              <div className="mb-6">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
                  Compliance Validation Engine
                </h3>
                {validationResult?.valid ? (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3 text-xs text-emerald-800 font-semibold">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                    <span>
                      All 8 compliance validation criteria passed! Principal diagnosis designated, clinical documentation verified, queries resolved.
                    </span>
                  </div>
                ) : (
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-1.5">
                    <div className="font-bold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600" />
                      <span>Blocking Errors ({validationResult?.blockingErrors?.length || 0}):</span>
                    </div>
                    <ul className="list-disc list-inside space-y-1 pl-1">
                      {validationResult?.blockingErrors?.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Summary Notes */}
              <div className="mb-6">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Coder Final Summary Notes
                </label>
                <textarea
                  rows={3}
                  value={summaryNotes}
                  onChange={(e) => setSummaryNotes(e.target.value)}
                  placeholder="Enter optional notes regarding code assignment, clinical specificity, or handoff notes..."
                  className="w-full text-xs bg-white border border-slate-300 rounded-xl p-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              {/* Action Button: Submit Coded Report (Requirement 13) */}
              <button
                type="button"
                onClick={handleSubmitCodedReport}
                disabled={submittingCoding || isSubmittingRef.current || !validationResult?.valid}
                className="w-full py-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-bold rounded-xl transition shadow-lg shadow-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-5 h-5" />
                <span>
                  {submittingCoding
                    ? 'Submitting...'
                    : 'Submit Coded Report'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
