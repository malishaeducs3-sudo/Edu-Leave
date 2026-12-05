import React, { useMemo, useState, useRef, useEffect } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Check, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Employee, LeaveRequest, LeaveType, PublicHoliday, WorkspaceConfig } from '../types/leave';
import { LEAVE_TYPES_ORDER, LEAVE_TYPE_META, TODAY_ISO } from '../data/seedData';
import {
  calculateEmployeeBalances,
  formatRequestDateRange,
  formatShortDate,
  getHoliday,
  getMonthGridDays,
  getMonthTitle,
  isPastDate,
  isSundayIso,
} from '../utils/leaveHelpers';

interface EmployeeOverviewProps {
  employee: Employee;
  employees: Employee[];
  requests: LeaveRequest[];
  holidays: PublicHoliday[];
  onSelectEmployee: (employeeId: string) => void;
  onSubmitLeave: (payload: {
    leaveType: LeaveType;
    dates: string[];
    reason: string;
    mode?: 'regular' | 'replace';
    replaceDutyDate?: string;
    coveringOfficerId?: string;
    coveringOfficerName?: string;
  }) => void;
  onWithdrawRequest: (requestId: string) => void;
  workspaceConfig?: WorkspaceConfig;
  selfOnlyMode?: boolean;
}

export const EmployeeOverview: React.FC<EmployeeOverviewProps> = ({
  employee,
  employees,
  requests,
  holidays,
  onSelectEmployee,
  onSubmitLeave,
  onWithdrawRequest,
  workspaceConfig,
  selfOnlyMode = false,
}) => {
  const showBalanceCards = workspaceConfig?.structure.showLeaveBalanceCards ?? true;
  const showHistoryBox = workspaceConfig?.structure.showLeaveHistoryBox ?? true;
  const balances = useMemo(
    () => calculateEmployeeBalances(employee, requests),
    [employee, requests]
  );

  const myRequests = useMemo(
    () =>
      requests
        .filter((r) => r.employeeId === employee.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [requests, employee.id]
  );

  const [selectedType, setSelectedType] = useState<LeaveType>('earn');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [empDropdownOpen, setEmpDropdownOpen] = useState(false);
  const [empDropdownSearch, setEmpDropdownSearch] = useState('');
  const empDropdownRef = useRef<HTMLDivElement>(null);

  const [coveringOfficerId, setCoveringOfficerId] = useState<string>('');
  const [coveringDropdownOpen, setCoveringDropdownOpen] = useState(false);
  const [coveringDropdownSearch, setCoveringDropdownSearch] = useState('');
  const coveringDropdownRef = useRef<HTMLDivElement>(null);

  const [dateMode, setDateMode] = useState<'pick' | 'replace'>('pick');
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [replaceDutyDate, setReplaceDutyDate] = useState<string>('');
  const [reason, setReason] = useState('');
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(10); // 10 = November
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );
  const [greetingPhase, setGreetingPhase] = useState<'hello' | 'help'>('hello');

  useEffect(() => {
    setGreetingPhase('hello');
    const timer = setTimeout(() => {
      setGreetingPhase('help');
    }, 2800);
    return () => clearTimeout(timer);
  }, [employee.id]);

  useEffect(() => {
    if (coveringOfficerId === employee.id) {
      setCoveringOfficerId('');
    }
  }, [employee.id, coveringOfficerId]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (empDropdownRef.current && !empDropdownRef.current.contains(e.target as Node)) {
        setEmpDropdownOpen(false);
      }
      if (coveringDropdownRef.current && !coveringDropdownRef.current.contains(e.target as Node)) {
        setCoveringDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filteredDropdownEmployees = useMemo(() => {
    const q = empDropdownSearch.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q)
    );
  }, [employees, empDropdownSearch]);

  const coveringOfficer = useMemo(
    () => employees.find((e) => e.id === coveringOfficerId) || null,
    [employees, coveringOfficerId]
  );

  const filteredCoveringEmployees = useMemo(() => {
    const q = coveringDropdownSearch.trim().toLowerCase();
    return employees.filter((e) => {
      if (e.id === employee.id) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q)
      );
    });
  }, [employees, employee.id, coveringDropdownSearch]);

  const existingLeaveDates = useMemo(() => {
    const map = new Map<string, LeaveRequest['status']>();
    for (const req of myRequests) {
      if (req.status === 'declined') continue;
      for (const d of req.dates) {
        map.set(d, req.status);
      }
    }
    return map;
  }, [myRequests]);

  const monthCells = useMemo(() => getMonthGridDays(calYear, calMonth), [calYear, calMonth]);

  const handlePrevMonth = () => {
    if (calMonth === 0) {
      setCalYear((y) => y - 1);
      setCalMonth(11);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calMonth === 11) {
      setCalYear((y) => y + 1);
      setCalMonth(0);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const handleDayClick = (iso: string) => {
    if (isPastDate(iso)) return;
    setFeedback(null);

    setSelectedDates((prev) =>
      prev.includes(iso) ? prev.filter((d) => d !== iso) : [...prev, iso].sort()
    );
  };

  const handleClearDates = () => {
    setSelectedDates([]);
    setReplaceDutyDate('');
    setFeedback(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedDates.length === 0) {
      setFeedback({ type: 'error', text: 'Please select at least one date on the calendar.' });
      return;
    }

    if (balances[selectedType].hasLimit) {
      const available = balances[selectedType].left;
      if (selectedDates.length > available) {
        setFeedback({
          type: 'error',
          text: `You only have ${available} ${LEAVE_TYPE_META[selectedType].label} day(s) left.`,
        });
        return;
      }
    }

    const overlapping = selectedDates.filter((d) => existingLeaveDates.has(d));
    if (overlapping.length > 0) {
      setFeedback({
        type: 'error',
        text: `You already have a leave request covering ${formatShortDate(overlapping[0])}.`,
      });
      return;
    }

    onSubmitLeave({
      leaveType: selectedType,
      dates: [...selectedDates].sort(),
      reason: reason.trim() || `${LEAVE_TYPE_META[selectedType].label} leave request`,
      mode: dateMode === 'replace' ? 'replace' : 'regular',
      replaceDutyDate: dateMode === 'replace' && replaceDutyDate ? replaceDutyDate : undefined,
      coveringOfficerId: coveringOfficer?.id || undefined,
      coveringOfficerName: coveringOfficer?.name || undefined,
    });

    setSelectedDates([]);
    setReplaceDutyDate('');
    setCoveringOfficerId('');
    setReason('');
    setFeedback({
      type: 'success',
      text:
        dateMode === 'replace'
          ? 'Replace leave request submitted to Team Leader for review.'
          : 'Leave request submitted to Team Leader for review.',
    });
  };

  const nameParts = employee.name.trim().split(/\s+/).filter(Boolean);
  const lastName = nameParts[nameParts.length - 1] || employee.name;
  const currentMeta = LEAVE_TYPE_META[selectedType];
  const currentBalance = balances[selectedType];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="bg-[#061A3A] rounded-2xl px-7 sm:px-9 py-7 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0 w-full">
          <div className="text-[11px] font-semibold tracking-[0.1em] text-[#C8A04B] uppercase mb-2">
            LEAVE MANAGEMENT · {employee.id}
          </div>
          <div className="relative overflow-hidden min-h-[38px] sm:min-h-[44px] flex items-center">
            <AnimatePresence mode="wait">
              {greetingPhase === 'hello' ? (
                <motion.h1
                  key={`hello-${employee.id}`}
                  initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
                  transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
                  className="font-display font-bold text-[28px] sm:text-[32px] leading-tight text-white"
                >
                  Hello, <span className="text-[#E5B95B]">{lastName}</span>
                </motion.h1>
              ) : (
                <motion.h1
                  key={`help-${employee.id}`}
                  initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
                  transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
                  className="font-display font-bold text-[28px] sm:text-[32px] leading-tight text-white"
                >
                  How can I help you?
                </motion.h1>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* 4 Leave Balance Cards */}
      {showBalanceCards && (
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {LEAVE_TYPES_ORDER.map((type) => {
          const meta = LEAVE_TYPE_META[type];
          const bal = balances[type];
          const takenPct =
            bal.hasLimit && bal.total > 0
              ? Math.min(100, (bal.taken / bal.total) * 100)
              : Math.min(100, bal.taken * 10);
          const pendingPct =
            bal.hasLimit && bal.total > 0
              ? Math.min(100 - takenPct, (bal.pending / bal.total) * 100)
              : Math.min(100 - takenPct, bal.pending * 10);

          return (
            <div
              key={type}
              className="elevated-white-card rounded-lg px-5 py-4 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-[#475569]">{meta.label}</span>
                <span className="text-[12px] text-[#64748B] tabular-nums">
                  {bal.hasLimit ? `Total ${bal.total}` : 'Days taken'}
                </span>
              </div>

              {bal.hasLimit ? (
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-display font-bold text-[32px] leading-none text-[#071A3C] tabular-nums">
                    {bal.left}
                  </span>
                  <span className="text-[13px] text-[#64748B]">days left</span>
                </div>
              ) : (
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-display font-bold text-[32px] leading-none text-[#071A3C] tabular-nums">
                    {bal.taken}
                  </span>
                  <span className="text-[13px] text-[#64748B]">
                    {bal.taken === 1 ? 'day taken' : 'days taken'}
                  </span>
                </div>
              )}

              <div className="h-1.5 w-full rounded-full bg-[#ECE8DD] overflow-hidden flex mt-3.5 mb-2.5">
                {takenPct > 0 && (
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${takenPct}%`, backgroundColor: meta.progressColor }}
                  />
                )}
                {pendingPct > 0 && (
                  <div
                    className="h-full bg-[#C89B3C] transition-all duration-300"
                    style={{ width: `${pendingPct}%` }}
                  />
                )}
              </div>

              <div className="flex items-center gap-3 text-[12px] text-[#64748B] tabular-nums">
                <span>
                  Taken <strong className="font-semibold text-[#0F1E36]">{bal.taken}</strong>
                </span>
                <span>
                  Pending <strong className="font-semibold text-[#0F1E36]">{bal.pending}</strong>
                </span>
              </div>
            </div>
          );
        })}
      </section>
      )}

      {/* Apply for Leave Card */}
      <section className="bg-white border border-[#EAE5DA] rounded-2xl p-6 sm:p-7">
        <div>
          <h2 className="font-display font-bold text-[20px] text-[#071A3C]">Apply for leave</h2>
          <p className="text-[13px] text-[#64748B] mt-0.5">
            Select your leave type, pick dates from the calendar, write your reason, and submit.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-7 mt-5">
          {/* Left Column: Leave Type + Employee Name + Covering Officer Name + Reason + Submit */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Leave Type Dropdown */}
              <div className="min-w-0">
                <label
                  htmlFor="leave-type-dropdown"
                  className="text-[12px] font-semibold text-[#0F1E36] h-5 mb-2 flex items-center truncate"
                >
                  Leave type
                </label>

                <div className="relative" ref={dropdownRef}>
                  <motion.button
                    id="leave-type-dropdown"
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={dropdownOpen}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => setDropdownOpen((o) => !o)}
                    className="w-full h-[44px] flex items-center justify-between gap-1.5 rounded-lg recessed-3d-field px-3 text-left transition-all cursor-pointer focus:outline-none"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: currentMeta.dotColor }}
                      />
                      <span className="text-[12.5px] font-semibold text-[#0F1E36] truncate">
                        {currentMeta.label}
                      </span>
                      <span className="text-[11px] text-[#64748B] tabular-nums shrink-0">
                        {currentBalance.hasLimit ? `(${currentBalance.left})` : `(${currentBalance.taken})`}
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#556378] shrink-0 transition-transform duration-150 ${
                        dropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </motion.button>

                  <AnimatePresence>
                    {dropdownOpen && (
                      <motion.div
                        role="listbox"
                        aria-label="Select leave type"
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute left-0 right-0 sm:min-w-[200px] mt-1.5 bg-white border border-[#E5E0D5] rounded-xl shadow-lg py-1.5 z-20 origin-top"
                      >
                        {LEAVE_TYPES_ORDER.map((type) => {
                          const meta = LEAVE_TYPE_META[type];
                          const bal = balances[type];
                          const isSelected = selectedType === type;
                          return (
                            <motion.button
                              key={type}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              whileTap={{ scale: 0.99 }}
                              onClick={() => {
                                setSelectedType(type);
                                setDropdownOpen(false);
                                setFeedback(null);
                              }}
                              className={`w-full flex items-center justify-between px-3.5 py-2 text-left transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#F5F8FF] text-[#081C3E]'
                                  : 'hover:bg-[#FAF8F2] text-[#0F1E36]'
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: meta.dotColor }}
                                />
                                <span className="text-[13px] font-semibold">{meta.label}</span>
                              </span>
                              <span className="flex items-center gap-2 text-[12px] text-[#64748B] tabular-nums">
                                <span>{bal.hasLimit ? `${bal.left} left` : `${bal.taken} taken`}</span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-[#081C3E]" />}
                              </span>
                            </motion.button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Employee Name Dropdown */}
              <div className="min-w-0">
                <label
                  htmlFor="employee-name-dropdown"
                  className="text-[12px] font-semibold text-[#0F1E36] h-5 mb-2 flex items-center truncate"
                >
                  Employee name
                </label>

                <div className="relative" ref={empDropdownRef}>
                  {selfOnlyMode ? (
                    <div
                      id="employee-name-dropdown"
                      className="w-full h-[44px] flex items-center justify-between gap-1.5 rounded-lg bg-[#F5F3EC] border border-[#E2DDD1] px-3 text-left select-none"
                      title={`${employee.name} (${employee.id})`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-[#081C3E] text-[#E5B95B] text-[9px] font-bold flex items-center justify-center shrink-0">
                          {employee.initials}
                        </span>
                        <span className="text-[12.5px] font-semibold text-[#0F1E36] truncate">
                          {employee.name}
                        </span>
                      </span>
                      <span className="text-[10.5px] font-semibold text-[#64748B] tabular-nums shrink-0">
                        {employee.id}
                      </span>
                    </div>
                  ) : (
                    <motion.button
                      id="employee-name-dropdown"
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={empDropdownOpen}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => setEmpDropdownOpen((o) => !o)}
                      className="w-full h-[44px] flex items-center justify-between gap-1.5 rounded-lg recessed-3d-field px-3 text-left transition-all cursor-pointer focus:outline-none"
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-[#EAF0F9] text-[#1E3A63] text-[9px] font-bold flex items-center justify-center shrink-0">
                          {employee.initials}
                        </span>
                        <span className="text-[12.5px] font-semibold text-[#0F1E36] truncate">
                          {employee.name}
                        </span>
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-[#556378] shrink-0 transition-transform duration-150 ${
                          empDropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </motion.button>
                  )}

                  <AnimatePresence>
                    {!selfOnlyMode && empDropdownOpen && (
                      <motion.div
                        role="listbox"
                        aria-label="Select employee name"
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute left-0 right-0 sm:min-w-[260px] mt-1.5 bg-white border border-[#E5E0D5] rounded-xl shadow-lg py-2 z-30 origin-top"
                      >
                        <div className="px-2.5 pb-2 border-b border-[#EFECE4]">
                          <div className="relative">
                            <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={empDropdownSearch}
                              onChange={(e) => setEmpDropdownSearch(e.target.value)}
                              placeholder="Search name or ID..."
                              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#FAF8F2] border border-[#E5E0D5] text-[12px] text-[#0F1E36] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#C49E48]"
                            />
                          </div>
                        </div>

                        <div className="max-h-56 overflow-y-auto py-1 space-y-0.5 px-1.5">
                          {filteredDropdownEmployees.map((emp) => {
                            const isSelected = emp.id === employee.id;
                            return (
                              <motion.button
                                key={emp.id}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                whileTap={{ scale: 0.985 }}
                                onClick={() => {
                                  onSelectEmployee(emp.id);
                                  setEmpDropdownOpen(false);
                                  setEmpDropdownSearch('');
                                  setFeedback(null);
                                }}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-[#F5F8FF] text-[#081C3E] font-semibold'
                                    : 'hover:bg-[#FAF8F2] text-[#0F1E36]'
                                }`}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <span className="w-6 h-6 rounded-full bg-[#EAF0F9] text-[#1E3A63] text-[10px] font-semibold flex items-center justify-center shrink-0">
                                    {emp.initials}
                                  </span>
                                  <span className="min-w-0">
                                    <span className="block text-[12.5px] truncate">{emp.name}</span>
                                    <span className="block text-[10.5px] text-[#64748B] font-normal tabular-nums truncate">
                                      {emp.id} · {emp.department}
                                    </span>
                                  </span>
                                </span>
                                {isSelected && (
                                  <Check className="w-3.5 h-3.5 text-[#081C3E] shrink-0" />
                                )}
                              </motion.button>
                            );
                          })}
                          {filteredDropdownEmployees.length === 0 && (
                            <div className="px-2 py-2.5 text-[12px] text-[#64748B] text-center">
                              No matching employee
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Covering Officer Name Dropdown */}
              <div className="min-w-0">
                <label
                  htmlFor="covering-officer-dropdown"
                  className="text-[12px] font-semibold text-[#0F1E36] h-5 mb-2 flex items-center truncate"
                  title="Covering Officer name"
                >
                  Covering Officer name
                </label>

                <div className="relative" ref={coveringDropdownRef}>
                  <motion.button
                    id="covering-officer-dropdown"
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={coveringDropdownOpen}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => setCoveringDropdownOpen((o) => !o)}
                    className="w-full h-[44px] flex items-center justify-between gap-1.5 rounded-lg recessed-3d-field px-3 text-left transition-all cursor-pointer focus:outline-none"
                  >
                    {coveringOfficer ? (
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-[#FBF0CE] text-[#9A7422] text-[9px] font-bold flex items-center justify-center shrink-0">
                          {coveringOfficer.initials}
                        </span>
                        <span className="text-[12.5px] font-semibold text-[#0F1E36] truncate">
                          {coveringOfficer.name}
                        </span>
                      </span>
                    ) : (
                      <span className="text-[12px] text-[#8E96A4] truncate">
                        Select colleague...
                      </span>
                    )}
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#556378] shrink-0 transition-transform duration-150 ${
                        coveringDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </motion.button>

                  <AnimatePresence>
                    {coveringDropdownOpen && (
                      <motion.div
                        role="listbox"
                        aria-label="Select covering officer name"
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute left-0 sm:left-auto sm:right-0 sm:min-w-[260px] w-full mt-1.5 bg-white border border-[#E5E0D5] rounded-xl shadow-lg py-2 z-30 origin-top"
                      >
                        <div className="px-2.5 pb-2 border-b border-[#EFECE4]">
                          <div className="relative">
                            <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={coveringDropdownSearch}
                              onChange={(e) => setCoveringDropdownSearch(e.target.value)}
                              placeholder="Search covering officer..."
                              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#FAF8F2] border border-[#E5E0D5] text-[12px] text-[#0F1E36] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#C49E48]"
                            />
                          </div>
                        </div>

                        <div className="max-h-56 overflow-y-auto py-1 space-y-0.5 px-1.5">
                          {coveringOfficerId && (
                            <button
                              type="button"
                              onClick={() => {
                                setCoveringOfficerId('');
                                setCoveringDropdownOpen(false);
                                setCoveringDropdownSearch('');
                              }}
                              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                            >
                              <span>Clear selection</span>
                              <X className="w-3 h-3" />
                            </button>
                          )}

                          {filteredCoveringEmployees.map((emp) => {
                            const isSelected = emp.id === coveringOfficerId;
                            return (
                              <motion.button
                                key={emp.id}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                whileTap={{ scale: 0.985 }}
                                onClick={() => {
                                  setCoveringOfficerId(emp.id);
                                  setCoveringDropdownOpen(false);
                                  setCoveringDropdownSearch('');
                                  setFeedback(null);
                                }}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-[#F5F8FF] text-[#081C3E] font-semibold'
                                    : 'hover:bg-[#FAF8F2] text-[#0F1E36]'
                                }`}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <span className="w-6 h-6 rounded-full bg-[#FBF0CE] text-[#9A7422] text-[10px] font-semibold flex items-center justify-center shrink-0">
                                    {emp.initials}
                                  </span>
                                  <span className="min-w-0">
                                    <span className="block text-[12.5px] truncate">{emp.name}</span>
                                    <span className="block text-[10.5px] text-[#64748B] font-normal tabular-nums truncate">
                                      {emp.id} · {emp.department}
                                    </span>
                                  </span>
                                </span>
                                {isSelected && (
                                  <Check className="w-3.5 h-3.5 text-[#081C3E] shrink-0" />
                                )}
                              </motion.button>
                            );
                          })}
                          {filteredCoveringEmployees.length === 0 && (
                            <div className="px-2 py-2.5 text-[12px] text-[#64748B] text-center">
                              No matching colleague
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            <label
              htmlFor="leave-reason"
              className="text-[13px] font-semibold text-[#0F1E36] mt-5 mb-2 block"
            >
              Reason
            </label>
            <textarea
              id="leave-reason"
              rows={5}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Write why you need leave (e.g. family event, medical appointment)"
              className="w-full rounded-lg recessed-3d-textarea px-4 py-3.5 text-[13.5px] text-[#0F1E36] placeholder:text-[#8690A0] focus:outline-none resize-y h-[140px] min-h-[140px] transition-all"
            />

            {selectedDates.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF8F2] border border-[#EAE4D7] px-3.5 py-2.5 text-[12.5px] text-[#334155]">
                <span>
                  Selected:{' '}
                  <strong className="font-semibold text-[#071A3C] tabular-nums">
                    {selectedDates.length} {selectedDates.length === 1 ? 'day' : 'days'}
                  </strong>{' '}
                  ({formatRequestDateRange(selectedDates)})
                  {dateMode === 'replace' && (
                    <span className="ml-1.5 text-[11px] font-semibold text-[#9A6B16]">
                      · Replace
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={handleClearDates}
                  className="inline-flex items-center gap-1 text-[12px] text-[#B91C1C] hover:underline font-medium cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear
                </button>
              </div>
            )}

            {feedback && (
              <div
                className={`mt-3 rounded-xl px-3.5 py-2.5 text-[12.5px] font-medium ${
                  feedback.type === 'error'
                    ? 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'
                    : 'bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <motion.button
              type="submit"
              whileHover={{ y: -1, scale: 1.01 }}
              whileTap={{ scale: 0.985 }}
              className="mt-4 w-full py-3 px-5 rounded-xl bg-[#C49E48] hover:bg-[#B58F3A] text-[#111827] text-[13.5px] font-semibold transition-colors cursor-pointer shadow-xs"
            >
              Submit
            </motion.button>
          </div>

          {/* Right Column: Dates & Interactive Calendar */}
          <div className="lg:col-span-6">
            <div className="h-5 mb-2 flex items-center justify-between">
              <div className="text-[12px] font-semibold text-[#0F1E36]">Dates</div>
              {selectedDates.length > 0 && (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={handleClearDates}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[11px] font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  Clear dates ({selectedDates.length})
                </motion.button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="h-[44px] inline-flex items-center recessed-3d-tray-white rounded-lg p-1 gap-1">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setDateMode('pick')}
                  className={`relative h-full min-w-[96px] justify-center px-4 rounded-md text-[12.5px] font-semibold transition-colors duration-200 cursor-pointer whitespace-nowrap flex items-center ${
                    dateMode === 'pick' ? 'text-white' : 'text-[#4F5D73] hover:text-[#081C3E]'
                  }`}
                >
                  {dateMode === 'pick' && (
                    <motion.span
                      layoutId="emp-date-mode"
                      animate={{ scaleX: [1.14, 0.97, 1], scaleY: [0.92, 1.02, 1] }}
                      transition={{
                        layout: { type: 'spring', stiffness: 170, damping: 16, mass: 1.15 },
                        duration: 0.42,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="absolute inset-0 rounded-md raised-3d-pill"
                    />
                  )}
                  <span className="relative z-10">Pick days</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setDateMode('replace')}
                  className={`relative h-full min-w-[96px] justify-center px-4 rounded-md text-[12.5px] font-semibold transition-colors duration-200 cursor-pointer whitespace-nowrap flex items-center ${
                    dateMode === 'replace' ? 'text-white' : 'text-[#4F5D73] hover:text-[#081C3E]'
                  }`}
                >
                  {dateMode === 'replace' && (
                    <motion.span
                      layoutId="emp-date-mode"
                      animate={{ scaleX: [1.14, 0.97, 1], scaleY: [0.92, 1.02, 1] }}
                      transition={{
                        layout: { type: 'spring', stiffness: 170, damping: 16, mass: 1.15 },
                        duration: 0.42,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="absolute inset-0 rounded-md raised-3d-pill"
                    />
                  )}
                  <span className="relative z-10">Replace</span>
                </motion.button>
              </div>
            </div>

            {/* Fixed-height helper strip prevents calendar/page vertical shift on Pick days <-> Replace toggle */}
            <div className="mt-2.5 h-[46px] rounded-lg bg-[#FAF8F2] border border-[#EAE4D7] px-3.5 flex items-center justify-between gap-2 overflow-hidden">
              {dateMode === 'replace' ? (
                <>
                  <span className="text-[12px] text-[#475569] truncate">
                    <span className="font-semibold text-[#0F1E36]">Replace duty:</span> Select off
                    dates below.
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <label
                      htmlFor="replace-duty-date"
                      className="text-[11.5px] font-medium text-[#64748B] whitespace-nowrap"
                    >
                      Duty worked:
                    </label>
                    <input
                      id="replace-duty-date"
                      type="date"
                      value={replaceDutyDate}
                      onChange={(e) => setReplaceDutyDate(e.target.value)}
                      className="px-2 py-1 rounded-md bg-white border border-[#E2DDD1] text-[12px] text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
                    />
                  </div>
                </>
              ) : (
                <span className="text-[12px] text-[#64748B] truncate">
                  Click one or more dates on the calendar below to select your leave days.
                </span>
              )}
            </div>

            {/* Monthly Calendar Picker */}
            <div className="bg-[#F7F4EB] border border-[#EAE4D7] rounded-2xl p-4 mt-3">
              <div className="flex items-center justify-between mb-3">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handlePrevMonth}
                  aria-label="Previous month"
                  className="w-7 h-7 rounded-full bg-white border border-[#E5E0D5] flex items-center justify-center text-[#475569] hover:text-[#081C3E] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </motion.button>
                <div className="text-[13.5px] font-semibold text-[#0F1E36]">
                  {getMonthTitle(calYear, calMonth)}
                </div>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleNextMonth}
                  aria-label="Next month"
                  className="w-7 h-7 rounded-full bg-white border border-[#E5E0D5] flex items-center justify-center text-[#475569] hover:text-[#081C3E] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </motion.button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                  <div
                    key={i}
                    className={`text-[11px] font-semibold py-1 ${
                      i === 0 ? 'text-[#9A7422]' : 'text-[#64748B]'
                    }`}
                  >
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {monthCells.map((cell, idx) => {
                  if (!cell.iso || cell.day === null) {
                    return <div key={idx} className="h-9" />;
                  }

                  const iso = cell.iso;
                  const past = isPastDate(iso);
                  const sunday = isSundayIso(iso);
                  const holiday = getHoliday(iso, holidays);
                  const isHolidayCell = sunday || Boolean(holiday);
                  const isToday = iso === TODAY_ISO;
                  const isSelected = selectedDates.includes(iso);
                  const existingStatus = existingLeaveDates.get(iso);

                  let cellClass =
                    'h-9 rounded-lg text-[12.5px] tabular-nums flex flex-col items-center justify-center relative transition-colors ';

                  if (isSelected) {
                    cellClass += 'bg-[#081C3E] text-white font-semibold cursor-pointer shadow-xs';
                  } else if (past) {
                    cellClass += isHolidayCell
                      ? 'bg-[#FBF0CE]/50 text-[#B4A378] cursor-not-allowed'
                      : 'text-[#B4B9C3] cursor-not-allowed';
                  } else if (isHolidayCell) {
                    cellClass +=
                      'bg-[#FBF0CE] text-[#9A7422] hover:bg-[#F5E4AF] font-semibold cursor-pointer border border-[#EEDB9E]';
                  } else if (isToday) {
                    cellClass +=
                      'border border-[#C49E48] bg-white text-[#0F1E36] font-semibold hover:bg-[#FAF8F2] cursor-pointer';
                  } else {
                    cellClass +=
                      'text-[#1E293B] hover:bg-white hover:shadow-2xs font-medium cursor-pointer';
                  }

                  const holidayTitle = holiday
                    ? `Public holiday: ${holiday.name} (Click to select for replace duty)`
                    : sunday
                    ? 'Sunday Holiday (Click to select for replace duty)'
                    : existingStatus
                    ? 'You already have leave on this date'
                    : iso;

                  return (
                    <motion.button
                      key={iso}
                      type="button"
                      disabled={past}
                      whileHover={!past ? { scale: 1.07 } : undefined}
                      whileTap={!past ? { scale: 0.91 } : undefined}
                      onClick={() => handleDayClick(iso)}
                      title={holidayTitle}
                      className={cellClass}
                    >
                      <span>{cell.day}</span>
                      {existingStatus && !isSelected && (
                        <span
                          className={`w-1 h-1 rounded-full absolute bottom-1 ${
                            existingStatus === 'approved' ? 'bg-[#0E7C5B]' : 'bg-[#C89B3C]'
                          }`}
                        />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 text-[11.5px] text-[#64748B]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#FBF0CE] border border-[#EEDB9E] inline-block" />
                Sundays & public holidays are marked as holidays and selectable for replace duty.
              </span>
            </div>
          </div>
        </form>
      </section>

      {/* Track my Leave — Single Unified Box List */}
      {showHistoryBox && (
      <section className="bg-white border border-[#EAE5DA] rounded-2xl p-6 sm:p-7">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-[19px] text-[#071A3C]">
            Track my Leave
          </h2>
          <span className="text-[12px] text-[#64748B] tabular-nums">
            {myRequests.length} {myRequests.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {myRequests.length === 0 ? (
          <div className="rounded-xl bg-[#FAF8F2] border border-[#EAE5D9] p-6 text-center text-[13.5px] text-[#64748B]">
            No leave requests submitted yet. Use the form above to apply.
          </div>
        ) : (
          <div className="rounded-xl bg-[#FAF8F2] border border-[#EAE5D9] divide-y divide-[#E7E2D6] overflow-hidden">
            {myRequests.map((req) => {
              const meta = LEAVE_TYPE_META[req.leaveType];
              const statusBadge =
                req.status === 'approved'
                  ? { label: 'Approved', cls: 'bg-[#E5F5EE] text-[#0E7C5B]' }
                  : req.status === 'with_hr'
                  ? { label: 'With HR', cls: 'bg-[#F6EFE0] text-[#9A6B16]' }
                  : req.status === 'pending_lead'
                  ? { label: 'With team lead', cls: 'bg-[#EBF0FA] text-[#1D4ED8]' }
                  : { label: 'Declined', cls: 'bg-[#FEE2E2] text-[#B91C1C]' };

              type StepState = 'done' | 'current' | 'declined' | 'todo';
              const step1: StepState = 'done';
              const step2: StepState =
                req.status === 'pending_lead'
                  ? 'current'
                  : req.status === 'declined' && (!req.leadReviewedAt || !req.hrReviewedAt)
                  ? 'declined'
                  : 'done';
              const step3: StepState =
                req.status === 'pending_lead'
                  ? 'todo'
                  : req.status === 'with_hr'
                  ? 'current'
                  : req.status === 'approved'
                  ? 'done'
                  : req.hrReviewedAt
                  ? 'declined'
                  : 'todo';
              const step4: StepState = req.status === 'approved' ? 'done' : 'todo';

              const dotColor = (state: StepState) =>
                state === 'done'
                  ? 'bg-[#0E7C5B]'
                  : state === 'current'
                  ? 'bg-[#C89B3C]'
                  : state === 'declined'
                  ? 'bg-[#DC2626]'
                  : 'bg-[#D6D1C6]';

              const lineColor = (nextState: StepState) =>
                nextState === 'done' || nextState === 'current'
                  ? 'bg-[#0E7C5B]'
                  : nextState === 'declined'
                  ? 'bg-[#FCA5A5]'
                  : 'bg-[#DDD8CC]';

              return (
                <div
                  key={req.id}
                  className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F5F2E8]/60 transition-colors"
                >
                  {/* Left Info */}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: meta.dotColor }}
                      />
                      <span className="text-[14px] font-semibold text-[#0F1E36]">
                        {meta.label} leave · {req.daysCount}{' '}
                        {req.daysCount === 1 ? 'day' : 'days'}
                      </span>
                      <span className="text-[12.5px] text-[#64748B]">
                        ({formatRequestDateRange(req.dates)})
                      </span>
                      {req.mode === 'replace' && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FBF0CE] text-[#9A7422] whitespace-nowrap">
                          Replace
                          {req.replaceDutyDate
                            ? ` · Duty ${formatShortDate(req.replaceDutyDate)}`
                            : ''}
                        </span>
                      )}
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${statusBadge.cls}`}
                      >
                        {statusBadge.label}
                      </span>
                    </div>

                    <div className="pl-5 text-[12.5px] text-[#475569] truncate">
                      Reason: {req.reason}
                    </div>

                    {req.coveringOfficerName && (
                      <div className="pl-5 text-[12px] text-[#334155]">
                        Covering Officer:{' '}
                        <span className="font-semibold text-[#0F1E36]">
                          {req.coveringOfficerName}
                        </span>
                      </div>
                    )}

                    {req.status === 'declined' && (req.hrNote || req.leadNote) && (
                      <div className="pl-5 text-[12px] text-[#B91C1C]">
                        Note: {req.hrNote || req.leadNote}
                      </div>
                    )}
                  </div>

                  {/* Right: Compact 4-step milestone stepper + optional withdraw */}
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="w-60 sm:w-64">
                      <div className="flex items-center px-3">
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotColor(step1)}`} />
                        <div className={`h-0.5 flex-1 ${lineColor(step2)}`} />
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotColor(step2)}`} />
                        <div className={`h-0.5 flex-1 ${lineColor(step3)}`} />
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotColor(step3)}`} />
                        <div className={`h-0.5 flex-1 ${lineColor(step4)}`} />
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotColor(step4)}`} />
                      </div>
                      <div className="grid grid-cols-4 text-[10.5px] text-[#475569] mt-1 text-center leading-tight">
                        <span className="font-medium text-[#0F1E36]">Submitted</span>
                        <span className="font-medium text-[#0F1E36]">Team lead</span>
                        <span className={step3 !== 'todo' ? 'font-medium text-[#0F1E36]' : 'text-[#8C94A2]'}>
                          HR
                        </span>
                        <span className={step4 === 'done' ? 'font-medium text-[#0F1E36]' : 'text-[#8C94A2]'}>
                          Approved
                        </span>
                      </div>
                    </div>

                    {req.status === 'pending_lead' && (
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => onWithdrawRequest(req.id)}
                        className="text-[12px] text-[#B91C1C] hover:underline font-medium shrink-0 cursor-pointer"
                      >
                        Withdraw
                      </motion.button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      )}
    </div>
  );
};
