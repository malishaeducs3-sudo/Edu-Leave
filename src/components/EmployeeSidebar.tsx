import React from 'react';
import {
  CalendarDays,
  Clock,
  FileText,
  LayoutDashboard,
  UserCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { EmployeeSection } from '../types/leave';

interface EmployeeSidebarProps {
  activeSection: EmployeeSection;
  onSelectSection: (section: EmployeeSection) => void;
  pendingLeaveCount: number;
}

const SIDEBAR_ITEMS: Array<{
  id: EmployeeSection;
  label: string;
  Icon: React.FC<{ className?: string }>;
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
}) => {
  return (
    <aside className="w-full lg:w-[228px] shrink-0 lg:sticky lg:top-[88px] lg:mt-[126px] z-20">
      <nav
        aria-label="Employee workspace navigation"
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-2 lg:gap-2"
      >
        {SIDEBAR_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeSection === id;
          const trailingCount =
            id === 'leave' && pendingLeaveCount > 0 ? pendingLeaveCount : null;

          return (
            <motion.button
              key={id}
              type="button"
              whileTap={{ scale: 0.985 }}
              onClick={() => onSelectSection(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative w-full px-4 py-3.5 flex items-center justify-between gap-2.5 text-left transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C49635] ${
                isActive
                  ? 'bg-white text-[#071A3C] border border-[#CFD5DF] lg:border-r-0 rounded-lg lg:rounded-r-none lg:-mr-px z-20 shadow-[-4px_4px_10px_-6px_rgba(15,23,42,0.14)]'
                  : 'bg-[#F2EFE7] hover:bg-[#F7F5EE] text-[#4F5D73] hover:text-[#071A3C] border border-[#DDD7C9] lg:border-r-[#CFD5DF] rounded-lg lg:rounded-r-none'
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
                  className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#081C3E]"
                />
              )}

              <span className="relative z-10 flex items-center gap-2.5 min-w-0 pl-1">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#C49635]' : 'text-[#556378]'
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
    </aside>
  );
};
