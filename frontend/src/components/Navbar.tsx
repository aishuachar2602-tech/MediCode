import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, User as UserIcon, FileCode2, Stethoscope } from 'lucide-react';

interface NavbarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  onOpenAudit: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, onTabChange }) => {
  const { user, logout } = useAuth();

  if (!user) return null;

  const isCoder = user.role === 'CODER';

  return (
    <header className="bg-white border-b border-blue-100 shadow-sm sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
        {/* Brand */}
        <div className="flex items-center gap-6">
          <div
            className="flex items-center gap-2.5 cursor-pointer"
            onClick={() => onTabChange('default')}
          >
            <div className="h-9 w-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-base shadow-md shadow-blue-500/20">
              M
            </div>
            <div>
              <span className="text-base font-bold text-slate-900 tracking-tight">MediCode</span>
              <span className="text-[10px] text-blue-600 block font-semibold leading-none">
                {isCoder ? 'Coder Workspace' : 'Submitter Portal'}
              </span>
            </div>
          </div>

          {/* Navigation links based on role */}
          <nav className="hidden md:flex items-center gap-1.5 text-xs font-semibold">
            {!isCoder ? (
              <>
                <button
                  onClick={() => onTabChange('reports')}
                  className={`px-3.5 py-2 rounded-lg transition ${
                    currentTab === 'reports' || currentTab === 'default'
                      ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200'
                      : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50'
                  }`}
                >
                  Reports Inbox
                </button>
                <button
                  onClick={() => onTabChange('new-report')}
                  className={`px-3.5 py-2 rounded-lg transition ${
                    currentTab === 'new-report'
                      ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200'
                      : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50'
                  }`}
                >
                  Create / Upload Report
                </button>
                <button
                  onClick={() => onTabChange('queries')}
                  className={`px-3.5 py-2 rounded-lg transition ${
                    currentTab === 'queries'
                      ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200'
                      : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50'
                  }`}
                >
                  Doctor Clarification Queries
                </button>
              </>
            ) : null}
          </nav>
        </div>

        {/* Right User info & Logout */}
        <div className="flex items-center gap-3.5">
          <div className="flex items-center gap-2.5 bg-blue-50/70 border border-blue-200/80 rounded-xl px-3.5 py-1.5">
            <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              {isCoder ? <FileCode2 className="w-4 h-4" /> : <Stethoscope className="w-4 h-4" />}
            </div>
            <div className="text-left leading-tight">
              <div className="text-xs font-bold text-slate-900">{user.name}</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200">
                  {user.role}
                </span>
                <span className="text-[10px] font-mono font-medium text-blue-700">ID: {user.id}</span>
              </div>
            </div>
          </div>

          <button
            onClick={logout}
            title="Sign out of session"
            className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition border border-transparent hover:border-rose-200"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
