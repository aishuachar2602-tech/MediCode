import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { ClinicalReport, CodingRecord, CodeAssignment, CodingReview } from '../types';
import { ShieldCheck, CheckCircle2, RotateCcw, AlertCircle, RefreshCw } from 'lucide-react';

interface SupervisorWorkspaceProps {
  onOpenReportAudit: (reportId: string) => void;
}

export const SupervisorWorkspace: React.FC<SupervisorWorkspaceProps> = ({ onOpenReportAudit }) => {
  const { user } = useAuth();
  const [reviewQueue, setReviewQueue] = useState<ClinicalReport[]>([]);
  const [allReports, setAllReports] = useState<ClinicalReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<ClinicalReport | null>(null);
  const [codingRecord, setCodingRecord] = useState<CodingRecord | null>(null);
  const [assignments, setAssignments] = useState<CodeAssignment[]>([]);
  const [reviewsHistory, setReviewsHistory] = useState<CodingReview[]>([]);

  const [decision, setDecision] = useState<'APPROVED' | 'RETURNED_FOR_CORRECTION'>('APPROVED');
  const [reviewNotes, setReviewNotes] = useState('');
  const [correctionReasons, setCorrectionReasons] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const q = await api.getReviewQueue();
      setReviewQueue(q);
      const all = await api.getReports();
      setAllReports(all);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSelectCase = async (report: ClinicalReport) => {
    setSelectedReport(report);
    setStatusMessage(null);
    try {
      if (user) {
        const cr = await api.getOrCreateCodingRecord(report.id, user.id);
        setCodingRecord(cr);
        const asg = await api.getCodeAssignments(cr.id);
        setAssignments(asg);
      }
      const revs = await api.getReviewsForReport(report.id);
      setReviewsHistory(revs);
    } catch (e: any) {
      console.error(e);
    }
  };

  const handleSubmitDecision = async () => {
    if (!selectedReport || !user) return;
    if (decision === 'RETURNED_FOR_CORRECTION' && !correctionReasons.trim()) {
      setStatusMessage({ type: 'error', text: 'Please specify correction reasons when returning a case.' });
      return;
    }

    try {
      setLoading(true);
      await api.completeReview({
        reportId: selectedReport.id,
        supervisorId: user.id,
        decision,
        reviewNotes: reviewNotes.trim() || undefined,
        correctionReasons: correctionReasons.trim() || undefined,
      });

      setStatusMessage({
        type: 'success',
        text: `Review submitted: Case ${selectedReport.id} marked as ${decision}.`,
      });

      setSelectedReport(null);
      setReviewNotes('');
      setCorrectionReasons('');
      await loadData();
    } catch (e: any) {
      setStatusMessage({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {statusMessage && (
        <div
          className={`p-3 rounded-lg border text-xs flex items-center justify-between ${
            statusMessage.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-white">
            &times;
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Review Queue */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h1 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-400" />
                <span>Second-Level Review Queue</span>
              </h1>
              <button onClick={loadData} className="text-slate-400 hover:text-white p-1">
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {reviewQueue.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-500">
                  No cases currently awaiting quality review.
                </div>
              ) : (
                reviewQueue.map((r) => (
                  <div
                    key={r.id}
                    onClick={() => handleSelectCase(r)}
                    className={`p-3 rounded-lg border cursor-pointer transition text-xs ${
                      selectedReport?.id === r.id
                        ? 'bg-slate-800 border-indigo-500/60 shadow-sm'
                        : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono font-bold text-indigo-400">{r.id}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                        {r.status}
                      </span>
                    </div>
                    <div className="font-semibold text-white truncate">{r.title}</div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono mt-1">
                      <span>Doc: {r.doctorId}</span>
                      <span>Coder: {r.assignedCoderId}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Review Workbench */}
        <div className="lg:col-span-7">
          {selectedReport ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
              <div className="flex items-start justify-between border-b border-slate-800 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-400">{selectedReport.id}</span>
                    <span className="text-xs text-slate-400">&bull; {selectedReport.reportType}</span>
                  </div>
                  <h2 className="text-sm font-bold text-white mt-1">{selectedReport.title}</h2>
                </div>
                <button
                  onClick={() => onOpenReportAudit(selectedReport.id)}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs"
                >
                  Audit
                </button>
              </div>

              {/* Documentation Excerpt */}
              <div>
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Clinical Documentation Note
                </div>
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 max-h-48 overflow-y-auto whitespace-pre-wrap">
                  {selectedReport.content}
                </div>
              </div>

              {/* Assigned Codes */}
              <div>
                <div className="text-[11px] font-semibold text-white uppercase tracking-wider mb-2">
                  Assigned ICD Codes to Audit
                </div>
                <div className="border border-slate-800 rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-slate-800/80 text-[11px] text-slate-400 uppercase">
                      <tr>
                        <th className="py-2 px-3">Type</th>
                        <th className="py-2 px-3">Code</th>
                        <th className="py-2 px-3">Justification Excerpt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {assignments.map((a) => (
                        <tr key={a.id}>
                          <td className="py-2 px-3 font-semibold text-indigo-300">{a.codeType}</td>
                          <td className="py-2 px-3 font-mono font-bold text-teal-400">{a.code}</td>
                          <td className="py-2 px-3 text-[11px] text-slate-400 italic">
                            &ldquo;{a.clinicalEvidenceExcerpt}&rdquo;
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Decision Section */}
              <div className="p-4 bg-slate-800/60 border border-slate-700 rounded-xl space-y-3">
                <div className="text-xs font-bold text-white uppercase tracking-wider">Supervisor Decision</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDecision('APPROVED')}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      decision === 'APPROVED'
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Approve Case</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDecision('RETURNED_FOR_CORRECTION')}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      decision === 'RETURNED_FOR_CORRECTION'
                        ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Return for Correction</span>
                  </button>
                </div>

                {decision === 'RETURNED_FOR_CORRECTION' && (
                  <div>
                    <label className="block text-[11px] text-rose-300 font-semibold mb-1">
                      Required Correction Reasons
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={correctionReasons}
                      onChange={(e) => setCorrectionReasons(e.target.value)}
                      placeholder="Specify why the case is returned (e.g. Code J44.1 not supported by clinical evidence excerpt)..."
                      className="w-full text-xs bg-slate-900 border border-rose-500/50 rounded-lg p-2 text-white focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Supervisor Review Notes</label>
                  <input
                    type="text"
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="General auditor notes..."
                    className="w-full text-xs bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white focus:outline-none"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleSubmitDecision}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition"
                  >
                    Confirm Review Decision
                  </button>
                </div>
              </div>

              {/* Past Review History */}
              {reviewsHistory.length > 0 && (
                <div className="pt-2 border-t border-slate-800">
                  <div className="text-[11px] font-semibold text-slate-400 uppercase mb-2">Previous Review Log</div>
                  <div className="space-y-1.5 text-xs">
                    {reviewsHistory.map((rev) => (
                      <div key={rev.id} className="p-2.5 bg-slate-800/40 rounded border border-slate-800 text-[11px]">
                        <div className="flex items-center justify-between font-mono">
                          <span className="font-bold text-white">{rev.decision}</span>
                          <span className="text-slate-500">{new Date(rev.reviewedAt).toLocaleString()}</span>
                        </div>
                        {rev.correctionReasons && (
                          <div className="text-rose-300 mt-1">Reasons: {rev.correctionReasons}</div>
                        )}
                        {rev.reviewNotes && <div className="text-slate-400 mt-0.5">{rev.reviewNotes}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-16 text-center text-xs text-slate-500">
              Select a clinical case from the review queue to conduct quality audit.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
