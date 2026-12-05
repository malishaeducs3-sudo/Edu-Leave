import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  KeyRound,
  Search,
  Sparkles,
  Trash2,
  Users,
  Wifi,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ChangePasswordModal } from './ChangePasswordModal';
import { EmployeeDigitalProfile } from './EmployeeDigitalProfile';
import { EmployeeNoticeSection } from './EmployeeWorkspaceSections';
import { LiveOffice3DScene } from './LiveOffice3DScene';
import { OfficeIpMonitorPanel } from './OfficeIpMonitorPanel';
import { OfficeIpNode } from '../data/officeIpNodes';
import { TeamCalendarView } from './TeamCalendarView';
import {
  EmployeePortfolioSection,
  PublicHolidaysSection,
} from './SharedManagementSections';
import { HrAttendanceSection } from './HrAttendanceSection';
import {
  AttendanceRecord,
  Employee,
  LeaveQuota,
  LeaveRequest,
  LeaveRule,
  NavTab,
  NoticeItem,
  OfficeHoursSettings,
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

interface HrViewProps {
  employees: Employee[];
  departments: string[];
  requests: LeaveRequest[];
  holidays: PublicHoliday[];
  leaveRules: LeaveRule[];
  portfolioNotes: Record<string, string>;
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  teamLeadPin: string;
  hrPin: string;
  onUpdatePins: (nextLeadPin: string, nextHrPin: string) => void;
  onHrDecision: (requestId: string, decision: 'approve' | 'decline', note: string) => void;
  onDeleteRequest: (requestId: string) => void;
  onAddDepartment: (name: string) => void;
  onDeleteDepartment: (name: string) => void;
  onAddEmployee: (employee: Omit<Employee, 'initials' | 'teamLeadName'>) => void;
  onUpdateEmployee: (employee: Employee) => void;
  onDeleteEmployee: (employeeId: string) => void;
  onApplyQuotasToAll: (quotas: LeaveQuota) => void;
  onAddRule: (rule: Omit<LeaveRule, 'id'>) => void;
  onDeleteRule: (ruleId: string) => void;
  onSavePortfolioNote: (employeeId: string, note: string) => void;
  onAddHoliday: (holiday: PublicHoliday) => void;
  onRemoveHoliday: (date: string) => void;
  onToggleApproveHoliday: (date: string) => void;
  attendanceRecords: AttendanceRecord[];
  onUpsertAttendance: (record: AttendanceRecord) => void;
  onBulkUpsertAttendance: (records: AttendanceRecord[]) => void;
  onDeleteAttendance: (employeeId: string, date: string) => void;
  notices: NoticeItem[];
  readNoticeIds: string[];
  onToggleNoticeRead: (noticeId: string) => void;
  onTogglePublishNotice: (noticeId: string) => void;
  onSaveNotice: (notice: NoticeItem) => void;
  onDeleteNotice: (noticeId: string) => void;
  officeSettings?: OfficeHoursSettings;
  workspaceConfig?: WorkspaceConfig;
  ipNodes?: OfficeIpNode[];
  onChangeIpNodes?: React.Dispatch<React.SetStateAction<OfficeIpNode[]>>;
}

type HrSectionBox =
  | 'approvals'
  | 'calendar'
  | 'portfolio'
  | 'holidays'
  | 'attendance'
  | 'notice'
  | 'live_ip';

export const HrView: React.FC<HrViewProps> = ({
  employees,
  departments: configuredDepartments,
  requests,
  holidays,
  portfolioNotes,
  activeTab,
  onTabChange,
  teamLeadPin,
  hrPin,
  onUpdatePins,
  onHrDecision,
  onDeleteRequest,
  onAddEmployee,
  onUpdateEmployee,
  onDeleteEmployee,
  onSavePortfolioNote,
  onAddHoliday,
  onRemoveHoliday,
  onToggleApproveHoliday,
  attendanceRecords,
  onUpsertAttendance,
  onBulkUpsertAttendance,
  onDeleteAttendance,
  notices,
  readNoticeIds,
  onToggleNoticeRead,
  onTogglePublishNotice,
  onSaveNotice,
  onDeleteNotice,
  officeSettings,
  workspaceConfig,
  ipNodes,
  onChangeIpNodes,
}) => {
  const [activeBox, setActiveBox] = useState<HrSectionBox>('approvals');
  const [showHrIpPanel, setShowHrIpPanel] = useState(false);
  const [focusedStationRequest, setFocusedStationRequest] = useState<{
    stationId: string;
    nonce: number;
  } | null>(null);

  // Approval Queue state
  const [statusFilter, setStatusFilter] = useState<'all' | RequestStatus>('with_hr');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [queueSearch, setQueueSearch] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});

  // Shared Portfolio Modal & Password Modal state
  const [portfolioModalEmpId, setPortfolioModalEmpId] = useState<string | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedProfileEmpId, setSelectedProfileEmpId] = useState<string>(
    () => employees[0]?.id || 'EMP-001'
  );

  const activeProfileEmp =
    employees.find((e) => e.id === selectedProfileEmpId) || employees[0];

  useEffect(() => {
    if (activeTab === 'calendar') {
      setActiveBox('calendar');
    } else if (activeTab === 'primary' && activeBox === 'calendar') {
      setActiveBox('approvals');
    }
  }, [activeTab]);

  const handleSelectBox = (box: HrSectionBox) => {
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

  const waitingHrCount = requests.filter((r) => r.status === 'with_hr').length;
  const approvedCount = requests.filter((r) => r.status === 'approved').length;
  const pendingLeadCount = requests.filter((r) => r.status === 'pending_lead').length;
  const publishedNoticesCount = notices.filter((n) => Boolean(n.published)).length;
  const onlinePcCount = (ipNodes || []).filter(
    (n) => n.kind !== 'router' && n.status === 'online'
  ).length;

  const structure = workspaceConfig?.structure;
  const showSummaryStrip = structure?.hrShowSummaryStrip ?? true;

  const allSectionBoxes = [
    {
      id: 'approvals' as const,
      title: 'Final approvals',
      description: 'Review & give final HR sign-off',
      badge: `${waitingHrCount} waiting`,
      icon: ClipboardCheck,
      visible: structure?.hrShowApprovalsBox ?? true,
    },
    {
      id: 'calendar' as const,
      title: 'Team calendar',
      description: '28-day leave schedule & reasons',
      badge: '28-day view',
      icon: CalendarDays,
      visible: structure?.hrShowCalendarBox ?? true,
    },
    {
      id: 'portfolio' as const,
      title: 'Employee portfolio',
      description: 'Leave balances, details & add staff',
      badge: `${employees.length} staff`,
      icon: Users,
      visible: structure?.hrShowPortfolioBox ?? true,
    },
    {
      id: 'holidays' as const,
      title: 'Public holidays',
      description: '2026–2027 observances & calendar',
      badge: `${holidays.length} holidays`,
      icon: Sparkles,
      visible: structure?.hrShowHolidaysBox ?? true,
    },
    {
      id: 'attendance' as const,
      title: 'Attendance',
      description: 'Register Book, logs & 1-click PDF',
      badge: `${employees.length} tracked`,
      icon: Clock,
      visible: structure?.hrShowAttendanceBox ?? true,
    },
    {
      id: 'notice' as const,
      title: 'Notice',
      description: 'Create, publish & manage circulars',
      badge: `${publishedNoticesCount} live`,
      icon: Bell,
      visible: structure?.hrShowNoticeBox ?? true,
    },
    {
      id: 'live_ip' as const,
      title: 'Live Office IP',
      description: '3D PC status & 192.168.2.x monitor',
      badge: `${onlinePcCount} online`,
      icon: Wifi,
      visible: Boolean(ipNodes && onChangeIpNodes),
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
            HR final approvals
          </h1>
          <p className="text-[14px] text-[#A8B7CE] mt-1.5">
            Click any section box below to sign off requests, view the calendar, inspect portfolios, or manage holidays.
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
            <div className="text-[13px] text-[#475569] font-medium">Waiting for HR</div>
            <div className="font-display font-bold text-[32px] text-[#071A3C] tabular-nums mt-2 leading-none">
              {waitingHrCount}
            </div>
            <div className="text-[12px] text-[#64748B] mt-2">Approved by team lead</div>
          </div>
          <div className="bg-white border border-[#EAE5DA] rounded-2xl px-5 py-4">
            <div className="text-[13px] text-[#475569] font-medium">Final approved</div>
            <div className="font-display font-bold text-[32px] text-[#071A3C] tabular-nums mt-2 leading-none">
              {approvedCount}
            </div>
            <div className="text-[12px] text-[#64748B] mt-2">Recorded in payroll &amp; calendar</div>
          </div>
          <div className="bg-white border border-[#EAE5DA] rounded-2xl px-5 py-4">
            <div className="text-[13px] text-[#475569] font-medium">Active employees</div>
            <div className="font-display font-bold text-[32px] text-[#071A3C] tabular-nums mt-2 leading-none">
              {employees.length}
            </div>
            <div className="text-[12px] text-[#64748B] mt-2 tabular-nums">
              {pendingLeadCount} awaiting team lead
            </div>
          </div>
        </section>
      )}

      {/* Interactive Heading Boxes */}
      {sectionBoxes.length === 0 ? (
        <div className="bg-white border border-[#EAE5DA] rounded-2xl p-8 text-center text-[13.5px] text-[#64748B]">
          All HR workspace modules are currently hidden from Control Panel.
        </div>
      ) : (
        <section
          aria-label="HR workspace sections"
          className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 ${
            sectionBoxes.length >= 7
              ? 'xl:grid-cols-7'
              : sectionBoxes.length === 6
              ? 'xl:grid-cols-6'
              : sectionBoxes.length === 5
              ? 'xl:grid-cols-5'
              : sectionBoxes.length === 4
              ? 'xl:grid-cols-4'
              : sectionBoxes.length === 3
              ? 'xl:grid-cols-3'
              : sectionBoxes.length === 2
              ? 'xl:grid-cols-2'
              : 'xl:grid-cols-1'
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
        {activeBox === 'approvals' && (
          <motion.section
            key="hr-box-approvals"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-[#EAE5DA] rounded-2xl p-6 sm:p-7"
          >
            {/* Header + Filters */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-5 border-b border-[#EFECE4]">
              <div>
                <h2 className="font-display font-bold text-[20px] text-[#071A3C]">
                  Approval queue
                </h2>
                <p className="text-[12.5px] text-[#64748B] mt-0.5">
                  Review forwarded requests and give final HR sign-off.
                </p>
              </div>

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
                            layoutId="hr-status-pill"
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
            </div>

            <div className="mt-5">
              {filteredRequests.length === 0 ? (
                <div className="rounded-xl bg-[#FAF8F2] border border-[#EAE5D9] p-8 text-center">
                  <CheckCircle2 className="w-6 h-6 text-[#0E7C5B] mx-auto mb-2" />
                  <div className="text-[14px] font-semibold text-[#0F1E36]">
                    No requests match this filter
                  </div>
                  <p className="text-[13px] text-[#64748B] mt-1">
                    Switch to All or another status tab to review historical requests.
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
                          {req.status === 'with_hr' ? (
                            <>
                              <input
                                type="text"
                                value={notes[req.id] || ''}
                                onChange={(e) =>
                                  setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                                }
                                placeholder="Optional HR approval note..."
                                className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2DDD1] text-[12.5px] text-[#0F1E36] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#C49E48]"
                              />
                              <div className="flex items-center gap-2 w-full">
                                <motion.button
                                  type="button"
                                  whileHover={{ y: -1, scale: 1.015 }}
                                  whileTap={{ scale: 0.97 }}
                                  onClick={() =>
                                    onHrDecision(req.id, 'approve', notes[req.id] || '')
                                  }
                                  className="flex-1 py-2 px-3.5 rounded-lg bg-[#C49E48] hover:bg-[#B58F3A] text-[#111827] text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  Final approve
                                </motion.button>
                                <motion.button
                                  type="button"
                                  whileHover={{ y: -1, scale: 1.015 }}
                                  whileTap={{ scale: 0.97 }}
                                  onClick={() =>
                                    onHrDecision(req.id, 'decline', notes[req.id] || '')
                                  }
                                  className="py-2 px-3.5 rounded-lg bg-white border border-[#E5D3D3] hover:bg-[#FEF2F2] text-[#B91C1C] text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  Decline
                                </motion.button>
                                <motion.button
                                  type="button"
                                  whileHover={{ scale: 1.06 }}
                                  whileTap={{ scale: 0.92 }}
                                  onClick={() => onDeleteRequest(req.id)}
                                  title="Delete leave entry"
                                  className="p-2 rounded-lg bg-white border border-[#E5E0D5] hover:bg-[#FEF2F2] text-[#64748B] hover:text-[#B91C1C] transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </motion.button>
                              </div>
                            </>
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
          </motion.section>
        )}

        {activeBox === 'calendar' && (
          <motion.div
            key="hr-box-calendar"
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
            key="hr-box-portfolio"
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
            key="hr-box-holidays"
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

        {activeBox === 'attendance' && (
          <motion.section
            key="hr-box-attendance"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-[#EAE5DA] rounded-2xl p-6 sm:p-7"
          >
            <HrAttendanceSection
              employees={employees}
              departments={departments}
              requests={requests}
              holidays={holidays}
              records={attendanceRecords}
              officeSettings={officeSettings}
              onUpsertAttendance={onUpsertAttendance}
              onBulkUpsertAttendance={onBulkUpsertAttendance}
              onDeleteAttendance={onDeleteAttendance}
            />
          </motion.section>
        )}

        {activeBox === 'notice' && (
          <motion.section
            key="hr-box-notice"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-[#EAE5DA] rounded-2xl p-6 sm:p-7"
          >
            <EmployeeNoticeSection
              notices={notices}
              readNoticeIds={readNoticeIds}
              onToggleNoticeRead={onToggleNoticeRead}
              onTogglePublishNotice={onTogglePublishNotice}
              onSaveNotice={onSaveNotice}
              onDeleteNotice={onDeleteNotice}
            />
          </motion.section>
        )}

        {activeBox === 'live_ip' && ipNodes && onChangeIpNodes && (
          <motion.section
            key="hr-box-live-ip"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-[#EAE5DA] rounded-2xl overflow-hidden flex flex-col min-h-[580px]"
          >
            <div className="px-4 py-2 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between gap-2">
              <span className="text-[12px] font-bold text-[#061A3A]">
                Live 3D Office &amp; LAN PC Monitor (192.168.2.x)
              </span>
              <button
                type="button"
                onClick={() => setShowHrIpPanel((v) => !v)}
                className="px-2.5 py-1 rounded-md border border-[#CBD5E1] bg-white hover:border-[#061A3A] text-[11px] font-semibold text-[#061A3A] cursor-pointer"
              >
                {showHrIpPanel ? 'Hide HR IP Panel' : 'Show HR IP Panel'}
              </button>
            </div>
            <div className="flex-1 flex flex-col xl:flex-row min-h-[520px]">
              <div className="flex-1 min-w-0 flex flex-col min-h-[520px]">
                <LiveOffice3DScene
                  employees={employees}
                  requests={requests}
                  records={attendanceRecords}
                  currentEmployee={employees[0]}
                  branchName="Mohakhali Branch"
                  ipNodes={ipNodes}
                  focusedStationRequest={focusedStationRequest}
                />
              </div>
              {showHrIpPanel && (
                <OfficeIpMonitorPanel
                  nodes={ipNodes}
                  onChangeNodes={onChangeIpNodes}
                  compactTitle="HR Live Presence"
                  onFocusStation={(stationId) =>
                    setFocusedStationRequest({ stationId, nonce: Date.now() })
                  }
                />
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>
      )}

      {/* Keep Portfolio Details Modal functional when clicking employee names from Approvals */}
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
        roleLabel="HR Office"
        currentPassword={hrPin}
        onClose={() => setShowPasswordModal(false)}
        onSave={(nextPassword) => onUpdatePins(teamLeadPin, nextPassword)}
      />
    </div>
  );
};
