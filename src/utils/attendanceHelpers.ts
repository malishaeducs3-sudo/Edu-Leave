import {
  AttendancePunctualityStatus,
  AttendanceRecord,
  Employee,
  LeaveRequest,
  OfficeHoursSettings,
  PublicHoliday,
} from '../types/leave';
import { TODAY_ISO } from '../data/seedData';
import { isSundayIso } from './leaveHelpers';

export const DEFAULT_OFFICE_HOURS_SETTINGS: OfficeHoursSettings = {
  startTime: '08:15',
  endTime: '16:15',
  graceCutoffTime: '08:15',
  graceWindowStart: '08:00',
  weeklyOffDay: 'Sunday',
};

export const OFFICE_HOURS = {
  start: '08:15',
  end: '16:15',
  startLabel: '8:15 AM',
  endLabel: '4:15 PM',
};

export const ATTENDANCE_RULES = {
  earlyCutoffMinutes: 8 * 60 + 15, // Up to 8:15 AM (including 8:00–8:15) -> On Time
  justTimeEndMinutes: 8 * 60 + 15, // 8:16 AM+ -> Late
};

export function getCutoffMinutesFromSettings(settings?: OfficeHoursSettings): number {
  if (!settings) return ATTENDANCE_RULES.earlyCutoffMinutes;
  const parsed = parseTimeToMinutes(settings.graceCutoffTime);
  return parsed !== null ? parsed : ATTENDANCE_RULES.earlyCutoffMinutes;
}

export function getOfficeHoursLabels(settings?: OfficeHoursSettings) {
  const active = settings || DEFAULT_OFFICE_HOURS_SETTINGS;
  const startLabel = formatTime12h(active.startTime);
  const endLabel = formatTime12h(active.endTime);
  const graceStartLabel = formatTime12h(active.graceWindowStart);
  const graceEndLabel = formatTime12h(active.graceCutoffTime);
  return {
    rangeLabel: `${startLabel} – ${endLabel}`,
    graceWindowLabel: `${graceStartLabel} – ${graceEndLabel}`,
    graceCutoffLabel: graceEndLabel,
    weeklyOffDay: active.weeklyOffDay,
  };
}

export function parseTimeToMinutes(hhmm: string): number | null {
  if (!hhmm || !hhmm.includes(':')) return null;
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

export function classifyInTime(
  inTime: string,
  earlyCutoffMinutes: number = ATTENDANCE_RULES.earlyCutoffMinutes
): AttendancePunctualityStatus {
  const mins = parseTimeToMinutes(inTime);
  if (mins === null) return 'absent';
  if (mins <= earlyCutoffMinutes) return 'on_time';
  return 'late';
}

export function formatTime12h(hhmm: string): string {
  const mins = parseTimeToMinutes(hhmm);
  if (mins === null) return '—';
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function calcDurationLabel(inTime: string, outTime: string): string {
  const inMins = parseTimeToMinutes(inTime);
  const outMins = parseTimeToMinutes(outTime);
  if (inMins === null || outMins === null || outMins <= inMins) return '—';
  const diff = outMins - inMins;
  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;
  return `${hrs}h ${String(mins).padStart(2, '0')}m`;
}

export function getMonthDates(yearMonth: string): string[] {
  const [yStr, mStr] = yearMonth.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return [];
  const daysInMonth = new Date(y, m, 0).getDate();
  const list: string[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    list.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return list;
}

export function getLiveTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function getDatesInRange(fromIso: string, toIso: string, maxDays = 90): string[] {
  if (!fromIso && !toIso) return [];
  const a = fromIso || toIso;
  const b = toIso || fromIso;
  const [startIso, endIso] = a <= b ? [a, b] : [b, a];
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  if (!sy || !sm || !sd || !ey || !em || !ed) return [];

  const cursor = new Date(sy, sm - 1, sd);
  const end = new Date(ey, em - 1, ed);
  const list: string[] = [];
  while (cursor <= end && list.length < maxDays) {
    list.push(
      `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(
        cursor.getDate()
      ).padStart(2, '0')}`
    );
    cursor.setDate(cursor.getDate() + 1);
  }
  return list;
}

export function formatYearMonthLabel(yearMonth: string): string {
  const [yStr, mStr] = yearMonth.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return yearMonth;
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function getWeekdayShort(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short' });
}

export function getWeekdayFull(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long' });
}

export interface EmployeeMonthlyAttendanceSummary {
  employee: Employee;
  month: string;
  workingDaysCount: number;
  presentDays: number;
  onTimeDays: number;
  within15Days: number;
  lateDays: number;
  leaveDays: number;
  absentDays: number;
  avgInTime: string;
  avgOutTime: string;
  punctualityPercent: number;
}

export function computeEmployeeMonthlySummary(
  employee: Employee,
  yearMonth: string,
  records: AttendanceRecord[],
  requests: LeaveRequest[],
  holidays: PublicHoliday[],
  earlyCutoffMinutes: number = ATTENDANCE_RULES.earlyCutoffMinutes
): EmployeeMonthlyAttendanceSummary {
  const monthDates = getMonthDates(yearMonth);
  const holidaySet = new Set(holidays.map((h) => h.date));
  const approvedLeaveSet = new Set<string>();

  for (const req of requests) {
    if (req.employeeId === employee.id && req.status === 'approved') {
      for (const d of req.dates) {
        if (d.startsWith(yearMonth)) {
          approvedLeaveSet.add(d);
        }
      }
    }
  }

  const empMonthRecords = new Map<string, AttendanceRecord>();
  for (const rec of records) {
    if (rec.employeeId === employee.id && rec.date.startsWith(yearMonth)) {
      empMonthRecords.set(rec.date, rec);
    }
  }

  let workingDaysCount = 0;
  let presentDays = 0;
  let onTimeDays = 0;
  let within15Days = 0;
  let lateDays = 0;
  let leaveDays = 0;
  let absentDays = 0;
  let inSum = 0;
  let inCount = 0;
  let outSum = 0;
  let outCount = 0;

  for (const iso of monthDates) {
    const isOff = isSundayIso(iso) || holidaySet.has(iso);
    const rec = empMonthRecords.get(iso);

    if (!isOff) {
      workingDaysCount++;
    }

    if (rec && rec.inTime) {
      presentDays++;
      const status = classifyInTime(rec.inTime, earlyCutoffMinutes);
      if (status === 'on_time') onTimeDays++;
      else if (status === 'within_15') within15Days++;
      else if (status === 'late') lateDays++;

      const inM = parseTimeToMinutes(rec.inTime);
      const outM = parseTimeToMinutes(rec.outTime);
      if (inM !== null) {
        inSum += inM;
        inCount++;
      }
      if (outM !== null) {
        outSum += outM;
        outCount++;
      }
    } else if (approvedLeaveSet.has(iso)) {
      leaveDays++;
    } else if (!isOff && iso <= TODAY_ISO) {
      absentDays++;
    }
  }

  const avgInMins = inCount > 0 ? Math.round(inSum / inCount) : null;
  const avgOutMins = outCount > 0 ? Math.round(outSum / outCount) : null;

  const minsToHhmm = (m: number | null) =>
    m === null
      ? ''
      : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

  const punctualityPercent =
    presentDays > 0
      ? Math.round(((onTimeDays + within15Days) / presentDays) * 100)
      : 0;

  return {
    employee,
    month: yearMonth,
    workingDaysCount,
    presentDays,
    onTimeDays,
    within15Days,
    lateDays,
    leaveDays,
    absentDays,
    avgInTime: minsToHhmm(avgInMins),
    avgOutTime: minsToHhmm(avgOutMins),
    punctualityPercent,
  };
}

function deterministicHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Generates realistic deterministic November 2026 attendance logs (up to TODAY_ISO)
 * across all employees, respecting Sundays, holidays, and approved leave requests.
 */
export function generateInitialAttendanceRecords(
  employees: Employee[],
  requests: LeaveRequest[],
  holidays: PublicHoliday[]
): AttendanceRecord[] {
  const monthDates = getMonthDates('2026-11').filter((d) => d <= TODAY_ISO);
  const holidaySet = new Set(holidays.map((h) => h.date));
  const approvedByEmp = new Map<string, Set<string>>();

  for (const req of requests) {
    if (req.status !== 'approved') continue;
    if (!approvedByEmp.has(req.employeeId)) {
      approvedByEmp.set(req.employeeId, new Set());
    }
    const set = approvedByEmp.get(req.employeeId)!;
    for (const d of req.dates) set.add(d);
  }

  const records: AttendanceRecord[] = [];

  for (const emp of employees) {
    const empLeaves = approvedByEmp.get(emp.id) || new Set<string>();
    for (const iso of monthDates) {
      if (isSundayIso(iso) || holidaySet.has(iso) || empLeaves.has(iso)) {
        continue;
      }

      const roll = deterministicHash(`${emp.id}-${iso}`) % 100;
      let inMins: number;
      if (roll < 86) {
        // 7:25 AM – 8:15 AM (On Time)
        inMins = 7 * 60 + 25 + (deterministicHash(`${emp.id}-${iso}-m`) % 51);
      } else {
        // 8:16 AM – 8:52 AM (Late)
        inMins = 8 * 60 + 16 + (deterministicHash(`${emp.id}-${iso}-l`) % 37);
      }

      // Out Time: 5:00 PM – 6:15 PM
      const outMins = 17 * 60 + (deterministicHash(`${emp.id}-${iso}-out`) % 76);

      const inTime = `${String(Math.floor(inMins / 60)).padStart(2, '0')}:${String(
        inMins % 60
      ).padStart(2, '0')}`;
      const outTime = `${String(Math.floor(outMins / 60)).padStart(2, '0')}:${String(
        outMins % 60
      ).padStart(2, '0')}`;

      records.push({
        id: `${emp.id}_${iso}`,
        employeeId: emp.id,
        date: iso,
        inTime,
        outTime,
      });
    }
  }

  return records;
}

/**
 * Parses flexible Khata/register time entries such as:
 * "7:55", "7.55", "755", "0755", "8:10 am", "5:30", "530", "17:30", "5 pm"
 * into normalized 24-hour "HH:MM" strings.
 * - For `in` context: 1..5 -> PM (unless explicit am/pm); 6..11 -> AM; 12..23 -> 24h
 * - For `out` context: 1..11 -> PM (unless explicit am/pm); 12..23 -> 24h
 */
export function parseFlexibleTimeInput(
  raw: string,
  context: 'in' | 'out' = 'in'
): string {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return '';

  let meridiem: 'am' | 'pm' | null = null;
  let core = cleaned;

  if (/(am|a\.m\.)$/.test(core)) {
    meridiem = 'am';
    core = core.replace(/(am|a\.m\.)$/, '').trim();
  } else if (/(pm|p\.m\.)$/.test(core)) {
    meridiem = 'pm';
    core = core.replace(/(pm|p\.m\.)$/, '').trim();
  }

  let hours = -1;
  let mins = 0;

  // Formats with separator: "7:55", "7.55", "7 55"
  const sepMatch = core.match(/^(\d{1,2})[:.\s](\d{1,2})$/);
  if (sepMatch) {
    hours = Number(sepMatch[1]);
    mins = Number(sepMatch[2]);
  } else {
    // Compact digits: "755", "0755", "1730", "8", "5"
    const digitsOnly = core.replace(/[^0-9]/g, '');
    if (!digitsOnly) return '';
    if (digitsOnly.length <= 2) {
      hours = Number(digitsOnly);
      mins = 0;
    } else if (digitsOnly.length === 3) {
      hours = Number(digitsOnly.slice(0, 1));
      mins = Number(digitsOnly.slice(1, 3));
    } else if (digitsOnly.length === 4) {
      hours = Number(digitsOnly.slice(0, 2));
      mins = Number(digitsOnly.slice(2, 4));
    } else {
      return '';
    }
  }

  if (Number.isNaN(hours) || Number.isNaN(mins) || mins < 0 || mins > 59 || hours < 0 || hours > 23) {
    return '';
  }

  if (meridiem === 'am') {
    if (hours === 12) hours = 0;
  } else if (meridiem === 'pm') {
    if (hours >= 1 && hours <= 11) hours += 12;
  } else {
    if (context === 'out') {
      // Check-out times like 5:00 or 6:30 mean 17:00 or 18:30
      if (hours >= 1 && hours <= 11) hours += 12;
    } else {
      // Check-in times like 1:00..5:59 without AM/PM are afternoon; 6..11 are morning
      if (hours >= 1 && hours <= 5) hours += 12;
    }
  }

  if (hours < 0 || hours > 23) return '';
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export interface ParsedKhataLine {
  lineNumber: number;
  rawLine: string;
  employee: Employee | null;
  inTime: string;
  outTime: string;
  error?: string;
}

export function parseKhataBulkLines(
  text: string,
  employees: Employee[],
  defaultOutTime = '16:15'
): ParsedKhataLine[] {
  const lines = text.split(/\r?\n/);
  const results: ParsedKhataLine[] = [];

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    // Extract time-like tokens from the right side of the line
    // Matches patterns like 7:55, 7.55, 07:55am, 5:30 pm, 755, 1730
    const tokens = trimmed.split(/[\t,|]+|\s{1,}/).filter(Boolean);
    const timeTokenPattern = /^(\d{1,2}[:.]\d{2}|\d{3,4})(\s*(am|pm))?$/i;

    // Re-join any standalone am/pm token with previous token
    const mergedTokens: string[] = [];
    for (const tok of tokens) {
      if (/^(am|pm|a\.m\.|p\.m\.)$/i.test(tok) && mergedTokens.length > 0) {
        mergedTokens[mergedTokens.length - 1] += tok;
      } else {
        mergedTokens.push(tok);
      }
    }

    const foundTimes: { index: number; raw: string }[] = [];
    for (let i = 0; i < mergedTokens.length; i++) {
      if (timeTokenPattern.test(mergedTokens[i])) {
        foundTimes.push({ index: i, raw: mergedTokens[i] });
      }
    }

    if (foundTimes.length === 0) {
      results.push({
        lineNumber: idx + 1,
        rawLine: trimmed,
        employee: null,
        inTime: '',
        outTime: '',
        error: 'No time found (e.g. 7:55 or 8.10)',
      });
      return;
    }

    // Take last 1 or 2 time tokens as In / Out
    const timeStartIndex =
      foundTimes.length >= 2
        ? foundTimes[foundTimes.length - 2].index
        : foundTimes[foundTimes.length - 1].index;

    const empQuery = mergedTokens.slice(0, timeStartIndex).join(' ').trim();
    const rawIn =
      foundTimes.length >= 2
        ? foundTimes[foundTimes.length - 2].raw
        : foundTimes[foundTimes.length - 1].raw;
    const rawOut =
      foundTimes.length >= 2 ? foundTimes[foundTimes.length - 1].raw : '';

    const inTime = parseFlexibleTimeInput(rawIn, 'in');
    const outTime = rawOut ? parseFlexibleTimeInput(rawOut, 'out') : defaultOutTime;

    // Match employee by exact ID, numeric suffix (e.g. "001" or "1"), or name substring
    const qLower = empQuery.toLowerCase();
    const numericSuffix = qLower.replace(/^emp-?0*/i, '').replace(/^0+/, '');
    let matched: Employee | null = null;

    if (qLower) {
      matched =
        employees.find((e) => e.id.toLowerCase() === qLower) ||
        employees.find(
          (e) =>
            numericSuffix &&
            e.id.replace(/^EMP-0*/i, '') === numericSuffix
        ) ||
        employees.find((e) => e.name.toLowerCase() === qLower) ||
        employees.find((e) => e.name.toLowerCase().includes(qLower)) ||
        null;
    }

    if (!matched) {
      results.push({
        lineNumber: idx + 1,
        rawLine: trimmed,
        employee: null,
        inTime,
        outTime,
        error: empQuery ? `Employee "${empQuery}" not found` : 'Missing employee ID or name',
      });
      return;
    }

    if (!inTime) {
      results.push({
        lineNumber: idx + 1,
        rawLine: trimmed,
        employee: matched,
        inTime: '',
        outTime,
        error: `Invalid In Time "${rawIn}"`,
      });
      return;
    }

    results.push({
      lineNumber: idx + 1,
      rawLine: trimmed,
      employee: matched,
      inTime,
      outTime,
    });
  });

  return results;
}

