import React from 'react';
import {
  CalendarDays,
  Clock,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  UserCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Employee, EmployeeSection, WorkspaceConfig } from '../types/leave';

interface EmployeeSidebarProps {
  activeSection: EmployeeSection;
  onSelectSection: (section: EmployeeSection) => void;
  pendingLeaveCount: number;
  workspaceConfig?: WorkspaceConfig;
  loggedInEmployee?: Employee;
  onEmployeeSignOut?: () => void;
  onOpenChangePassword?: () => void;
}

const SIDEBAR_ITEMS: Array<{
  id: EmployeeSection;
  label: string;
  Icon: React.FC<{ className?: string; style?: React.CSSProperties }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'portfolio', label: 'Employee', Icon: UserCheck },
  { id: 'leave', label: 'Leave Application', Icon: FileText },
  { id: 'attendance', label: 'Attendance', Icon: Clock },
  { id: 'holiday', label: 'Govt. Holiday', Icon: CalendarDays },
];

export const EmployeeSidebar: React.FC<EmployeeSidebarProps> = ({
  activeSection,
  onSelectSection,
  pendingLeaveCount,
  workspaceConfig,
  loggedInEmployee,
  onEmployeeSignOut,
  onOpenChangePassword,
}) => {
  const structure = workspaceConfig?.structure;
  const isRightSidebar = workspaceConfig?.style.sidebarPosition === 'right';
  const primaryColor = workspaceConfig?.style.primaryColor || '#081C3E';
  const accentColor = workspaceConfig?.style.accentColor || '#C49635';

  const filteredItems = SIDEBAR_ITEMS.filter(({ id }) => {
    if (!structure) return true;
    if (id === 'dashboard') return structure.showDashboardSection;
    if (id === 'portfolio') return structure.showPortfolioSection;
    if (id === 'leave') return structure.showLeaveSection;
    if (id === 'attendance') return structure.showAttendanceSection;
    if (id === 'holiday') return structure.showHolidaySection;
    return true;
  });

  const visibleItems = filteredItems;
  if (visibleItems.length === 0) return null;

  return (
    <aside className="w-full lg:w-[228px] shrink-0 lg:sticky lg:top-[88px] lg:mt-[126px] z-20">
      <nav
        aria-label="Employee workspace navigation"
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-2 lg:gap-2"
      >
        {visibleItems.map(({ id, label, Icon }) => {
          const isActive = activeSection === id;
          const trailingCount =
            id === 'leave' && pendingLeaveCount > 0 ? pendingLeaveCount : null;

          const activeSideClasses = isRightSidebar
            ? 'bg-white text-[#071A3C] border border-[#CFD5DF] lg:border-l-0 rounded-lg lg:rounded-l-none lg:-ml-px z-20 shadow-[4px_4px_10px_-6px_rgba(15,23,42,0.14)]'
            : 'bg-white text-[#071A3C] border border-[#CFD5DF] lg:border-r-0 rounded-lg lg:rounded-r-none lg:-mr-px z-20 shadow-[-4px_4px_10px_-6px_rgba(15,23,42,0.14)]';

          const inactiveSideClasses = isRightSidebar
            ? 'bg-[#F2EFE7] hover:bg-[#F7F5EE] text-[#4F5D73] hover:text-[#071A3C] border border-[#DDD7C9] lg:border-l-[#CFD5DF] rounded-lg lg:rounded-l-none'
            : 'bg-[#F2EFE7] hover:bg-[#F7F5EE] text-[#4F5D73] hover:text-[#071A3C] border border-[#DDD7C9] lg:border-r-[#CFD5DF] rounded-lg lg:rounded-r-none';

          return (
            <motion.button
              key={id}
              type="button"
              whileTap={{ scale: 0.985 }}
              onClick={() => onSelectSection(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative w-full px-4 py-3.5 flex items-center justify-between gap-2.5 text-left transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C49635] ${
                isActive ? activeSideClasses : inactiveSideClasses
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="emp-sidebar-accent"
                  animate={{ scaleY: [1.18, 0.96, 1] }}
                  transition={{
                    layout: { type: 'spring', stiffness: 175, damping: 16, mass: 1.15 },
                    duration: 0.42,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{ backgroundColor: primaryColor }}
                  className={`absolute top-1.5 bottom-1.5 w-1 ${
                    isRightSidebar ? 'right-0 rounded-l-full' : 'left-0 rounded-r-full'
                  }`}
                />
              )}

              <span className="relative z-10 flex items-center gap-2.5 min-w-0 pl-1">
                <Icon
                  style={isActive ? { color: accentColor } : undefined}
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? '' : 'text-[#556378]'
                  }`}
                />
                <span
                  className={`text-[13.5px] whitespace-nowrap truncate ${
                    isActive ? 'font-bold text-[#071A3C]' : 'font-semibold'
                  }`}
                >
                  {label}
                </span>
              </span>

              {trailingCount !== null && (
                <span
                  className={`relative z-10 text-[11.5px] font-semibold tabular-nums shrink-0 ${
                    isActive ? 'text-[#9A6B16]' : 'text-[#64748B]'
                  }`}
                >
                  {trailingCount}
                </span>
              )}
            </motion.button>
          );
        })}
      </nav>

      {loggedInEmployee && onEmployeeSignOut && (
        <div
          className={`mt-4 bg-[#F2EFE7] border border-[#DDD7C9] p-3.5 space-y-2.5 ${
            isRightSidebar ? 'rounded-lg lg:rounded-l-none' : 'rounded-lg lg:rounded-r-none'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              style={{ backgroundColor: primaryColor }}
              className="w-8 h-8 rounded-full text-[#E5B95B] text-[11px] font-bold flex items-center justify-center shrink-0"
            >
              {loggedInEmployee.initials}
            </span>
            <div className="min-w-0">
              <div className="text-[12.5px] font-bold text-[#071A3C] truncate">
                {loggedInEmployee.name}
              </div>
              <div className="text-[11px] font-semibold text-[#64748B] tabular-nums truncate">
                {loggedInEmployee.id} · Private
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
            {onOpenChangePassword && (
              <button
                type="button"
                onClick={onOpenChangePassword}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md bg-white border border-[#D8D1C2] hover:border-[#C49635] text-[11px] font-semibold text-[#0F1E36] cursor-pointer transition-colors"
                title="Change your login password"
              >
                <KeyRound className="w-3 h-3 text-[#9A6B16]" />
                <span>Password</span>
              </button>
            )}
            <button
              type="button"
              onClick={onEmployeeSignOut}
              className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md bg-white border border-[#E5C9C9] hover:bg-[#FEF2F2] text-[11px] font-semibold text-[#B91C1C] cursor-pointer transition-colors ${
                onOpenChangePassword ? '' : 'col-span-2'
              }`}
            >
              <LogOut className="w-3 h-3" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};

