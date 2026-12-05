import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  KeyRound,
  Search,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AttendanceRecord,
  Employee,
  LeaveRequest,
  NavTab,
  PublicHoliday,
  RequestStatus,
  WorkspaceConfig,
} from '../types/leave';
import { LEAVE_TYPE_META } from '../data/seedData';
import {
  calculateEmployeeBalances,
  formatRequestDateRange,
  formatShortDate,
} from '../utils/leaveHelpers';
import { ChangePasswordModal } from './ChangePasswordModal';
import { EmployeeDigitalProfile } from './EmployeeDigitalProfile';
import { TeamCalendarView } from './TeamCalendarView';
import {
  EmployeePortfolioSection,
  PublicHolidaysSection,
} from './SharedManagementSections';

interface TeamLeadViewProps {
  employees: Employee[];
  departments: string[];
  requests: LeaveRequest[];
  holidays: PublicHoliday[];
  portfolioNotes: Record<string, string>;
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  currentPassword: string;
  onChangePassword: (nextPassword: string) => void;
  onLeadDecision: (requestId: string, decision: 'approve' | 'decline', note: string) => void;
  onDeleteRequest: (requestId: string) => void;
  onAddEmployee: (employee: Omit<Employee, 'initials' | 'teamLeadName'>) => void;
  onUpdateEmployee: (employee: Employee) => void;
  onDeleteEmployee: (employeeId: string) => void;
  onSavePortfolioNote: (employeeId: string, note: string) => void;
  onAddHoliday: (holiday: PublicHoliday) => void;
  onRemoveHoliday: (date: string) => void;
  onToggleApproveHoliday: (date: string) => void;
  attendanceRecords: AttendanceRecord[];
  workspaceConfig?: WorkspaceConfig;
}

type LeadSectionBox = 'requests' | 'calendar' | 'portfolio' | 'holidays';
type RequestsViewMode = 'pending' | 'queue';

export const TeamLeadView: React.FC<TeamLeadViewProps> = ({
  employees,
  departments: configuredDepartments,
  requests,
  holidays,
  portfolioNotes,
  activeTab,
  onTabChange,
  currentPassword,
  onChangePassword,
  onLeadDecision,
  onDeleteRequest,
  onAddEmployee,
  onUpdateEmployee,
  onDeleteEmployee,
  onSavePortfolioNote,
  onAddHoliday,
  onRemoveHoliday,
  onToggleApproveHoliday,
  attendanceRecords,
  workspaceConfig,
}) => {
  const [activeBox, setActiveBox] = useState<LeadSectionBox>('requests');
  const [requestsMode, setRequestsMode] = useState<RequestsViewMode>('pending');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  // Approval Queue filters
  const [statusFilter, setStatusFilter] = useState<'all' | RequestStatus>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [queueSearch, setQueueSearch] = useState('');
  const [portfolioModalEmpId, setPortfolioModalEmpId] = useState<string | null>(null);
  const [selectedProfileEmpId, setSelectedProfileEmpId] = useState<string>(
    () => employees[0]?.id || 'EMP-001'
  );

  const activeProfileEmp =
    employees.find((e) => e.id === selectedProfileEmpId) || employees[0];

  useEffect(() => {
    if (activeTab === 'calendar') {
      setActiveBox('calendar');
    } else if (activeTab === 'primary' && activeBox === 'calendar') {
      setActiveBox('requests');
    }
  }, [activeTab]);

  const handleSelectBox = (box: LeadSectionBox) => {
    setActiveBox(box);
    onTabChange(box === 'calendar' ? 'calendar' : 'primary');
  };

  const employeeMap = useMemo(() => {
    const map = new Map<string, Employee>();
    employees.forEach((e) => map.set(e.id, e));
    return map;
  }, [employees]);

  const departments = useMemo(
    () =>
      Array.from(
        new Set([...configuredDepartments, ...employees.map((e) => e.department)])
      ).sort(),
    [configuredDepartments, employees]
  );

  const pendingRequests = useMemo(
    () =>
      requests
        .filter((r) => r.status === 'pending_lead')
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [requests]
  );

  const filteredRequests = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    return requests
      .filter((r) => {
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        const emp = employeeMap.get(r.employeeId);
        if (deptFilter !== 'all' && (!emp || emp.department !== deptFilter)) return false;
        if (q) {
          if (!emp) return false;
          if (
            !emp.name.toLowerCase().includes(q) &&
            !emp.id.toLowerCase().includes(q) &&
            !r.reason.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [requests, statusFilter, deptFilter, queueSearch, employeeMap]);

  const withHrCount = requests.filter((r) => r.status === 'with_hr').length;
  const approvedCount = requests.filter((r) => r.status === 'approved').length;

  const structure = workspaceConfig?.structure;
  const showSummaryStrip = structure?.leadShowSummaryStrip ?? true;

  const allSectionBoxes = [
    {
      id: 'requests' as const,
      title: 'Team requests',
      description: 'Pending review & approval queue',
      badge: `${pendingRequests.length} pending`,
      icon: ClipboardCheck,
      visible: structure?.leadShowRequestsBox ?? true,
    },
    {
      id: 'calendar' as const,
      title: 'Team calendar',
      description: '28-day leave schedule & reasons',
      badge: '28-day view',
      icon: CalendarDays,
      visible: structure?.leadShowCalendarBox ?? true,
    },
    {
      id: 'portfolio' as const,
      title: 'Employee portfolio',
      description: 'Leave balances, details & add staff',
      badge: `${employees.length} staff`,
      icon: Users,
      visible: structure?.leadShowPortfolioBox ?? true,
    },
    {
      id: 'holidays' as const,
      title: 'Public holidays',
      description: '2026–2027 observances & calendar',
      badge: `${holidays.length} holidays`,
      icon: Sparkles,
      visible: structure?.leadShowHolidaysBox ?? true,
    },
  ];

  const sectionBoxes = allSectionBoxes.filter((b) => b.visible);

  useEffect(() => {
    if (sectionBoxes.length > 0 && !sectionBoxes.some((b) => b.id === activeBox)) {
      setActiveBox(sectionBoxes[0].id);
    }
  }, [sectionBoxes, activeBox]);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="bg-[#061A3A] rounded-2xl px-7 sm:px-9 py-7 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold tracking-[0.1em] text-[#C8A04B] uppercase mb-2">
            LEAVE MANAGEMENT
          </div>
          <h1 className="font-display font-bold text-[28px] sm:text-[32px] leading-tight text-white">
            Team leader workspace
          </h1>
          <p className="text-[14px] text-[#A8B7CE] mt-1.5">
            Click any section box below to review requests, view the calendar, inspect portfolios, or manage holidays.
          </p>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => setShowPasswordModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C49635] hover:bg-[#B38628] text-white text-[13px] font-semibold transition-colors cursor-pointer self-start sm:self-auto shrink-0"
        >
          <KeyRound className="w-3.5 h-3.5" />
          Change password
        </motion.button>
      </section>

      {/* Summary Strip */}
      {showSummaryStrip && (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-[#EAE5DA] rounded-2xl px-5 py-4">
            <div className="text-[13px] text-[#475569] font-medium">Awaiting your review</div>
            <div className="font-display font-bold text-[32px] text-[#071A3C] tabular-nums mt-2 leading-none">
              {pendingRequests.length}
            </div>
            <div className="text-[12px] text-[#64748B] mt-2">Requires team lead decision</div>
          </div>
          <div className="bg-white border border-[#EAE5DA] rounded-2xl px-5 py-4">
            <div className="text-[13px] text-[#475569] font-medium">Forwarded to HR</div>
            <div className="font-display font-bold text-[32px] text-[#071A3C] tabular-nums mt-2 leading-none">
              {withHrCount}
            </div>
            <div className="text-[12px] text-[#64748B] mt-2">Pending HR final sign-off</div>
          </div>
          <div className="bg-white border border-[#EAE5DA] rounded-2xl px-5 py-4">
            <div className="text-[13px] text-[#475569] font-medium">Approved requests</div>
            <div className="font-display font-bold text-[32px] text-[#071A3C] tabular-nums mt-2 leading-none">
              {approvedCount}
            </div>
            <div className="text-[12px] text-[#64748B] mt-2">Completed across team</div>
          </div>
        </section>
      )}

      {/* Interactive Heading Boxes */}
      {sectionBoxes.length === 0 ? (
        <div className="bg-white border border-[#EAE5DA] rounded-2xl p-8 text-center text-[13.5px] text-[#64748B]">
          All Team Leader workspace modules are currently hidden from Control Panel.
        </div>
      ) : (
        <section
          aria-label="Team leader workspace sections"
          className={`grid grid-cols-1 sm:grid-cols-2 gap-3.5 ${
            sectionBoxes.length >= 4
              ? 'lg:grid-cols-4'
              : sectionBoxes.length === 3
              ? 'lg:grid-cols-3'
              : sectionBoxes.length === 2
              ? 'lg:grid-cols-2'
              : 'lg:grid-cols-1'
          }`}
        >
          {sectionBoxes.map((box) => {
          const Icon = box.icon;
          const isActive = activeBox === box.id;

          return (
            <motion.button
              key={box.id}
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleSelectBox(box.id)}
              className={`group text-left rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer flex flex-col justify-between gap-3.5 ${
                isActive
                  ? 'bg-[#061A3A] border-[#061A3A] text-white shadow-md'
                  : 'bg-white border-[#EAE5DA] hover:border-[#C49635]/70 hover:bg-[#FCFBF7] text-[#0F1E36]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    isActive
                      ? 'bg-[#C49635] text-white'
                      : 'bg-[#FAF8F2] border border-[#EAE5DA] text-[#061A3A] group-hover:border-[#C49635]/50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                    isActive
                      ? 'bg-white/15 text-[#FDE68A]'
                      : 'bg-[#FAF8F2] border border-[#EAE5DA] text-[#475569]'
                  }`}
                >
                  {box.badge}
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2
                    className={`font-display font-bold text-[17px] leading-snug ${
                      isActive ? 'text-white' : 'text-[#071A3C]'
                    }`}
                  >
                    {box.title}
                  </h2>
                  <ChevronRight
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isActive
                        ? 'text-[#C8A04B] rotate-90'
                        : 'text-[#94A3B8] group-hover:translate-x-0.5 group-hover:text-[#061A3A]'
                    }`}
                  />
                </div>
                <p
                  className={`text-[12px] mt-1 leading-relaxed ${
                    isActive ? 'text-[#A8B7CE]' : 'text-[#64748B]'
                  }`}
                >
                  {box.description}
                </p>
              </div>
            </motion.button>
          );
        })}
        </section>
      )}

      {/* Active Section Content */}
      {sectionBoxes.length > 0 && (
      <AnimatePresence mode="wait">
        {activeBox === 'requests' && (
          <motion.section
            key="lead-box-requests"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-[#EAE5DA] rounded-2xl p-6 sm:p-7"
          >
            {/* Header + Pending / All Queue Switcher + Filters */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-5 border-b border-[#EFECE4]">
              <div className="inline-flex flex-nowrap items-center bg-[#F6F3EC] border border-[#E8E3D8] rounded-xl p-1 self-start gap-0.5 shrink-0">
                {(
                  [
                    {
                      id: 'pending',
                      label: `Pending team lead review (${pendingRequests.length})`,
                    },
                    { id: 'queue', label: `Approval queue (${requests.length})` },
                  ] as const
                ).map((tab) => {
                  const isSelected = requestsMode === tab.id;
                  return (
                    <motion.button
                      key={tab.id}
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setRequestsMode(tab.id)}
                      className={`relative px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isSelected ? 'text-white' : 'text-[#556378] hover:text-[#081C3E]'
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="lead-requests-mode-pill"
                          transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                          className="absolute inset-0 rounded-lg bg-[#081C3E]"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </motion.button>
                  );
                })}
              </div>

              {requestsMode === 'queue' && (
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 xl:gap-2 min-w-0">
                  <div className="relative shrink-0">
                    <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={queueSearch}
                      onChange={(e) => setQueueSearch(e.target.value)}
                      placeholder="Search name or ID..."
                      className="pl-7 pr-2.5 py-1.5 rounded-xl bg-[#FAF8F2] border border-[#E8E3D8] text-[12px] text-[#0F1E36] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#C49E48] w-32 xl:w-40"
                    />
                  </div>

                  <div className="inline-flex flex-nowrap items-center gap-0.5 bg-[#FAF8F2] border border-[#E8E3D8] rounded-xl p-1 shrink-0">
                    {(
                      [
                        { id: 'with_hr', label: 'With HR' },
                        { id: 'approved', label: 'Approved' },
                        { id: 'pending_lead', label: 'With lead' },
                        { id: 'declined', label: 'Declined' },
                        { id: 'all', label: 'All' },
                      ] as const
                    ).map((f) => {
                      const isActive = statusFilter === f.id;
                      return (
                        <motion.button
                          key={f.id}
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => setStatusFilter(f.id)}
                          className={`relative px-2 xl:px-2.5 py-1 rounded-lg text-[11.5px] xl:text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            isActive ? 'text-[#081C3E]' : 'text-[#64748B] hover:text-[#081C3E]'
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="lead-status-pill"
                              transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                              className="absolute inset-0 rounded-lg bg-white shadow-xs"
                            />
                          )}
                          <span className="relative z-10">{f.label}</span>
                        </motion.button>
                      );
                    })}
                  </div>

                  <select
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    aria-label="Filter by department"
                    className="w-36 xl:w-40 truncate px-2.5 py-1.5 rounded-xl bg-[#FAF8F2] border border-[#E8E3D8] text-[12px] xl:text-[12.5px] font-medium text-[#0F1E36] focus:outline-none focus:border-[#C49E48] shrink-0"
                  >
                    <option value="all">All departments</option>
                    {departments.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {requestsMode === 'pending' ? (
              <div className="mt-5">
                {pendingRequests.length === 0 ? (
                  <div className="rounded-xl bg-[#FAF8F2] border border-[#EAE5D9] p-8 text-center">
                    <CheckCircle2 className="w-6 h-6 text-[#0E7C5B] mx-auto mb-2" />
                    <div className="text-[14px] font-semibold text-[#0F1E36]">All caught up</div>
                    <p className="text-[13px] text-[#64748B] mt-1">
                      No pending leave requests waiting for your review right now.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <AnimatePresence initial={false}>
                      {pendingRequests.map((req) => {
                        const emp = employeeMap.get(req.employeeId);
                        if (!emp) return null;
                        const meta = LEAVE_TYPE_META[req.leaveType];
                        const bal = calculateEmployeeBalances(emp, requests)[req.leaveType];
                        const usedCount = bal.taken + bal.pending;

                        return (
                          <motion.div
                            key={req.id}
                            layout
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: -12 }}
                            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                            className="bg-[#FAF8F2] border border-[#E7E2D6] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                          >
                            <div className="space-y-2.5 min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-[#EAF0F9] text-[#1E3A63] text-[12px] font-semibold flex items-center justify-center shrink-0">
                                  {emp.initials}
                                </div>
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setPortfolioModalEmpId(emp.id)}
                                      className="text-[14.5px] font-semibold text-[#0F1E36] hover:underline cursor-pointer"
                                      title="Open employee portfolio"
                                    >
                                      {emp.name}
                                    </button>
                                    <span className="text-[12px] text-[#64748B] tabular-nums">
                                      · {emp.id} · {emp.department}
                                    </span>
                                    {req.mode === 'replace' && (
                                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FBF0CE] text-[#9A7422]">
                                        Replace
                                        {req.replaceDutyDate
                                          ? ` · Duty ${formatShortDate(req.replaceDutyDate)}`
                                          : ''}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-[#475569] mt-0.5">
                                    <span
                                      className="w-2 h-2 rounded-full inline-block"
                                      style={{ backgroundColor: meta.dotColor }}
                                    />
                                    <span className="font-medium text-[#0F1E36]">
                                      {meta.label} leave · {req.daysCount}{' '}
                                      {req.daysCount === 1 ? 'day' : 'days'}
                                    </span>
                                    <span>·</span>
                                    <span>{formatRequestDateRange(req.dates)}</span>
                                  </div>
                                </div>
                              </div>

                              <div className="pl-12 space-y-1.5">
                                <div className="rounded-lg bg-white border border-[#EAE4D7] px-3.5 py-2 text-[13px] text-[#0F1E36]">
                                  <span className="font-semibold text-[#475569]">Reason: </span>
                                  <span>{req.reason}</span>
                                </div>
                                {req.coveringOfficerName && (
                                  <div className="text-[12px] text-[#475569]">
                                    <span className="font-semibold text-[#0F1E36]">
                                      Covering Officer:
                                    </span>{' '}
                                    {req.coveringOfficerName}
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex lg:flex-col items-center justify-center px-4 py-2.5 rounded-xl bg-white border border-[#E5E0D5] shrink-0 min-w-[96px]">
                              <div className="font-display font-bold text-[20px] text-[#071A3C] tabular-nums leading-tight">
                                ({usedCount}/{bal.total})
                              </div>
                              <div className="text-[11px] font-medium text-[#64748B] ml-2 lg:ml-0 lg:mt-0.5 whitespace-nowrap">
                                {meta.label} used
                              </div>
                            </div>

                            <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0 lg:w-72">
                              <input
                                type="text"
                                value={notes[req.id] || ''}
                                onChange={(e) =>
                                  setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                                }
                                placeholder="Optional note for HR..."
                                className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2DDD1] text-[12.5px] text-[#0F1E36] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#C49E48]"
                              />
                              <div className="flex items-center gap-2 w-full">
                                <motion.button
                                  type="button"
                                  whileHover={{ y: -1, scale: 1.015 }}
                                  whileTap={{ scale: 0.97 }}
                                  onClick={() =>
                                    onLeadDecision(req.id, 'approve', notes[req.id] || '')
                                  }
                                  className="flex-1 py-2 px-3.5 rounded-lg bg-[#C49E48] hover:bg-[#B58F3A] text-[#111827] text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  Approve & send to HR
                                </motion.button>
                                <motion.button
                                  type="button"
                                  whileHover={{ y: -1, scale: 1.015 }}
                                  whileTap={{ scale: 0.97 }}
                                  onClick={() =>
                                    onLeadDecision(req.id, 'decline', notes[req.id] || '')
                                  }
                                  className="py-2 px-3.5 rounded-lg bg-white border border-[#E5D3D3] hover:bg-[#FEF2F2] text-[#B91C1C] text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  Decline
                                </motion.button>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-5">
                {filteredRequests.length === 0 ? (
                  <div className="rounded-xl bg-[#FAF8F2] border border-[#EAE5D9] p-8 text-center">
                    <CheckCircle2 className="w-6 h-6 text-[#0E7C5B] mx-auto mb-2" />
                    <div className="text-[14px] font-semibold text-[#0F1E36]">
                      No requests match this filter
                    </div>
                    <p className="text-[13px] text-[#64748B] mt-1">
                      Switch to All or another status tab to review leave requests.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredRequests.map((req) => {
                      const emp = employeeMap.get(req.employeeId);
                      if (!emp) return null;
                      const meta = LEAVE_TYPE_META[req.leaveType];
                      const bal = calculateEmployeeBalances(emp, requests)[req.leaveType];

                      const statusPill =
                        req.status === 'approved'
                          ? { label: 'Approved', cls: 'bg-[#E5F5EE] text-[#0E7C5B]' }
                          : req.status === 'with_hr'
                          ? { label: 'With HR', cls: 'bg-[#F6EFE0] text-[#9A6B16]' }
                          : req.status === 'pending_lead'
                          ? { label: 'With team lead', cls: 'bg-[#EBF0FA] text-[#1D4ED8]' }
                          : { label: 'Declined', cls: 'bg-[#FEE2E2] text-[#B91C1C]' };

                      return (
                        <div
                          key={req.id}
                          className="bg-[#FAF8F2] border border-[#E7E2D6] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                        >
                          <div className="space-y-2 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-[#EAF0F9] text-[#1E3A63] text-[12px] font-semibold flex items-center justify-center shrink-0">
                                {emp.initials}
                              </div>
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setPortfolioModalEmpId(emp.id)}
                                    className="text-[14.5px] font-semibold text-[#0F1E36] hover:underline cursor-pointer"
                                    title="Open employee portfolio"
                                  >
                                    {emp.name}
                                  </button>
                                  <span className="text-[12px] text-[#64748B] tabular-nums">
                                    · {emp.id} · {emp.department}
                                  </span>
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusPill.cls}`}
                                  >
                                    {statusPill.label}
                                  </span>
                                  {req.mode === 'replace' && (
                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FBF0CE] text-[#9A7422]">
                                      Replace
                                      {req.replaceDutyDate
                                        ? ` · Duty ${formatShortDate(req.replaceDutyDate)}`
                                        : ''}
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-[#475569] mt-0.5">
                                  <span
                                    className="w-2 h-2 rounded-full inline-block"
                                    style={{ backgroundColor: meta.dotColor }}
                                  />
                                  <span className="font-medium text-[#0F1E36]">
                                    {meta.label} leave · {req.daysCount}{' '}
                                    {req.daysCount === 1 ? 'day' : 'days'}
                                  </span>
                                  <span>·</span>
                                  <span>{formatRequestDateRange(req.dates)}</span>
                                  <span>·</span>
                                  <span className="tabular-nums text-[#64748B]">
                                    {bal.left} left of {bal.total}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="pl-12 space-y-1 text-[12.5px]">
                              <p className="text-[#334155]">
                                <span className="font-medium text-[#0F1E36]">Reason:</span> “{req.reason}”
                              </p>
                              {req.coveringOfficerName && (
                                <p className="text-[#334155]">
                                  <span className="font-medium text-[#0F1E36]">
                                    Covering Officer:
                                  </span>{' '}
                                  {req.coveringOfficerName}
                                </p>
                              )}
                              {req.leadNote && (
                                <p className="text-[#0E7C5B]">
                                  <span className="font-medium">Team lead:</span> {req.leadNote}
                                </p>
                              )}
                              {req.hrNote && req.status !== 'with_hr' && (
                                <p className="text-[#475569]">
                                  <span className="font-medium">HR note:</span> {req.hrNote}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0 lg:w-72">
                            {req.status === 'pending_lead' ? (
                              <div className="flex items-center gap-2 w-full">
                                <motion.button
                                  type="button"
                                  whileHover={{ y: -1, scale: 1.015 }}
                                  whileTap={{ scale: 0.97 }}
                                  onClick={() =>
                                    onLeadDecision(req.id, 'approve', notes[req.id] || '')
                                  }
                                  className="flex-1 py-2 px-3.5 rounded-lg bg-[#C49E48] hover:bg-[#B58F3A] text-[#111827] text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  Approve & send to HR
                                </motion.button>
                                <motion.button
                                  type="button"
                                  whileHover={{ y: -1, scale: 1.015 }}
                                  whileTap={{ scale: 0.97 }}
                                  onClick={() =>
                                    onLeadDecision(req.id, 'decline', notes[req.id] || '')
                                  }
                                  className="py-2 px-3.5 rounded-lg bg-white border border-[#E5D3D3] hover:bg-[#FEF2F2] text-[#B91C1C] text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  Decline
                                </motion.button>
                              </div>
                            ) : (
                              <motion.button
                                type="button"
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => onDeleteRequest(req.id)}
                                className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-lg bg-white border border-[#E5E0D5] hover:bg-[#FEF2F2] text-[#64748B] hover:text-[#B91C1C] text-[12px] font-medium transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Delete entry
                              </motion.button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </motion.section>
        )}

        {activeBox === 'calendar' && (
          <motion.div
            key="lead-box-calendar"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            <TeamCalendarView
              employees={employees}
              requests={requests}
              holidays={holidays}
              hideHero
            />
          </motion.div>
        )}

        {activeBox === 'portfolio' && activeProfileEmp && (
          <motion.section
            key="lead-box-portfolio"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-[#EAE5DA] rounded-2xl p-6 sm:p-7"
          >
            <EmployeeDigitalProfile
              employee={activeProfileEmp}
              employees={employees}
              departments={departments}
              requests={requests}
              holidays={holidays}
              records={attendanceRecords}
              portfolioNote={portfolioNotes[activeProfileEmp.id] || ''}
              onSelectEmployee={setSelectedProfileEmpId}
              onSaveNote={onSavePortfolioNote}
              onUpdateEmployee={onUpdateEmployee}
              onCreateEmployee={onAddEmployee}
            />
          </motion.section>
        )}

        {activeBox === 'holidays' && (
          <motion.section
            key="lead-box-holidays"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-[#EAE5DA] rounded-2xl p-6 sm:p-7"
          >
            <PublicHolidaysSection
              holidays={holidays}
              onAddHoliday={onAddHoliday}
              onRemoveHoliday={onRemoveHoliday}
              onToggleApproveHoliday={onToggleApproveHoliday}
            />
          </motion.section>
        )}
      </AnimatePresence>
      )}

      {/* Keep Portfolio Details Modal functional when clicking employee names from Requests */}
      {activeBox !== 'portfolio' && (
        <EmployeePortfolioSection
          isActiveTab={false}
          employees={employees}
          departments={departments}
          requests={requests}
          portfolioNotes={portfolioNotes}
          portfolioModalEmpId={portfolioModalEmpId}
          onOpenPortfolioModal={setPortfolioModalEmpId}
          onClosePortfolioModal={() => setPortfolioModalEmpId(null)}
          onAddEmployee={onAddEmployee}
          onDeleteEmployee={onDeleteEmployee}
          onDeleteRequest={onDeleteRequest}
          onSavePortfolioNote={onSavePortfolioNote}
        />
      )}

      <ChangePasswordModal
        isOpen={showPasswordModal}
        roleLabel="Team Leader"
        currentPassword={currentPassword}
        onClose={() => setShowPasswordModal(false)}
        onSave={onChangePassword}
      />
    </div>
  );
};
