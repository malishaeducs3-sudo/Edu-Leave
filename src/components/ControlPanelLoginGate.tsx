import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';

interface ControlPanelLoginGateProps {
  onLogin: (email: string, password: string, rememberDevice: boolean) => boolean;
}

export const ControlPanelLoginGate: React.FC<ControlPanelLoginGateProps> = ({
  onLogin,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please enter both Admin Email and Password.');
      return;
    }
    const ok = onLogin(email.trim(), password, rememberDevice);
    if (!ok) {
      setError('Invalid admin email or password. Access denied.');
    } else {
      setError('');
    }
  };

  return (
    <div className="space-y-8">
      {/* Navy Hero Banner */}
      <section className="bg-[#061A3A] rounded-2xl px-7 sm:px-9 py-7 text-white">
        <div className="text-[11px] font-semibold tracking-[0.1em] text-[#C8A04B] uppercase mb-2">
          ADMIN CONTROL PANEL · RESTRICTED ACCESS
        </div>
        <h1 className="font-display font-bold text-[28px] sm:text-[32px] leading-tight text-white">
          Sign in to Control Panel
        </h1>
        <p className="text-[14px] text-[#A8B7CE] mt-1.5">
          Authenticate with your administrator email and password to configure style, structure, approvals, holidays, and users.
        </p>
      </section>

      {/* Centered Email & Password Login Card */}
      <div className="flex justify-center pt-2 pb-12">
        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[400px] bg-white border border-[#E8E4DA] rounded-2xl p-6 sm:p-7 shadow-xs space-y-4"
        >
          <div>
            <label
              htmlFor="control-admin-email"
              className="block text-[12.5px] font-semibold text-[#1E293B] mb-1.5"
            >
              Admin Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="control-admin-email"
                type="email"
                autoComplete="email"
                required
                autoFocus
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="admin@malishaedu.com"
                className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-[#FAF8F2] border border-[#E5E0D5] text-[#0F1E36] text-[13.5px] focus:outline-none focus:border-[#C49E48] focus:ring-1 focus:ring-[#C49E48] transition-colors"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="control-admin-password"
              className="block text-[12.5px] font-semibold text-[#1E293B] mb-1.5"
            >
              Admin Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="control-admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter password"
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
            <span>Keep Control Panel unlocked on this device</span>
          </label>

          {error && (
            <p className="text-[12px] text-[#B91C1C] font-medium" role="alert">
              {error}
            </p>
          )}

          <motion.button
            type="submit"
            whileHover={{ y: -1, scale: 1.01 }}
            whileTap={{ scale: 0.97 }}
            className="w-full py-2.5 px-4 rounded-lg bg-[#C49E48] hover:bg-[#B58F3A] text-[#111827] text-[13.5px] font-semibold transition-colors cursor-pointer"
          >
            Sign In to Control Panel
          </motion.button>

          <div className="rounded-lg bg-[#FAF8F2] border border-[#EAE4D7] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#475569] flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#081C3E] shrink-0 mt-0.5" />
            <span>
              Protected administrator console. Only authorized administrators with registered email &amp; password may modify workspace rules, approvals, or layout.
            </span>
          </div>
        </motion.form>
      </div>
    </div>
  );
};
