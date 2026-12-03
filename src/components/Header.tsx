import React from 'react';
import { NavTab, UserRole, WorkspaceConfig } from '../types/leave';
import { motion } from 'motion/react';

interface HeaderProps {
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  onTabChange: (tab: NavTab) => void;
  onLogoClick?: () => void;
  workspaceConfig?: WorkspaceConfig;
}

export const Header: React.FC<HeaderProps> = ({
  role,
  onRoleChange,
  onTabChange,
  onLogoClick,
  workspaceConfig,
}) => {
  const brandName = workspaceConfig?.style.brandName?.trim() || 'Edu-Leave';
  const accentColor = workspaceConfig?.style.accentColor || '#C49635';
  const primaryColor = workspaceConfig?.style.primaryColor || '#081C3E';
  const showTeamLead = workspaceConfig?.structure.showTeamLeadPortal ?? true;
  const showHr = workspaceConfig?.structure.showHrPortal ?? true;

  const roleTabs = (
    [
      { id: 'employee', label: 'Employee', shortLabel: 'Emp', visible: true },
      {
        id: 'team_lead',
        label: 'Team Lead',
        shortLabel: 'Lead',
        visible: showTeamLead || role === 'team_lead',
      },
      { id: 'hr', label: 'HR', shortLabel: 'HR', visible: showHr || role === 'hr' },
      { id: 'control_panel', label: 'Control Panel', shortLabel: 'Admin', visible: true },
    ] as const
  ).filter((item) => item.visible);

  return (
    <header className="bg-white border-b border-[#EAE5DA] sticky top-0 z-30">
      <div className="max-w-[1640px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left: Brand */}
        <div className="flex items-center gap-5 sm:gap-7 min-w-0">
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              onTabChange('primary');
              onLogoClick?.();
            }}
            style={{ backgroundColor: accentColor }}
            className="font-display font-bold text-[19px] sm:text-[20px] tracking-tight text-white px-3.5 py-1.5 rounded-xl shadow-xs whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#071A3C]"
          >
            {brandName}
          </motion.button>
        </div>

        {/* Right: Pure White Boxed Role Switcher with Stretchy Elastic Pill */}
        <div className="flex items-center shrink-0">
          <div
            role="tablist"
            aria-label="Workspace role"
            className="flex items-center recessed-3d-tray-white rounded-lg p-1 gap-1"
          >
            {roleTabs.map((item) => {
              const isActive = role === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onRoleChange(item.id)}
                  className={`relative px-3 sm:px-4 py-1.5 rounded-md text-[12px] sm:text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer ${
                    isActive ? 'text-white' : 'text-[#4F5D73] hover:text-[#081C3E]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="role-switcher-pill"
                      animate={{ scaleX: [1.14, 0.97, 1], scaleY: [0.92, 1.02, 1] }}
                      transition={{
                        layout: {
                          type: 'spring',
                          stiffness: 170,
                          damping: 16,
                          mass: 1.15,
                        },
                        duration: 0.42,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={{ backgroundColor: primaryColor }}
                      className="absolute inset-0 rounded-md raised-3d-pill"
                    />
                  )}
                  <span className="relative z-10 hidden sm:inline">{item.label}</span>
                  <span className="relative z-10 sm:hidden">{item.shortLabel}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
};

