export type UserRole = 'employee' | 'team_lead' | 'hr';

export type NavTab = 'primary' | 'calendar';

export type LeaveType = 'earn' | 'sick' | 'half' | 'others';

export type RequestStatus = 'pending_lead' | 'with_hr' | 'approved' | 'declined';

export interface LeaveQuota {
  earn: number;
  sick: number;
  half: number;
  others: number;
}

export interface Employee {
  id: string; // e.g. EMP-001
  name: string;
  initials: string;
  department: string;
  title: string;
  isTeamLead?: boolean;
  teamLeadName: string;
  quotas: LeaveQuota;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  leaveType: LeaveType;
  /** Sorted ISO YYYY-MM-DD working dates included in this request */
  dates: string[];
  /** Number of leave days deducted (working days count) */
  daysCount: number;
  reason: string;
  mode?: 'regular' | 'replace';
  replaceDutyDate?: string;
  coveringOfficerId?: string;
  coveringOfficerName?: string;
  status: RequestStatus;
  createdAt: string;
  leadNote?: string;
  leadReviewedAt?: string;
  hrNote?: string;
  hrReviewedAt?: string;
}

export interface PublicHoliday {
  date: string; // YYYY-MM-DD
  name: string;
}

export interface LeaveTypeMeta {
  id: LeaveType;
  label: string;
  shortLabel: string;
  dotColor: string;
  barBgClass: string;
  stripedClass: string;
  progressColor: string;
}

export interface LeaveRule {
  id: string;
  title: string;
  description: string;
  category: string;
}
