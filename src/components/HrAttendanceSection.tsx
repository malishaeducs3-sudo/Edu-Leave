import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AttendanceRecord,
  Employee,
  EmployeeBranch,
  LeaveRequest,
  OfficeHoursSettings,
  PublicHoliday,
} from '../types/leave';
import {
  calcDurationLabel,
  classifyInTime,
  computeEmployeeMonthlySummary,
  formatTime12h,
  formatYearMonthLabel,
  getCutoffMinutesFromSettings,
  getDatesInRange,
  getLiveTodayIso,
  getMonthDates,
  getOfficeHoursLabels,
  getWeekdayShort,
  parseFlexibleTimeInput,
} from '../utils/attendanceHelpers';
import { downloadEmployeeMonthlyAttendancePdf } from '../utils/attendancePdf';
import { formatShortDate, isSundayIso } from '../utils/leaveHelpers';

interface HrAttendanceSectionProps {
  employees: Employee[];
  departments: string[];
  requests: LeaveRequest[];
  holidays: PublicHoliday[];
  records: AttendanceRecord[];
  officeSettings?: OfficeHoursSettings;
  onUpsertAttendance: (record: AttendanceRecord) => void;
  onBulkUpsertAttendance: (records: AttendanceRecord[]) => void;
  onDeleteAttendance: (employeeId: string, date: string) => void;
}

type RegisterRowFilter = 'all' | 'missing' | 'late_or_grace';

function shiftIsoDate(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return getLiveTodayIso();
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

interface KhataTimeCellProps {
  value: string;
  context: 'in' | 'out';
  placeholder?: string;
  inputRef?: (el: HTMLInputElement | null) => void;
  onCommit: (hhmm: string) => void;
  onEnterAdvance?: () => void;
  ariaLabel: string;
  compact?: boolean;
}

const KhataTimeCell: React.FC<KhataTimeCellProps> = ({
  value,
  context,
  placeholder,
  inputRef,
  onCommit,
  onEnterAdvance,
  ariaLabel,
  compact = false,
}) => {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState('');
  const [invalidFlash, setInvalidFlash] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(value ? formatTime12h(value) : '');
    }
  }, [value, focused]);

  const commitDraft = (raw: string): boolean => {
    const trimmed = raw.trim();
    if (!trimmed) {
      if (value) onCommit('');
      return true;
    }
    const parsed = parseFlexibleTimeInput(trimmed, context);
    if (!parsed) {
      setInvalidFlash(true);
      setTimeout(() => setInvalidFlash(false), 900);
      return false;
    }
    if (parsed !== value) {
      onCommit(parsed);
    }
    return true;
  };

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="text"
      aria-label={ariaLabel}
      placeholder={placeholder ?? (context === 'in' ? '8:00' : '4:15')}
      value={focused ? draft : value ? formatTime12h(value) : ''}
      onFocus={(e) => {
        setFocused(true);
        setDraft(value ? formatTime12h(value).replace(/\s*(AM|PM)$/i, '') : '');
        requestAnimationFrame(() => e.target.select());
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        const ok = commitDraft(draft);
        setFocused(false);
        if (!ok) {
          setDraft(value ? formatTime12h(value) : '');
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const ok = commitDraft(draft);
          if (ok) {
            setFocused(false);
            onEnterAdvance?.();
          }
        } else if (e.key === 'Escape') {
          setDraft(value ? formatTime12h(value) : '');
          setFocused(false);
          (e.target as HTMLInputElement).blur();
        }
      }}
      className={`${
        compact ? 'w-[96px] px-2 py-1 text-[12px]' : 'w-[108px] px-2.5 py-1.5 text-[12.5px]'
      } rounded-lg border font-medium tabular-nums transition-colors focus:outline-none ${
        invalidFlash
          ? 'bg-[#FEE2E2] border-[#DC2626] text-[#991B1B]'
          : focused
          ? 'bg-white border-[#C49635] text-[#061A3A] ring-2 ring-[#C49635]/20'
          : value
          ? 'bg-[#FAF8F2] border-[#E2DDD1] text-[#0F1E36] hover:border-[#C49E48]'
          : 'bg-white border-dashed border-[#D6D0C2] text-[#64748B] hover:border-[#C49E48]'
      }`}
    />
  );
};

export const HrAttendanceSection: React.FC<HrAttendanceSectionProps> = ({
  employees,
  requests,
  holidays,
  records,
  officeSettings,
  onUpsertAttendance,
  onBulkUpsertAttendance,
  onDeleteAttendance,
}) => {
  const liveTodayIso = useMemo(() => getLiveTodayIso(), []);
  const cutoffMinutes = useMemo(
    () => getCutoffMinutesFromSettings(officeSettings),
    [officeSettings]
  );
  const officeLabels = useMemo(() => getOfficeHoursLabels(officeSettings), [officeSettings]);

  const [selectedMonth, setSelectedMonth] = useState<string>(liveTodayIso.slice(0, 7));
  const [fromDate, setFromDate] = useState<string>(liveTodayIso);
  const [toDate, setToDate] = useState<string>(liveTodayIso);

  // Register Book workflow states
  const [selectedBranch, setSelectedBranch] = useState<'all' | EmployeeBranch>('all');
  const [selectedEmployeeFilter, setSelectedEmployeeFilter] = useState<string>('all');
  const [registerFilter, setRegisterFilter] = useState<RegisterRowFilter>('all');
  const defaultOutTime = officeSettings?.endTime || '16:15';

  const [selectedEmpModalId, setSelectedEmpModalId] = useState<string | null>(null);
  const [generatingEmpPdfId, setGeneratingEmpPdfId] = useState<string | null>(null);

  const inRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const outRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const modalInRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const isSingleDayMode = fromDate === toDate;
  const activeDates = useMemo(() => getDatesInRange(fromDate, toDate, 62), [fromDate, toDate]);

  const handleSetSingleDate = (iso: string) => {
    if (!iso) return;
    setFromDate(iso);
    setToDate(iso);
    const nextYm = iso.slice(0, 7);
    if (nextYm !== selectedMonth) {
      setSelectedMonth(nextYm);
    }
  };

  const holidayMap = useMemo(
    () => new Map(holidays.map((h) => [h.date, h.name])),
    [holidays]
  );

  const recordMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const r of records) {
      map.set(`${r.employeeId}_${r.date}`, r);
    }
    return map;
  }, [records]);

  const approvedLeaveKeySet = useMemo(() => {
    const set = new Set<string>();
    for (const req of requests) {
      if (req.status !== 'approved') continue;
      for (const d of req.dates) {
        set.add(`${req.employeeId}_${d}`);
      }
    }
    return set;
  }, [requests]);

  const branchEmployees = useMemo(() => {
    if (selectedBranch === 'all') return employees;
    return employees.filter((e) => (e.branch || 'Mohakhali Branch') === selectedBranch);
  }, [employees, selectedBranch]);

  useEffect(() => {
    if (
      selectedEmployeeFilter !== 'all' &&
      !branchEmployees.some((e) => e.id === selectedEmployeeFilter)
    ) {
      setSelectedEmployeeFilter('all');
    }
  }, [branchEmployees, selectedEmployeeFilter]);

  const focusedSingleEmployee = useMemo(
    () =>
      selectedEmployeeFilter !== 'all'
        ? branchEmployees.find((e) => e.id === selectedEmployeeFilter) || null
        : null,
    [branchEmployees, selectedEmployeeFilter]
  );

  // Build Register Book rows based on activeDates + selected branch + selected employee
  interface RegisterRow {
    key: string;
    employee: Employee;
    date: string;
    record?: AttendanceRecord;
    onLeave: boolean;
    holidayName?: string;
    sunday: boolean;
  }

  const allRegisterRows = useMemo<RegisterRow[]>(() => {
    const list: RegisterRow[] = [];
    if (focusedSingleEmployee) {
      for (const iso of activeDates) {
        const key = `${focusedSingleEmployee.id}_${iso}`;
        list.push({
          key,
          employee: focusedSingleEmployee,
          date: iso,
          record: recordMap.get(key),
          onLeave: approvedLeaveKeySet.has(key),
          holidayName: holidayMap.get(iso),
          sunday: isSundayIso(iso),
        });
      }
    } else {
      const orderedDates = isSingleDayMode ? activeDates : [...activeDates].reverse();
      for (const iso of orderedDates) {
        for (const emp of branchEmployees) {
          const key = `${emp.id}_${iso}`;
          list.push({
            key,
            employee: emp,
            date: iso,
            record: recordMap.get(key),
            onLeave: approvedLeaveKeySet.has(key),
            holidayName: holidayMap.get(iso),
            sunday: isSundayIso(iso),
          });
        }
      }
    }
    return list;
  }, [
    focusedSingleEmployee,
    branchEmployees,
    activeDates,
    isSingleDayMode,
    recordMap,
    approvedLeaveKeySet,
    holidayMap,
  ]);

  const visibleRegisterRows = useMemo(() => {
    if (registerFilter === 'all') return allRegisterRows;
    if (registerFilter === 'missing') {
      return allRegisterRows.filter(
        (row) => !row.record?.inTime && !row.onLeave && !row.sunday && !row.holidayName
      );
    }
    return allRegisterRows.filter((row) => {
      if (!row.record?.inTime) return false;
      const st = classifyInTime(row.record.inTime, cutoffMinutes);
      return st === 'late';
    });
  }, [allRegisterRows, registerFilter, cutoffMinutes]);

  const registerScopeStats = useMemo(() => {
    let logged = 0;
    let onTime = 0;
    let within15 = 0;
    let late = 0;
    let onLeave = 0;
    let missing = 0;
    for (const row of allRegisterRows) {
      if (row.record?.inTime) {
        logged++;
        const st = classifyInTime(row.record.inTime, cutoffMinutes);
        if (st === 'on_time') onTime++;
        else if (st === 'within_15') within15++;
        else if (st === 'late') late++;
      } else if (row.onLeave) {
        onLeave++;
      } else if (!row.sunday && !row.holidayName) {
        missing++;
      }
    }
    return {
      total: allRegisterRows.length,
      logged,
      onTime,
      within15,
      late,
      onLeave,
      missing,
    };
  }, [allRegisterRows, cutoffMinutes]);

  // 4 KPI Cards dynamically reflect current range
  const kpiTotals = useMemo(() => {
    const present = registerScopeStats.logged;
    const onTime = registerScopeStats.onTime;
    const within15 = registerScopeStats.within15;
    const late = registerScopeStats.late;
    const leave = registerScopeStats.onLeave;
    return {
      present,
      onTime,
      within15,
      late,
      leave,
      onTimePct: present > 0 ? Math.round((onTime / present) * 100) : 0,
      within15Pct: present > 0 ? Math.round((within15 / present) * 100) : 0,
      latePct: present > 0 ? Math.round((late / present) * 100) : 0,
      scopeNote: focusedSingleEmployee
        ? focusedSingleEmployee.name
        : selectedBranch !== 'all'
        ? `${branchEmployees.length} staff · ${selectedBranch}`
        : `${branchEmployees.length} staff`,
    };
  }, [registerScopeStats, focusedSingleEmployee, selectedBranch, branchEmployees.length]);

  const modalEmployee = useMemo(
    () =>
      selectedEmpModalId ? employees.find((e) => e.id === selectedEmpModalId) || null : null,
    [employees, selectedEmpModalId]
  );

  const handleDownloadSingleEmployeePdf = async (emp: Employee) => {
    if (generatingEmpPdfId) return;
    setGeneratingEmpPdfId(emp.id);
    try {
      await downloadEmployeeMonthlyAttendancePdf({
        employee: emp,
        month: selectedMonth,
        records,
        requests,
        holidays,
      });
    } finally {
      setGeneratingEmpPdfId(null);
    }
  };

  const handleQuickFillEmployeeMonth = (emp: Employee) => {
    const dates = getMonthDates(selectedMonth);
    const approvedDates = new Set<string>();
    for (const r of requests) {
      if (r.employeeId === emp.id && r.status === 'approved') {
        for (const d of r.dates) approvedDates.add(d);
      }
    }
    const existingDates = new Set(
      records
        .filter((r) => r.employeeId === emp.id && r.date.startsWith(selectedMonth))
        .map((r) => r.date)
    );
    const toAdd: AttendanceRecord[] = [];
    for (const iso of dates) {
      if (isSundayIso(iso) || holidayMap.has(iso) || approvedDates.has(iso) || existingDates.has(iso)) {
        continue;
      }
      toAdd.push({
        id: `${emp.id}_${iso}`,
        employeeId: emp.id,
        date: iso,
        inTime: '08:15',
        outTime: defaultOutTime || '16:15',
      });
    }
    if (toAdd.length > 0) {
      onBulkUpsertAttendance(toAdd);
    }
  };

  const focusNextRegisterCell = (currentKey: string) => {
    const idx = visibleRegisterRows.findIndex((r) => r.key === currentKey);
    if (idx === -1) return;
    const nextRow = visibleRegisterRows[idx + 1];
    if (nextRow) {
      inRefs.current[nextRow.key]?.focus();
    }
  };

  return (
    <div className="space-y-5">
      {/* 3-CARD PUNCTUALITY KPI STRIP */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FAF8F2] border border-[#EAE5D9] rounded-2xl px-5 py-4">
          <div className="flex items-center justify-between text-[12.5px] font-medium text-[#475569]">
            <span>On Time (Up to {officeLabels.graceCutoffLabel})</span>
            <CheckCircle2 className="w-4 h-4 text-[#0E7C5B]" />
          </div>
          <div className="font-display font-bold text-[30px] text-[#0E7C5B] tabular-nums mt-2 leading-none">
            {kpiTotals.onTime}
          </div>
          <div className="text-[12px] text-[#64748B] mt-2 tabular-nums">
            {kpiTotals.onTimePct}% on time (≤{officeLabels.graceCutoffLabel})
          </div>
        </div>

        <div className="bg-[#FAF8F2] border border-[#EAE5D9] rounded-2xl px-5 py-4">
          <div className="flex items-center justify-between text-[12.5px] font-medium text-[#475569]">
            <span>Late Arrivals</span>
            <AlertTriangle className="w-4 h-4 text-[#B91C1C]" />
          </div>
          <div className="font-display font-bold text-[30px] text-[#B91C1C] tabular-nums mt-2 leading-none">
            {kpiTotals.late}
          </div>
          <div className="text-[12px] text-[#64748B] mt-2 tabular-nums">
            {kpiTotals.latePct}% late check-ins
          </div>
        </div>

        <div className="bg-[#FAF8F2] border border-[#EAE5D9] rounded-2xl px-5 py-4">
          <div className="flex items-center justify-between text-[12.5px] font-medium text-[#475569]">
            <span>Total Logged Check-Ins</span>
            <CalendarCheck2 className="w-4 h-4 text-[#071A3C]" />
          </div>
          <div className="font-display font-bold text-[30px] text-[#071A3C] tabular-nums mt-2 leading-none">
            {kpiTotals.present}
          </div>
          <div className="text-[12px] text-[#64748B] mt-2 tabular-nums truncate">
            Office: {officeLabels.rangeLabel} · {kpiTotals.scopeNote}
          </div>
        </div>
      </section>

      {/* VIEW 1: REGISTER BOOK */}
      <div className="space-y-4">
        {/* LIVE DATE RANGE & ENTRY PREFERENCES */}
        <div className="bg-white border border-[#EAE5DA] rounded-2xl p-4 sm:p-5 space-y-3.5">
          {/* Moved Date Controls: Live Today + From/To Calendar + Last 7 Days + This Month */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleSetSingleDate(liveTodayIso)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[12px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  fromDate === liveTodayIso && toDate === liveTodayIso
                    ? 'bg-[#081C3E] border-[#081C3E] text-white'
                    : 'bg-[#FAF8F2] border-[#E2DDD1] text-[#0F1E36] hover:border-[#C49E48]'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 text-[#C8A04B]" />
                Live Today ({formatShortDate(liveTodayIso)})
              </button>

              {/* Single Day Stepper OR Range Picker: From -> To */}
              <div className="inline-flex flex-wrap items-center gap-1.5 bg-[#FAF8F2] border border-[#E2DDD1] rounded-xl px-2 py-1">
                <button
                  type="button"
                  onClick={() => handleSetSingleDate(shiftIsoDate(fromDate, -1))}
                  title="Previous day"
                  aria-label="Previous day"
                  className="p-1 rounded-lg text-[#556378] hover:text-[#081C3E] hover:bg-white cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11.5px] font-semibold text-[#64748B]">From</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => {
                    const next = e.target.value;
                    if (!next) return;
                    setFromDate(next);
                    if (next > toDate) setToDate(next);
                    const nextYm = next.slice(0, 7);
                    if (nextYm !== selectedMonth) setSelectedMonth(nextYm);
                  }}
                  aria-label="From date"
                  className="bg-transparent text-[12px] font-semibold text-[#0F1E36] tabular-nums focus:outline-none"
                />
                <span className="text-[11.5px] font-semibold text-[#64748B]">To</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => {
                    const next = e.target.value;
                    if (!next) return;
                    setToDate(next);
                    if (next < fromDate) setFromDate(next);
                  }}
                  aria-label="To date"
                  className="bg-transparent text-[12px] font-semibold text-[#0F1E36] tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleSetSingleDate(shiftIsoDate(toDate, 1))}
                  title="Next day"
                  aria-label="Next day"
                  className="p-1 rounded-lg text-[#556378] hover:text-[#081C3E] hover:bg-white cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Quick Multi-Day Presets */}
              <button
                type="button"
                onClick={() => {
                  setFromDate(shiftIsoDate(liveTodayIso, -6));
                  setToDate(liveTodayIso);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-[#FAF8F2] border border-[#E2DDD1] hover:border-[#C49E48] text-[11.5px] font-semibold text-[#334155] cursor-pointer whitespace-nowrap"
              >
                Last 7 Days
              </button>
              <button
                type="button"
                onClick={() => {
                  const mDates = getMonthDates(liveTodayIso.slice(0, 7));
                  if (mDates.length > 0) {
                    setFromDate(mDates[0]);
                    setToDate(liveTodayIso);
                  }
                }}
                className="px-2.5 py-1.5 rounded-xl bg-[#FAF8F2] border border-[#E2DDD1] hover:border-[#C49E48] text-[11.5px] font-semibold text-[#334155] cursor-pointer whitespace-nowrap"
              >
                This Month
              </button>
            </div>

            {/* Right slot: Employee Name Dropdown (replaces Showing 2 Dec text) */}
            <div className="flex flex-wrap items-center gap-2">
              {isSingleDayMode && holidayMap.has(fromDate) && (
                <span className="text-[11.5px] text-[#9A7422] font-semibold">
                  Holiday: {holidayMap.get(fromDate)}
                </span>
              )}
              {isSingleDayMode && isSundayIso(fromDate) && (
                <span className="text-[11.5px] text-[#64748B] font-semibold">
                  Sunday Off
                </span>
              )}
              <select
                value={selectedEmployeeFilter}
                onChange={(e) => setSelectedEmployeeFilter(e.target.value)}
                aria-label="Filter by employee name"
                className="px-3 py-1.5 rounded-lg recessed-3d-field text-[12px] font-semibold text-[#0F1E36] focus:outline-none focus:border-[#C49635] max-w-[220px] cursor-pointer"
              >
                <option value="all">All</option>
                {branchEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Live Progress Filter + Branch Selector */}
          <div className="pt-3 border-t border-[#F1EDE4] flex flex-wrap items-center justify-between gap-2.5 text-[12px]">
            <div className="inline-flex items-center bg-[#FAF8F2] border border-[#E2DDD1] rounded-xl p-0.5 gap-0.5">
              <button
                type="button"
                onClick={() => setRegisterFilter('all')}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  registerFilter === 'all'
                    ? 'bg-[#081C3E] text-white'
                    : 'text-[#556378] hover:text-[#081C3E]'
                }`}
              >
                All ({registerScopeStats.total})
              </button>
              <button
                type="button"
                onClick={() => setRegisterFilter('missing')}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  registerFilter === 'missing'
                    ? 'bg-[#081C3E] text-white'
                    : 'text-[#556378] hover:text-[#081C3E]'
                }`}
              >
                Remaining ({registerScopeStats.missing})
              </button>
              <button
                type="button"
                onClick={() => setRegisterFilter('late_or_grace')}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  registerFilter === 'late_or_grace'
                    ? 'bg-[#081C3E] text-white'
                    : 'text-[#556378] hover:text-[#081C3E]'
                }`}
              >
                Late ({registerScopeStats.late})
              </button>
            </div>

            {/* Right slot: Mohakhali Branch / Banani Branch Switcher */}
            <div
              role="group"
              aria-label="Filter by branch"
              className="inline-flex items-center recessed-3d-tray-white rounded-lg p-0.5 gap-0.5"
            >
              {(
                [
                  { id: 'all', label: 'All Branches' },
                  { id: 'Mohakhali Branch', label: 'Mohakhali Branch' },
                  { id: 'Banani Branch', label: 'Banani Branch' },
                ] as const
              ).map((branchOpt) => {
                const isActive = selectedBranch === branchOpt.id;
                return (
                  <button
                    key={branchOpt.id}
                    type="button"
                    onClick={() => setSelectedBranch(branchOpt.id)}
                    className={`relative px-2.5 py-1 rounded-md text-[11.5px] font-semibold cursor-pointer whitespace-nowrap transition-colors duration-200 ${
                      isActive ? 'text-white' : 'text-[#4F5D73] hover:text-[#081C3E]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="hr-branch-pill"
                        animate={{ scaleX: [1.14, 0.97, 1], scaleY: [0.92, 1.02, 1] }}
                        transition={{
                          layout: { type: 'spring', stiffness: 170, damping: 16, mass: 1.15 },
                          duration: 0.42,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="absolute inset-0 rounded-md raised-3d-pill"
                      />
                    )}
                    <span className="relative z-10">{branchOpt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* REGISTER BOOK TABLE */}
        <div className="border border-[#EAE5DA] rounded-2xl overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF8F2] border-b border-[#EAE5DA] text-[11.5px] font-semibold text-[#64748B]">
                  <th className="py-2.5 px-3 w-10 text-center">#</th>
                  {(!isSingleDayMode || focusedSingleEmployee) && (
                    <th className="py-2.5 px-3">Date</th>
                  )}
                  <th className="py-2.5 px-3">Employee</th>
                  <th className="py-2.5 px-3">In Time</th>
                  <th className="py-2.5 px-3">Out Time</th>
                  <th className="py-2.5 px-3">Worked</th>
                  <th className="py-2.5 px-3">Punctuality Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE4] text-[13px]">
                {visibleRegisterRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={!isSingleDayMode || focusedSingleEmployee ? 7 : 6}
                      className="py-10 text-center text-[#64748B]"
                    >
                      {registerFilter === 'missing'
                        ? 'এই রেঞ্জে বাকি কোনো হাজিরা নেই — সব ইনপুট সম্পন্ন হয়েছে!'
                        : 'No attendance entries match your current selection.'}
                    </td>
                  </tr>
                ) : (
                  visibleRegisterRows.map((row, index) => {
                    const { employee: emp, date: iso, record: rec, onLeave, holidayName, sunday } =
                      row;
                    const inTime = rec?.inTime || '';
                    const outTime = rec?.outTime || '';
                    const note = rec?.note || '';
                    const status = inTime ? classifyInTime(inTime, cutoffMinutes) : 'absent';

                    const badge = inTime
                      ? status === 'on_time'
                        ? { label: 'On Time', cls: 'bg-[#E5F5EE] text-[#0E7C5B]' }
                        : { label: 'Late', cls: 'bg-[#FEE2E2] text-[#B91C1C]' }
                      : onLeave
                      ? { label: 'Approved Leave', cls: 'bg-[#EBF0FA] text-[#1D4ED8]' }
                      : holidayName
                      ? { label: `Holiday: ${holidayName}`, cls: 'bg-[#FBF0CE] text-[#9A7422]' }
                      : sunday
                      ? { label: 'Sunday Off', cls: 'bg-[#F8FAFC] text-[#94A3B8]' }
                      : { label: 'Not Logged', cls: 'bg-[#F1F5F9] text-[#64748B]' };

                    return (
                      <tr
                        key={row.key}
                        className={`transition-colors ${
                          onLeave && !inTime
                            ? 'bg-[#F8FAFF]'
                            : sunday && !inTime
                            ? 'bg-[#FAFAFA]'
                            : 'hover:bg-[#FAF8F2]/70'
                        }`}
                      >
                        <td className="py-2 px-3 text-center text-[11.5px] font-semibold text-[#94A3B8] tabular-nums">
                          {index + 1}
                        </td>

                        {(!isSingleDayMode || focusedSingleEmployee) && (
                          <td className="py-2 px-3 whitespace-nowrap">
                            <div className="font-semibold text-[#0F1E36] tabular-nums">
                              {formatShortDate(iso)}
                              {iso === liveTodayIso && (
                                <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#E5F5EE] text-[#0E7C5B] text-[10px] font-semibold">
                                  Today
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#64748B]">
                              {getWeekdayShort(iso)}
                            </div>
                          </td>
                        )}

                          <td className="py-2 px-3">
                            <button
                              type="button"
                              onClick={() => setSelectedEmpModalId(emp.id)}
                              className="font-semibold text-[#0F1E36] hover:text-[#B38628] text-left cursor-pointer"
                            >
                              {emp.name}
                            </button>
                            <div className="text-[11px] text-[#64748B] tabular-nums">
                              {emp.id} · {emp.department}
                            </div>
                          </td>

                          <td className="py-2 px-3">
                            <KhataTimeCell
                              value={inTime}
                              context="in"
                              ariaLabel={`${emp.name} ${iso} in time`}
                              inputRef={(el) => {
                                inRefs.current[row.key] = el;
                              }}
                              onEnterAdvance={() => focusNextRegisterCell(row.key)}
                              onCommit={(hhmm) => {
                                if (!hhmm && !outTime) {
                                  onDeleteAttendance(emp.id, iso);
                                  return;
                                }
                                onUpsertAttendance({
                                  id: `${emp.id}_${iso}`,
                                  employeeId: emp.id,
                                  date: iso,
                                  inTime: hhmm,
                                  outTime: outTime || (hhmm ? defaultOutTime : ''),
                                  note,
                                });
                              }}
                            />
                          </td>

                          <td className="py-2 px-3">
                            <KhataTimeCell
                              value={outTime}
                              context="out"
                              ariaLabel={`${emp.name} ${iso} out time`}
                              inputRef={(el) => {
                                outRefs.current[row.key] = el;
                              }}
                              onEnterAdvance={() => focusNextRegisterCell(row.key)}
                              onCommit={(hhmm) => {
                                if (!inTime && !hhmm) {
                                  onDeleteAttendance(emp.id, iso);
                                  return;
                                }
                                onUpsertAttendance({
                                  id: `${emp.id}_${iso}`,
                                  employeeId: emp.id,
                                  date: iso,
                                  inTime: inTime || '08:15',
                                  outTime: hhmm,
                                  note,
                                });
                              }}
                            />
                          </td>

                          <td className="py-2 px-3 text-[12px] font-medium text-[#475569] tabular-nums whitespace-nowrap">
                            {inTime && outTime ? calcDurationLabel(inTime, outTime) : '—'}
                          </td>

                          <td className="py-2 px-3 whitespace-nowrap">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      {/* INDIVIDUAL EMPLOYEE MONTHLY TIMECARD MODAL */}
      <AnimatePresence>
        {modalEmployee && (
          <motion.div
            key="attendance-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setSelectedEmpModalId(null)}
            className="fixed inset-0 z-50 bg-[#061A3A]/60 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={`${modalEmployee.name} monthly timecard`}
          >
            {(() => {
              const summary = computeEmployeeMonthlySummary(
                modalEmployee,
                selectedMonth,
                records,
                requests,
                holidays,
                cutoffMinutes
              );
              const monthDates = getMonthDates(selectedMonth);
              const approvedLeaves = new Set<string>();
              for (const r of requests) {
                if (r.employeeId === modalEmployee.id && r.status === 'approved') {
                  for (const d of r.dates) approvedLeaves.add(d);
                }
              }
              const empRecMap = new Map<string, AttendanceRecord>();
              for (const rec of records) {
                if (rec.employeeId === modalEmployee.id && rec.date.startsWith(selectedMonth)) {
                  empRecMap.set(rec.date, rec);
                }
              }

              return (
                <motion.div
                  key={modalEmployee.id}
                  initial={{ opacity: 0, scale: 0.95, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 10 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl overflow-hidden bg-white border border-[#E2DDD1] shadow-2xl"
                >
                  {/* Modal Navy Header */}
                  <div className="bg-[#061A3A] px-6 py-5 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 shrink-0">
                    <div>
                      <div className="text-[10.5px] font-semibold tracking-[0.12em] text-[#C8A04B] uppercase">
                        MONTHLY ATTENDANCE TIMECARD · {formatYearMonthLabel(selectedMonth).toUpperCase()}
                      </div>
                      <div className="flex items-center gap-3 mt-1.5">
                        <span className="w-10 h-10 rounded-full bg-white/15 text-white text-[13px] font-bold flex items-center justify-center shrink-0">
                          {modalEmployee.initials}
                        </span>
                        <div>
                          <h3 className="font-display font-bold text-[21px] leading-tight">
                            {modalEmployee.name}
                          </h3>
                          <div className="text-[12.5px] text-[#A8B7CE] tabular-nums">
                            {modalEmployee.id} · {modalEmployee.title} · {modalEmployee.department}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQuickFillEmployeeMonth(modalEmployee)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#E5B95B]" />
                        Auto-fill empty days
                      </button>
                      <button
                        type="button"
                        disabled={generatingEmpPdfId === modalEmployee.id}
                        onClick={() => void handleDownloadSingleEmployeePdf(modalEmployee)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C49E48] hover:bg-[#D2AE58] text-[#061A3A] text-[12px] font-semibold cursor-pointer whitespace-nowrap disabled:opacity-70"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        {generatingEmpPdfId === modalEmployee.id
                          ? 'Generating PDF...'
                          : 'Download PDF'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedEmpModalId(null)}
                        aria-label="Close timecard"
                        className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Summary Strip inside Modal */}
                  <div className="px-6 py-3.5 bg-[#FAF8F2] border-b border-[#EAE5DA] grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
                    <div>
                      <div className="text-[11px] text-[#64748B]">Present</div>
                      <div className="font-display font-bold text-[19px] text-[#071A3C] tabular-nums">
                        {summary.presentDays}d
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#64748B]">On Time (≤{officeLabels.graceCutoffLabel})</div>
                      <div className="font-display font-bold text-[19px] text-[#0E7C5B] tabular-nums">
                        {summary.onTimeDays}d
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#64748B]">Late</div>
                      <div className="font-display font-bold text-[19px] text-[#B91C1C] tabular-nums">
                        {summary.lateDays}d
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#64748B]">Punctuality Rate</div>
                      <div className="font-display font-bold text-[19px] text-[#071A3C] tabular-nums">
                        {summary.punctualityPercent}%
                      </div>
                    </div>
                  </div>

                  {/* Day-by-Day Scrollable Ledger */}
                  <div className="p-5 sm:p-6 overflow-y-auto">
                    <div className="border border-[#EAE5DA] rounded-xl overflow-hidden">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#FAF8F2] border-b border-[#EAE5DA] text-[11.5px] font-semibold text-[#64748B]">
                            <th className="py-2.5 px-3.5">Date</th>
                            <th className="py-2.5 px-3">Day</th>
                            <th className="py-2.5 px-3">In Time</th>
                            <th className="py-2.5 px-3">Out Time</th>
                            <th className="py-2.5 px-3">Worked</th>
                            <th className="py-2.5 px-3.5">Punctuality Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1EDE4] text-[12.5px]">
                          {monthDates.map((iso, dayIndex) => {
                            const rec = empRecMap.get(iso);
                            const holidayName = holidayMap.get(iso);
                            const sunday = isSundayIso(iso);
                            const onLeave = approvedLeaves.has(iso);
                            const inTime = rec?.inTime || '';
                            const outTime = rec?.outTime || '';

                            let statusLabel = 'Not Logged';
                            let badgeCls = 'bg-[#F1F5F9] text-[#64748B]';

                            if (inTime) {
                              const st = classifyInTime(inTime, cutoffMinutes);
                              if (st === 'on_time') {
                                statusLabel = 'On Time';
                                badgeCls = 'bg-[#E5F5EE] text-[#0E7C5B]';
                              } else {
                                statusLabel = 'Late';
                                badgeCls = 'bg-[#FEE2E2] text-[#B91C1C]';
                              }
                            } else if (onLeave) {
                              statusLabel = 'Approved Leave';
                              badgeCls = 'bg-[#EBF0FA] text-[#1D4ED8]';
                            } else if (holidayName) {
                              statusLabel = `Holiday: ${holidayName}`;
                              badgeCls = 'bg-[#FBF0CE] text-[#9A7422]';
                            } else if (sunday) {
                              statusLabel = 'Sunday Off';
                              badgeCls = 'bg-[#F8FAFC] text-[#94A3B8]';
                            }

                            return (
                              <tr key={iso} className="hover:bg-[#FAF8F2]/60">
                                <td className="py-2 px-3.5 font-medium text-[#0F1E36] tabular-nums whitespace-nowrap">
                                  {formatShortDate(iso)}
                                </td>
                                <td className="py-2 px-3 text-[#64748B] whitespace-nowrap">
                                  {getWeekdayShort(iso)}
                                </td>
                                <td className="py-2 px-3">
                                  <KhataTimeCell
                                    compact
                                    value={inTime}
                                    context="in"
                                    ariaLabel={`${iso} in time`}
                                    inputRef={(el) => {
                                      modalInRefs.current[iso] = el;
                                    }}
                                    onEnterAdvance={() => {
                                      const nextIso = monthDates[dayIndex + 1];
                                      if (nextIso) modalInRefs.current[nextIso]?.focus();
                                    }}
                                    onCommit={(hhmm) => {
                                      if (!hhmm && !outTime) {
                                        onDeleteAttendance(modalEmployee.id, iso);
                                        return;
                                      }
                                      onUpsertAttendance({
                                        id: `${modalEmployee.id}_${iso}`,
                                        employeeId: modalEmployee.id,
                                        date: iso,
                                        inTime: hhmm,
                                        outTime: outTime || (hhmm ? defaultOutTime : ''),
                                      });
                                    }}
                                  />
                                </td>
                                <td className="py-2 px-3">
                                  <KhataTimeCell
                                    compact
                                    value={outTime}
                                    context="out"
                                    ariaLabel={`${iso} out time`}
                                    onCommit={(hhmm) => {
                                      if (!inTime && !hhmm) {
                                        onDeleteAttendance(modalEmployee.id, iso);
                                        return;
                                      }
                                      onUpsertAttendance({
                                        id: `${modalEmployee.id}_${iso}`,
                                        employeeId: modalEmployee.id,
                                        date: iso,
                                        inTime: inTime || '08:15',
                                        outTime: hhmm,
                                      });
                                    }}
                                  />
                                </td>
                                <td className="py-2 px-3 text-[#475569] tabular-nums whitespace-nowrap">
                                  {inTime && outTime ? calcDurationLabel(inTime, outTime) : '—'}
                                </td>
                                <td className="py-2 px-3.5 whitespace-nowrap">
                                  <span
                                    className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${badgeCls}`}
                                  >
                                    {statusLabel}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </motion.div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
