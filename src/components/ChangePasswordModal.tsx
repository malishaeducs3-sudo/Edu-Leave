import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Eye, EyeOff, KeyRound, X } from 'lucide-react';

interface ChangePasswordModalProps {
  isOpen: boolean;
  roleLabel: string;
  currentPassword: string;
  onClose: () => void;
  onSave: (newPassword: string) => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  isOpen,
  roleLabel,
  currentPassword,
  onClose,
  onSave,
}) => {
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setOldPass('');
      setNewPass('');
      setConfirmPass('');
      setShowOld(false);
      setShowNew(false);
      setShowConfirm(false);
      setError('');
      setSaved(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedOld = oldPass.trim();
    const trimmedNew = newPass.trim();
    const trimmedConfirm = confirmPass.trim();

    if (trimmedOld !== currentPassword) {
      setError('Current password is incorrect.');
      return;
    }
    if (trimmedNew.length < 4) {
      setError('New password must be at least 4 characters.');
      return;
    }
    if (trimmedNew !== trimmedConfirm) {
      setError('New password and confirm password do not match.');
      return;
    }
    if (trimmedNew === currentPassword) {
      setError('New password must be different from your current password.');
      return;
    }

    onSave(trimmedNew);
    setError('');
    setSaved(true);
    setTimeout(() => {
      onClose();
    }, 1100);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="change-password-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#061A3A]/60 backdrop-blur-[3px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Change ${roleLabel} password`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl overflow-hidden bg-white border border-[#E2DDD1] shadow-2xl"
          >
            <div className="bg-[#061A3A] px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-[#C49635]/20 border border-[#C49635]/40 flex items-center justify-center text-[#C8A04B]">
                  <KeyRound className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-[10.5px] font-semibold tracking-[0.1em] text-[#C8A04B] uppercase">
                    SECURITY SETTINGS
                  </div>
                  <h3 className="font-display font-bold text-[18px] leading-tight">
                    Change {roleLabel} Password
                  </h3>
                </div>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.08, rotate: 90 }}
                whileTap={{ scale: 0.92 }}
                onClick={onClose}
                aria-label="Close password modal"
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {saved ? (
                <div className="rounded-xl bg-[#E5F5EE] border border-[#BDE5D2] p-5 text-center space-y-2">
                  <CheckCircle2 className="w-7 h-7 text-[#0E7C5B] mx-auto" />
                  <div className="text-[14.5px] font-semibold text-[#0F1E36]">
                    Password updated successfully
                  </div>
                  <p className="text-[12.5px] text-[#475569]">
                    Use your new {roleLabel} password the next time you unlock this portal.
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                      Current Password
                    </label>
                    <div className="relative">
                      <input
                        type={showOld ? 'text' : 'password'}
                        required
                        autoComplete="off"
                        value={oldPass}
                        onChange={(e) => {
                          setOldPass(e.target.value);
                          if (error) setError('');
                        }}
                        placeholder="Enter current password"
                        className="w-full h-10 pl-3.5 pr-10 rounded-lg bg-[#FAF8F2] border border-[#E2DDD1] text-[13.5px] text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => setShowOld((v) => !v)}
                        aria-label={showOld ? 'Hide current password' : 'Show current password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F1E36] cursor-pointer"
                      >
                        {showOld ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showNew ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={newPass}
                        onChange={(e) => {
                          setNewPass(e.target.value);
                          if (error) setError('');
                        }}
                        placeholder="Minimum 4 characters"
                        className="w-full h-10 pl-3.5 pr-10 rounded-lg bg-[#FAF8F2] border border-[#E2DDD1] text-[13.5px] text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNew((v) => !v)}
                        aria-label={showNew ? 'Hide new password' : 'Show new password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F1E36] cursor-pointer"
                      >
                        {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirm ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={confirmPass}
                        onChange={(e) => {
                          setConfirmPass(e.target.value);
                          if (error) setError('');
                        }}
                        placeholder="Re-enter new password"
                        className="w-full h-10 pl-3.5 pr-10 rounded-lg bg-[#FAF8F2] border border-[#E2DDD1] text-[13.5px] text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((v) => !v)}
                        aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F1E36] cursor-pointer"
                      >
                        {showConfirm ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <p className="text-[12px] text-[#B91C1C] font-medium" role="alert">
                      {error}
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 rounded-lg bg-white border border-[#E2DDD1] text-[13px] font-medium text-[#475569] hover:bg-[#FAF8F2] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <motion.button
                      type="submit"
                      whileHover={{ y: -1, scale: 1.015 }}
                      whileTap={{ scale: 0.97 }}
                      className="px-4 py-2 rounded-lg bg-[#C49635] hover:bg-[#B38628] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                    >
                      Update Password
                    </motion.button>
                  </div>
                </>
              )}
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
