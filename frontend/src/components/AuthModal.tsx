import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { ArrowLeft, Stethoscope, FileCode2, ShieldCheck, Settings, AlertCircle, CheckCircle } from 'lucide-react';

interface AuthModalProps {
  role: UserRole | 'SUBMITTER';
  onBack: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ role, onBack }) => {
  const { login, register, hasAdmin } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [subRole, setSubRole] = useState<'DOCTOR' | 'STAFF'>(role === 'SUBMITTER' ? 'DOCTOR' : 'DOCTOR');
  const [department, setDepartment] = useState('');
  const [organization, setOrganization] = useState('');
  const [phone, setPhone] = useState('');

  const getEffectiveRole = (): UserRole => {
    if (role === 'SUBMITTER') return subRole;
    return role as UserRole;
  };

  const getRoleTitle = () => {
    switch (role) {
      case 'SUBMITTER':
        return 'Doctor & Hospital Staff Portal';
      case 'CODER':
        return 'Medical Coder Portal';
      case 'SUPERVISOR':
        return 'Coding Supervisor Portal';
      case 'ADMIN':
        return 'System Administrator Portal';
    }
  };

  const getRoleIcon = () => {
    switch (role) {
      case 'SUBMITTER':
        return <Stethoscope className="w-5 h-5 text-blue-400" />;
      case 'CODER':
        return <FileCode2 className="w-5 h-5 text-teal-400" />;
      case 'SUPERVISOR':
        return <ShieldCheck className="w-5 h-5 text-indigo-400" />;
      case 'ADMIN':
        return <Settings className="w-5 h-5 text-purple-400" />;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isRegister) {
        if (!name.trim()) throw new Error('Please enter your full name.');
        const effectiveRole = getEffectiveRole();
        await register({
          email,
          password,
          name: name.trim(),
          role: effectiveRole,
          department: department.trim() || undefined,
          organization: organization.trim() || undefined,
          phone: phone.trim() || undefined,
        });
      } else {
        await login(email, password);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-6 sm:p-8">
        {/* Back navigation */}
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-white mb-6 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Switch Role</span>
        </button>

        {/* Portal Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-lg bg-slate-800 border border-slate-700">
            {getRoleIcon()}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">{getRoleTitle()}</h2>
            <span className="text-xs text-slate-400">
              {isRegister ? 'Create a new account' : 'Sign in to continue'}
            </span>
          </div>
        </div>

        {/* Notice if admin needs initial creation */}
        {role === 'ADMIN' && !hasAdmin && !isRegister && (
          <div className="mb-5 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <strong>Initial Admin Setup:</strong> No administrator exists yet in the database. Click &ldquo;Register&rdquo; tab below to set up your administrator credentials.
            </div>
          </div>
        )}

        {/* Tab switch */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-800/80 rounded-lg mb-6 border border-slate-700/60">
          <button
            type="button"
            onClick={() => { setIsRegister(false); setError(null); }}
            className={`text-xs font-semibold py-2 rounded-md transition ${
              !isRegister ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setIsRegister(true); setError(null); }}
            className={`text-xs font-semibold py-2 rounded-md transition ${
              isRegister ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="mb-5 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <>
              {role === 'SUBMITTER' && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Account Type
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSubRole('DOCTOR')}
                      className={`text-xs font-medium py-2 px-3 rounded-lg border text-left transition flex items-center justify-between ${
                        subRole === 'DOCTOR'
                          ? 'border-blue-500 bg-blue-500/10 text-blue-300'
                          : 'border-slate-700 bg-slate-800 text-slate-400'
                      }`}
                    >
                      <span>Doctor / Attending</span>
                      {subRole === 'DOCTOR' && <CheckCircle className="w-3.5 h-3.5 text-blue-400" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubRole('STAFF')}
                      className={`text-xs font-medium py-2 px-3 rounded-lg border text-left transition flex items-center justify-between ${
                        subRole === 'STAFF'
                          ? 'border-blue-500 bg-blue-500/10 text-blue-300'
                          : 'border-slate-700 bg-slate-800 text-slate-400'
                      }`}
                    >
                      <span>Hospital Staff</span>
                      {subRole === 'STAFF' && <CheckCircle className="w-3.5 h-3.5 text-blue-400" />}
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={subRole === 'DOCTOR' ? 'Dr. Sarah Mitchell, MD' : 'Alex Rivera'}
                  className="w-full text-xs bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className={role === 'CODER' ? '' : 'grid grid-cols-2 gap-3'}>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Department / Specialty
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder={role === 'CODER' ? 'e.g. Cardiology Coding' : 'e.g. Cardiology'}
                    className="w-full text-xs bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                  />
                </div>
                {role !== 'CODER' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Hospital / Organization
                    </label>
                    <input
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="Metro Health Hospital"
                      className="w-full text-xs bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                    />
                  </div>
                )}
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Work Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@hospital.org"
              className="w-full text-xs bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full text-xs bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold rounded-lg transition shadow-md disabled:opacity-50 mt-2"
          >
            {loading ? 'Processing...' : isRegister ? 'Complete Registration' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
};
