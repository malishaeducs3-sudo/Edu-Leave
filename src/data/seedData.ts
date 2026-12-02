import { Employee, LeaveRequest, LeaveRule, LeaveType, LeaveTypeMeta, PublicHoliday } from '../types/leave';

export const TODAY_ISO = '2026-11-28';

export const TEAM_LEAD_PIN = 'it123';
export const HR_PIN = 'hr123';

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
      'Official office hours are 8:15 AM to 4:15 PM. Check-ins between 8:00 AM and 8:15 AM count as Just Time; arrivals at 8:16 AM or later are marked Late.',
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
}> = [
  { id: 'EMP-001', name: 'Nehal Uddin', department: 'Malishaedu-Documents', title: 'Documents Executive' },
  { id: 'EMP-002', name: 'Ovi Bhowmik', department: 'Design', title: 'Designer' },
  { id: 'EMP-003', name: 'Md Abdul Aziz', department: 'IT Executive', title: 'IT Executive' },
  { id: 'EMP-004', name: 'Md Arafat Sheikh', department: 'MalishaEdu Support + Financial', title: 'Support & Financial' },
  { id: 'EMP-005', name: 'Abdul Hadi', department: 'Design', title: 'Designer' },
  { id: 'EMP-006', name: 'Ahmed Roman Dewan', department: 'Customer Support', title: 'Customer Support' },
  { id: 'EMP-007', name: 'Farhana Choity', department: 'IT Executive + HR', title: 'IT Executive & HR' },
  { id: 'EMP-008', name: 'B M Sajid Hossain', department: 'IT Executive', title: 'IT Executive' },
  { id: 'EMP-009', name: 'Azaharul Islam Soumik', department: 'IT Executive', title: 'IT Executive' },
  { id: 'EMP-010', name: 'Ramim Hosen', department: 'Design', title: 'Designer' },
  { id: 'EMP-011', name: 'Abdul Bari', department: 'Design', title: 'Designer' },
  { id: 'EMP-012', name: 'Tuhin', department: 'IT Executive', title: 'IT Executive' },
  { id: 'EMP-013', name: 'MinhaJUL Hasan Rahat', department: 'IT Executive', title: 'IT Executive' },
  { id: 'EMP-014', name: 'Md. Israfil', department: 'IT Executive', title: 'IT Executive' },
  { id: 'EMP-015', name: 'Abdul Mannan', department: 'IT Executive', title: 'IT Executive' },
  { id: 'EMP-016', name: 'Noman Ul Haque', department: 'Customer Support', title: 'Customer Support' },
  { id: 'EMP-017', name: 'Fariha Forkan Sherity', department: 'Marketing', title: 'Marketing Executive' },
  { id: 'EMP-018', name: 'Fariha Islam Riya', department: 'Marketing', title: 'Marketing Executive' },
  { id: 'EMP-019', name: 'Hasnatuzzaman Hridoy', department: 'Marketing', title: 'Marketing Executive' },
  { id: 'EMP-020', name: 'Md. Ahsan Habib', department: 'Accounts', title: 'Accounts Executive' },
  { id: 'EMP-021', name: 'Md. Tasrif Rahman', department: 'Video Editor', title: 'Video Editor' },
  { id: 'EMP-022', name: 'Kamruz-zaman', department: 'Marketing + Customer Support', title: 'Marketing & Support' },
  { id: 'EMP-023', name: 'Md Monirujjaman', department: 'Visa Executive + Customer Support', title: 'Visa & Customer Support' },
  { id: 'EMP-024', name: 'Sadhan Chandra Dash', department: 'Accounts', title: 'Senior Accountant' },
  { id: 'EMP-025', name: 'Md Noman', department: 'IT Executive', title: 'Systems Engineer' },
  { id: 'EMP-026', name: 'Shafin Ahmed', department: 'Marketing', title: 'Performance Marketer' },
  { id: 'EMP-027', name: 'Mohebul Islam Prince', department: 'Design', title: 'Motion Designer' },
  { id: 'EMP-028', name: 'Avijit Mallik', department: 'IT Executive', title: 'Data Engineer' },
  { id: 'EMP-029', name: 'Sabina Begum', department: 'Operations', title: 'Office Coordinator' },
  { id: 'EMP-030', name: 'Abidur Rahman', department: 'Sales', title: 'Sales Associate' },
  { id: 'EMP-031', name: 'Md. Abdul Jabbar', department: 'Operations', title: 'Facility Coordinator' },
  { id: 'EMP-032', name: 'Mahamudul Hasan', department: 'IT Executive', title: 'Software Engineer' },
  { id: 'EMP-033', name: 'Shahalom Mollah', department: 'Sales', title: 'Field Executive' },
  { id: 'EMP-034', name: 'Rima Akter Mim', department: 'Marketing', title: 'PR & Comms' },
  { id: 'EMP-035', name: 'Nadia Nur', department: 'Design', title: 'Product Designer' },
  { id: 'EMP-036', name: 'Raisul Islam', department: 'IT Executive', title: 'QA Analyst' },
  { id: 'EMP-037', name: 'Ifty Ahamed', department: 'Product', title: 'Associate PM' },
  { id: 'EMP-038', name: 'Prosonno Ghosh', department: 'Accounts', title: 'Billing Specialist' },
  { id: 'EMP-039', name: 'Md Rahat Hasan', department: 'IT Executive', title: 'Backend Engineer' },
  { id: 'EMP-040', name: 'Monsurul Islam Chowdhury', department: 'Operations', title: 'Operations Lead' },
  { id: 'EMP-041', name: 'Sadmim Jahan Shithi', department: 'Marketing', title: 'Campaign Coordinator' },
  { id: 'EMP-042', name: 'Foysal Mia', department: 'Sales', title: 'Territory Executive' },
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
  teamLeadName: 'Team Leader',
  quotas: { ...DEFAULT_QUOTAS },
}));

export const INITIAL_REQUESTS: LeaveRequest[] = [];
