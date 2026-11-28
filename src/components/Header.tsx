import React, { useState, useRef, useEffect } from 'react';
import { NavTab, UserRole } from '../types/leave';
import { RotateCcw } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface HeaderProps {
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onResetDemo: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  role,
  onRoleChange,
  activeTab,
  onTabChange,
  onResetDemo,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const primaryTabLabel =
    role === 'employee'
      ? 'Overview'
      : role === 'team_lead'
      ? 'Team requests'
      : 'Final approvals';

  const profileInfo =
    role === 'team_lead'
      ? {
          initials: 'TL',
          name: 'Team Leader',
          subtitle: 'Lead Approval Access',
        }
      : {
          initials: 'HR',
          name: 'HR Office',
          subtitle: 'Human Resources',
        };

  return (
    <header className="bg-white border-b border-[#EAE5DA] sticky top-0 z-30">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left: Brand + Primary Nav */}
        <div className="flex items-center gap-5 sm:gap-7 min-w-0">
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => onTabChange('primary')}
            className="font-display font-bold text-[19px] sm:text-[20px] tracking-tight bg-[#C49635] hover:bg-[#B38628] text-white px-3.5 py-1.5 rounded-xl shadow-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#071A3C]"
          >
            Edu-Leave
          </motion.button>

          {role === 'employee' && (
            <nav className="flex items-center gap-1.5 sm:gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => onTabChange('primary')}
                className={`relative px-3.5 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === 'primary'
                    ? 'text-white'
                    : 'text-[#526075] hover:text-[#081C3E] hover:bg-[#F5F2EA]'
                }`}
              >
                {activeTab === 'primary' && (
                  <motion.span
                    layoutId="header-nav-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-[#081C3E] -z-0"
                  />
                )}
                <span className="relative z-10">{primaryTabLabel}</span>
              </motion.button>
            </nav>
          )}
        </div>

        {/* Right: Role Switcher + Leadership Profile (hidden for regular employees) */}
        <div className="flex items-center gap-3 shrink-0">
          <div
            role="tablist"
            aria-label="Workspace role"
            className="flex items-center bg-[#F6F3EC] border border-[#E8E3D8] rounded-xl p-1 gap-0.5"
          >
            {(
              [
                { id: 'employee', label: 'Employee', shortLabel: 'Emp' },
                { id: 'team_lead', label: 'Team Lead', shortLabel: 'Lead' },
                { id: 'hr', label: 'HR', shortLabel: 'HR' },
              ] as const
            ).map((item) => {
              const isActive = role === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onRoleChange(item.id)}
                  className={`relative px-2.5 sm:px-3.5 py-1.5 rounded-lg text-[12px] sm:text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive ? 'text-white' : 'text-[#556378] hover:text-[#081C3E]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="role-switcher-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-[#081C3E] shadow-xs"
                    />
                  )}
                  <span className="relative z-10 hidden sm:inline">{item.label}</span>
                  <span className="relative z-10 sm:hidden">{item.shortLabel}</span>
                </motion.button>
              );
            })}
          </div>

          {role !== 'employee' && (
            <div className="relative" ref={menuRef}>
              <motion.button
                type="button"
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 py-1 px-1.5 rounded-xl hover:bg-[#F7F4EC] transition-colors cursor-pointer text-left"
                title="Leadership options"
              >
                <div className="w-8 h-8 rounded-full bg-[#EAF0F9] text-[#1E3A63] text-[11px] font-semibold flex items-center justify-center shrink-0">
                  {profileInfo.initials}
                </div>
                <div className="hidden sm:block leading-tight">
                  <div className="text-[13px] font-semibold text-[#0F1E36] whitespace-nowrap">
                    {profileInfo.name}
                  </div>
                  <div className="text-[11px] text-[#6B778C] whitespace-nowrap tabular-nums">
                    {profileInfo.subtitle}
                  </div>
                </div>
              </motion.button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute right-0 mt-2 w-56 bg-white border border-[#E7E2D7] rounded-xl shadow-lg py-2 z-50 origin-top-right"
                  >
                    <div className="px-2">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          onResetDemo();
                          setMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12.5px] text-[#556378] hover:text-[#081C3E] hover:bg-[#FAF8F2] transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset demo data</span>
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
