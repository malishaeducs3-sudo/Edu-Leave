import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Employee, LeaveRequest, PublicHoliday } from '../types/leave';
import { LEAVE_TYPE_META, TODAY_ISO } from '../data/seedData';
import {
  addDaysIso,
  buildFourWeekDates,
  formatRequestDateRange,
  formatShortDate,
  getDayNumber,
  getHoliday,
  getWeekdayLetter,
  isSundayIso,
} from '../utils/leaveHelpers';

interface TeamCalendarViewProps {
  employees: Employee[];
  requests: LeaveRequest[];
  holidays: PublicHoliday[];
  hideHero?: boolean;
}

export const TeamCalendarView: React.FC<TeamCalendarViewProps> = ({
  employees,
  requests,
  holidays,
  hideHero = false,
}) => {
  const [windowStartIso, setWindowStartIso] = useState(TODAY_ISO);
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [onlyOnLeave, setOnlyOnLeave] = useState(false);
  const [selectedCell, setSelectedCell] = useState<{
    request: LeaveRequest;
    employee: Employee;
    clickedDate: string;
  } | null>(null);

  const fourWeekDates = useMemo(() => buildFourWeekDates(windowStartIso), [windowStartIso]);

  const departments = useMemo(
    () => Array.from(new Set(employees.map((e) => e.department))).sort(),
    [employees]
  );

  // Map employeeId -> dateIso -> LeaveRequest (non-declined)
  const leaveLookup = useMemo(() => {
    const map = new Map<string, Map<string, LeaveRequest>>();
    for (const req of requests) {
      if (req.status === 'declined') continue;
      if (!map.has(req.employeeId)) {
        map.set(req.employeeId, new Map());
      }
      const empDates = map.get(req.employeeId)!;
      for (const d of req.dates) {
        empDates.set(d, req);
      }
    }
    return map;
  }, [requests]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees.filter((emp) => {
      if (deptFilter !== 'all' && emp.department !== deptFilter) return false;
      if (
        q &&
        !emp.name.toLowerCase().includes(q) &&
        !emp.id.toLowerCase().includes(q) &&
        !emp.department.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (onlyOnLeave) {
        const empDates = leaveLookup.get(emp.id);
        if (!empDates) return false;
        const hasInWindow = fourWeekDates.some((d) => empDates.has(d));
        if (!hasInWindow) return false;
      }
      return true;
    });
  }, [employees, deptFilter, searchQuery, onlyOnLeave, leaveLookup, fourWeekDates]);

  const windowNavButtons = (darkBg: boolean) => (
    <div className="flex items-center gap-2 shrink-0">
      <motion.button
        type="button"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => setWindowStartIso((d) => addDaysIso(d, -14))}
        className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
          darkBg
            ? 'bg-white/10 hover:bg-white/20 text-white'
            : 'bg-[#FAF8F2] border border-[#E5E0D5] hover:border-[#C49E48] text-[#081C3E]'
        }`}
        title="Previous 2 weeks"
      >
        <ChevronLeft className="w-4 h-4" />
      </motion.button>
      {windowStartIso !== TODAY_ISO && (
        <motion.button
          type="button"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setWindowStartIso(TODAY_ISO)}
          className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
            darkBg
              ? 'bg-white/10 hover:bg-white/20 text-white'
              : 'bg-[#FAF8F2] border border-[#E5E0D5] hover:border-[#C49E48] text-[#081C3E]'
          }`}
        >
          Today
        </motion.button>
      )}
      <motion.button
        type="button"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => setWindowStartIso((d) => addDaysIso(d, 14))}
        className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
          darkBg
            ? 'bg-white/10 hover:bg-white/20 text-white'
            : 'bg-[#FAF8F2] border border-[#E5E0D5] hover:border-[#C49E48] text-[#081C3E]'
        }`}
        title="Next 2 weeks"
      >
        <ChevronRight className="w-4 h-4" />
      </motion.button>
    </div>
  );

  return (
    <div className="space-y-6">
      {!hideHero && (
        <section className="bg-[#061A3A] rounded-2xl px-7 sm:px-9 py-7 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold tracking-[0.1em] text-[#C8A04B] uppercase mb-2">
              LEAVE MANAGEMENT · LEADERSHIP & HR
            </div>
            <h1 className="font-display font-bold text-[28px] sm:text-[32px] leading-tight text-white">
              Team calendar
            </h1>
            <p className="text-[14px] text-[#A8B7CE] mt-1.5">
              Red dates indicate employees on leave. Click any red date to view the leave reason.
            </p>
          </div>

          {windowNavButtons(true)}
        </section>
      )}

      {/* Matrix Calendar Card */}
      <section className="bg-white border border-[#EAE5DA] rounded-2xl p-5 sm:p-6">
        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[#EFECE4]">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name or EMP ID..."
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[#FAF8F2] border border-[#E5E0D5] text-[12.5px] text-[#0F1E36] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#C49E48] w-56"
              />
            </div>

            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              aria-label="Filter by department"
              className="px-3 py-1.5 rounded-xl bg-[#FAF8F2] border border-[#E5E0D5] text-[12.5px] font-medium text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
            >
              <option value="all">All departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyOnLeave((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-[12.5px] font-medium border transition-colors cursor-pointer ${
                onlyOnLeave
                  ? 'bg-[#081C3E] text-white border-[#081C3E]'
                  : 'bg-[#FAF8F2] text-[#475569] border-[#E5E0D5] hover:border-[#C49E48]'
              }`}
            >
              Only on leave
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-[12px] text-[#64748B] tabular-nums">
              Showing {filteredEmployees.length} of {employees.length} employees
            </div>
            {hideHero && windowNavButtons(false)}
          </div>
        </div>

        {/* Selected Leave Detail Panel (appears when clicking a red date) */}
        <AnimatePresence>
          {selectedCell && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.985 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="mb-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3.5 flex items-start justify-between gap-4"
            >
              <div className="space-y-1 text-[13px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] inline-block shrink-0" />
                  <span className="font-semibold text-[#0F1E36]">
                    {selectedCell.employee.name}
                  </span>
                  <span className="text-[12px] font-medium text-[#64748B] tabular-nums">
                    ({selectedCell.employee.id} · {selectedCell.employee.department})
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white border border-[#FCA5A5] text-[#B91C1C]">
                    {LEAVE_TYPE_META[selectedCell.request.leaveType].label} leave ·{' '}
                    {selectedCell.request.status === 'approved'
                      ? 'Approved'
                      : selectedCell.request.status === 'with_hr'
                      ? 'With HR'
                      : 'Waiting team lead'}
                  </span>
                  {selectedCell.request.mode === 'replace' && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FBF0CE] border border-[#EEDB9E] text-[#9A7422]">
                      Replace
                      {selectedCell.request.replaceDutyDate
                        ? ` · Duty ${formatShortDate(selectedCell.request.replaceDutyDate)}`
                        : ''}
                    </span>
                  )}
                </div>

                <div className="text-[#334155] pl-4.5">
                  <span className="font-medium text-[#0F1E36]">
                    Date clicked: {formatShortDate(selectedCell.clickedDate)}
                  </span>{' '}
                  <span className="text-[#64748B]">
                    (Full leave: {formatRequestDateRange(selectedCell.request.dates)} ·{' '}
                    {selectedCell.request.daysCount}{' '}
                    {selectedCell.request.daysCount === 1 ? 'day' : 'days'})
                  </span>
                </div>

                <div className="text-[#0F1E36] pl-4.5">
                  <span className="font-semibold text-[#991B1B]">Reason:</span>{' '}
                  {selectedCell.request.reason}
                </div>

                {selectedCell.request.coveringOfficerName && (
                  <div className="text-[12px] text-[#334155] pl-4.5">
                    <span className="font-semibold text-[#0F1E36]">Covering Officer:</span>{' '}
                    {selectedCell.request.coveringOfficerName}
                  </div>
                )}

                {selectedCell.request.leadNote && (
                  <div className="text-[12px] text-[#475569] pl-4.5">
                    <span className="font-medium">Team Lead note:</span>{' '}
                    {selectedCell.request.leadNote}
                  </div>
                )}
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setSelectedCell(null)}
                className="text-[#991B1B] hover:text-[#7F1D1D] p-1 cursor-pointer shrink-0"
                aria-label="Close leave details"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 28-Day Scrollable Calendar Grid */}
        <div className="overflow-x-auto max-h-[560px] overflow-y-auto border border-[#EFECE4] rounded-xl">
          <div className="min-w-[980px]">
            {/* Sticky Header Row */}
            <div className="grid grid-cols-[200px_repeat(28,minmax(0,1fr))] border-b border-[#EAE5DA] sticky top-0 z-20 bg-white">
              <div className="py-2.5 px-3 text-[11.5px] font-semibold text-[#64748B] bg-white sticky left-0 z-30 border-r border-[#F1EDE4]">
                Employee
              </div>
              {fourWeekDates.map((iso) => {
                const sunday = isSundayIso(iso);
                const holiday = getHoliday(iso, holidays);
                const isToday = iso === TODAY_ISO;

                return (
                  <div
                    key={iso}
                    title={holiday ? holiday.name : sunday ? 'Sunday (Holiday)' : iso}
                    className={`py-2 text-center border-l border-[#F1EDE4] relative ${
                      holiday || sunday ? 'bg-[#FBF0CE]' : 'bg-white'
                    }`}
                  >
                    {isToday && (
                      <div className="absolute top-0 inset-x-0.5 h-0.5 bg-[#C49E48] rounded-full" />
                    )}
                    <div
                      className={`text-[11.5px] font-semibold tabular-nums leading-tight ${
                        isToday ? 'text-[#071A3C]' : 'text-[#1E293B]'
                      }`}
                    >
                      {getDayNumber(iso)}
                    </div>
                    <div className="text-[10px] text-[#788292] mt-0.5">
                      {getWeekdayLetter(iso)}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Employee Rows */}
            <div className="divide-y divide-[#EFECE4]">
              {filteredEmployees.map((emp) => {
                const empDates = leaveLookup.get(emp.id);

                return (
                  <div
                    key={emp.id}
                    className="grid grid-cols-[200px_repeat(28,minmax(0,1fr))] items-stretch min-h-[46px]"
                  >
                    {/* Sticky Left Employee Cell */}
                    <div className="py-2 px-3 bg-white sticky left-0 z-10 border-r border-[#F1EDE4] flex flex-col justify-center">
                      <div className="text-[12.5px] font-semibold text-[#0F1E36] truncate">
                        {emp.name}
                      </div>
                      <div className="text-[11px] text-[#6B778C] truncate tabular-nums">
                        {emp.id} · {emp.department}
                      </div>
                    </div>

                    {/* 28 Day Cells */}
                    {fourWeekDates.map((iso) => {
                      const sunday = isSundayIso(iso);
                      const holiday = getHoliday(iso, holidays);
                      const req = empDates?.get(iso);

                      if (req) {
                        const isWaiting =
                          req.status === 'pending_lead' || req.status === 'with_hr';
                        const isSelected =
                          selectedCell?.request.id === req.id &&
                          selectedCell?.clickedDate === iso;

                        return (
                          <button
                            key={iso}
                            type="button"
                            onClick={() =>
                              setSelectedCell({
                                request: req,
                                employee: emp,
                                clickedDate: iso,
                              })
                            }
                            title={`${emp.name} (${emp.id}) · ${
                              LEAVE_TYPE_META[req.leaveType].label
                            } — Click to see reason`}
                            className={`border-l border-[#F1EDE4] flex items-center justify-center p-1 cursor-pointer transition-all ${
                              isSelected ? 'bg-[#FEE2E2]' : 'bg-white hover:bg-[#FEF2F2]'
                            }`}
                          >
                            <span
                              className={`w-full h-7 rounded-md flex items-center justify-center text-[10.5px] font-bold tabular-nums shadow-2xs transition-transform hover:scale-105 ${
                                isWaiting ? 'striped-red text-white' : 'bg-[#DC2626] text-white'
                              } ${isSelected ? 'ring-2 ring-[#081C3E] ring-offset-1' : ''}`}
                            >
                              {getDayNumber(iso)}
                            </span>
                          </button>
                        );
                      }

                      return (
                        <div
                          key={iso}
                          className={`border-l border-[#F1EDE4] ${
                            holiday || sunday ? 'bg-[#FBF0CE]' : 'bg-white'
                          }`}
                        />
                      );
                    })}
                  </div>
                );
              })}

              {filteredEmployees.length === 0 && (
                <div className="py-10 text-center text-[13px] text-[#64748B]">
                  No employees match your search or filter.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 pt-3 border-t border-[#F1EDE4] flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-[#556378]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-sm bg-[#DC2626] inline-block" />
            On leave (Approved)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-sm striped-red inline-block" />
            On leave (Waiting approval)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-sm bg-[#FBF0CE] border border-[#EAD8A3] inline-block" />
            Holiday (Sunday / Public holiday)
          </span>
          <span className="text-[#64748B] ml-1">
            Click any red date cell to view employee leave reason & approval status
          </span>
        </div>
      </section>
    </div>
  );
};
