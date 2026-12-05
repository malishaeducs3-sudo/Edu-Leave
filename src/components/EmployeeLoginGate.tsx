import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { Employee } from '../types/leave';
import { analyzeEmployeeNameMatch } from '../utils/nameMatcher';

interface EmployeeLoginGateProps {
  employees: Employee[];
  onLogin: (identifier: string, password: string, rememberDevice: boolean) => boolean;
  onCreateAccount: (payload: {
    employeeId: string;
    displayName: string;
    email: string;
    password: string;
    rememberDevice: boolean;
  }) => { ok: boolean; error?: string };
}

export const EmployeeLoginGate: React.FC<EmployeeLoginGateProps> = ({
  employees,
  onLogin,
  onCreateAccount,
}) => {
  const [mode, setMode] = useState<'login' | 'create'>('login');

  // Sign In state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [loginError, setLoginError] = useState('');

  // Create Account state
  const [fullNameInput, setFullNameInput] = useState('');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [gmailInput, setGmailInput] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [createRememberDevice, setCreateRememberDevice] = useState(true);
  const [createError, setCreateError] = useState('');

  const nameAnalysis = useMemo(
    () => analyzeEmployeeNameMatch(fullNameInput, employees),
    [fullNameInput, employees]
  );

  // Determine the resolved employee target:
  // 1) Explicit user pick from candidates list, OR
  // 2) Automatic confident match from name analyzer
  const resolvedEmployee: Employee | null = useMemo(() => {
    if (selectedCandidateId) {
      const picked = nameAnalysis.candidates.find(
        (c) => c.employee.id === selectedCandidateId
      );
      if (picked) return picked.employee;
    }
    if (nameAnalysis.status === 'confident' && nameAnalysis.bestMatch) {
      return nameAnalysis.bestMatch.employee;
    }
    return null;
  }, [selectedCandidateId, nameAnalysis]);

  const resolvedScore = useMemo(() => {
    if (!resolvedEmployee) return 0;
    const found = nameAnalysis.candidates.find(
      (c) => c.employee.id === resolvedEmployee.id
    );
    return found?.score ?? 0;
  }, [resolvedEmployee, nameAnalysis]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setLoginError('Please enter your Email or Employee ID and Password.');
      return;
    }
    const ok = onLogin(identifier.trim(), password, rememberDevice);
    if (!ok) {
      setLoginError('Invalid Email / Employee ID or Password. Please try again.');
    } else {
      setLoginError('');
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullNameInput.trim()) {
      setCreateError('Please enter your official name (or nickname) on company record.');
      return;
    }
    if (!resolvedEmployee) {
      if (nameAnalysis.status === 'ambiguous') {
        setCreateError('Multiple employees match that name. Please select your profile above.');
      } else {
        setCreateError(
          'Could not match your name with an existing employee record. Please check spelling or type your full name.'
        );
      }
      return;
    }
    if (!gmailInput.trim() || !gmailInput.includes('@')) {
      setCreateError('Please enter a valid Email / Gmail address.');
      return;
    }
    if (createPassword.trim().length < 4) {
      setCreateError('Password must be at least 4 characters.');
      return;
    }

    const result = onCreateAccount({
      employeeId: resolvedEmployee.id,
      displayName: fullNameInput.trim(),
      email: gmailInput.trim(),
      password: createPassword,
      rememberDevice: createRememberDevice,
    });

    if (!result.ok) {
      setCreateError(result.error || 'Could not create account.');
    } else {
      setCreateError('');
    }
  };

  return (
    <div className="space-y-8">
      {/* Navy Hero Banner */}
      <section className="bg-[#061A3A] rounded-2xl px-7 sm:px-9 py-7 text-white">
        <div className="text-[11px] font-semibold tracking-[0.1em] text-[#C8A04B] uppercase mb-2">
          EMPLOYEE PORTAL · PRIVATE ACCESS
        </div>
        <h1 className="font-display font-bold text-[28px] sm:text-[32px] leading-tight text-white">
          {mode === 'login' ? 'Sign in to Your Account' : 'Create Your Employee Account'}
        </h1>
        <p className="text-[14px] text-[#A8B7CE] mt-1.5">
          {mode === 'login'
            ? 'Sign in with your Gmail / email or Employee ID to view only your own leave, attendance, and profile.'
            : 'Enter your official full name, personal Gmail, and password — our system automatically matches your staff record.'}
        </p>
      </section>

      {/* Centered Auth Card with Sign In / Create Account Switch */}
      <div className="flex justify-center pt-1 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[440px] bg-white border border-[#E8E4DA] rounded-2xl p-6 sm:p-7 shadow-xs space-y-5"
        >
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#FAF8F2] border border-[#EAE4D7]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setCreateError('');
              }}
              className={`py-2 px-3 rounded-lg text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#081C3E] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#081C3E]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('create');
                setLoginError('');
              }}
              className={`py-2 px-3 rounded-lg text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'create'
                  ? 'bg-[#081C3E] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#081C3E]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create Account</span>
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="employee-login-id"
                  className="block text-[12.5px] font-semibold text-[#1E293B] mb-1.5"
                >
                  Gmail / Email or Employee ID
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="employee-login-id"
                    type="text"
                    autoComplete="username"
                    required
                    autoFocus
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (loginError) setLoginError('');
                    }}
                    placeholder="e.g. yourname@gmail.com or EMP-009"
                    className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-[#FAF8F2] border border-[#E5E0D5] text-[#0F1E36] text-[13.5px] focus:outline-none focus:border-[#C49E48] focus:ring-1 focus:ring-[#C49E48] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="employee-login-password"
                  className="block text-[12.5px] font-semibold text-[#1E293B] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="employee-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (loginError) setLoginError('');
                    }}
                    placeholder="Enter your password"
                    className="w-full h-11 pl-10 pr-10 rounded-lg bg-[#FAF8F2] border border-[#E5E0D5] text-[#0F1E36] text-[13.5px] focus:outline-none focus:border-[#C49E48] focus:ring-1 focus:ring-[#C49E48] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F1E36] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-[12px] text-[#475569] cursor-pointer select-none pt-0.5">
                <input
                  type="checkbox"
                  checked={rememberDevice}
                  onChange={(e) => setRememberDevice(e.target.checked)}
                  className="rounded border-[#CBD5E1] text-[#081C3E] focus:ring-[#C49E48]"
                />
                <span>Keep me signed in on this device</span>
              </label>

              {loginError && (
                <p className="text-[12px] text-[#B91C1C] font-medium" role="alert">
                  {loginError}
                </p>
              )}

              <motion.button
                type="submit"
                whileHover={{ y: -1, scale: 1.01 }}
                whileTap={{ scale: 0.97 }}
                className="w-full py-2.5 px-4 rounded-lg bg-[#C49E48] hover:bg-[#B58F3A] text-[#111827] text-[13.5px] font-semibold transition-colors cursor-pointer"
              >
                Sign In to Employee Portal
              </motion.button>

              <div className="rounded-lg bg-[#FAF8F2] border border-[#EAE4D7] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#475569] flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#081C3E] shrink-0 mt-0.5" />
                <span>
                  First time using your personal Gmail? Switch to{' '}
                  <button
                    type="button"
                    onClick={() => setMode('create')}
                    className="font-semibold text-[#081C3E] underline cursor-pointer"
                  >
                    Create Account
                  </button>{' '}
                  to link your Gmail with your staff profile.
                </span>
              </div>
            </form>
          ) : (
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {/* Official Full Name with Smart Fuzzy Analysis */}
              <div>
                <label
                  htmlFor="create-official-name"
                  className="block text-[12.5px] font-semibold text-[#1E293B] mb-1.5"
                >
                  Official Full Name
                </label>
                <div className="relative">
                  <UserCheck className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="create-official-name"
                    type="text"
                    required
                    autoFocus
                    value={fullNameInput}
                    onChange={(e) => {
                      setFullNameInput(e.target.value);
                      setSelectedCandidateId(null);
                      if (createError) setCreateError('');
                    }}
                    placeholder="e.g. Azaharul Islam Soumik or Soumik"
                    className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-[#FAF8F2] border border-[#E5E0D5] text-[#0F1E36] text-[13.5px] focus:outline-none focus:border-[#C49E48] focus:ring-1 focus:ring-[#C49E48] transition-colors"
                  />
                </div>

                {/* Live Name Analysis Result */}
                {fullNameInput.trim().length >= 2 && (
                  <div className="mt-2">
                    {resolvedEmployee ? (
                      <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2.5 flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <CheckCircle2 className="w-4 h-4 text-[#0E7C5B] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-bold text-[#065F46] truncate">
                              Identified: {resolvedEmployee.name}
                            </div>
                            <div className="text-[11px] text-[#047857] tabular-nums">
                              {resolvedEmployee.id} · {resolvedEmployee.department} · {resolvedScore}% match
                            </div>
                          </div>
                        </div>
                        {resolvedEmployee.accountActivated && (
                          <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] shrink-0">
                            Already linked
                          </span>
                        )}
                      </div>
                    ) : nameAnalysis.status === 'ambiguous' ? (
                      <div className="rounded-xl bg-[#FAF8F2] border border-[#E5D5AE] p-3 space-y-2">
                        <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#9A6B16]">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>Multiple staff matched — select your name:</span>
                        </div>
                        <div className="space-y-1.5">
                          {nameAnalysis.candidates.map((cand) => (
                            <button
                              key={cand.employee.id}
                              type="button"
                              onClick={() => {
                                setSelectedCandidateId(cand.employee.id);
                                if (createError) setCreateError('');
                              }}
                              className="w-full text-left px-3 py-2 rounded-lg bg-white border border-[#E2DDD1] hover:border-[#C49635] flex items-center justify-between gap-2 cursor-pointer transition-colors"
                            >
                              <div className="min-w-0">
                                <div className="text-[12.5px] font-bold text-[#071A3C] truncate">
                                  {cand.employee.name}
                                </div>
                                <div className="text-[11px] text-[#64748B] truncate tabular-nums">
                                  {cand.employee.id} · {cand.employee.department}
                                </div>
                              </div>
                              <span className="text-[11px] font-semibold text-[#0E7C5B] tabular-nums shrink-0">
                                {cand.score}% match
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : fullNameInput.trim().length >= 3 ? (
                      <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 flex items-center gap-2 text-[11.5px] text-[#B91C1C]">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          No close employee match yet. Try typing your first or last name as recorded in HR.
                        </span>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>

              {/* Personal Gmail / Email */}
              <div>
                <label
                  htmlFor="create-gmail-email"
                  className="block text-[12.5px] font-semibold text-[#1E293B] mb-1.5"
                >
                  Gmail / Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="create-gmail-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={gmailInput}
                    onChange={(e) => {
                      setGmailInput(e.target.value);
                      if (createError) setCreateError('');
                    }}
                    placeholder="e.g. xyz52@gmail.com"
                    className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-[#FAF8F2] border border-[#E5E0D5] text-[#0F1E36] text-[13.5px] focus:outline-none focus:border-[#C49E48] focus:ring-1 focus:ring-[#C49E48] transition-colors"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="create-emp-password"
                  className="block text-[12.5px] font-semibold text-[#1E293B] mb-1.5"
                >
                  Set Your Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="create-emp-password"
                    type={showCreatePassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={createPassword}
                    onChange={(e) => {
                      setCreatePassword(e.target.value);
                      if (createError) setCreateError('');
                    }}
                    placeholder="Minimum 4 characters"
                    className="w-full h-11 pl-10 pr-10 rounded-lg bg-[#FAF8F2] border border-[#E5E0D5] text-[#0F1E36] text-[13.5px] focus:outline-none focus:border-[#C49E48] focus:ring-1 focus:ring-[#C49E48] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCreatePassword((v) => !v)}
                    aria-label={showCreatePassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F1E36] cursor-pointer"
                  >
                    {showCreatePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-[12px] text-[#475569] cursor-pointer select-none pt-0.5">
                <input
                  type="checkbox"
                  checked={createRememberDevice}
                  onChange={(e) => setCreateRememberDevice(e.target.checked)}
                  className="rounded border-[#CBD5E1] text-[#081C3E] focus:ring-[#C49E48]"
                />
                <span>Keep me signed in on this device</span>
              </label>

              {createError && (
                <p className="text-[12px] text-[#B91C1C] font-medium" role="alert">
                  {createError}
                </p>
              )}

              <motion.button
                type="submit"
                whileHover={{ y: -1, scale: 1.01 }}
                whileTap={{ scale: 0.97 }}
                className="w-full py-2.5 px-4 rounded-lg bg-[#C49E48] hover:bg-[#B58F3A] text-[#111827] text-[13.5px] font-semibold transition-colors cursor-pointer"
              >
                Create Account &amp; Sign In
              </motion.button>

              <div className="rounded-lg bg-[#FAF8F2] border border-[#EAE4D7] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-[#475569] flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-[#9A6B16] shrink-0 mt-0.5" />
                <span>
                  Smart name matching handles spelling variations, extra spaces, or partial names (e.g. &ldquo;Soumik&rdquo; matches &ldquo;Azaharul Islam Soumik&rdquo;).
                </span>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  );
};
