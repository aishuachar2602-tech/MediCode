import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { User, ClinicalReport, AuditEvent, IcdCode } from '../types';
import { Users, FileText, Shield, Database, Search } from 'lucide-react';

interface AdminWorkspaceProps {
  onOpenReportAudit: (reportId: string) => void;
}

export const AdminWorkspace: React.FC<AdminWorkspaceProps> = ({ onOpenReportAudit }) => {
  const [activeTab, setActiveTab] = useState<'users' | 'reports' | 'icd' | 'audit'>('users');
  const [users, setUsers] = useState<User[]>([]);
  const [reports, setReports] = useState<ClinicalReport[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [icdCodes, setIcdCodes] = useState<IcdCode[]>([]);
  const [icdSearch, setIcdSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const u = await api.getUsers();
      setUsers(u);
      const r = await api.getReports();
      setReports(r);
      const a = await api.getAllAuditEvents();
      setAuditEvents(a);
      const c = await api.searchIcdCodes('');
      setIcdCodes(c);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredIcd = icdCodes.filter(
    (c) =>
      c.code.toLowerCase().includes(icdSearch.toLowerCase()) ||
      c.description.toLowerCase().includes(icdSearch.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">System Administration</h1>
          <p className="text-xs text-slate-400">User directory, compliance audit records, and ICD catalogue.</p>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-slate-800/80 p-1 rounded-lg border border-slate-700/60 text-xs">
          <button
            onClick={() => setActiveTab('users')}
            className={`px-3 py-1.5 rounded-md font-medium transition ${
              activeTab === 'users' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Users ({users.length})
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`px-3 py-1.5 rounded-md font-medium transition ${
              activeTab === 'reports' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Reports ({reports.length})
          </button>
          <button
            onClick={() => setActiveTab('icd')}
            className={`px-3 py-1.5 rounded-md font-medium transition ${
              activeTab === 'icd' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            ICD Catalogue ({icdCodes.length})
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-3 py-1.5 rounded-md font-medium transition ${
              activeTab === 'audit' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            System Audit Trail
          </button>
        </div>
      </div>

      {/* TAB 1: USERS */}
      {activeTab === 'users' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-800 text-xs font-semibold text-white uppercase tracking-wider">
            Registered System Users
          </div>
          {users.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">No users registered yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-800/80 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="py-3 px-4">User ID</th>
                    <th className="py-3 px-4">Name & Email</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Organization</th>
                    <th className="py-3 px-4">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-800/30">
                      <td className="py-3 px-4 font-mono font-bold text-teal-400">{u.id}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{u.name}</div>
                        <div className="text-[11px] text-slate-400">{u.email}</div>
                      </td>
                      <td className="py-3 px-4 font-mono font-medium">{u.role}</td>
                      <td className="py-3 px-4 text-slate-400">{u.department || 'N/A'}</td>
                      <td className="py-3 px-4 text-slate-400">{u.organization || 'N/A'}</td>
                      <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: REPORTS METADATA */}
      {activeTab === 'reports' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-800 text-xs font-semibold text-white uppercase tracking-wider">
            Clinical Accounts Overview
          </div>
          {reports.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">No reports recorded.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-800/80 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Report ID</th>
                    <th className="py-3 px-4">Title</th>
                    <th className="py-3 px-4">Patient / Encounter</th>
                    <th className="py-3 px-4">Doctor</th>
                    <th className="py-3 px-4">Coder</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Audit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {reports.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-800/30">
                      <td className="py-3 px-4 font-mono font-bold text-teal-400">{r.id}</td>
                      <td className="py-3 px-4 font-semibold text-white">{r.title}</td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-400">
                        {r.patientId} / {r.encounterId}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-400">{r.doctorId}</td>
                      <td className="py-3 px-4 font-mono text-slate-400">{r.assignedCoderId || 'Unassigned'}</td>
                      <td className="py-3 px-4 font-mono text-[11px] text-teal-300">{r.status}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => onOpenReportAudit(r.id)}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs"
                        >
                          Audit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ICD CATALOGUE */}
      {activeTab === 'icd' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm space-y-4 p-4">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold text-white uppercase tracking-wider">
              Standard ICD-10 Reference Catalogue
            </div>
            <div className="relative w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={icdSearch}
                onChange={(e) => setIcdSearch(e.target.value)}
                placeholder="Filter catalog..."
                className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-white"
              />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-800 rounded-lg">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-800/80 text-[11px] uppercase text-slate-400">
                <tr>
                  <th className="py-2.5 px-3">ICD Code</th>
                  <th className="py-2.5 px-3">Description</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Version</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredIcd.map((c) => (
                  <tr key={c.code} className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-3 font-mono font-bold text-teal-400">{c.code}</td>
                    <td className="py-2.5 px-3">{c.description}</td>
                    <td className="py-2.5 px-3 text-slate-400">{c.category}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-500">{c.version}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: SYSTEM AUDIT TRAIL */}
      {activeTab === 'audit' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-800 text-xs font-semibold text-white uppercase tracking-wider">
            Master Compliance Audit Log
          </div>
          <div className="overflow-x-auto max-h-[600px]">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-800/80 text-[11px] uppercase text-slate-400 sticky top-0">
                <tr>
                  <th className="py-2.5 px-3">Audit ID</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Entity</th>
                  <th className="py-2.5 px-3">User ID</th>
                  <th className="py-2.5 px-3">Details</th>
                  <th className="py-2.5 px-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {auditEvents.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-3 font-mono font-bold text-teal-400">{a.id}</td>
                    <td className="py-2.5 px-3 font-semibold text-white">{a.action}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-400">{a.entityId}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-300">{a.performedBy}</td>
                    <td className="py-2.5 px-3 text-slate-300">{a.details}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {new Date(a.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
