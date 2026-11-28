import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';

interface PinGateProps {
  title: string;
  onUnlock: (pin: string, rememberDevice: boolean) => boolean;
}

export const PinGate: React.FC<PinGateProps> = ({ title, onUnlock }) => {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onUnlock(pin.trim(), rememberDevice);
    if (!ok) {
      setError('Incorrect password. Please check with HR if you need access.');
    } else {
      setError('');
    }
  };

  return (
    <div className="space-y-8">
      {/* Navy Hero Banner */}
      <section className="bg-[#061A3A] rounded-2xl px-7 sm:px-9 py-7 text-white">
        <div className="text-[11px] font-semibold tracking-[0.1em] text-[#C8A04B] uppercase mb-2">
          EDU-LEAVE · RESTRICTED PORTAL
        </div>
        <h1 className="font-display font-bold text-[28px] sm:text-[32px] leading-tight text-white">
          {title}
        </h1>
        <p className="text-[14px] text-[#A8B7CE] mt-1.5">
          This dashboard is restricted to authorized leadership. Enter your role password to continue.
        </p>
      </section>

      {/* Centered Password Card */}
      <div className="flex justify-center pt-2 pb-12">
        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[360px] bg-white border border-[#E8E4DA] rounded-2xl p-6 shadow-xs"
        >
          <label
            htmlFor="access-pin"
            className="block text-[12.5px] font-semibold text-[#1E293B] mb-2"
          >
            Role Password
          </label>
          <div className="relative">
            <input
              id="access-pin"
              type={showPin ? 'text' : 'password'}
              inputMode="text"
              autoComplete="off"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                if (error) setError('');
              }}
              placeholder="Enter password"
              className="w-full h-11 pl-3.5 pr-10 rounded-lg bg-[#FAF8F2] border border-[#E5E0D5] text-[#0F1E36] text-[14px] focus:outline-none focus:border-[#C49E48] focus:ring-1 focus:ring-[#C49E48] transition-colors"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShowPin((v) => !v)}
              aria-label={showPin ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F1E36] cursor-pointer"
            >
              {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <label className="mt-3 flex items-center gap-2 text-[12px] text-[#475569] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberDevice}
              onChange={(e) => setRememberDevice(e.target.checked)}
              className="rounded border-[#CBD5E1] text-[#081C3E] focus:ring-[#C49E48]"
            />
            <span>Remember my role & open this dashboard automatically next time</span>
          </label>

          {error && (
            <p className="text-[12px] text-[#B91C1C] mt-2.5 font-medium" role="alert">
              {error}
            </p>
          )}

          <motion.button
            type="submit"
            whileHover={{ y: -1, scale: 1.01 }}
            whileTap={{ scale: 0.97 }}
            className="w-full mt-4 py-2.5 px-4 rounded-lg bg-[#C49E48] hover:bg-[#B58F3A] text-[#111827] text-[13.5px] font-semibold transition-colors cursor-pointer"
          >
            Unlock Dashboard
          </motion.button>

          <div className="mt-4 rounded-lg bg-[#FAF8F2] border border-[#EAE4D7] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#475569] flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#081C3E] shrink-0 mt-0.5" />
            <span>
              Regular employees should stay on the <strong>Employee</strong> portal. Only authorized
              Team Leaders and HR have passcodes.
            </span>
          </div>
        </motion.form>
      </div>
    </div>
  );
};
