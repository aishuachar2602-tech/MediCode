import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { AuditEvent } from '../types';
import { Shield, RefreshCw } from 'lucide-react';

interface AuditTrailModalProps {
  entityId: string | null;
  onClose: () => void;
}

export const AuditTrailModal: React.FC<AuditTrailModalProps> = ({ entityId, onClose }) => {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(false);

  const loadAudit = async () => {
    setLoading(true);
    try {
      if (entityId) {
        const ev = await api.getAuditForEntity(entityId);
        setEvents(ev);
      } else {
        const ev = await api.getAllAuditEvents();
        setEvents(ev);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAudit();
  }, [entityId]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-4xl w-full max-h-[85vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-teal-500/10 text-teal-400 border border-teal-500/30">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                {entityId ? `Audit Trail for Entity: ${entityId}` : 'Complete System Audit Trail'}
              </h2>
              <span className="text-[11px] text-slate-400">
                Immutable compliance event log with responsible user and timestamp.
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={loadAudit} className="text-slate-400 hover:text-white p-1">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button onClick={onClose} className="text-slate-400 hover:text-white text-lg font-bold p-1">
              &times;
            </button>
          </div>
        </div>

        {/* Audit Events List */}
        <div className="p-5 overflow-y-auto flex-1">
          {events.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              No audit events logged for this entity yet.
            </div>
          ) : (
            <div className="space-y-3">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3.5 bg-slate-800/50 border border-slate-700/60 rounded-lg text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between font-mono">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-teal-400">{ev.id}</span>
                      <span className="text-slate-400">&bull; {ev.action}</span>
                    </div>
                    <span className="text-[11px] text-slate-500">
                      {new Date(ev.timestamp).toLocaleString()}
                    </span>
                  </div>

                  <div className="text-slate-200">{ev.details}</div>

                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-1 border-t border-slate-700/40">
                    <span>Performed by: {ev.performedBy} ({ev.userRole || 'USER'})</span>
                    <span>Target: {ev.entityType} ({ev.entityId})</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
