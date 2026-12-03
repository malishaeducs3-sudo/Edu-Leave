import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarCheck2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  FileText,
  Plus,
  Radio,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import officeWallBackdrop from '../assets/images/office_wall_backdrop_1796204801244.jpg';
import {
  AttendanceRecord,
  Employee,
  EmployeeBranch,
  EmployeeSection,
  LeaveRequest,
  NoticeCategory,
  NoticeItem,
  OfficeHoursSettings,
  PublicHoliday,
  WorkspaceConfig,
} from '../types/leave';
import { LEAVE_TYPE_META } from '../data/seedData';
import {
  calculateEmployeeBalances,
  formatRequestDateRange,
  formatShortDate,
  isSundayIso,
} from '../utils/leaveHelpers';
import {
  calcDurationLabel,
  classifyInTime,
  computeEmployeeMonthlySummary,
  formatTime12h,
  formatYearMonthLabel,
  getCutoffMinutesFromSettings,
  getLiveTodayIso,
  getMonthDates,
  getOfficeHoursLabels,
  getWeekdayShort,
} from '../utils/attendanceHelpers';

/* ============================================================================
 * 1. DASHBOARD SECTION
 * ========================================================================== */

interface EmployeeDashboardSectionProps {
  employee: Employee;
  employees: Employee[];
  requests: LeaveRequest[];
  holidays: PublicHoliday[];
  notices: NoticeItem[];
  readNoticeIds: string[];
  records: AttendanceRecord[];
  officeSettings?: OfficeHoursSettings;
  workspaceConfig?: WorkspaceConfig;
  onSelectEmployee: (employeeId: string) => void;
  onNavigateSection: (section: EmployeeSection) => void;
}

export const EmployeeDashboardSection: React.FC<EmployeeDashboardSectionProps> = ({
  employee,
  holidays,
  notices,
  officeSettings,
  workspaceConfig,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [selectedNotice, setSelectedNotice] = useState<NoticeItem | null>(null);
  const officeLabels = useMemo(() => getOfficeHoursLabels(officeSettings), [officeSettings]);
  const showNoticeTicker = workspaceConfig?.structure.showNoticeTicker ?? true;
  const showWallBackdrop = workspaceConfig?.structure.showWallBackdrop ?? true;
  const wallTextBrand = (workspaceConfig?.style.brandName?.trim() || 'EDU-LEAVE').toUpperCase();

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const sortedNotices = useMemo(
    () =>
      notices
        .filter((n) => Boolean(n.published))
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date)),
    [notices]
  );

  // Live Clock formatting & analog hand angles
  const rawHours = now.getHours();
  const minutesNum = now.getMinutes();
  const secondsNum = now.getSeconds();
  const period = rawHours >= 12 ? 'PM' : 'AM';
  const hours12 = String(rawHours % 12 === 0 ? 12 : rawHours % 12).padStart(2, '0');
  const minutesStr = String(minutesNum).padStart(2, '0');
  const secondsStr = String(secondsNum).padStart(2, '0');

  const hourAngle = (rawHours % 12) * 30 + minutesNum * 0.5;
  const minuteAngle = minutesNum * 6 + secondsNum * 0.1;
  const secondAngle = secondsNum * 6;

  const weekdayStr = now.toLocaleDateString('en-US', { weekday: 'long' });
  const monthYearUpper = now
    .toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    .toUpperCase();
  const fullDateStr = now.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const dayNumber = now.getDate();

  const holidayDateMap = useMemo(
    () => new Map(holidays.map((h) => [h.date, h.name])),
    [holidays]
  );

  const currentMonthGrid = useMemo(() => {
    const y = now.getFullYear();
    const m = now.getMonth();
    const firstWeekday = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const cells: Array<{ day: number | null; iso: string; isSunday: boolean }> = [];
    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push({ day: null, iso: `empty-${i}`, isSunday: i === 0 });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const weekday = new Date(y, m, d).getDay();
      cells.push({ day: d, iso, isSunday: weekday === 0 });
    }
    return cells;
  }, [now.getFullYear(), now.getMonth()]);

  const timeZoneLabel = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Time';
    } catch {
      return 'Local Time';
    }
  }, []);

  return (
    <div className="space-y-6">
      {/* Live TV Broadcast Scrolling Headline Ticker at Top: Recent Notice */}
      {showNoticeTicker && (
        <section
          aria-label="Recent Notice Live Headlines"
          className="rounded-xl border border-[#CBD5E1] bg-white overflow-hidden flex items-stretch shadow-[0_6px_16px_-6px_rgba(15,23,42,0.12)]"
        >
        <div className="bg-[#B91C1C] text-white px-4 sm:px-5 py-3.5 flex items-center gap-2 shrink-0 select-none">
          <Radio className="w-4 h-4 text-[#FDE68A] shrink-0" />
          <span className="font-display font-bold text-[13px] sm:text-[14px] tracking-wide whitespace-nowrap">
            Recent Notice
          </span>
        </div>

        <div className="flex-1 min-w-0 overflow-hidden relative flex items-center bg-white ticker-marquee-container">
          <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-white to-transparent z-10" />
          <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-6 bg-gradient-to-l from-white to-transparent z-10" />

          {sortedNotices.length === 0 ? (
            <div className="px-5 py-3 text-[13px] text-[#64748B] font-medium text-left w-full">
              No notices published by HR to the live ticker yet.
            </div>
          ) : (
            <div className="ticker-marquee-track py-3">
              {[0, 1].map((dupIndex) => (
                <div key={dupIndex} className="flex items-center shrink-0">
                  {sortedNotices.map((notice) => (
                    <button
                      key={`${dupIndex}-${notice.id}`}
                      type="button"
                      onClick={() => setSelectedNotice(notice)}
                      className="inline-flex items-center gap-2.5 px-5 text-left hover:text-[#B91C1C] transition-colors cursor-pointer whitespace-nowrap group"
                    >
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#9A6B16]">
                        [{notice.category}]
                      </span>
                      <span className="text-[13.5px] font-bold text-[#061A3A] group-hover:text-[#B91C1C] transition-colors">
                        {notice.title}
                      </span>
                      <span className="text-[13px] text-[#475569]">
                        — {notice.summary}
                      </span>
                      <span className="text-[11.5px] font-medium text-[#64748B] tabular-nums">
                        ({formatShortDate(notice.date)})
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-[#C49635] text-[10px] pl-3 select-none"
                      >
                        ◆
                      </span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="hidden sm:inline-flex items-center gap-1.5 px-4 border-l border-[#E2E8F0] bg-[#F8FAFC] text-[12px] font-semibold text-[#061A3A] whitespace-nowrap shrink-0 tabular-nums">
          <span>{sortedNotices.length} Live</span>
        </div>
      </section>
      )}

      {/* Architectural Office Wall Scene with Hanging Live Wall Clock & Wall Calendar */}
      <section
        aria-label="Live Wall Clock and Calendar"
        className={`relative rounded-2xl border border-[#CFD5DF] overflow-hidden shadow-[0_14px_30px_-14px_rgba(15,23,42,0.22)] flex flex-col justify-between ${
          showWallBackdrop
            ? 'bg-gradient-to-br from-[#F3EFE6] via-[#E8E2D5] to-[#DCD3C2] min-h-[500px] sm:min-h-[540px]'
            : 'bg-white min-h-[420px] sm:min-h-[450px]'
        }`}
      >
        {/* Photorealistic Office Wall Background Image */}
        {showWallBackdrop && (
          <>
            <img
              src={officeWallBackdrop}
              alt="Corporate office architectural wall backdrop"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-black/[0.04] via-transparent to-black/[0.16] pointer-events-none"
            />
          </>
        )}

        {/* Top Wall Label Centered Over Smooth Plaster Alcove */}
        <div
          className={`relative z-10 pt-4 px-5 flex justify-center ${
            showWallBackdrop ? 'lg:pl-[41%] lg:pr-[7%]' : ''
          }`}
        >
          <div className="bg-white/80 backdrop-blur-sm border border-[#D8D0C0] rounded-md px-3 py-1 text-[10px] font-semibold tracking-[0.16em] text-[#7D5512] uppercase shadow-xs">
            Live Workspace Wall · {employee.branch || 'Mohakhali Branch'}
          </div>
        </div>

        {/* Hanging Wall Clock + Hanging Wall Calendar Mounted Side-by-Side Inside Plaster Alcove */}
        <div
          className={`relative z-10 flex-1 flex flex-col sm:flex-row items-center justify-center gap-7 sm:gap-10 lg:gap-12 px-5 pt-4 pb-20 sm:pb-24 ${
            showWallBackdrop ? 'lg:pl-[41%] lg:pr-[7%]' : ''
          }`}
        >
          {/* 1. Hanging Office Wall Clock (Realistic Wall-Mounted Scale) */}
          <div className="flex flex-col items-center">
            {/* Brass Wall Mounting Stud */}
            <div className="w-2 h-2 rounded-full bg-gradient-to-b from-[#E5B95B] to-[#9A6B16] shadow-[0_2px_4px_rgba(0,0,0,0.45)] mb-0.5" />
            <div className="relative w-[144px] h-[144px] sm:w-[164px] sm:h-[164px] rounded-full bg-white border-[6px] border-[#071A3C] shadow-[6px_14px_24px_-4px_rgba(24,18,10,0.38),2px_5px_10px_rgba(24,18,10,0.2),inset_0_4px_10px_rgba(15,23,42,0.14)] flex items-center justify-center select-none">
              {/* Inner Metallic Gold Bezel Line */}
              <div
                aria-hidden="true"
                className="absolute inset-[2.5px] rounded-full border border-[#C49635]/50 pointer-events-none"
              />

              {/* Precision SVG Clock Face + Rotating Live Hands */}
              <svg
                viewBox="0 0 240 240"
                className="w-full h-full"
                role="img"
                aria-label={`Live analog wall clock showing ${hours12}:${minutesStr}:${secondsStr} ${period}`}
              >
                {/* 60 Minute & Hour Tick Marks */}
                {Array.from({ length: 60 }, (_, idx) => {
                  const angle = (idx * 6 * Math.PI) / 180;
                  const isHourMark = idx % 5 === 0;
                  const rOuter = 109;
                  const rInner = isHourMark ? 96 : 102;
                  const x1 = 120 + rInner * Math.sin(angle);
                  const y1 = 120 - rInner * Math.cos(angle);
                  const x2 = 120 + rOuter * Math.sin(angle);
                  const y2 = 120 - rOuter * Math.cos(angle);
                  return (
                    <line
                      key={idx}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={isHourMark ? '#061A3A' : '#94A3B8'}
                      strokeWidth={isHourMark ? 2.8 : 1.15}
                      strokeLinecap="round"
                    />
                  );
                })}

                {/* 12 Hour Numerals */}
                {Array.from({ length: 12 }, (_, idx) => {
                  const num = idx === 0 ? 12 : idx;
                  const angle = (idx * 30 * Math.PI) / 180;
                  const radius = 81;
                  const x = 120 + radius * Math.sin(angle);
                  const y = 120 - radius * Math.cos(angle);
                  return (
                    <text
                      key={num}
                      x={x}
                      y={y + 5}
                      textAnchor="middle"
                      fill="#061A3A"
                      fontSize="15"
                      fontWeight="700"
                      fontFamily="var(--font-serif)"
                    >
                      {num}
                    </text>
                  );
                })}

                {/* Dial Branding */}
                <text
                  x="120"
                  y="76"
                  textAnchor="middle"
                  fill="#9A6B16"
                  fontSize="8.5"
                  fontWeight="700"
                  letterSpacing="2"
                >
                  {wallTextBrand}
                </text>

                {/* Hour Hand */}
                <g transform={`rotate(${hourAngle} 120 120)`}>
                  <line
                    x1="120"
                    y1="130"
                    x2="120"
                    y2="68"
                    stroke="#061A3A"
                    strokeWidth="5.6"
                    strokeLinecap="round"
                  />
                </g>

                {/* Minute Hand */}
                <g transform={`rotate(${minuteAngle} 120 120)`}>
                  <line
                    x1="120"
                    y1="133"
                    x2="120"
                    y2="43"
                    stroke="#0F2A56"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                  />
                </g>

                {/* Sweep Second Hand */}
                <g transform={`rotate(${secondAngle} 120 120)`}>
                  <line
                    x1="120"
                    y1="139"
                    x2="120"
                    y2="34"
                    stroke="#B91C1C"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                </g>

                {/* Center Brass Cap */}
                <circle cx="120" cy="120" r="6" fill="#C49635" stroke="#061A3A" strokeWidth="2.2" />
              </svg>

              {/* Compact Digital Readout Clear of the 6 Numeral */}
              <div className="absolute bottom-[25.5%] left-1/2 -translate-x-1/2 debossed-clock-well rounded px-1.5 py-[1.5px] pointer-events-none">
                <span className="debossed-clock-numeral font-mono font-bold text-[8.5px] sm:text-[9.5px] tracking-tight tabular-nums whitespace-nowrap block leading-tight">
                  {hours12}:{minutesStr}:{secondsStr} {period}
                </span>
              </div>
            </div>
          </div>

          {/* 2. Hanging Wall Calendar with Live Date & Compact Month Grid */}
          <div className="flex flex-col items-center">
            {/* Hanging Brass Pin + Cord */}
            <div className="relative flex flex-col items-center -mb-0.5 z-10">
              <div className="w-2 h-2 rounded-full bg-gradient-to-b from-[#E5B95B] to-[#8B5E10] shadow-[0_2px_4px_rgba(0,0,0,0.45)]" />
              <svg width="56" height="14" viewBox="0 0 56 14" className="-mt-0.5">
                <line x1="28" y1="1.5" x2="6" y2="13.5" stroke="#5C4D3B" strokeWidth="1.4" />
                <line x1="28" y1="1.5" x2="50" y2="13.5" stroke="#5C4D3B" strokeWidth="1.4" />
              </svg>
            </div>

            <div className="w-[156px] sm:w-[172px] rounded-lg bg-white border border-[#CBD5E1] shadow-[6px_14px_24px_-4px_rgba(24,18,10,0.36),2px_5px_10px_rgba(24,18,10,0.18)] overflow-hidden">
              {/* Red Calendar Header Binding with Brass Eyelets */}
              <div className="relative bg-gradient-to-b from-[#B91C1C] to-[#881313] text-white px-2.5 py-1.5 text-center">
                <div className="flex items-center justify-between px-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F8FAFC] ring-1 ring-[#450A0A]/60" />
                  <span className="text-[9.5px] font-bold tracking-[0.16em] uppercase">
                    {monthYearUpper}
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F8FAFC] ring-1 ring-[#450A0A]/60" />
                </div>
              </div>

              {/* Today's Date Sheet */}
              <div className="px-2.5 pt-2 pb-1.5 text-center border-b border-[#EFECE4]">
                <div className="text-[8.5px] font-bold tracking-[0.2em] text-[#9A6B16] uppercase">
                  {weekdayStr}
                </div>
                <div className="mt-1 inline-flex items-center justify-center debossed-clock-well rounded-lg px-4 py-0.5">
                  <span className="debossed-clock-numeral font-display font-bold text-[30px] sm:text-[34px] leading-none tabular-nums">
                    {dayNumber}
                  </span>
                </div>
                <div className="text-[10px] font-semibold text-[#061A3A] mt-1">
                  {fullDateStr}
                </div>
              </div>

              {/* Compact Live Month Grid */}
              <div className="px-2 py-1.5 bg-[#FAF8F2]/80">
                <div className="grid grid-cols-7 gap-0.5 text-center text-[8px] font-bold text-[#64748B] mb-0.5">
                  <span className="text-[#B91C1C]">Su</span>
                  <span>Mo</span>
                  <span>Tu</span>
                  <span>We</span>
                  <span>Th</span>
                  <span>Fr</span>
                  <span>Sa</span>
                </div>
                <div className="grid grid-cols-7 gap-0.5 text-center text-[9px] tabular-nums">
                  {currentMonthGrid.map((cell) => {
                    if (cell.day === null) {
                      return <span key={cell.iso} className="h-[17px]" />;
                    }
                    const isToday = cell.day === dayNumber;
                    const holidayName = holidayDateMap.get(cell.iso);
                    return (
                      <span
                        key={cell.iso}
                        title={holidayName || cell.iso}
                        className={`h-[17px] flex items-center justify-center rounded font-semibold ${
                          isToday
                            ? 'bg-[#061A3A] text-white ring-1 ring-[#C49635]'
                            : holidayName
                            ? 'bg-[#FEF3C7] text-[#92400E]'
                            : cell.isSunday
                            ? 'text-[#B91C1C]/75'
                            : 'text-[#1E293B]'
                        }`}
                      >
                        {cell.day}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Frosted Office Timing Strip Resting on Bottom Architectural Ledge */}
        <div
          className={`relative z-10 bg-white/92 backdrop-blur-md border-t border-[#D7CFC0] px-5 sm:px-8 py-3 ${
            showWallBackdrop ? 'lg:pl-[41%] lg:pr-[7%]' : ''
          }`}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center tabular-nums">
            <div>
              <div className="text-[11px] font-medium text-[#64748B]">Official Office Hours</div>
              <div className="text-[13.5px] font-semibold text-[#061A3A] mt-0.5">
                {officeLabels.rangeLabel}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[#64748B]">Check-In Grace Window</div>
              <div className="text-[13.5px] font-semibold text-[#9A6B16] mt-0.5">
                {officeLabels.graceWindowLabel}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[#64748B]">Active Time Zone</div>
              <div className="text-[13.5px] font-semibold text-[#061A3A] mt-0.5 truncate">
                {timeZoneLabel}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Read-only Notice Details Popup when clicking a ticker headline */}
      {selectedNotice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedNotice.title}
          onClick={() => setSelectedNotice(null)}
          className="fixed inset-0 z-50 bg-[#061A3A]/60 backdrop-blur-[3px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white border border-[#E2DDD1] shadow-2xl overflow-hidden"
          >
            <div className="bg-[#061A3A] px-6 py-4 text-white flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold tracking-[0.1em] text-[#E5B95B] uppercase">
                  {selectedNotice.category} · {selectedNotice.branch} · {formatShortDate(selectedNotice.date)}
                </div>
                <h2 className="font-display font-bold text-[20px] leading-snug text-white mt-1">
                  {selectedNotice.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNotice(null)}
                aria-label="Close notice"
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              <p className="text-[14px] font-semibold text-[#0F1E36]">{selectedNotice.summary}</p>
              <p className="text-[13.5px] leading-relaxed text-[#475569]">{selectedNotice.body}</p>
              <div className="pt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedNotice(null)}
                  className="px-4 py-2 rounded-lg bg-[#081C3E] text-white text-[12.5px] font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. NOTICE BOARD SECTION
 * ========================================================================== */

interface EmployeeNoticeSectionProps {
  notices: NoticeItem[];
  readNoticeIds: string[];
  onToggleNoticeRead: (noticeId: string) => void;
  onTogglePublishNotice: (noticeId: string) => void;
  onSaveNotice: (notice: NoticeItem) => void;
  onDeleteNotice: (noticeId: string) => void;
}

export const EmployeeNoticeSection: React.FC<EmployeeNoticeSectionProps> = ({
  notices,
  readNoticeIds,
  onToggleNoticeRead,
  onTogglePublishNotice,
  onSaveNotice,
  onDeleteNotice,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'All' | NoticeCategory>('All');
  const [branchFilter, setBranchFilter] = useState<'All' | EmployeeBranch>('All');
  const [query, setQuery] = useState('');

  // Notice Edit / Create / Delete state
  const [editingNotice, setEditingNotice] = useState<NoticeItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredNotices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notices
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((n) => {
        if (categoryFilter !== 'All' && n.category !== categoryFilter) return false;
        if (
          branchFilter !== 'All' &&
          n.branch !== 'All Branches' &&
          n.branch !== branchFilter
        ) {
          return false;
        }
        if (q) {
          return (
            n.title.toLowerCase().includes(q) ||
            n.summary.toLowerCase().includes(q) ||
            n.body.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [notices, categoryFilter, branchFilter, query]);

  const unreadCount = notices.filter((n) => !readNoticeIds.includes(n.id)).length;
  const publishedCount = notices.filter((n) => Boolean(n.published)).length;

  const openCreateForm = () => {
    setIsCreating(true);
    setEditingNotice({
      id: `notice-${Date.now()}`,
      title: '',
      summary: '',
      body: '',
      date: getLiveTodayIso(),
      category: 'General',
      branch: 'All Branches',
      important: false,
      published: false,
    });
  };

  const openEditForm = (notice: NoticeItem) => {
    setIsCreating(false);
    setEditingNotice({ ...notice });
  };

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNotice || !editingNotice.title.trim()) return;
    onSaveNotice({
      ...editingNotice,
      title: editingNotice.title.trim(),
      summary: editingNotice.summary.trim() || editingNotice.title.trim(),
      body: editingNotice.body.trim() || editingNotice.summary.trim() || editingNotice.title.trim(),
    });
    setEditingNotice(null);
    setIsCreating(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-[#061A3A] rounded-2xl px-6 sm:px-8 py-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold tracking-[0.1em] text-[#C8A04B] uppercase mb-1.5">
            OFFICE CIRCULARS &amp; UPDATES
          </div>
          <h1 className="font-display font-bold text-[26px] sm:text-[30px] leading-tight text-white">
            Notice Board
          </h1>
          <p className="text-[13px] text-[#CBD5E1] mt-1">
            Official HR announcements, office timing notices, and branch circulars. Published notices scroll live on Dashboard.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="text-[12.5px] font-semibold text-[#E5B95B] tabular-nums">
            {publishedCount} published · {unreadCount} unread
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C49635] hover:bg-[#D4A745] text-[#061A3A] text-[12.5px] font-semibold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>New Notice</span>
          </button>
        </div>
      </section>

      {/* Edit / New Notice Form Panel */}
      {editingNotice && (
        <form
          onSubmit={handleSaveEditor}
          className="elevated-white-card rounded-xl p-5 sm:p-6 space-y-4 border-[#C49635]"
        >
          <div className="flex items-center justify-between border-b border-[#EFECE4] pb-3">
            <h2 className="font-display font-bold text-[18px] text-[#071A3C]">
              {isCreating ? 'Create New Notice' : 'Edit Notice Details'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingNotice(null);
                setIsCreating(false);
              }}
              className="text-[12.5px] font-semibold text-[#64748B] hover:text-[#071A3C] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
            <div className="sm:col-span-2">
              <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                Notice Headline *
              </label>
              <input
                type="text"
                required
                value={editingNotice.title}
                onChange={(e) =>
                  setEditingNotice((prev) => (prev ? { ...prev, title: e.target.value } : prev))
                }
                placeholder="Enter notice title..."
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[#0F1E36]"
              />
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                Date
              </label>
              <input
                type="date"
                value={editingNotice.date}
                onChange={(e) =>
                  setEditingNotice((prev) => (prev ? { ...prev, date: e.target.value } : prev))
                }
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[#0F1E36] tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                Category
              </label>
              <select
                value={editingNotice.category}
                onChange={(e) =>
                  setEditingNotice((prev) =>
                    prev ? { ...prev, category: e.target.value as NoticeCategory } : prev
                  )
                }
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[#0F1E36]"
              >
                <option value="General">General</option>
                <option value="Attendance">Attendance</option>
                <option value="Leave Policy">Leave Policy</option>
                <option value="Holiday">Holiday</option>
              </select>
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                Target Branch
              </label>
              <select
                value={editingNotice.branch}
                onChange={(e) =>
                  setEditingNotice((prev) =>
                    prev
                      ? { ...prev, branch: e.target.value as 'All Branches' | EmployeeBranch }
                      : prev
                  )
                }
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[#0F1E36]"
              >
                <option value="All Branches">All Branches</option>
                <option value="Mohakhali Branch">Mohakhali Branch</option>
                <option value="Banani Branch">Banani Branch</option>
              </select>
            </div>

            <div className="flex items-end gap-5 pb-2">
              <label className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#0F1E36] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingNotice.important)}
                  onChange={(e) =>
                    setEditingNotice((prev) =>
                      prev ? { ...prev, important: e.target.checked } : prev
                    )
                  }
                  className="rounded border-[#CBD5E1]"
                />
                <span>Mark Important</span>
              </label>
              <label className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#0E7C5B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingNotice.published)}
                  onChange={(e) =>
                    setEditingNotice((prev) =>
                      prev ? { ...prev, published: e.target.checked } : prev
                    )
                  }
                  className="rounded border-[#CBD5E1]"
                />
                <span>Publish on Dashboard</span>
              </label>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                Short Summary (Shown in Dashboard Scroll)
              </label>
              <input
                type="text"
                value={editingNotice.summary}
                onChange={(e) =>
                  setEditingNotice((prev) => (prev ? { ...prev, summary: e.target.value } : prev))
                }
                placeholder="Brief summary headline..."
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[#0F1E36]"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                Full Notice Message
              </label>
              <textarea
                rows={3}
                value={editingNotice.body}
                onChange={(e) =>
                  setEditingNotice((prev) => (prev ? { ...prev, body: e.target.value } : prev))
                }
                placeholder="Full official notice instructions..."
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[#0F1E36]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setEditingNotice(null);
                setIsCreating(false);
              }}
              className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-[12.5px] font-semibold text-[#475569] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#081C3E] hover:bg-[#0F2A56] text-white text-[12.5px] font-semibold cursor-pointer"
            >
              {isCreating ? 'Save Notice' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <section className="elevated-white-card rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'General', 'Attendance', 'Leave Policy', 'Holiday'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-md text-[12px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-[#081C3E] text-white'
                  : 'bg-[#FAF8F2] text-[#4F5D73] hover:text-[#081C3E]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value as 'All' | EmployeeBranch)}
            aria-label="Filter notices by branch"
            className="px-3 py-1.5 rounded-lg recessed-3d-field text-[12px] font-semibold text-[#0F1E36] focus:outline-none cursor-pointer"
          >
            <option value="All">All Branches</option>
            <option value="Mohakhali Branch">Mohakhali Branch</option>
            <option value="Banani Branch">Banani Branch</option>
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notices..."
              className="pl-8 pr-3 py-1.5 rounded-lg recessed-3d-field text-[12.5px] text-[#0F1E36] placeholder:text-[#94A3B8] focus:outline-none w-52"
            />
          </div>
        </div>
      </section>

      {/* Notices Feed */}
      <section className="space-y-4">
        {filteredNotices.length === 0 ? (
          <div className="elevated-white-card rounded-lg p-8 text-center text-[13.5px] text-[#64748B]">
            No notices match your selected filter.
          </div>
        ) : (
          filteredNotices.map((notice) => {
            const isRead = readNoticeIds.includes(notice.id);
            const isPublished = Boolean(notice.published);
            return (
              <article
                key={notice.id}
                className="elevated-white-card rounded-lg p-5 sm:p-6 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#64748B] tabular-nums">
                      <Bell className="w-3.5 h-3.5 text-[#C49635] shrink-0" />
                      <span>{formatShortDate(notice.date)}</span>
                      <span>·</span>
                      <span className="font-semibold text-[#0F1E36]">{notice.category}</span>
                      <span>·</span>
                      <span>{notice.branch}</span>
                      {notice.important && (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-[#B91C1C]">Important</span>
                        </>
                      )}
                      {isPublished && (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-[#0E7C5B]">Live on Dashboard</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display font-bold text-[19px] text-[#071A3C] mt-1.5">
                      {notice.title}
                    </h2>
                  </div>

                  {/* Right Action Buttons: Delete, Edit, Published, Mark as Read */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {confirmDeleteId === notice.id ? (
                      <div className="inline-flex items-center gap-1.5 bg-[#FEF2F2] border border-[#FECACA] rounded-md px-2 py-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (editingNotice?.id === notice.id) {
                              setEditingNotice(null);
                              setIsCreating(false);
                            }
                            onDeleteNotice(notice.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-0.5 rounded bg-[#B91C1C] hover:bg-[#991B1B] text-white text-[11.5px] font-semibold cursor-pointer whitespace-nowrap transition-colors"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-1.5 py-0.5 text-[11.5px] font-semibold text-[#475569] hover:text-[#0F1E36] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(notice.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#FECACA] bg-white hover:bg-[#FEF2F2] text-[12px] font-semibold text-[#B91C1C] cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openEditForm(notice)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[12px] font-semibold text-[#0F1E36] cursor-pointer whitespace-nowrap transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#475569]" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onTogglePublishNotice(notice.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-semibold cursor-pointer whitespace-nowrap transition-colors border ${
                        isPublished
                          ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#0E7C5B] hover:bg-[#D1FAE5]'
                          : 'bg-[#FFFBEB] border-[#FCD34D] text-[#9A6B16] hover:bg-[#FEF3C7]'
                      }`}
                    >
                      {isPublished ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Published</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Publish</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleNoticeRead(notice.id)}
                      className={`px-3 py-1.5 rounded-md text-[12px] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                        isRead
                          ? 'bg-[#FAF8F2] border border-[#E2DDD1] text-[#64748B] hover:text-[#081C3E]'
                          : 'bg-[#081C3E] text-white hover:bg-[#0F2A56]'
                      }`}
                    >
                      {isRead ? 'Read' : 'Mark as Read'}
                    </button>
                  </div>
                </div>

                <p className="text-[13.5px] font-medium text-[#1E293B] mt-3">{notice.summary}</p>
                <p className="text-[13px] leading-relaxed text-[#475569] mt-2">{notice.body}</p>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
};

/* ============================================================================
 * 3. PERSONAL ATTENDANCE SECTION
 * ========================================================================== */

interface EmployeeAttendanceSectionProps {
  employee: Employee;
  employees: Employee[];
  requests: LeaveRequest[];
  holidays: PublicHoliday[];
  records: AttendanceRecord[];
  officeSettings?: OfficeHoursSettings;
  onSelectEmployee: (employeeId: string) => void;
}

export const EmployeeAttendanceSection: React.FC<EmployeeAttendanceSectionProps> = ({
  employee,
  employees,
  requests,
  holidays,
  records,
  officeSettings,
  onSelectEmployee,
}) => {
  const liveTodayIso = useMemo(() => getLiveTodayIso(), []);
  const [selectedMonth, setSelectedMonth] = useState<string>(liveTodayIso.slice(0, 7));
  const [statusFilter, setStatusFilter] = useState<'all' | 'on_time' | 'late'>('all');

  const cutoffMinutes = useMemo(
    () => getCutoffMinutesFromSettings(officeSettings),
    [officeSettings]
  );
  const officeLabels = useMemo(() => getOfficeHoursLabels(officeSettings), [officeSettings]);

  const summary = useMemo(
    () =>
      computeEmployeeMonthlySummary(
        employee,
        selectedMonth,
        records,
        requests,
        holidays,
        cutoffMinutes
      ),
    [employee, selectedMonth, records, requests, holidays, cutoffMinutes]
  );

  const holidayMap = useMemo(
    () => new Map(holidays.map((h) => [h.date, h.name])),
    [holidays]
  );

  const recordMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const r of records) {
      if (r.employeeId === employee.id) {
        map.set(r.date, r);
      }
    }
    return map;
  }, [records, employee.id]);

  const approvedLeaveDates = useMemo(() => {
    const set = new Set<string>();
    for (const r of requests) {
      if (r.employeeId === employee.id && r.status === 'approved') {
        for (const d of r.dates) set.add(d);
      }
    }
    return set;
  }, [requests, employee.id]);

  const monthRows = useMemo(() => {
    const dates = getMonthDates(selectedMonth);
    return dates
      .map((iso) => {
        const rec = recordMap.get(iso);
        const inTime = rec?.inTime || '';
        const outTime = rec?.outTime || '';
        const status = inTime ? classifyInTime(inTime, cutoffMinutes) : 'absent';
        return {
          iso,
          rec,
          inTime,
          outTime,
          status,
          onLeave: approvedLeaveDates.has(iso),
          holidayName: holidayMap.get(iso),
          sunday: isSundayIso(iso),
        };
      })
      .filter((row) => {
        if (statusFilter === 'all') return true;
        return Boolean(row.inTime) && row.status === statusFilter;
      });
  }, [selectedMonth, recordMap, approvedLeaveDates, holidayMap, statusFilter, cutoffMinutes]);

  const stepMonth = (delta: number) => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    setSelectedMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-[#061A3A] rounded-2xl px-6 sm:px-8 py-6 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold tracking-[0.1em] text-[#C8A04B] uppercase mb-1.5">
            {employee.id} · {employee.branch || 'Mohakhali Branch'} · {officeLabels.rangeLabel}
          </div>
          <h1 className="font-display font-bold text-[26px] sm:text-[30px] leading-tight text-white">
            Attendance Log
          </h1>
          <p className="text-[13px] text-[#CBD5E1] mt-1">
            Daily check-in, check-out, and punctuality history for {employee.name}.
          </p>
        </div>

        <select
          value={employee.id}
          onChange={(e) => onSelectEmployee(e.target.value)}
          aria-label="Select employee attendance"
          className="px-3.5 py-2 rounded-lg bg-white text-[#0F1E36] text-[12.5px] font-semibold border border-[#B5BBC5] focus:outline-none cursor-pointer max-w-[230px]"
        >
          {employees.map((emp) => (
            <option key={emp.id} value={emp.id}>
              {emp.name} ({emp.id})
            </option>
          ))}
        </select>
      </section>

      {/* 3 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="elevated-white-card rounded-lg px-5 py-4">
          <div className="flex items-center justify-between text-[12.5px] font-medium text-[#475569]">
            <span>On Time (Up to {officeLabels.graceCutoffLabel})</span>
            <CheckCircle2 className="w-4 h-4 text-[#0E7C5B]" />
          </div>
          <div className="font-display font-bold text-[30px] text-[#0E7C5B] tabular-nums mt-2 leading-none">
            {summary.onTimeDays}
          </div>
          <div className="text-[12px] text-[#64748B] mt-2 tabular-nums">
            {formatYearMonthLabel(selectedMonth)} · Grace {officeLabels.graceWindowLabel}
          </div>
        </div>

        <div className="elevated-white-card rounded-lg px-5 py-4">
          <div className="flex items-center justify-between text-[12.5px] font-medium text-[#475569]">
            <span>Late Arrivals</span>
            <AlertTriangle className="w-4 h-4 text-[#B91C1C]" />
          </div>
          <div className="font-display font-bold text-[30px] text-[#B91C1C] tabular-nums mt-2 leading-none">
            {summary.lateDays}
          </div>
          <div className="text-[12px] text-[#64748B] mt-2 tabular-nums">
            After {officeLabels.graceCutoffLabel} threshold
          </div>
        </div>

        <div className="elevated-white-card rounded-lg px-5 py-4">
          <div className="flex items-center justify-between text-[12.5px] font-medium text-[#475569]">
            <span>Total Logged Days</span>
            <CalendarCheck2 className="w-4 h-4 text-[#071A3C]" />
          </div>
          <div className="font-display font-bold text-[30px] text-[#071A3C] tabular-nums mt-2 leading-none">
            {summary.presentDays}
          </div>
          <div className="text-[12px] text-[#64748B] mt-2 tabular-nums">
            Approved Leave: {summary.leaveDays}d
          </div>
        </div>
      </section>

      {/* Controls & Monthly Table */}
      <section className="elevated-white-card rounded-lg overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#EFECE4] flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              aria-label="Previous month"
              className="p-1.5 rounded-lg bg-[#FAF8F2] border border-[#E2DDD1] hover:border-[#C49E48] text-[#475569] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[14px] font-semibold text-[#071A3C] min-w-[130px] text-center tabular-nums">
              {formatYearMonthLabel(selectedMonth)}
            </span>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              aria-label="Next month"
              className="p-1.5 rounded-lg bg-[#FAF8F2] border border-[#E2DDD1] hover:border-[#C49E48] text-[#475569] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="inline-flex items-center gap-1 bg-[#FAF8F2] border border-[#E2DDD1] rounded-lg p-1 text-[12px]">
            {(
              [
                { id: 'all', label: 'All Days' },
                { id: 'on_time', label: 'On Time' },
                { id: 'late', label: 'Late' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                  statusFilter === tab.id
                    ? 'bg-[#081C3E] text-white'
                    : 'text-[#4F5D73] hover:text-[#081C3E]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF8F2] border-b border-[#EAE5DA] text-[11.5px] font-semibold text-[#64748B]">
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4">Day</th>
                <th className="py-2.5 px-4">In Time</th>
                <th className="py-2.5 px-4">Out Time</th>
                <th className="py-2.5 px-4">Worked</th>
                <th className="py-2.5 px-4">Punctuality Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EDE4] text-[13px] tabular-nums">
              {monthRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#64748B]">
                    <FileText className="w-5 h-5 mx-auto mb-1.5 text-[#94A3B8]" />
                    No attendance entries match the selected filter in {formatYearMonthLabel(selectedMonth)}.
                  </td>
                </tr>
              ) : (
                monthRows.map((row) => {
                  const statusLabel = row.inTime
                    ? row.status === 'on_time'
                      ? { text: 'On Time', cls: 'text-[#0E7C5B]' }
                      : { text: 'Late', cls: 'text-[#B91C1C]' }
                    : row.onLeave
                    ? { text: 'Approved Leave', cls: 'text-[#1D4ED8]' }
                    : row.holidayName
                    ? { text: `Holiday · ${row.holidayName}`, cls: 'text-[#9A7422]' }
                    : row.sunday
                    ? { text: 'Sunday Off', cls: 'text-[#94A3B8]' }
                    : { text: 'Not Logged', cls: 'text-[#64748B]' };

                  return (
                    <tr key={row.iso} className="hover:bg-[#FAF8F2]/60 transition-colors">
                      <td className="py-2.5 px-4 font-semibold text-[#0F1E36]">
                        {formatShortDate(row.iso)}
                        {row.iso === liveTodayIso && (
                          <span className="ml-2 text-[11px] font-semibold text-[#0E7C5B]">
                            Today
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-[#475569]">{getWeekdayShort(row.iso)}</td>
                      <td className="py-2.5 px-4 font-medium text-[#0F1E36]">
                        {row.inTime ? formatTime12h(row.inTime) : '—'}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#0F1E36]">
                        {row.outTime ? formatTime12h(row.outTime) : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-[#475569]">
                        {row.inTime && row.outTime
                          ? calcDurationLabel(row.inTime, row.outTime)
                          : '—'}
                      </td>
                      <td className={`py-2.5 px-4 font-semibold ${statusLabel.cls}`}>
                        {statusLabel.text}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

/* ============================================================================
 * 4. EMPLOYEE PORTFOLIO SECTION (Employee Name)
 * ========================================================================== */

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

interface EmployeePortfolioSectionProps {
  employee: Employee;
  employees: Employee[];
  requests: LeaveRequest[];
  holidays: PublicHoliday[];
  records: AttendanceRecord[];
  portfolioNote: string;
  onSelectEmployee: (employeeId: string) => void;
  onSaveNote: (employeeId: string, note: string) => void;
}

export const EmployeePortfolioSection: React.FC<EmployeePortfolioSectionProps> = ({
  employee,
  employees,
  requests,
  holidays,
  records,
  portfolioNote,
  onSelectEmployee,
  onSaveNote,
}) => {
  const liveTodayIso = useMemo(() => getLiveTodayIso(), []);
  const currentYm = liveTodayIso.slice(0, 7);

  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [noteDraft, setNoteDraft] = useState(portfolioNote);
  const [noteSaved, setNoteSaved] = useState(false);

  React.useEffect(() => {
    setNoteDraft(portfolioNote);
    setNoteSaved(false);
  }, [employee.id, portfolioNote]);

  const balances = useMemo(
    () => calculateEmployeeBalances(employee, requests),
    [employee, requests]
  );

  const empRequests = useMemo(
    () =>
      requests
        .filter((r) => r.employeeId === employee.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [requests, employee.id]
  );

  const attendanceSummary = useMemo(
    () =>
      computeEmployeeMonthlySummary(
        employee,
        currentYm,
        records,
        requests,
        holidays
      ),
    [employee, currentYm, records, requests, holidays]
  );

  const monthlyCounts = useMemo(() => {
    const arr = Array.from({ length: 12 }, () => ({ approved: 0, pending: 0 }));
    for (const req of empRequests) {
      if (req.status === 'declined') continue;
      for (const iso of req.dates) {
        const [, m] = iso.split('-');
        const idx = Number(m) - 1;
        if (idx >= 0 && idx < 12) {
          if (req.status === 'approved') arr[idx].approved += 1;
          else arr[idx].pending += 1;
        }
      }
    }
    return arr;
  }, [empRequests]);

  const approvedDays = empRequests
    .filter((r) => r.status === 'approved')
    .reduce((sum, r) => sum + r.daysCount, 0);
  const replaceCount = empRequests.filter(
    (r) => r.mode === 'replace' && r.status !== 'declined'
  ).length;

  const emailAddress = `${employee.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '')}@malishaedu.com`;

  const handleDownloadPdf = async () => {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      const { downloadEmployeePortfolioPdf } = await import('../utils/portfolioPdf');
      await downloadEmployeePortfolioPdf(
        employee,
        requests,
        noteDraft,
        attendanceSummary
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Official Portfolio Banner */}
      <section className="bg-[#061A3A] rounded-2xl px-6 sm:px-8 py-6 text-white flex flex-col xl:flex-row xl:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-full bg-white/15 border border-white/20 flex items-center justify-center text-[17px] font-bold text-[#E5B95B] shrink-0">
            {employee.initials}
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold tracking-[0.12em] text-[#C8A04B] uppercase">
              Official Employee Dossier · {employee.id}
            </div>
            <h1 className="font-display font-bold text-[24px] sm:text-[28px] leading-tight text-white truncate">
              {employee.name}
            </h1>
            <p className="text-[13px] text-[#CBD5E1] mt-0.5 truncate">
              {employee.title} · {employee.department} · {employee.branch || 'Mohakhali Branch'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <select
            value={employee.id}
            onChange={(e) => onSelectEmployee(e.target.value)}
            aria-label="Select employee portfolio"
            className="px-3.5 py-2 rounded-lg bg-white text-[#0F1E36] text-[12.5px] font-semibold border border-[#B5BBC5] focus:outline-none cursor-pointer max-w-[230px]"
          >
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name} ({emp.id})
              </option>
            ))}
          </select>

          <motion.button
            type="button"
            whileHover={{ y: -1, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            disabled={downloadingPdf}
            onClick={() => void handleDownloadPdf()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C49635] hover:bg-[#D4A745] text-[#061A3A] text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <FileText className="w-4 h-4" />
            <span>{downloadingPdf ? 'Preparing PDF...' : 'Download Portfolio PDF'}</span>
          </motion.button>
        </div>
      </section>

      {/* Official Information Grid */}
      <section className="elevated-white-card rounded-lg p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFECE4]">
          <h2 className="font-display font-bold text-[18px] text-[#071A3C]">
            Official Employment Profile
          </h2>
          <span className="text-[12px] font-semibold text-[#0E7C5B] tabular-nums">
            Active · Full-Time Staff
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4 text-[13px]">
          <div className="rounded-lg bg-[#FAF8F2] border border-[#EAE4D7] px-4 py-3">
            <div className="text-[11px] font-medium text-[#64748B]">Employee ID</div>
            <div className="font-bold text-[#0F1E36] mt-1 tabular-nums">{employee.id}</div>
          </div>
          <div className="rounded-lg bg-[#FAF8F2] border border-[#EAE4D7] px-4 py-3">
            <div className="text-[11px] font-medium text-[#64748B]">Designation</div>
            <div className="font-semibold text-[#0F1E36] mt-1">{employee.title}</div>
          </div>
          <div className="rounded-lg bg-[#FAF8F2] border border-[#EAE4D7] px-4 py-3">
            <div className="text-[11px] font-medium text-[#64748B]">Department</div>
            <div className="font-semibold text-[#0F1E36] mt-1">{employee.department}</div>
          </div>
          <div className="rounded-lg bg-[#FAF8F2] border border-[#EAE4D7] px-4 py-3">
            <div className="text-[11px] font-medium text-[#64748B]">Office Branch</div>
            <div className="font-semibold text-[#0F1E36] mt-1">
              {employee.branch || 'Mohakhali Branch'}
            </div>
          </div>
          <div className="rounded-lg bg-[#FAF8F2] border border-[#EAE4D7] px-4 py-3">
            <div className="text-[11px] font-medium text-[#64748B]">Reporting Manager</div>
            <div className="font-semibold text-[#0F1E36] mt-1">
              {employee.teamLeadName || 'Team Leader'}
            </div>
          </div>
          <div className="rounded-lg bg-[#FAF8F2] border border-[#EAE4D7] px-4 py-3">
            <div className="text-[11px] font-medium text-[#64748B]">Official Timing</div>
            <div className="font-semibold text-[#0F1E36] mt-1 tabular-nums">
              8:15 AM – 4:15 PM (Sun Off)
            </div>
          </div>
          <div className="rounded-lg bg-[#FAF8F2] border border-[#EAE4D7] px-4 py-3">
            <div className="text-[11px] font-medium text-[#64748B]">Official Email</div>
            <div className="font-semibold text-[#0F1E36] mt-1 truncate" title={emailAddress}>
              {emailAddress}
            </div>
          </div>
          <div className="rounded-lg bg-[#FAF8F2] border border-[#EAE4D7] px-4 py-3">
            <div className="text-[11px] font-medium text-[#64748B]">Total Approved / Replace</div>
            <div className="font-bold text-[#0F1E36] mt-1 tabular-nums">
              {approvedDays}d off · {replaceCount} replace
            </div>
          </div>
        </div>
      </section>

      {/* Two-Column Portfolio Summary: Leave Balances + Current Month Attendance */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 elevated-white-card rounded-lg p-5 sm:p-6">
          <h2 className="font-display font-bold text-[17.5px] text-[#071A3C] pb-3 border-b border-[#EFECE4]">
            Annual Leave Summary (2026)
          </h2>
          <div className="overflow-x-auto mt-3">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-[11.5px] font-semibold text-[#64748B] border-b border-[#EAE5DA]">
                  <th className="py-2 pr-3">Leave Type</th>
                  <th className="py-2 px-3 text-right">Quota</th>
                  <th className="py-2 px-3 text-right">Taken</th>
                  <th className="py-2 px-3 text-right">Pending</th>
                  <th className="py-2 pl-3 text-right">Status / Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE4] text-[13px] tabular-nums">
                {(['earn', 'sick', 'half', 'others'] as const).map((t) => {
                  const meta = LEAVE_TYPE_META[t];
                  const b = balances[t];
                  return (
                    <tr key={t}>
                      <td className="py-2.5 pr-3 font-semibold text-[#0F1E36]">{meta.label}</td>
                      <td className="py-2.5 px-3 text-right text-[#475569]">
                        {b.hasLimit ? b.total : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-[#0F1E36]">
                        {b.taken}
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#9A6B16]">{b.pending}</td>
                      <td className="py-2.5 pl-3 text-right font-bold text-[#0E7C5B]">
                        {b.hasLimit ? `${b.left} left` : `${b.taken} taken`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 elevated-white-card rounded-lg p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display font-bold text-[17.5px] text-[#071A3C] pb-3 border-b border-[#EFECE4]">
              Punctuality · {formatYearMonthLabel(currentYm)}
            </h2>
            <div className="grid grid-cols-2 gap-3 mt-4 tabular-nums">
              <div className="rounded-lg bg-[#FAF8F2] border border-[#EAE4D7] px-3.5 py-2.5">
                <div className="text-[11px] text-[#64748B]">Present Days</div>
                <div className="font-display font-bold text-[22px] text-[#071A3C] mt-0.5">
                  {attendanceSummary.presentDays}
                </div>
              </div>
              <div className="rounded-lg bg-[#FAF8F2] border border-[#EAE4D7] px-3.5 py-2.5">
                <div className="text-[11px] text-[#64748B]">On Time (≤8:15 AM)</div>
                <div className="font-display font-bold text-[22px] text-[#0E7C5B] mt-0.5">
                  {attendanceSummary.onTimeDays}
                </div>
              </div>
              <div className="rounded-lg bg-[#FAF8F2] border border-[#EAE4D7] px-3.5 py-2.5">
                <div className="text-[11px] text-[#64748B]">Late (8:16+)</div>
                <div className="font-display font-bold text-[22px] text-[#B91C1C] mt-0.5">
                  {attendanceSummary.lateDays}
                </div>
              </div>
              <div className="rounded-lg bg-[#FAF8F2] border border-[#EAE4D7] px-3.5 py-2.5">
                <div className="text-[11px] text-[#64748B]">Approved Leave</div>
                <div className="font-display font-bold text-[22px] text-[#1D4ED8] mt-0.5">
                  {attendanceSummary.leaveDays}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#EFECE4] flex items-center justify-between text-[12px] text-[#64748B] tabular-nums">
            <span>
              Avg In:{' '}
              <strong className="text-[#0F1E36]">
                {attendanceSummary.avgInTime ? formatTime12h(attendanceSummary.avgInTime) : '—'}
              </strong>
            </span>
            <span>
              Punctuality:{' '}
              <strong className="text-[#0E7C5B]">{attendanceSummary.punctualityPercent}%</strong>
            </span>
          </div>
        </div>
      </section>

      {/* Year-Round Monthly Breakdown */}
      <section className="elevated-white-card rounded-lg p-5 sm:p-6">
        <h2 className="font-display font-bold text-[17.5px] text-[#071A3C] mb-3">
          Year-Round Monthly Leave Breakdown (2026)
        </h2>
        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-2 tabular-nums">
          {MONTHS_SHORT.map((month, idx) => {
            const data = monthlyCounts[idx];
            const active = data.approved > 0 || data.pending > 0;
            return (
              <div
                key={month}
                className={`rounded-lg border px-2 py-2.5 text-center ${
                  active
                    ? 'bg-[#FEF2F2] border-[#FECACA]'
                    : 'bg-[#FAF8F2] border-[#EAE5D9]'
                }`}
              >
                <div className="text-[11px] font-semibold text-[#64748B]">{month}</div>
                <div
                  className={`font-display font-bold text-[18px] mt-1 leading-none ${
                    active ? 'text-[#B91C1C]' : 'text-[#0F1E36]'
                  }`}
                >
                  {data.approved}
                </div>
                <div className="text-[10px] text-[#64748B] mt-1">
                  {data.pending > 0 ? `+${data.pending} pend` : 'days'}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Complete Leave Ledger & Official Notes */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 elevated-white-card rounded-lg p-5 sm:p-6">
          <h2 className="font-display font-bold text-[17.5px] text-[#071A3C] pb-3 border-b border-[#EFECE4]">
            Official Leave Activity Ledger ({empRequests.length})
          </h2>
          {empRequests.length === 0 ? (
            <div className="py-8 text-center text-[13px] text-[#64748B]">
              No leave applications recorded for {employee.name} yet.
            </div>
          ) : (
            <div className="overflow-x-auto mt-3">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-[11.5px] font-semibold text-[#64748B] border-b border-[#EAE5DA]">
                    <th className="py-2 pr-3">Dates</th>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3 text-right">Days</th>
                    <th className="py-2 px-3">Reason &amp; Covering</th>
                    <th className="py-2 pl-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EDE4] text-[12.5px]">
                  {empRequests.map((req) => (
                    <tr key={req.id}>
                      <td className="py-2.5 pr-3 font-semibold text-[#0F1E36] whitespace-nowrap tabular-nums">
                        {formatRequestDateRange(req.dates)}
                      </td>
                      <td className="py-2.5 px-3 text-[#334155]">
                        {LEAVE_TYPE_META[req.leaveType].label}
                        {req.mode === 'replace' ? ' (Replace)' : ''}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                        {req.daysCount}
                      </td>
                      <td className="py-2.5 px-3 text-[#475569] max-w-[240px] truncate">
                        {req.reason}
                        {req.coveringOfficerName ? ` · Cover: ${req.coveringOfficerName}` : ''}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-semibold text-[#0F1E36] whitespace-nowrap">
                        {req.status === 'approved'
                          ? 'Approved'
                          : req.status === 'with_hr'
                          ? 'With HR'
                          : req.status === 'pending_lead'
                          ? 'Team Lead'
                          : 'Declined'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 elevated-white-card rounded-lg p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display font-bold text-[17.5px] text-[#071A3C] pb-3 border-b border-[#EFECE4]">
              Official Portfolio Remarks
            </h2>
            <textarea
              rows={5}
              value={noteDraft}
              onChange={(e) => {
                setNoteDraft(e.target.value);
                setNoteSaved(false);
              }}
              placeholder="Write official portfolio or annual performance notes..."
              className="mt-3 w-full rounded-lg recessed-3d-textarea px-3.5 py-2.5 text-[13px] text-[#0F1E36] placeholder:text-[#94A3B8] focus:outline-none resize-y min-h-[120px]"
            />
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[#0E7C5B]">
              {noteSaved ? 'Saved to portfolio' : ''}
            </span>
            <button
              type="button"
              onClick={() => {
                onSaveNote(employee.id, noteDraft);
                setNoteSaved(true);
              }}
              className="px-4 py-2 rounded-lg bg-[#081C3E] hover:bg-[#0F2A56] text-white text-[12.5px] font-semibold transition-colors cursor-pointer"
            >
              Save Remarks
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

