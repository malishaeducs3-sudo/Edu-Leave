import {
  Employee,
  EmployeeDocumentItem,
  EmployeeProfileData,
} from '../types/leave';

const BANKS = [
  { bank: 'BRAC Bank PLC', branch: 'Mohakhali Corporate · 060263580' },
  { bank: 'Dutch-Bangla Bank PLC', branch: 'Banani Branch · 090260412' },
  { bank: 'The City Bank PLC', branch: 'Gulshan Avenue · 225261724' },
  { bank: 'Eastern Bank PLC', branch: 'Banani Branch · 095260403' },
];

const UNIVERSITIES = [
  { degree: 'B.Sc. in Computer Science & Engineering', school: 'BRAC University' },
  { degree: 'BBA in Management & Finance', school: 'North South University (NSU)' },
  { degree: 'B.A. (Hons) in English & Media', school: 'University of Dhaka' },
  { degree: 'B.Sc. in Software Engineering', school: 'Daffodil International University' },
  { degree: 'MBA in Human Resource Management', school: 'East West University' },
];

const FEMALE_NAMES = [
  'Farhana Choity',
  'Fariha Forkan Sherity',
  'Fariha Islam Riya',
  'Sabina Begum',
  'Rima Akter Mim',
  'Nadia Nur',
  'Sadmim Jahan Shithi',
];

function extractNumericSeed(employeeId: string): number {
  const digits = employeeId.replace(/\D/g, '');
  const n = Number(digits);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export function buildDefaultDocuments(empId: string, seed: number): EmployeeDocumentItem[] {
  const isProbation = seed % 7 === 0;
  return [
    {
      id: `${empId}-doc-nid`,
      title: 'NID / Passport Copy',
      category: 'National Identity',
      status: 'Verified',
      uploadedAt: '2025-02-10',
      fileName: `${empId}_NID_Verified.pdf`,
    },
    {
      id: `${empId}-doc-edu`,
      title: 'Academic Certificates & Prior Experience / Relieving Letters',
      category: 'Education & Experience',
      status: seed % 5 === 0 ? 'Pending' : 'Verified',
      uploadedAt: seed % 5 === 0 ? undefined : '2025-02-11',
      fileName: seed % 5 === 0 ? undefined : `${empId}_Academic_Relieving.pdf`,
    },
    {
      id: `${empId}-doc-offer`,
      title: 'Signed Offer Letter & Appointment Letter',
      category: 'Onboarding Contract',
      status: 'Verified',
      uploadedAt: '2025-02-05',
      fileName: `${empId}_Signed_Appointment_Letter.pdf`,
    },
    {
      id: `${empId}-doc-nda`,
      title: 'Signed NDA & Company Policy Acknowledgment',
      category: 'Compliance & Policy',
      status: isProbation ? 'Missing' : 'Verified',
      uploadedAt: isProbation ? undefined : '2025-02-06',
      fileName: isProbation ? undefined : `${empId}_NDA_Policy_Ack.pdf`,
    },
  ];
}

export function getHydratedEmployeeProfile(emp: Employee): EmployeeProfileData {
  const seed = extractNumericSeed(emp.id);
  const branchName = emp.branch || 'Mohakhali Branch';
  const emailSlug = emp.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '');

  const isFemale = FEMALE_NAMES.includes(emp.name);
  const bankInfo = BANKS[seed % BANKS.length];
  const edu = UNIVERSITIES[seed % UNIVERSITIES.length];

  const joinYear = 2022 + (seed % 4);
  const joinMonth = String(((seed * 3) % 12) + 1).padStart(2, '0');
  const joinDay = String(((seed * 5) % 25) + 1).padStart(2, '0');
  const joiningDate = `${joinYear}-${joinMonth}-${joinDay}`;

  const probDateObj = new Date(joinYear, Number(joinMonth) - 1 + 6, Number(joinDay));
  const probationEndDate = `${probDateObj.getFullYear()}-${String(
    probDateObj.getMonth() + 1
  ).padStart(2, '0')}-${String(probDateObj.getDate()).padStart(2, '0')}`;

  const dobYear = 1991 + (seed % 9);
  const dobMonth = String(((seed * 2) % 12) + 1).padStart(2, '0');
  const dobDay = String(((seed * 7) % 27) + 1).padStart(2, '0');

  const grossSalary = 42000 + (seed % 11) * 4500;
  const basicSalary = Math.round(grossSalary * 0.55);
  const houseAllowance = Math.round(grossSalary * 0.25);
  const medicalAllowance = Math.round(grossSalary * 0.12);
  const conveyanceAllowance =
    grossSalary - basicSalary - houseAllowance - medicalAllowance;

  const isProbation = seed % 7 === 0;
  const nidDigits = `${1990 + (seed % 9)}${String(269100000 + seed * 4821)}`;
  const acctDigits = `150${String(104820000 + seed * 3197)}`;
  const phoneSuffix = String(1711000000 + seed * 12457).slice(0, 10);
  const emergSuffix = String(1819000000 + seed * 9341).slice(0, 10);

  const defaults: EmployeeProfileData = {
    employmentStatus: isProbation ? 'Probation' : 'Active',
    employmentType: 'Full-time',
    joiningDate,
    probationEndDate,
    workShift: '8:15 AM – 4:15 PM (Sun Off)',
    officeLocation:
      branchName === 'Banani Branch'
        ? 'Banani Branch · Road 11, Block F, Banani, Dhaka 1213'
        : 'Mohakhali Branch · Bir Uttam AK Khandakar Rd, Mohakhali, Dhaka 1212',
    dateOfBirth: `${dobYear}-${dobMonth}-${dobDay}`,
    gender: isFemale ? 'Female' : 'Male',
    maritalStatus: seed % 3 === 0 ? 'Married' : 'Single',
    nidOrPassport: nidDigits,
    presentAddress:
      branchName === 'Banani Branch'
        ? `House ${14 + (seed % 30)}, Road ${3 + (seed % 12)}, Nikunja-2, Khilkhet, Dhaka`
        : `House ${22 + (seed % 40)}, Road ${2 + (seed % 9)}, Mohakhali DOHS, Dhaka`,
    permanentAddress: `Sector ${4 + (seed % 10)}, Upazila Sadar, ${
      ['Cumilla', 'Sylhet', 'Chattogram', 'Rajshahi', 'Bogura', 'Khulna'][seed % 6]
    }, Bangladesh`,
    officialEmail: `${emailSlug}@malishaedu.com`,
    personalEmail: `${emailSlug}.${dobYear}@gmail.com`,
    personalPhone: `+880 ${phoneSuffix}`,
    systemUserId: `USR-${emp.id.replace('EMP-', '')}-${emailSlug.slice(0, 4).toUpperCase()}`,
    emergencyContactName: `${emp.name.split(' ')[0]} Family Guardian`,
    emergencyContactRelation: seed % 3 === 0 ? 'Spouse' : 'Parent / Sibling',
    emergencyContactPhone: `+880 ${emergSuffix}`,
    grossSalary,
    basicSalary,
    houseAllowance,
    medicalAllowance,
    conveyanceAllowance,
    bonusEligible: !isProbation,
    overtimeEligible: emp.department.includes('Support') || emp.department.includes('IT'),
    bankName: bankInfo.bank,
    accountNumber: acctDigits,
    branchRouting: bankInfo.branch,
    mfsProvider: seed % 2 === 0 ? 'bKash Payroll' : 'Nagad Corporate',
    mfsNumber: `+880 ${phoneSuffix}`,
    tinNumber: `TIN-${481200000000 + seed * 7193}`,
    pfStatus: isProbation
      ? 'Eligible after confirmation'
      : 'Enrolled · 5% Employee + 5% Employer',
    insurancePolicyNo: `ME-GRP-2026-${String(seed).padStart(4, '0')}`,
    highestQualification: edu.degree,
    institution: edu.school,
    passingYear: String(dobYear + 22),
    experiences: [
      {
        id: `${emp.id}-exp-1`,
        role: emp.title,
        company: 'MalishaEdu International',
        duration: `${joinYear} – Present`,
      },
      {
        id: `${emp.id}-exp-2`,
        role: `Junior ${emp.title.split(' ')[0]} Associate`,
        company: ['TechNova Dhaka Ltd.', 'Aarong Operations Desk', 'EduBridge Solutions', 'Apex Systems BD'][seed % 4],
        duration: `${joinYear - 2} – ${joinYear}`,
      },
    ],
    documents: buildDefaultDocuments(emp.id, seed),
    assets: [
      {
        id: `${emp.id}-ast-1`,
        itemName: seed % 2 === 0 ? 'Lenovo ThinkPad E14 Gen 5' : 'Dell Latitude 5430 Laptop',
        assetCode: `ME-LPT-${String(seed + 100).padStart(4, '0')}`,
        handoverDate: joiningDate,
        condition: 'Excellent',
      },
      {
        id: `${emp.id}-ast-2`,
        itemName: 'Official RFID Staff ID & Lanyard',
        assetCode: `ME-IDC-${String(seed).padStart(4, '0')}`,
        handoverDate: joiningDate,
        condition: 'Good',
      },
      {
        id: `${emp.id}-ast-3`,
        itemName: `${branchName} Desk & Locker Key Set`,
        assetCode: `ME-KEY-${String(seed + 200).padStart(4, '0')}`,
        handoverDate: joiningDate,
        condition: 'Good',
      },
    ],
  };

  if (!emp.profile) return defaults;

  return {
    ...defaults,
    ...emp.profile,
    experiences:
      emp.profile.experiences && emp.profile.experiences.length > 0
        ? emp.profile.experiences
        : defaults.experiences,
    documents:
      emp.profile.documents && emp.profile.documents.length > 0
        ? emp.profile.documents
        : defaults.documents,
    assets:
      emp.profile.assets && emp.profile.assets.length > 0
        ? emp.profile.assets
        : defaults.assets,
  };
}

export function maskSecretValue(value: string, visibleTail = 4): string {
  const clean = value.trim();
  if (!clean) return '—';
  if (clean.length <= visibleTail) return '••••';
  const tail = clean.slice(-visibleTail);
  return `${'•'.repeat(Math.min(10, clean.length - visibleTail))}${tail}`;
}

export function formatBdt(amount: number): string {
  return `৳ ${Number(amount || 0).toLocaleString('en-US')}`;
}
