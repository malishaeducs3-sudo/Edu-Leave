import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Clock,
  CornerDownLeft,
  Download,
  FileText,
  Search,
  Sparkles,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AttendanceRecord,
  Employee,
  LeaveRequest,
  PublicHoliday,
} from '../types/leave';
import { TODAY_ISO } from '../data/seedData';
import {
  calcDurationLabel,
  classifyInTime,
  computeEmployeeMonthlySummary,
  formatTime12h,
  formatYearMonthLabel,
  getMonthDates,
  getWeekdayFull,
  getWeekdayShort,
  parseFlexibleTimeInput,
  parseKhataBulkLines,
} from '../utils/attendanceHelpers';
import {
  downloadEmployeeMonthlyAttendancePdf,
  downloadMonthlyAttendanceSummaryPdf,
} from '../utils/attendancePdf';
import { formatShortDate, isSundayIso } from '../utils/leaveHelpers';

interface HrAttendanceSectionProps {
  employees: Employee[];
  departments: string[];
  requests: LeaveRequest[];
  holidays: PublicHoliday[];
  records: AttendanceRecord[];
  onUpsertAttendance: (record: AttendanceRecord) => void;
  onBulkUpsertAttendance: (records: AttendanceRecord[]) => void;
  onDeleteAttendance: (employeeId: string, date: string) => void;
}

type AttendanceViewMode = 'monthly' | 'khata';
type RegisterRowFilter = 'all' | 'missing' | 'late_or_grace';
type EnterJumpMode = 'next_in' | 'in_to_out';

function shiftYearMonth(ym: string, delta: number): string {
  const [yStr, mStr] = ym.split('-');
  const y = Number(yStr) || 2026;
  const m = (Number(mStr) || 11) - 1;
  const next = new Date(y, m + delta, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
}

function shiftIsoDate(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return TODAY_ISO;
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

/**
 * Fast register-style time cell.
 * Displays clean 12h time (e.g. "7:55 AM") at rest, and lets HR type
 * "755", "7.55", "8:10", "5:30", "17:15" etc. on focus, pressing Enter to jump cleanly.
 */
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
      placeholder={placeholder ?? (context === 'in' ? '7:55' : '5:00')}
      value={focused ? draft : value ? formatTime12h(value) : ''}
      onFocus={(e) => {
        setFocused(true);
        // Strip AM/PM into quick-editable HH:MM (12h) or keep existing clean value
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
  departments,
  requests,
  holidays,
  records,
  onUpsertAttendance,
  onBulkUpsertAttendance,
  onDeleteAttendance,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<string>(TODAY_ISO.slice(0, 7)); // '2026-11'
  const [selectedDate, setSelectedDate] = useState<string>(TODAY_ISO);
  const [viewMode, setViewMode] = useState<AttendanceViewMode>('khata');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [punctualityFilter, setPunctualityFilter] = useState<
    'all' | 'has_late' | 'perfect'
  >('all');

  // Khata Register workflow states
  const [registerFilter, setRegisterFilter] = useState<RegisterRowFilter>('all');
  const [autoFillOutEnabled, setAutoFillOutEnabled] = useState<boolean>(true);
  const [defaultOutTime, setDefaultOutTime] = useState<string>('17:00');
  const [enterJumpMode, setEnterJumpMode] = useState<EnterJumpMode>('next_in');
  const [showBulkPaste, setShowBulkPaste] = useState<boolean>(false);
  const [bulkText, setBulkText] = useState<string>('');
  const [pasteFeedback, setPasteFeedback] = useState<string>('');

  const [selectedEmpId, setSelectedEmpId] = useState<string | null>(null);
  const [isGeneratingMonthlyPdf, setIsGeneratingMonthlyPdf] = useState(false);
  const [generatingEmpPdfId, setGeneratingEmpPdfId] = useState<string | null>(null);

  const inRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const outRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const modalInRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const handleMonthChange = (nextMonth: string) => {
    setSelectedMonth(nextMonth);
    if (!selectedDate.startsWith(nextMonth)) {
      const monthDates = getMonthDates(nextMonth);
      const firstWorking = monthDates.find((d) => !isSundayIso(d)) || monthDates[0];
      if (firstWorking) setSelectedDate(firstWorking);
    }
  };

  const handleDateChange = (nextDate: string) => {
    if (!nextDate) return;
    setSelectedDate(nextDate);
    const nextYm = nextDate.slice(0, 7);
    if (nextYm !== selectedMonth) {
      setSelectedMonth(nextYm);
    }
  };

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees.filter((emp) => {
      if (deptFilter !== 'all' && emp.department !== deptFilter) return false;
      if (!q) return true;
      return (
        emp.name.toLowerCase().includes(q) ||
        emp.id.toLowerCase().includes(q) ||
        emp.department.toLowerCase().includes(q)
      );
    });
  }, [employees, deptFilter, searchQuery]);

  const monthlySummaries = useMemo(() => {
    const base = filteredEmployees.map((emp) =>
      computeEmployeeMonthlySummary(emp, selectedMonth, records, requests, holidays)
    );
    if (punctualityFilter === 'has_late') {
      return base.filter((s) => s.lateDays > 0);
    }
    if (punctualityFilter === 'perfect') {
      return base.filter((s) => s.presentDays > 0 && s.lateDays === 0 && s.within15Days === 0);
    }
    return base;
  }, [filteredEmployees, selectedMonth, records, requests, holidays, punctualityFilter]);

  const companyTotals = useMemo(() => {
    const allFilteredSummaries = filteredEmployees.map((emp) =>
      computeEmployeeMonthlySummary(emp, selectedMonth, records, requests, holidays)
    );
    const acc = allFilteredSummaries.reduce(
      (sum, s) => {
        sum.present += s.presentDays;
        sum.onTime += s.onTimeDays;
        sum.within15 += s.within15Days;
        sum.late += s.lateDays;
        sum.leave += s.leaveDays;
        return sum;
      },
      { present: 0, onTime: 0, within15: 0, late: 0, leave: 0 }
    );
    const onTimePct = acc.present > 0 ? Math.round((acc.onTime / acc.present) * 100) : 0;
    const within15Pct = acc.present > 0 ? Math.round((acc.within15 / acc.present) * 100) : 0;
    const latePct = acc.present > 0 ? Math.round((acc.late / acc.present) * 100) : 0;
    return { ...acc, onTimePct, within15Pct, latePct };
  }, [filteredEmployees, selectedMonth, records, requests, holidays]);

  const holidayMap = useMemo(
    () => new Map(holidays.map((h) => [h.date, h.name])),
    [holidays]
  );

  const dayRecordsMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const r of records) {
      if (r.date === selectedDate) {
        map.set(r.employeeId, r);
      }
    }
    return map;
  }, [records, selectedDate]);

  const dayApprovedLeaveSet = useMemo(() => {
    const set = new Set<string>();
    for (const req of requests) {
      if (req.status === 'approved' && req.dates.includes(selectedDate)) {
        set.add(req.employeeId);
      }
    }
    return set;
  }, [requests, selectedDate]);

  const registerDayStats = useMemo(() => {
    let logged = 0;
    let onTime = 0;
    let within15 = 0;
    let late = 0;
    let onLeave = 0;
    for (const emp of filteredEmployees) {
      const rec = dayRecordsMap.get(emp.id);
      if (rec?.inTime) {
        logged++;
        const st = classifyInTime(rec.inTime);
        if (st === 'on_time') onTime++;
        else if (st === 'within_15') within15++;
        else if (st === 'late') late++;
      } else if (dayApprovedLeaveSet.has(emp.id)) {
        onLeave++;
      }
    }
    return {
      total: filteredEmployees.length,
      logged,
      onTime,
      within15,
      late,
      onLeave,
      missing: Math.max(filteredEmployees.length - logged - onLeave, 0),
    };
  }, [filteredEmployees, dayRecordsMap, dayApprovedLeaveSet]);

  const registerVisibleEmployees = useMemo(() => {
    if (registerFilter === 'all') return filteredEmployees;
    if (registerFilter === 'missing') {
      return filteredEmployees.filter(
        (emp) => !dayRecordsMap.get(emp.id)?.inTime && !dayApprovedLeaveSet.has(emp.id)
      );
    }
    return filteredEmployees.filter((emp) => {
      const rec = dayRecordsMap.get(emp.id);
      if (!rec?.inTime) return false;
      const st = classifyInTime(rec.inTime);
      return st === 'late' || st === 'within_15';
    });
  }, [filteredEmployees, registerFilter, dayRecordsMap, dayApprovedLeaveSet]);

  const parsedBulkLines = useMemo(() => {
    if (!bulkText.trim()) return [];
    return parseKhataBulkLines(
      bulkText,
      employees,
      autoFillOutEnabled ? defaultOutTime : ''
    );
  }, [bulkText, employees, autoFillOutEnabled, defaultOutTime]);

  const validBulkCount = useMemo(
    () => parsedBulkLines.filter((l) => l.employee && l.inTime).length,
    [parsedBulkLines]
  );

  const selectedEmployee = useMemo(
    () => (selectedEmpId ? employees.find((e) => e.id === selectedEmpId) || null : null),
    [employees, selectedEmpId]
  );

  const handleDownloadMonthlyPdf = async () => {
    if (isGeneratingMonthlyPdf) return;
    setIsGeneratingMonthlyPdf(true);
    try {
      await downloadMonthlyAttendanceSummaryPdf({
        month: selectedMonth,
        employees: filteredEmployees,
        records,
        requests,
        holidays,
        departmentLabel: deptFilter === 'all' ? undefined : deptFilter,
      });
    } finally {
      setIsGeneratingMonthlyPdf(false);
    }
  };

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

  const handleQuickFillDay = () => {
    const toInsert: AttendanceRecord[] = [];
    for (const emp of filteredEmployees) {
      if (dayApprovedLeaveSet.has(emp.id)) continue;
      if (!dayRecordsMap.has(emp.id)) {
        toInsert.push({
          id: `${emp.id}_${selectedDate}`,
          employeeId: emp.id,
          date: selectedDate,
          inTime: '07:55',
          outTime: autoFillOutEnabled ? defaultOutTime || '17:00' : '',
        });
      }
    }
    if (toInsert.length > 0) {
      onBulkUpsertAttendance(toInsert);
    }
  };

  const handleClearDay = () => {
    for (const emp of filteredEmployees) {
      if (dayRecordsMap.has(emp.id)) {
        onDeleteAttendance(emp.id, selectedDate);
      }
    }
  };

  const handleApplyBulkPaste = () => {
    const toSave: AttendanceRecord[] = [];
    for (const item of parsedBulkLines) {
      if (!item.employee || !item.inTime) continue;
      toSave.push({
        id: `${item.employee.id}_${selectedDate}`,
        employeeId: item.employee.id,
        date: selectedDate,
        inTime: item.inTime,
        outTime: item.outTime,
      });
    }
    if (toSave.length > 0) {
      onBulkUpsertAttendance(toSave);
      setBulkText('');
      setShowBulkPaste(false);
      setPasteFeedback(`${toSave.length} entries saved to ${formatShortDate(selectedDate)} register.`);
      setTimeout(() => setPasteFeedback(''), 3500);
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
        inTime: '07:55',
        outTime: defaultOutTime || '17:00',
      });
    }
    if (toAdd.length > 0) {
      onBulkUpsertAttendance(toAdd);
    }
  };

  const focusNextRegisterCell = (currentEmpId: string, field: 'in' | 'out') => {
    const idx = registerVisibleEmployees.findIndex((e) => e.id === currentEmpId);
    if (idx === -1) return;

    if (field === 'in' && enterJumpMode === 'in_to_out') {
      outRefs.current[currentEmpId]?.focus();
      return;
    }

    const nextEmp = registerVisibleEmployees[idx + 1];
    if (nextEmp) {
      inRefs.current[nextEmp.id]?.focus();
    }
  };

  return (
    <div className="space-y-6">
      {/* EXECUTIVE ATTENDANCE COMMAND BANNER */}
      <section className="rounded-2xl bg-[#061A3A] border border-[#142B52] p-6 sm:p-7 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="text-[11px] font-semibold tracking-[0.12em] text-[#C8A04B] uppercase">
            HR Attendance &amp; Khata Register Desk
          </div>
          <h2 className="font-display font-bold text-[24px] sm:text-[28px] leading-tight text-white">
            {formatYearMonthLabel(selectedMonth)} attendance ledger
          </h2>
          <p className="text-[12.5px] sm:text-[13px] text-[#A8B7CE] leading-relaxed">
            Rules: <strong className="text-[#34D399]">7:00–8:00 AM</strong> On Time ·{' '}
            <strong className="text-[#FDE047]">8:01–8:15 AM</strong> Within 15 min ·{' '}
            <strong className="text-[#FCA5A5]">8:16 AM+</strong> Late
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Month Stepper */}
          <div className="inline-flex items-center bg-white/10 border border-white/15 rounded-xl p-1 gap-1">
            <button
              type="button"
              onClick={() => handleMonthChange(shiftYearMonth(selectedMonth, -1))}
              aria-label="Previous month"
              className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => e.target.value && handleMonthChange(e.target.value)}
              aria-label="Select month"
              className="bg-transparent text-white text-[13px] font-semibold px-1.5 focus:outline-none tabular-nums [color-scheme:dark]"
            />
            <button
              type="button"
              onClick={() => handleMonthChange(shiftYearMonth(selectedMonth, 1))}
              aria-label="Next month"
              className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* 1-Click Monthly PDF Report Button */}
          <motion.button
            type="button"
            whileHover={{ y: -1, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            disabled={isGeneratingMonthlyPdf}
            onClick={() => void handleDownloadMonthlyPdf()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C49635] hover:bg-[#D4A745] text-[#061A3A] text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-sm disabled:opacity-70"
          >
            <Download className="w-4 h-4" />
            <span>
              {isGeneratingMonthlyPdf ? 'Generating PDF...' : '1-Click Monthly PDF'}
            </span>
          </motion.button>
        </div>
      </section>

      {/* 4-CARD PUNCTUALITY KPI STRIP */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FAF8F2] border border-[#EAE5D9] rounded-2xl px-5 py-4">
          <div className="flex items-center justify-between text-[12.5px] font-medium text-[#475569]">
            <span>On Time (7:00–8:00)</span>
            <CheckCircle2 className="w-4 h-4 text-[#0E7C5B]" />
          </div>
          <div className="font-display font-bold text-[30px] text-[#0E7C5B] tabular-nums mt-2 leading-none">
            {companyTotals.onTime}
          </div>
          <div className="text-[12px] text-[#64748B] mt-2 tabular-nums">
            {companyTotals.onTimePct}% of check-ins
          </div>
        </div>

        <div className="bg-[#FAF8F2] border border-[#EAE5D9] rounded-2xl px-5 py-4">
          <div className="flex items-center justify-between text-[12.5px] font-medium text-[#475569]">
            <span>Within 15 Min (8:01–8:15)</span>
            <Timer className="w-4 h-4 text-[#9A6B16]" />
          </div>
          <div className="font-display font-bold text-[30px] text-[#9A6B16] tabular-nums mt-2 leading-none">
            {companyTotals.within15}
          </div>
          <div className="text-[12px] text-[#64748B] mt-2 tabular-nums">
            {companyTotals.within15Pct}% grace arrivals
          </div>
        </div>

        <div className="bg-[#FAF8F2] border border-[#EAE5D9] rounded-2xl px-5 py-4">
          <div className="flex items-center justify-between text-[12.5px] font-medium text-[#475569]">
            <span>Late Arrivals (8:16+)</span>
            <AlertTriangle className="w-4 h-4 text-[#B91C1C]" />
          </div>
          <div className="font-display font-bold text-[30px] text-[#B91C1C] tabular-nums mt-2 leading-none">
            {companyTotals.late}
          </div>
          <div className="text-[12px] text-[#64748B] mt-2 tabular-nums">
            {companyTotals.latePct}% late check-ins
          </div>
        </div>

        <div className="bg-[#FAF8F2] border border-[#EAE5D9] rounded-2xl px-5 py-4">
          <div className="flex items-center justify-between text-[12.5px] font-medium text-[#475569]">
            <span>Total Logged Check-Ins</span>
            <CalendarCheck2 className="w-4 h-4 text-[#071A3C]" />
          </div>
          <div className="font-display font-bold text-[30px] text-[#071A3C] tabular-nums mt-2 leading-none">
            {companyTotals.present}
          </div>
          <div className="text-[12px] text-[#64748B] mt-2 tabular-nums">
            {filteredEmployees.length} staff · {companyTotals.leave} leave days
          </div>
        </div>
      </section>

      {/* MAIN MODE SWITCHER & GLOBAL FILTERS */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#FAF8F2] border border-[#EAE5D9] rounded-2xl p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* View Mode Switcher */}
          <div className="inline-flex items-center bg-white border border-[#E2DDD1] rounded-xl p-1 gap-1">
            <button
              type="button"
              onClick={() => setViewMode('khata')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'khata'
                  ? 'bg-[#081C3E] text-white'
                  : 'text-[#556378] hover:text-[#081C3E]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-[#C8A04B]" />
              Khata / Register Entry
            </button>
            <button
              type="button"
              onClick={() => setViewMode('monthly')}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'monthly'
                  ? 'bg-[#081C3E] text-white'
                  : 'text-[#556378] hover:text-[#081C3E]'
              }`}
            >
              Monthly Staff Summary
            </button>
          </div>

          {viewMode === 'monthly' ? (
            <select
              value={punctualityFilter}
              onChange={(e) =>
                setPunctualityFilter(e.target.value as 'all' | 'has_late' | 'perfect')
              }
              aria-label="Filter by punctuality"
              className="px-3 py-2 rounded-xl bg-white border border-[#E2DDD1] text-[12.5px] font-medium text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
            >
              <option value="all">All punctuality levels</option>
              <option value="has_late">Employees with late days</option>
              <option value="perfect">100% On-Time only</option>
            </select>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <div className="inline-flex items-center bg-white border border-[#E2DDD1] rounded-xl p-0.5">
                <button
                  type="button"
                  onClick={() => handleDateChange(shiftIsoDate(selectedDate, -1))}
                  title="Previous day page"
                  aria-label="Previous day"
                  className="p-1.5 rounded-lg text-[#556378] hover:text-[#061A3A] hover:bg-[#FAF8F2] cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  aria-label="Select Khata date"
                  className="px-1.5 py-1 bg-transparent text-[12.5px] font-semibold text-[#0F1E36] tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleDateChange(shiftIsoDate(selectedDate, 1))}
                  title="Next day page"
                  aria-label="Next day"
                  className="p-1.5 rounded-lg text-[#556378] hover:text-[#061A3A] hover:bg-[#FAF8F2] cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleDateChange('2026-12-01')}
                className={`px-2.5 py-1.5 rounded-xl border text-[12px] font-semibold cursor-pointer whitespace-nowrap ${
                  selectedDate === '2026-12-01'
                    ? 'bg-[#C49635] border-[#C49635] text-white'
                    : 'bg-white border-[#E2DDD1] text-[#0F1E36] hover:border-[#C49E48]'
                }`}
              >
                Dec 1 Blank Page
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            aria-label="Filter by department"
            className="px-3 py-2 rounded-xl bg-white border border-[#E2DDD1] text-[12.5px] font-medium text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
          >
            <option value="all">All departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <div className="relative w-full sm:w-52">
            <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search employee or ID..."
              className="w-full pl-8 pr-7 py-2 rounded-xl bg-white border border-[#E2DDD1] text-[12.5px] text-[#0F1E36] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#C49E48]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F1E36] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* VIEW 1: KHATA / REGISTER FAST ENTRY DESK */}
      {viewMode === 'khata' ? (
        <div className="space-y-4">
          {/* KHATA CONTROLS & SMART ENTRY OPTIONS */}
          <div className="bg-white border border-[#EAE5DA] rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display font-bold text-[17px] text-[#071A3C]">
                    Register Page: {formatShortDate(selectedDate)} ({getWeekdayFull(selectedDate)})
                  </h3>
                  {holidayMap.has(selectedDate) && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FBF0CE] text-[#9A7422] text-[11px] font-semibold">
                      Holiday: {holidayMap.get(selectedDate)}
                    </span>
                  )}
                  {isSundayIso(selectedDate) && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F1F5F9] text-[#64748B] text-[11px] font-semibold">
                      Sunday Weekly Off
                    </span>
                  )}
                </div>
                <p className="text-[12px] text-[#64748B] mt-0.5">
                  Khata থেকে দেখে সরাসরি টাইপ করুন — যেমন <code className="px-1 py-0.5 bg-[#FAF8F2] border border-[#E2DDD1] rounded text-[#0F1E36]">755</code>,{' '}
                  <code className="px-1 py-0.5 bg-[#FAF8F2] border border-[#E2DDD1] rounded text-[#0F1E36]">8.05</code>, বা{' '}
                  <code className="px-1 py-0.5 bg-[#FAF8F2] border border-[#E2DDD1] rounded text-[#0F1E36]">8:18</code> লিখে{' '}
                  <strong>Enter</strong> চাপলেই অটো সেভ হয়ে পরের লাইনে যাবে।
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowBulkPaste((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[12px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                    showBulkPaste
                      ? 'bg-[#081C3E] border-[#081C3E] text-white'
                      : 'bg-[#FAF8F2] border-[#E2DDD1] text-[#0F1E36] hover:border-[#C49E48]'
                  }`}
                >
                  <ClipboardPaste className="w-3.5 h-3.5 text-[#C8A04B]" />
                  Bulk Paste from Notes / Khata
                </button>

                <button
                  type="button"
                  onClick={handleQuickFillDay}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#C49635] hover:bg-[#B38628] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Fill blank (7:55 AM)
                </button>

                {registerDayStats.logged > 0 && (
                  <button
                    type="button"
                    onClick={handleClearDay}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white border border-[#E2DDD1] hover:border-[#DC2626] text-[#64748B] hover:text-[#B91C1C] text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear Day
                  </button>
                )}
              </div>
            </div>

            {/* Live Day Register Summary + Entry Behavior Controls */}
            <div className="pt-3 border-t border-[#F1EDE4] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Day Filter Pills (Segmented) */}
              <div className="flex flex-wrap items-center gap-2 text-[12px]">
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
                    All ({registerDayStats.total})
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
                    Remaining ({registerDayStats.missing})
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
                    Late / 15m ({registerDayStats.within15 + registerDayStats.late})
                  </button>
                </div>

                <span className="text-[#475569] tabular-nums ml-1">
                  Logged: <strong className="text-[#071A3C]">{registerDayStats.logged}</strong> ·{' '}
                  <span className="text-[#0E7C5B] font-semibold">{registerDayStats.onTime} On Time</span> ·{' '}
                  <span className="text-[#9A6B16] font-semibold">{registerDayStats.within15} 15m</span> ·{' '}
                  <span className="text-[#B91C1C] font-semibold">{registerDayStats.late} Late</span>
                </span>
              </div>

              {/* Khata Typing Preferences */}
              <div className="flex flex-wrap items-center gap-3 text-[12px]">
                <label className="inline-flex items-center gap-1.5 text-[#334155] font-medium cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoFillOutEnabled}
                    onChange={(e) => setAutoFillOutEnabled(e.target.checked)}
                    className="rounded border-[#CBD5E1] text-[#081C3E] focus:ring-[#C49635]"
                  />
                  <span>Auto Out Time:</span>
                </label>
                {autoFillOutEnabled && (
                  <KhataTimeCell
                    compact
                    value={defaultOutTime}
                    context="out"
                    ariaLabel="Default auto out time"
                    onCommit={(hhmm) => setDefaultOutTime(hhmm || '17:00')}
                  />
                )}

                <div className="inline-flex items-center gap-1.5 text-[#334155]">
                  <CornerDownLeft className="w-3.5 h-3.5 text-[#9A6B16]" />
                  <span>Enter key:</span>
                  <select
                    value={enterJumpMode}
                    onChange={(e) => setEnterJumpMode(e.target.value as EnterJumpMode)}
                    aria-label="Enter key navigation mode"
                    className="px-2 py-1 rounded-lg bg-[#FAF8F2] border border-[#E2DDD1] text-[12px] font-medium text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
                  >
                    <option value="next_in">Next row In Time (Fast)</option>
                    <option value="in_to_out">In Time → Out Time</option>
                  </select>
                </div>
              </div>
            </div>

            {pasteFeedback && (
              <div className="px-3.5 py-2 rounded-xl bg-[#E5F5EE] border border-[#B7E4D1] text-[#0E7C5B] text-[12.5px] font-semibold">
                {pasteFeedback}
              </div>
            )}

            {/* BULK PASTE PANEL */}
            <AnimatePresence>
              {showBulkPaste && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-2 p-4 rounded-xl bg-[#FAF8F2] border border-[#E2DDD1] grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="text-[12.5px] font-semibold text-[#071A3C]">
                        Paste or type Khata lines for {formatShortDate(selectedDate)}
                      </div>
                      <p className="text-[11.5px] text-[#64748B]">
                        Format: <code className="bg-white px-1 rounded border border-[#E2DDD1]">ID or Name  InTime  [OutTime]</code> — এক লাইনে একজন করে লিখুন।
                      </p>
                      <textarea
                        rows={6}
                        value={bulkText}
                        onChange={(e) => setBulkText(e.target.value)}
                        placeholder={`EMP-001 7:55 5:00\nNehal 8.05\n002 818 5:30\nSadia 7:48`}
                        className="w-full p-3 rounded-xl bg-white border border-[#E2DDD1] text-[12.5px] font-mono text-[#0F1E36] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#C49635]"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setBulkText('')}
                          className="text-[12px] text-[#64748B] hover:text-[#0F1E36] cursor-pointer"
                        >
                          Clear text
                        </button>
                        <button
                          type="button"
                          disabled={validBulkCount === 0}
                          onClick={handleApplyBulkPaste}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#081C3E] hover:bg-[#0F2A56] text-white text-[12px] font-semibold cursor-pointer disabled:opacity-45"
                        >
                          Apply {validBulkCount} {validBulkCount === 1 ? 'Entry' : 'Entries'} to Register
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-[12.5px] font-semibold text-[#071A3C]">
                        Live Parse Preview ({parsedBulkLines.length} lines)
                      </div>
                      <div className="h-[178px] overflow-y-auto rounded-xl bg-white border border-[#E2DDD1] divide-y divide-[#F1EDE4]">
                        {parsedBulkLines.length === 0 ? (
                          <div className="h-full flex items-center justify-center text-[12px] text-[#94A3B8] px-4 text-center">
                            বাম পাশে ID বা নাম ও সময় লিখলে এখানে অটো ম্যাচ ও Status দেখাবে।
                          </div>
                        ) : (
                          parsedBulkLines.map((line) => {
                            const status = line.inTime ? classifyInTime(line.inTime) : 'absent';
                            return (
                              <div
                                key={`${line.lineNumber}-${line.rawLine}`}
                                className="px-3 py-2 flex items-center justify-between gap-2 text-[12px]"
                              >
                                <div className="min-w-0">
                                  {line.employee ? (
                                    <div className="font-semibold text-[#0F1E36] truncate">
                                      {line.employee.id} · {line.employee.name}
                                    </div>
                                  ) : (
                                    <div className="font-medium text-[#B91C1C] truncate">
                                      Line {line.lineNumber}: {line.error}
                                    </div>
                                  )}
                                </div>
                                {line.employee && line.inTime && (
                                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                                    <span className="text-[#334155]">
                                      {formatTime12h(line.inTime)}
                                      {line.outTime ? ` – ${formatTime12h(line.outTime)}` : ''}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                                        status === 'on_time'
                                          ? 'bg-[#E5F5EE] text-[#0E7C5B]'
                                          : status === 'within_15'
                                          ? 'bg-[#F6EFE0] text-[#9A6B16]'
                                          : 'bg-[#FEE2E2] text-[#B91C1C]'
                                      }`}
                                    >
                                      {status === 'on_time'
                                        ? 'On Time'
                                        : status === 'within_15'
                                        ? '15m'
                                        : 'Late'}
                                    </span>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* REGISTER TABLE */}
          <div className="border border-[#EAE5DA] rounded-2xl overflow-hidden bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF8F2] border-b border-[#EAE5DA] text-[11.5px] font-semibold text-[#64748B]">
                    <th className="py-2.5 px-3 w-10 text-center">#</th>
                    <th className="py-2.5 px-3">Employee</th>
                    <th className="py-2.5 px-3">In Time (Khata)</th>
                    <th className="py-2.5 px-3">Out Time</th>
                    <th className="py-2.5 px-3">Worked</th>
                    <th className="py-2.5 px-3">Punctuality Status</th>
                    <th className="py-2.5 px-3">Khata Note</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EDE4] text-[13px]">
                  {registerVisibleEmployees.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-[#64748B]">
                        {registerFilter === 'missing'
                          ? 'এই তারিখের সব এমপ্লয়ির হাজিরা ইনপুট দেওয়া হয়ে গেছে!'
                          : 'No employees match the current filter.'}
                      </td>
                    </tr>
                  ) : (
                    registerVisibleEmployees.map((emp, index) => {
                      const rec = dayRecordsMap.get(emp.id);
                      const inTime = rec?.inTime || '';
                      const outTime = rec?.outTime || '';
                      const note = rec?.note || '';
                      const onLeave = dayApprovedLeaveSet.has(emp.id);
                      const status = inTime ? classifyInTime(inTime) : 'absent';

                      const badge = inTime
                        ? status === 'on_time'
                          ? { label: 'On Time (7:00–8:00)', cls: 'bg-[#E5F5EE] text-[#0E7C5B]' }
                          : status === 'within_15'
                          ? { label: 'Within 15 Min', cls: 'bg-[#F6EFE0] text-[#9A6B16]' }
                          : { label: 'Late (8:16+)', cls: 'bg-[#FEE2E2] text-[#B91C1C]' }
                        : onLeave
                        ? { label: 'Approved Leave', cls: 'bg-[#EBF0FA] text-[#1D4ED8]' }
                        : { label: 'Not Logged', cls: 'bg-[#F1F5F9] text-[#64748B]' };

                      return (
                        <tr
                          key={emp.id}
                          className={`transition-colors ${
                            onLeave && !inTime
                              ? 'bg-[#F8FAFF]'
                              : 'hover:bg-[#FAF8F2]/70'
                          }`}
                        >
                          <td className="py-2 px-3 text-center text-[11.5px] font-semibold text-[#94A3B8] tabular-nums">
                            {index + 1}
                          </td>
                          <td className="py-2 px-3">
                            <button
                              type="button"
                              onClick={() => setSelectedEmpId(emp.id)}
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
                              ariaLabel={`${emp.name} in time`}
                              inputRef={(el) => {
                                inRefs.current[emp.id] = el;
                              }}
                              onEnterAdvance={() => focusNextRegisterCell(emp.id, 'in')}
                              onCommit={(hhmm) => {
                                if (!hhmm && !outTime) {
                                  onDeleteAttendance(emp.id, selectedDate);
                                  return;
                                }
                                onUpsertAttendance({
                                  id: `${emp.id}_${selectedDate}`,
                                  employeeId: emp.id,
                                  date: selectedDate,
                                  inTime: hhmm,
                                  outTime:
                                    outTime ||
                                    (hhmm && autoFillOutEnabled ? defaultOutTime || '17:00' : ''),
                                  note,
                                });
                              }}
                            />
                          </td>
                          <td className="py-2 px-3">
                            <KhataTimeCell
                              value={outTime}
                              context="out"
                              ariaLabel={`${emp.name} out time`}
                              inputRef={(el) => {
                                outRefs.current[emp.id] = el;
                              }}
                              onEnterAdvance={() => focusNextRegisterCell(emp.id, 'out')}
                              onCommit={(hhmm) => {
                                if (!inTime && !hhmm) {
                                  onDeleteAttendance(emp.id, selectedDate);
                                  return;
                                }
                                onUpsertAttendance({
                                  id: `${emp.id}_${selectedDate}`,
                                  employeeId: emp.id,
                                  date: selectedDate,
                                  inTime: inTime || '07:55',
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
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={note}
                              placeholder="Optional note..."
                              onChange={(e) => {
                                const nextNote = e.target.value;
                                if (!inTime && !outTime && !nextNote.trim()) {
                                  onDeleteAttendance(emp.id, selectedDate);
                                  return;
                                }
                                onUpsertAttendance({
                                  id: `${emp.id}_${selectedDate}`,
                                  employeeId: emp.id,
                                  date: selectedDate,
                                  inTime,
                                  outTime,
                                  note: nextNote,
                                });
                              }}
                              className="w-32 sm:w-36 px-2 py-1 rounded-lg bg-transparent hover:bg-[#FAF8F2] focus:bg-white border border-transparent hover:border-[#E2DDD1] focus:border-[#C49635] text-[12px] text-[#334155] placeholder:text-[#CBD5E1] focus:outline-none"
                            />
                          </td>
                          <td className="py-2 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedEmpId(emp.id)}
                                className="text-[11.5px] font-semibold text-[#081C3E] hover:text-[#B38628] cursor-pointer"
                              >
                                Month
                              </button>
                              {rec && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteAttendance(emp.id, selectedDate)}
                                  className="text-[11.5px] text-[#64748B] hover:text-[#B91C1C] font-medium cursor-pointer"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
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
      ) : (
        /* VIEW 2: MONTHLY STAFF SUMMARY LEDGER */
        <div className="border border-[#EAE5DA] rounded-2xl overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF8F2] border-b border-[#EAE5DA] text-[11.5px] font-semibold text-[#64748B]">
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-3 text-right">Present</th>
                  <th className="py-3 px-3 text-right">On Time (≤8:00)</th>
                  <th className="py-3 px-3 text-right">Within 15m</th>
                  <th className="py-3 px-3 text-right">Late (8:16+)</th>
                  <th className="py-3 px-3">Punctuality Mix</th>
                  <th className="py-3 px-3">Avg In / Out</th>
                  <th className="py-3 px-4 text-right">Timecard &amp; PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE4] text-[13px]">
                {monthlySummaries.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-[#64748B]">
                      No employees match your attendance filter.
                    </td>
                  </tr>
                ) : (
                  monthlySummaries.map((s) => {
                    const total = Math.max(s.presentDays, 1);
                    const greenW = (s.onTimeDays / total) * 100;
                    const amberW = (s.within15Days / total) * 100;
                    const redW = (s.lateDays / total) * 100;

                    return (
                      <tr
                        key={s.employee.id}
                        className="hover:bg-[#FAF8F2]/80 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-[#EAF0F9] text-[#1E3A63] text-[11px] font-bold flex items-center justify-center shrink-0">
                              {s.employee.initials}
                            </div>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setSelectedEmpId(s.employee.id)}
                                className="font-semibold text-[#0F1E36] hover:text-[#B38628] text-left cursor-pointer truncate block"
                              >
                                {s.employee.name}
                              </button>
                              <div className="text-[11.5px] text-[#64748B] tabular-nums truncate">
                                {s.employee.id} · {s.employee.department}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-[#0F1E36] tabular-nums">
                          {s.presentDays}d
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-[#0E7C5B] tabular-nums">
                          {s.onTimeDays}
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-[#9A6B16] tabular-nums">
                          {s.within15Days}
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-[#B91C1C] tabular-nums">
                          {s.lateDays}
                        </td>
                        <td className="py-3 px-3 min-w-[140px]">
                          {s.presentDays === 0 ? (
                            <span className="text-[11.5px] text-[#94A3B8]">No logs yet</span>
                          ) : (
                            <div className="space-y-1">
                              <div className="h-2 w-full rounded-full bg-[#F1EDE4] overflow-hidden flex">
                                {greenW > 0 && (
                                  <div
                                    style={{ width: `${greenW}%` }}
                                    className="bg-[#0E7C5B] h-full"
                                    title={`On Time: ${s.onTimeDays}d`}
                                  />
                                )}
                                {amberW > 0 && (
                                  <div
                                    style={{ width: `${amberW}%` }}
                                    className="bg-[#D97706] h-full"
                                    title={`Within 15m: ${s.within15Days}d`}
                                  />
                                )}
                                {redW > 0 && (
                                  <div
                                    style={{ width: `${redW}%` }}
                                    className="bg-[#DC2626] h-full"
                                    title={`Late: ${s.lateDays}d`}
                                  />
                                )}
                              </div>
                              <div className="text-[11px] font-semibold text-[#475569] tabular-nums">
                                {s.punctualityPercent}% on time
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-[12px] text-[#334155] tabular-nums whitespace-nowrap">
                          {s.avgInTime ? formatTime12h(s.avgInTime) : '—'} ·{' '}
                          {s.avgOutTime ? formatTime12h(s.avgOutTime) : '—'}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedEmpId(s.employee.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#081C3E] hover:bg-[#0F2A56] text-white text-[11.5px] font-semibold cursor-pointer"
                            >
                              <Clock className="w-3 h-3 text-[#C8A04B]" />
                              Timecard
                            </button>
                            <button
                              type="button"
                              disabled={generatingEmpPdfId === s.employee.id}
                              onClick={() => void handleDownloadSingleEmployeePdf(s.employee)}
                              title={`Download ${s.employee.name}'s ${formatYearMonthLabel(selectedMonth)} PDF`}
                              className="p-1.5 rounded-lg bg-[#FAF8F2] border border-[#E2DDD1] hover:border-[#C49E48] text-[#081C3E] cursor-pointer disabled:opacity-50"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* INDIVIDUAL EMPLOYEE MONTHLY TIMECARD MODAL (WITH FAST KHATA ENTRY) */}
      <AnimatePresence>
        {selectedEmployee && (
          <motion.div
            key="attendance-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setSelectedEmpId(null)}
            className="fixed inset-0 z-50 bg-[#061A3A]/60 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedEmployee.name} monthly timecard`}
          >
            {(() => {
              const summary = computeEmployeeMonthlySummary(
                selectedEmployee,
                selectedMonth,
                records,
                requests,
                holidays
              );
              const monthDates = getMonthDates(selectedMonth);
              const approvedLeaves = new Set<string>();
              for (const r of requests) {
                if (r.employeeId === selectedEmployee.id && r.status === 'approved') {
                  for (const d of r.dates) approvedLeaves.add(d);
                }
              }
              const empRecMap = new Map<string, AttendanceRecord>();
              for (const rec of records) {
                if (rec.employeeId === selectedEmployee.id && rec.date.startsWith(selectedMonth)) {
                  empRecMap.set(rec.date, rec);
                }
              }

              return (
                <motion.div
                  key={selectedEmployee.id}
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
                          {selectedEmployee.initials}
                        </span>
                        <div>
                          <h3 className="font-display font-bold text-[21px] leading-tight">
                            {selectedEmployee.name}
                          </h3>
                          <div className="text-[12.5px] text-[#A8B7CE] tabular-nums">
                            {selectedEmployee.id} · {selectedEmployee.title} ·{' '}
                            {selectedEmployee.department}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQuickFillEmployeeMonth(selectedEmployee)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#E5B95B]" />
                        Auto-fill empty days
                      </button>
                      <button
                        type="button"
                        disabled={generatingEmpPdfId === selectedEmployee.id}
                        onClick={() => void handleDownloadSingleEmployeePdf(selectedEmployee)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C49E48] hover:bg-[#D2AE58] text-[#061A3A] text-[12px] font-semibold cursor-pointer whitespace-nowrap disabled:opacity-70"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        {generatingEmpPdfId === selectedEmployee.id
                          ? 'Generating PDF...'
                          : 'Download PDF'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedEmpId(null)}
                        aria-label="Close timecard"
                        className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Summary Strip inside Modal */}
                  <div className="px-6 py-3.5 bg-[#FAF8F2] border-b border-[#EAE5DA] grid grid-cols-2 sm:grid-cols-5 gap-3 shrink-0">
                    <div>
                      <div className="text-[11px] text-[#64748B]">Present</div>
                      <div className="font-display font-bold text-[19px] text-[#071A3C] tabular-nums">
                        {summary.presentDays}d
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#64748B]">On Time (≤8:00)</div>
                      <div className="font-display font-bold text-[19px] text-[#0E7C5B] tabular-nums">
                        {summary.onTimeDays}d
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#64748B]">Within 15 Min</div>
                      <div className="font-display font-bold text-[19px] text-[#9A6B16] tabular-nums">
                        {summary.within15Days}d
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#64748B]">Late (8:16+)</div>
                      <div className="font-display font-bold text-[19px] text-[#B91C1C] tabular-nums">
                        {summary.lateDays}d
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#64748B]">On-Time Rate</div>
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
                            <th className="py-2.5 px-3.5">Status</th>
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
                              const st = classifyInTime(inTime);
                              if (st === 'on_time') {
                                statusLabel = 'On Time (7:00–8:00)';
                                badgeCls = 'bg-[#E5F5EE] text-[#0E7C5B]';
                              } else if (st === 'within_15') {
                                statusLabel = 'Within 15 Min';
                                badgeCls = 'bg-[#F6EFE0] text-[#9A6B16]';
                              } else {
                                statusLabel = 'Late (8:16+)';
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
                                        onDeleteAttendance(selectedEmployee.id, iso);
                                        return;
                                      }
                                      onUpsertAttendance({
                                        id: `${selectedEmployee.id}_${iso}`,
                                        employeeId: selectedEmployee.id,
                                        date: iso,
                                        inTime: hhmm,
                                        outTime:
                                          outTime ||
                                          (hhmm && autoFillOutEnabled
                                            ? defaultOutTime || '17:00'
                                            : ''),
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
                                        onDeleteAttendance(selectedEmployee.id, iso);
                                        return;
                                      }
                                      onUpsertAttendance({
                                        id: `${selectedEmployee.id}_${iso}`,
                                        employeeId: selectedEmployee.id,
                                        date: iso,
                                        inTime: inTime || '07:55',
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
