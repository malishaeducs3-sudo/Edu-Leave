export type UserRole = 'employee' | 'team_lead' | 'hr' | 'control_panel';

export type ControlPanelClearance = 'hr_admin' | 'manager';

export interface OfficeHoursSettings {
  startTime: string; // HH:mm 24h, e.g. '08:15'
  endTime: string; // HH:mm 24h, e.g. '16:15'
  graceCutoffTime: string; // HH:mm 24h, e.g. '08:15'
  graceWindowStart: string; // HH:mm 24h, e.g. '08:00'
  weeklyOffDay: 'Sunday' | 'Friday' | 'Saturday';
}

export interface WorkspaceStyleConfig {
  brandName: string;
  accentColor: string; // e.g. '#C49635'
  primaryColor: string; // e.g. '#061A3A'
  canvasBg: string; // e.g. '#FAF8F2'
  cardCorner: 'sharp' | 'standard' | 'soft';
  sidebarPosition: 'left' | 'right';
}

export interface WorkspaceStructureConfig {
  // Employee Sidebar Sections
  showDashboardSection: boolean;
  showPortfolioSection: boolean;
  showLeaveSection: boolean;
  showAttendanceSection: boolean;
  showHolidaySection: boolean;
  // Employee Internal Subjects / Boxes
  showNoticeTicker: boolean;
  showWallBackdrop: boolean;
  showDashboardTimingStrip: boolean;
  showLeaveBalanceCards: boolean;
  showLeaveHistoryBox: boolean;
  // Top Role Switcher Portals
  showTeamLeadPortal: boolean;
  showHrPortal: boolean;
  // Team Lead Workspace Boxes
  leadShowSummaryStrip: boolean;
  leadShowRequestsBox: boolean;
  leadShowCalendarBox: boolean;
  leadShowPortfolioBox: boolean;
  leadShowHolidaysBox: boolean;
  // HR Workspace Boxes
  hrShowSummaryStrip: boolean;
  hrShowApprovalsBox: boolean;
  hrShowCalendarBox: boolean;
  hrShowPortfolioBox: boolean;
  hrShowHolidaysBox: boolean;
  hrShowAttendanceBox: boolean;
  hrShowNoticeBox: boolean;
}

export interface WorkspaceConfig {
  style: WorkspaceStyleConfig;
  structure: WorkspaceStructureConfig;
}

export type NavTab = 'primary' | 'calendar';

export type EmployeeSection = 'dashboard' | 'portfolio' | 'leave' | 'attendance' | 'holiday';

export type EmployeeBranch = 'Mohakhali Branch' | 'Banani Branch';

export type LeaveType = 'earn' | 'sick' | 'half' | 'others';

export type RequestStatus = 'pending_lead' | 'with_hr' | 'approved' | 'declined';

export interface LeaveQuota {
  earn: number;
  sick: number;
  half: number;
  others: number;
}

export type EmploymentStatus = 'Active' | 'Probation';
export type EmploymentType = 'Full-time' | 'Part-time' | 'Contract';
export type DocumentStatus = 'Verified' | 'Pending' | 'Missing';

export interface EmployeeDocumentItem {
  id: string;
  title: string;
  category: string;
  status: DocumentStatus;
  uploadedAt?: string;
  fileName?: string;
  fileDataUrl?: string;
}

export interface EmployeeAssetItem {
  id: string;
  itemName: string;
  assetCode: string;
  handoverDate: string;
  condition: 'Excellent' | 'Good' | 'Fair' | 'Returned';
}

export interface EmployeeExperienceItem {
  id: string;
  role: string;
  company: string;
  duration: string;
}

export interface EmployeeProfileData {
  employmentStatus: EmploymentStatus;
  employmentType: EmploymentType;
  joiningDate: string;
  probationEndDate: string;
  workShift: string;
  officeLocation: string;
  photoDataUrl?: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other';
  maritalStatus: 'Single' | 'Married' | 'Other';
  nidOrPassport: string;
  presentAddress: string;
  permanentAddress: string;
  officialEmail: string;
  personalEmail: string;
  personalPhone: string;
  systemUserId: string;
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;
  grossSalary: number;
  basicSalary: number;
  houseAllowance: number;
  medicalAllowance: number;
  conveyanceAllowance: number;
  bonusEligible: boolean;
  overtimeEligible: boolean;
  bankName: string;
  accountNumber: string;
  branchRouting: string;
  mfsProvider: string;
  mfsNumber: string;
  tinNumber: string;
  pfStatus: string;
  insurancePolicyNo: string;
  highestQualification: string;
  institution: string;
  passingYear: string;
  experiences: EmployeeExperienceItem[];
  documents: EmployeeDocumentItem[];
  assets: EmployeeAssetItem[];
}

export interface Employee {
  id: string; // e.g. EMP-001
  name: string;
  initials: string;
  department: string;
  title: string;
  branch?: EmployeeBranch;
  isTeamLead?: boolean;
  teamLeadName: string;
  loginEmail?: string;
  loginPassword?: string;
  accountActivated?: boolean;
  registeredDisplayName?: string;
  quotas: LeaveQuota;
  profile?: EmployeeProfileData;
}

export type NoticeCategory = 'General' | 'Attendance' | 'Leave Policy' | 'Holiday';

export interface NoticeItem {
  id: string;
  title: string;
  summary: string;
  body: string;
  date: string; // YYYY-MM-DD
  category: NoticeCategory;
  branch: 'All Branches' | EmployeeBranch;
  important?: boolean;
  published?: boolean;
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

export type HolidayCategory =
  | 'national'
  | 'islamic'
  | 'cultural'
  | 'spiritual'
  | 'global';

export interface PublicHoliday {
  date: string; // YYYY-MM-DD
  name: string;
  category?: HolidayCategory;
  note?: string;
  approved?: boolean;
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

export type AttendancePunctualityStatus =
  | 'on_time'
  | 'within_15'
  | 'late'
  | 'absent';

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  inTime: string; // HH:mm 24h
  outTime: string; // HH:mm 24h
  note?: string;
}
