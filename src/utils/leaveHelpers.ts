import { Employee, LeaveRequest, LeaveType, PublicHoliday } from '../types/leave';
import { TODAY_ISO } from '../data/seedData';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(iso: string, days: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

export function isSundayIso(iso: string): boolean {
  return parseIsoDate(iso).getDay() === 0;
}

export function getHoliday(iso: string, holidays: PublicHoliday[]): PublicHoliday | undefined {
  return holidays.find((h) => h.date === iso);
}

export function isNonWorkingDay(iso: string, holidays: PublicHoliday[]): boolean {
  return isSundayIso(iso) || Boolean(getHoliday(iso, holidays));
}

export function getMonthTitle(year: number, monthIndex: number): string {
  return `${MONTH_NAMES[monthIndex]} ${year}`;
}

export function getWeekdayLetter(iso: string): string {
  return WEEKDAY_LETTERS[parseIsoDate(iso).getDay()];
}

export function getDayNumber(iso: string): number {
  return parseIsoDate(iso).getDate();
}

export function formatShortDate(iso: string): string {
  const d = parseIsoDate(iso);
  return `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]}`;
}

export function formatRequestDateRange(dates: string[]): string {
  if (dates.length === 0) return '';
  const sorted = [...dates].sort();
  if (sorted.length === 1) {
    return formatShortDate(sorted[0]);
  }
  // Check if contiguous (allowing skipped Sundays/holidays in between, or just start to end)
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  // Check if dates are scattered (e.g., more than 3 calendar days gap between consecutive dates without being weekend/holiday)
  let contiguous = true;
  for (let i = 1; i < sorted.length; i++) {
    const prev = parseIsoDate(sorted[i - 1]);
    const curr = parseIsoDate(sorted[i]);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > 2) {
      contiguous = false;
      break;
    }
  }
  if (contiguous || sorted.length > 3) {
    return `${formatShortDate(first)} to ${formatShortDate(last)}`;
  }
  return sorted.map(formatShortDate).join(', ');
}

export function getWorkingDaysBetween(
  startIso: string,
  endIso: string,
  holidays: PublicHoliday[]
): string[] {
  const [a, b] = startIso <= endIso ? [startIso, endIso] : [endIso, startIso];
  const result: string[] = [];
  let cursor = a;
  let guard = 0;
  while (cursor <= b && guard < 120) {
    if (!isNonWorkingDay(cursor, holidays)) {
      result.push(cursor);
    }
    cursor = addDaysIso(cursor, 1);
    guard++;
  }
  return result;
}

export function getNextWorkingDays(
  fromIso: string,
  count: number,
  holidays: PublicHoliday[]
): string[] {
  const result: string[] = [];
  let cursor = fromIso;
  let guard = 0;
  while (result.length < count && guard < 60) {
    if (!isNonWorkingDay(cursor, holidays)) {
      result.push(cursor);
    }
    cursor = addDaysIso(cursor, 1);
    guard++;
  }
  return result;
}

export interface LeaveBalanceSummary {
  hasLimit: boolean;
  total: number;
  taken: number;
  pending: number;
  left: number;
}

export function calculateEmployeeBalances(
  employee: Employee,
  requests: LeaveRequest[]
): Record<LeaveType, LeaveBalanceSummary> {
  const empRequests = requests.filter((r) => r.employeeId === employee.id);

  const build = (type: LeaveType): LeaveBalanceSummary => {
    const hasLimit = type === 'earn';
    const total = hasLimit ? employee.quotas[type] : 0;
    const taken = empRequests
      .filter((r) => r.leaveType === type && r.status === 'approved')
      .reduce((acc, r) => acc + r.daysCount, 0);
    const pending = empRequests
      .filter((r) => r.leaveType === type && (r.status === 'pending_lead' || r.status === 'with_hr'))
      .reduce((acc, r) => acc + r.daysCount, 0);
    const left = hasLimit ? Math.max(0, total - taken - pending) : 0;
    return { hasLimit, total, taken, pending, left };
  };

  return {
    earn: build('earn'),
    sick: build('sick'),
    half: build('half'),
    others: build('others'),
  };
}

export function getMonthGridDays(year: number, monthIndex: number): Array<{ iso: string | null; day: number | null }> {
  const firstDay = new Date(year, monthIndex, 1);
  const startOffset = firstDay.getDay(); // 0 = Sunday
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const cells: Array<{ iso: string | null; day: number | null }> = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push({ iso: null, day: null });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = toIsoDate(new Date(year, monthIndex, day));
    cells.push({ iso, day });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ iso: null, day: null });
  }
  return cells;
}

export function isPastDate(iso: string): boolean {
  return iso < TODAY_ISO;
}

export function buildFourWeekDates(startIso: string): string[] {
  const days: string[] = [];
  for (let i = 0; i < 28; i++) {
    days.push(addDaysIso(startIso, i));
  }
  return days;
}
