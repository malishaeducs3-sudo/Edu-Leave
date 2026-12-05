import {
  Employee,
  EmployeeBranch,
  LeaveRequest,
  LeaveRule,
  LeaveType,
  LeaveTypeMeta,
  NoticeItem,
  PublicHoliday,
  WorkspaceConfig,
} from '../types/leave';

export const TODAY_ISO = '2026-11-28';

export const TEAM_LEAD_PIN = 'it123';
export const HR_PIN = 'hr123';
export const DEFAULT_EMPLOYEE_PASSWORD = 'emp123';
export const CONTROL_PANEL_ADMIN_EMAIL = 'admin@malishaedu.com';
export const CONTROL_PANEL_ADMIN_PASSWORD = 'admin123';

export const DEFAULT_WORKSPACE_CONFIG: WorkspaceConfig = {
  style: {
    brandName: 'Edu-Leave',
    accentColor: '#C49635',
    primaryColor: '#061A3A',
    canvasBg: '#FAF8F2',
    cardCorner: 'standard',
    sidebarPosition: 'left',
  },
  structure: {
    showDashboardSection: true,
    showPortfolioSection: true,
    showLeaveSection: true,
    showAttendanceSection: true,
    showHolidaySection: true,
    showNoticeTicker: true,
    showWallBackdrop: true,
    showDashboardTimingStrip: true,
    showLeaveBalanceCards: true,
    showLeaveHistoryBox: true,
    showTeamLeadPortal: true,
    showHrPortal: true,
    leadShowSummaryStrip: true,
    leadShowRequestsBox: true,
    leadShowCalendarBox: true,
    leadShowPortfolioBox: true,
    leadShowHolidaysBox: true,
    hrShowSummaryStrip: true,
    hrShowApprovalsBox: true,
    hrShowCalendarBox: true,
    hrShowPortfolioBox: true,
    hrShowHolidaysBox: true,
    hrShowAttendanceBox: true,
    hrShowNoticeBox: true,
  },
};

export const DEFAULT_QUOTAS = {
  earn: 18,
  sick: 0,
  half: 0,
  others: 0,
};

export const INITIAL_LEAVE_RULES: LeaveRule[] = [
  {
    id: 'rule-1',
    title: 'Annual Earn Leave Entitlement',
    description:
      'Full-time employees receive 18 days of Earn leave per calendar year. Sick, Half Day, and Others leave have no fixed annual quota limit.',
    category: 'Quota',
  },
  {
    id: 'rule-2',
    title: 'Two-Step Approval Workflow',
    description: 'All leave applications must first be reviewed by the Team Leader before HR final sign-off.',
    category: 'Workflow',
  },
  {
    id: 'rule-3',
    title: 'Sunday & Public Holiday Replace Duty',
    description: 'Employees working on a Sunday or Public Holiday may apply for Replace leave by specifying their duty date.',
    category: 'Replace Duty',
  },
  {
    id: 'rule-4',
    title: 'Sick Leave Documentation',
    description: 'Sick leave exceeding 2 consecutive days requires a medical prescription or note upon return.',
    category: 'Compliance',
  },
  {
    id: 'rule-5',
    title: 'Office Hours & Punctuality',
    description:
      'Official office hours are 8:15 AM to 4:15 PM. Check-ins up to 8:15 AM (including 8:00 AM – 8:15 AM) count as On Time; arrivals at 8:16 AM or later are marked Late.',
    category: 'Attendance',
  },
];

export const LEAVE_TYPE_META: Record<LeaveType, LeaveTypeMeta> = {
  earn: {
    id: 'earn',
    label: 'Earn',
    shortLabel: 'Earn',
    dotColor: '#2E67E6',
    barBgClass: 'bg-[#DC2626] text-white',
    stripedClass: 'striped-red text-white',
    progressColor: '#2E67E6',
  },
  sick: {
    id: 'sick',
    label: 'Sick',
    shortLabel: 'Sick',
    dotColor: '#C89B3C',
    barBgClass: 'bg-[#DC2626] text-white',
    stripedClass: 'striped-red text-white',
    progressColor: '#C89B3C',
  },
  half: {
    id: 'half',
    label: 'Half Day',
    shortLabel: 'Half',
    dotColor: '#0E7C5B',
    barBgClass: 'bg-[#DC2626] text-white',
    stripedClass: 'striped-red text-white',
    progressColor: '#0E7C5B',
  },
  others: {
    id: 'others',
    label: 'Others',
    shortLabel: 'Others',
    dotColor: '#64748B',
    barBgClass: 'bg-[#DC2626] text-white',
    stripedClass: 'striped-red text-white',
    progressColor: '#64748B',
  },
};

export const LEAVE_TYPES_ORDER: LeaveType[] = ['earn', 'sick', 'half', 'others'];

export const INITIAL_PUBLIC_HOLIDAYS: PublicHoliday[] = [
  {
    date: '2026-12-16',
    name: 'Victory Day',
    category: 'national',
    note: 'Commemorating the historic triumph and liberation of 1971.',
  },
  {
    date: '2026-12-25',
    name: 'Christmas Day',
    category: 'global',
    note: 'Festive season of peace, goodwill, and family gatherings.',
  },
  {
    date: '2027-01-01',
    name: "New Year's Day",
    category: 'global',
    note: 'Welcoming the start of the 2027 calendar year.',
  },
  {
    date: '2027-02-21',
    name: "Language Martyrs' Day",
    category: 'national',
    note: 'International Mother Language Day honoring the 1952 Language Movement.',
  },
  {
    date: '2027-03-09',
    name: 'End of Ramadan (Eid al-Fitr)',
    category: 'islamic',
    note: 'Joyous celebration marking the completion of the holy month of Ramadan.',
  },
  {
    date: '2027-03-17',
    name: "Mujib's Birthday & Children's Day",
    category: 'national',
    note: 'Observance celebrating national heritage and the welfare of children.',
  },
  {
    date: '2027-03-25',
    name: 'Genocide Remembrance Day',
    category: 'national',
    note: 'Solemn national remembrance honoring the victims of 25 March 1971.',
  },
  {
    date: '2027-03-26',
    name: 'Independence Day',
    category: 'national',
    note: 'Celebrating the 1971 proclamation of national independence.',
  },
  {
    date: '2027-04-14',
    name: "Bengali New Year's Day",
    category: 'cultural',
    note: 'Pohela Boishakh — welcoming the Bengali year 1434 with spring festivities.',
  },
  {
    date: '2027-05-01',
    name: 'May Day',
    category: 'cultural',
    note: 'International Workers’ Day honoring dedication, craftsmanship, and labor.',
  },
  {
    date: '2027-05-16',
    name: 'Feast of the Sacrifice (Eid al-Adha)',
    category: 'islamic',
    note: 'Festival of generosity, devotion, and community sharing.',
  },
  {
    date: '2027-05-19',
    name: "Buddha's Birthday",
    category: 'spiritual',
    note: 'Buddha Purnima celebrating compassion, mindfulness, and enlightenment.',
  },
  {
    date: '2027-06-15',
    name: 'Day of Ashura',
    category: 'islamic',
    note: 'Day of reflection, remembrance, and spiritual devotion.',
  },
  {
    date: '2027-08-14',
    name: 'Birthday of Muhammad (Mawlid)',
    category: 'islamic',
    note: 'Eid-e-Milad-un-Nabi commemorating the birth of the Prophet.',
  },
  {
    date: '2027-08-15',
    name: 'National Mourning Day',
    category: 'national',
    note: 'Solemn day of national tribute and remembrance.',
  },
  {
    date: '2027-08-24',
    name: 'Krishna Janmashtami',
    category: 'spiritual',
    note: 'Festive celebration of devotion, music, and sacred tradition.',
  },
  {
    date: '2027-10-08',
    name: 'Durga Puja',
    category: 'spiritual',
    note: 'Autumnal festival celebrating renewal, harmony, and light over darkness.',
  },
  {
    date: '2027-11-21',
    name: 'Armed Forces Day',
    category: 'national',
    note: 'Honoring the courage and service of the armed forces.',
  },
  {
    date: '2027-12-14',
    name: 'Martyred Intellectuals Day',
    category: 'national',
    note: 'Paying tribute to the scholars, writers, and thinkers of 1971.',
  },
  {
    date: '2027-12-16',
    name: 'Victory Day',
    category: 'national',
    note: 'Commemorating the historic triumph and liberation of 1971.',
  },
  {
    date: '2027-12-25',
    name: 'Christmas Day',
    category: 'global',
    note: 'Festive season of peace, goodwill, and family gatherings.',
  },
];

function makeInitials(name: string): string {
  const parts = name
    .replace(/\./g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'EM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const RAW_EMPLOYEE_LIST: Array<{
  id: string;
  name: string;
  department: string;
  title: string;
  branch: EmployeeBranch;
}> = [
  { id: 'EMP-001', name: 'Nehal Uddin', department: 'Malishaedu-Documents', title: 'Documents Executive', branch: 'Mohakhali Branch' },
  { id: 'EMP-002', name: 'Ovi Bhowmik', department: 'Design', title: 'Designer', branch: 'Mohakhali Branch' },
  { id: 'EMP-003', name: 'Md Abdul Aziz', department: 'IT Executive', title: 'IT Executive', branch: 'Mohakhali Branch' },
  { id: 'EMP-004', name: 'Md Arafat Sheikh', department: 'MalishaEdu Support + Financial', title: 'Support & Financial', branch: 'Mohakhali Branch' },
  { id: 'EMP-005', name: 'Abdul Hadi', department: 'Design', title: 'Designer', branch: 'Mohakhali Branch' },
  { id: 'EMP-006', name: 'Ahmed Roman Dewan', department: 'Customer Support', title: 'Customer Support', branch: 'Mohakhali Branch' },
  { id: 'EMP-007', name: 'Farhana Choity', department: 'IT Executive + HR', title: 'IT Executive & HR', branch: 'Mohakhali Branch' },
  { id: 'EMP-008', name: 'B M Sajid Hossain', department: 'IT Executive', title: 'IT Executive', branch: 'Mohakhali Branch' },
  { id: 'EMP-009', name: 'Azaharul Islam Soumik', department: 'IT Executive', title: 'IT Executive', branch: 'Mohakhali Branch' },
  { id: 'EMP-010', name: 'Ramim Hosen', department: 'Design', title: 'Designer', branch: 'Mohakhali Branch' },
  { id: 'EMP-011', name: 'Abdul Bari', department: 'Design', title: 'Designer', branch: 'Mohakhali Branch' },
  { id: 'EMP-012', name: 'Tuhin', department: 'IT Executive', title: 'IT Executive', branch: 'Mohakhali Branch' },
  { id: 'EMP-013', name: 'MinhaJUL Hasan Rahat', department: 'IT Executive', title: 'IT Executive', branch: 'Mohakhali Branch' },
  { id: 'EMP-014', name: 'Md. Israfil', department: 'IT Executive', title: 'IT Executive', branch: 'Mohakhali Branch' },
  { id: 'EMP-015', name: 'Abdul Mannan', department: 'IT Executive', title: 'IT Executive', branch: 'Mohakhali Branch' },
  { id: 'EMP-016', name: 'Noman Ul Haque', department: 'Customer Support', title: 'Customer Support', branch: 'Mohakhali Branch' },
  { id: 'EMP-017', name: 'Fariha Forkan Sherity', department: 'Marketing', title: 'Marketing Executive', branch: 'Banani Branch' },
  { id: 'EMP-018', name: 'Fariha Islam Riya', department: 'Marketing', title: 'Marketing Executive', branch: 'Banani Branch' },
  { id: 'EMP-019', name: 'Hasnatuzzaman Hridoy', department: 'Marketing', title: 'Marketing Executive', branch: 'Banani Branch' },
  { id: 'EMP-020', name: 'Md. Ahsan Habib', department: 'Accounts', title: 'Accounts Executive', branch: 'Banani Branch' },
  { id: 'EMP-021', name: 'Md. Tasrif Rahman', department: 'Video Editor', title: 'Video Editor', branch: 'Mohakhali Branch' },
  { id: 'EMP-022', name: 'Kamruz-zaman', department: 'Marketing + Customer Support', title: 'Marketing & Support', branch: 'Mohakhali Branch' },
  { id: 'EMP-023', name: 'Md Monirujjaman', department: 'Visa Executive + Customer Support', title: 'Visa & Customer Support', branch: 'Banani Branch' },
  { id: 'EMP-024', name: 'Sadhan Chandra Dash', department: 'Accounts', title: 'Senior Accountant', branch: 'Banani Branch' },
  { id: 'EMP-025', name: 'Md Noman', department: 'IT Executive', title: 'Systems Engineer', branch: 'Banani Branch' },
  { id: 'EMP-026', name: 'Shafin Ahmed', department: 'Marketing', title: 'Performance Marketer', branch: 'Banani Branch' },
  { id: 'EMP-027', name: 'Mohebul Islam Prince', department: 'Design', title: 'Motion Designer', branch: 'Banani Branch' },
  { id: 'EMP-028', name: 'Avijit Mallik', department: 'IT Executive', title: 'Data Engineer', branch: 'Mohakhali Branch' },
  { id: 'EMP-029', name: 'Sabina Begum', department: 'Operations', title: 'Office Coordinator', branch: 'Mohakhali Branch' },
  { id: 'EMP-030', name: 'Abidur Rahman', department: 'Sales', title: 'Sales Associate', branch: 'Banani Branch' },
  { id: 'EMP-031', name: 'Md. Abdul Jabbar', department: 'Operations', title: 'Facility Coordinator', branch: 'Banani Branch' },
  { id: 'EMP-032', name: 'Mahamudul Hasan', department: 'IT Executive', title: 'Software Engineer', branch: 'Banani Branch' },
  { id: 'EMP-033', name: 'Shahalom Mollah', department: 'Sales', title: 'Field Executive', branch: 'Banani Branch' },
  { id: 'EMP-034', name: 'Rima Akter Mim', department: 'Marketing', title: 'PR & Comms', branch: 'Banani Branch' },
  { id: 'EMP-035', name: 'Nadia Nur', department: 'Design', title: 'Product Designer', branch: 'Banani Branch' },
  { id: 'EMP-036', name: 'Raisul Islam', department: 'IT Executive', title: 'QA Analyst', branch: 'Banani Branch' },
  { id: 'EMP-037', name: 'Ifty Ahamed', department: 'Product', title: 'Associate PM', branch: 'Banani Branch' },
  { id: 'EMP-038', name: 'Prosonno Ghosh', department: 'Accounts', title: 'Billing Specialist', branch: 'Banani Branch' },
  { id: 'EMP-039', name: 'Md Rahat Hasan', department: 'IT Executive', title: 'Backend Engineer', branch: 'Banani Branch' },
  { id: 'EMP-040', name: 'Monsurul Islam Chowdhury', department: 'Operations', title: 'Operations Lead', branch: 'Banani Branch' },
  { id: 'EMP-041', name: 'Sadmim Jahan Shithi', department: 'Marketing', title: 'Campaign Coordinator', branch: 'Banani Branch' },
  { id: 'EMP-042', name: 'Foysal Mia', department: 'Sales', title: 'Territory Executive', branch: 'Banani Branch' },
];

export const INITIAL_DEPARTMENTS: string[] = Array.from(
  new Set(RAW_EMPLOYEE_LIST.map((e) => e.department))
).sort();

export const INITIAL_EMPLOYEES: Employee[] = RAW_EMPLOYEE_LIST.map((emp) => ({
  id: emp.id,
  name: emp.name,
  initials: makeInitials(emp.name),
  department: emp.department,
  title: emp.title,
  branch: emp.branch,
  teamLeadName: 'Team Leader',
  loginEmail: `${emp.id.toLowerCase()}@malishaedu.com`,
  loginPassword: DEFAULT_EMPLOYEE_PASSWORD,
  quotas: { ...DEFAULT_QUOTAS },
}));

export const INITIAL_NOTICES: NoticeItem[] = [
  {
    id: 'notice-1',
    title: 'Updated Office Timing & Punctuality Standard',
    summary: 'Official office hours run from 8:15 AM to 4:15 PM across Mohakhali & Banani branches.',
    body: 'All team members are requested to log check-in up to 8:15 AM. Arrivals at or before 8:15 AM (including 8:00 AM to 8:15 AM) are marked On Time, and check-ins from 8:16 AM onward are recorded as Late.',
    date: '2026-12-01',
    category: 'Attendance',
    branch: 'All Branches',
    important: true,
    published: true,
  },
  {
    id: 'notice-2',
    title: 'December Public Holidays — Victory Day & Christmas Day',
    summary: 'Both branches will remain closed on 16 Dec (Victory Day) and 25 Dec (Christmas Day).',
    body: 'In observance of Victory Day (16 Dec 2026) and Christmas Day (25 Dec 2026), regular office operations will be closed. Staff assigned emergency support duty on holiday dates may apply for Replace Leave via the Leave Application module.',
    date: '2026-11-30',
    category: 'Holiday',
    branch: 'All Branches',
    important: true,
    published: true,
  },
  {
    id: 'notice-3',
    title: 'Covering Officer Confirmation Before Leave Submission',
    summary: 'Please select an active colleague as Covering Officer when submitting Earn or Replace leave.',
    body: 'To ensure uninterrupted service delivery across Mohakhali and Banani teams, employees should coordinate handover notes with their selected Covering Officer prior to Team Leader review.',
    date: '2026-11-26',
    category: 'Leave Policy',
    branch: 'All Branches',
    published: false,
  },
  {
    id: 'notice-4',
    title: 'Mohakhali Branch IT & Documentation Desk Maintenance',
    summary: 'Routine workstation check-up scheduled Thursday after 4:30 PM at Mohakhali Branch.',
    body: 'IT support will perform network and workstation maintenance on Thursday evening following regular office hours. Please save pending documents before logging out at 4:15 PM.',
    date: '2026-11-24',
    category: 'General',
    branch: 'Mohakhali Branch',
    published: false,
  },
  {
    id: 'notice-5',
    title: 'Banani Branch Student Counselling & Support Roster',
    summary: 'Updated front-desk shift handover guidelines for Customer Support & Marketing teams.',
    body: 'Banani Branch counsellors and support executives should log daily arrival times promptly at the front register and align half-day or sick leave requests with their department coordinator.',
    date: '2026-11-22',
    category: 'General',
    branch: 'Banani Branch',
    published: false,
  },
];

export const INITIAL_REQUESTS: LeaveRequest[] = [];
