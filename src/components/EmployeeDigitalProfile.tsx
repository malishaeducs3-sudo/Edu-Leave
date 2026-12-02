import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  FolderCheck,
  GraduationCap,
  Laptop,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Unlock,
  Upload,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AttendanceRecord,
  Employee,
  EmployeeDocumentItem,
  LeaveRequest,
  PublicHoliday,
} from '../types/leave';
import { LEAVE_TYPE_META } from '../data/seedData';
import { computeEmployeeMonthlySummary, getLiveTodayIso } from '../utils/attendanceHelpers';
import { calculateEmployeeBalances } from '../utils/leaveHelpers';
import {
  formatBdt,
  getHydratedEmployeeProfile,
  maskSecretValue,
} from '../utils/employeeProfileDefaults';
import {
  DocumentPreviewModal,
  EmployeeProfileDrawer,
  UploadDocumentModal,
} from './EmployeeProfileModal';

type ProfileTab = 'overview' | 'compensation' | 'documents' | 'background';

interface EmployeeDigitalProfileProps {
  employee: Employee;
  employees: Employee[];
  departments: string[];
  requests: LeaveRequest[];
  holidays: PublicHoliday[];
  records: AttendanceRecord[];
  portfolioNote: string;
  onSelectEmployee: (employeeId: string) => void;
  onSaveNote: (employeeId: string, note: string) => void;
  onUpdateEmployee: (updated: Employee) => void;
  onCreateEmployee: (created: Employee) => void;
}

const TAB_ITEMS: Array<{
  id: ProfileTab;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', Icon: UserCheck },
  { id: 'compensation', label: 'Compensation & Bank', Icon: CreditCard },
  { id: 'documents', label: 'Documents', Icon: FolderCheck },
  { id: 'background', label: 'Assets & Background', Icon: Laptop },
];

function makeInitials(name: string): string {
  const parts = name
    .replace(/\./g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'TL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const EmployeeDigitalProfile: React.FC<EmployeeDigitalProfileProps> = ({
  employee,
  employees,
  departments,
  requests,
  holidays,
  records,
  portfolioNote,
  onSelectEmployee,
  onSaveNote,
  onUpdateEmployee,
  onCreateEmployee,
}) => {
  const liveTodayIso = useMemo(() => getLiveTodayIso(), []);
  const currentYm = liveTodayIso.slice(0, 7);

  const profile = useMemo(() => getHydratedEmployeeProfile(employee), [employee]);
  const balances = useMemo(
    () => calculateEmployeeBalances(employee, requests),
    [employee, requests]
  );
  const attendanceSummary = useMemo(
    () =>
      computeEmployeeMonthlySummary(employee, currentYm, records, requests, holidays),
    [employee, currentYm, records, requests, holidays]
  );

  const [viewMode, setViewMode] = useState<'directory' | 'detail'>('directory');
  const [branchFilter, setBranchFilter] = useState<'All' | 'Mohakhali Branch' | 'Banani Branch'>('All');
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Privacy eye-toggles
  const [showNid, setShowNid] = useState(false);
  const [payrollUnlocked, setPayrollUnlocked] = useState(false);
  const [showSalaryFields, setShowSalaryFields] = useState(false);
  const [showAccountNumber, setShowAccountNumber] = useState(false);
  const [showMfsNumber, setShowMfsNumber] = useState(false);
  const [showTinNumber, setShowTinNumber] = useState(false);

  // Modals & Drawers
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'edit' | 'add'>('edit');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadTargetDocId, setUploadTargetDocId] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<EmployeeDocumentItem | null>(null);

  // HR / Official Notes
  const [noteDraft, setNoteDraft] = useState(portfolioNote);
  const [noteSaved, setNoteSaved] = useState(false);

  React.useEffect(() => {
    setNoteDraft(portfolioNote);
    setNoteSaved(false);
    setShowNid(false);
    setPayrollUnlocked(false);
    setShowSalaryFields(false);
    setShowAccountNumber(false);
    setShowMfsNumber(false);
    setShowTinNumber(false);
  }, [employee.id, portfolioNote]);

  const nextEmployeeId = useMemo(() => {
    let maxNum = 42;
    for (const emp of employees) {
      const n = Number(emp.id.replace(/\D/g, ''));
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
    return `EMP-${String(maxNum + 1).padStart(3, '0')}`;
  }, [employees]);

  const handleToggleMasterPayroll = () => {
    const next = !payrollUnlocked;
    setPayrollUnlocked(next);
    setShowSalaryFields(next);
    setShowAccountNumber(next);
    setShowMfsNumber(next);
    setShowTinNumber(next);
  };

  const handleDownloadDossier = async () => {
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

  const handleSaveDocument = (savedDoc: EmployeeDocumentItem) => {
    const exists = profile.documents.some((d) => d.id === savedDoc.id);
    const nextDocs = exists
      ? profile.documents.map((d) => (d.id === savedDoc.id ? savedDoc : d))
      : [...profile.documents, savedDoc];

    onUpdateEmployee({
      ...employee,
      profile: {
        ...profile,
        documents: nextDocs,
      },
    });
  };

  const handleDownloadDocument = (doc: EmployeeDocumentItem) => {
    if (doc.fileDataUrl) {
      const link = document.createElement('a');
      link.href = doc.fileDataUrl;
      link.download = doc.fileName || `${employee.id}_${doc.title}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    const receiptText = [
      'MALISHAEDU OFFICIAL DOCUMENT VERIFICATION RECEIPT',
      '==================================================',
      `Employee Name : ${employee.name}`,
      `Employee ID   : ${employee.id}`,
      `Department    : ${employee.department}`,
      `Document      : ${doc.title}`,
      `Category      : ${doc.category}`,
      `Status        : ${doc.status}`,
      `File Reference: ${doc.fileName || 'Pending attachment'}`,
      `Recorded Date : ${doc.uploadedAt || 'Not uploaded'}`,
    ].join('\n');

    const blob = new Blob([receiptText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${employee.id}_${doc.title.replace(/[^a-z0-9]+/gi, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const verifiedDocsCount = profile.documents.filter((d) => d.status === 'Verified').length;
  const pendingDocsCount = profile.documents.filter((d) => d.status === 'Pending').length;
  const missingDocsCount = profile.documents.filter((d) => d.status === 'Missing').length;

  const filteredDirectoryEmployees = useMemo(() => {
    if (branchFilter === 'All') return employees;
    return employees.filter((e) => (e.branch || 'Mohakhali Branch') === branchFilter);
  }, [employees, branchFilter]);

  const handleOpenEmployeeDetail = (empId: string) => {
    onSelectEmployee(empId);
    setActiveTab('overview');
    setViewMode('detail');
  };

  return (
    <div className="space-y-5">
      {viewMode === 'directory' ? (
        <div className="space-y-5">
          {/* Directory Top Bar */}
          <section className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[12px] font-semibold text-[#9A6B16]">
                <Users className="w-4 h-4" />
                <span>Employee Directory · {filteredDirectoryEmployees.length} Profiles</span>
              </div>
              <h1 className="font-display font-bold text-[22px] sm:text-[26px] leading-tight text-[#061A3A] mt-1">
                All Employee Portfolios
              </h1>
              <p className="text-[13px] text-[#475569] mt-0.5">
                All team members are listed below. Click View on any row to open complete employment, payroll, document, and asset details.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="inline-flex items-center gap-1 bg-white border border-[#CBD5E1] rounded-lg p-1 text-[12px]">
                {(['All', 'Mohakhali Branch', 'Banani Branch'] as const).map((branch) => (
                  <button
                    key={branch}
                    type="button"
                    onClick={() => setBranchFilter(branch)}
                    className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                      branchFilter === branch
                        ? 'bg-[#081C3E] text-white'
                        : 'text-[#475569] hover:text-[#061A3A]'
                    }`}
                  >
                    {branch === 'All' ? 'All Branches' : branch.replace(' Branch', '')}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setDrawerMode('add');
                  setDrawerOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#081C3E] hover:bg-[#0F2A56] text-white text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <UserPlus className="w-4 h-4 text-[#C8A04B]" />
                <span>Add Employee</span>
              </button>
            </div>
          </section>

          {/* All Employees List View (Zero searching required) */}
          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden shadow-[0_2px_8px_-4px_rgba(15,23,42,0.06)]">
            <div className="hidden lg:grid lg:grid-cols-12 gap-3 px-5 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-semibold text-[#64748B] uppercase tracking-wider">
              <div className="col-span-4">Employee</div>
              <div className="col-span-3">Department &amp; Branch</div>
              <div className="col-span-2">Status &amp; Type</div>
              <div className="col-span-2">Verification &amp; Assets</div>
              <div className="col-span-1 text-right">Portfolio</div>
            </div>

            <div className="divide-y divide-[#E2E8F0]">
              {filteredDirectoryEmployees.map((emp, idx) => {
                const empProfile = getHydratedEmployeeProfile(emp);
                const verifiedCount = empProfile.documents.filter(
                  (d) => d.status === 'Verified'
                ).length;

                return (
                  <div
                    key={emp.id}
                    onClick={() => handleOpenEmployeeDetail(emp.id)}
                    className="group px-4 sm:px-5 py-3.5 hover:bg-[#FAF8F2] transition-colors cursor-pointer flex flex-col lg:grid lg:grid-cols-12 lg:items-center gap-3"
                  >
                    {/* Col 1: Index + Avatar + Name + ID + Title */}
                    <div className="lg:col-span-4 flex items-center gap-3 min-w-0">
                      <span className="hidden sm:inline-block w-6 text-[11.5px] font-semibold text-[#94A3B8] tabular-nums shrink-0">
                        {idx + 1}.
                      </span>
                      {empProfile.photoDataUrl ? (
                        <img
                          src={empProfile.photoDataUrl}
                          alt={emp.name}
                          className="w-11 h-11 rounded-xl object-cover border border-[#CBD5E1] shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-[#061A3A] text-[#E5B95B] flex items-center justify-center font-display font-bold text-[15px] shrink-0">
                          {emp.initials}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display font-bold text-[15.5px] leading-snug text-[#061A3A] group-hover:text-[#0F2A56] truncate">
                            {emp.name}
                          </h2>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#061A3A] text-white text-[10.5px] font-mono font-semibold tabular-nums whitespace-nowrap shrink-0">
                            {emp.id}
                          </span>
                        </div>
                        <div className="text-[12px] font-medium text-[#475569] mt-0.5 truncate">
                          {emp.title}
                        </div>
                      </div>
                    </div>

                    {/* Col 2: Department & Branch */}
                    <div className="lg:col-span-3 min-w-0 space-y-0.5">
                      <div className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0F1E36] max-w-full">
                        <Building2 className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                        <span className="truncate">{emp.department}</span>
                      </div>
                      <div className="text-[11.5px] text-[#64748B] truncate">
                        {emp.branch || 'Mohakhali Branch'}
                      </div>
                    </div>

                    {/* Col 3: Status & Employment Type */}
                    <div className="lg:col-span-2 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11.5px] font-semibold whitespace-nowrap ${
                          empProfile.employmentStatus === 'Active'
                            ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#0E7C5B]'
                            : 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        <span>{empProfile.employmentStatus}</span>
                      </span>

                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-[#CBD5E1] text-[#334155] text-[11.5px] font-semibold whitespace-nowrap">
                        <Briefcase className="w-3 h-3 text-[#64748B] shrink-0" />
                        <span>{empProfile.employmentType}</span>
                      </span>
                    </div>

                    {/* Col 4: Docs & Assets */}
                    <div className="lg:col-span-2 text-[12px] text-[#475569] font-medium tabular-nums">
                      {verifiedCount}/{empProfile.documents.length} docs verified ·{' '}
                      {empProfile.assets.length} assets
                    </div>

                    {/* Col 5: View Action */}
                    <div className="lg:col-span-1 flex lg:justify-end">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEmployeeDetail(emp.id);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#081C3E] group-hover:bg-[#0F2A56] text-white text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#C8A04B]" />
                        <span>View</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        <>
          {/* Back to All Employees Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setViewMode('directory')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#CBD5E1] text-[13px] font-semibold text-[#061A3A] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-[#475569]" />
              <span>Back to All Employees ({employees.length})</span>
            </button>

            <span className="text-[12px] font-medium text-[#64748B] tabular-nums">
              Viewing Full Portfolio · {employee.id}
            </span>
          </div>

          {/* ====================================================================
           * 1. TOP PROFILE HEADER CARD
           * ================================================================== */}
          <section className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 sm:p-6">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
              {/* Left: Avatar + Name + Badges */}
              <div className="flex items-start sm:items-center gap-4 min-w-0">
                {profile.photoDataUrl ? (
              <img
                src={profile.photoDataUrl}
                alt={employee.name}
                className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl object-cover border border-[#CBD5E1] shrink-0"
              />
            ) : (
              <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl bg-[#061A3A] text-[#E5B95B] flex items-center justify-center font-display font-bold text-[22px] shrink-0 shadow-xs">
                {employee.initials}
              </div>
            )}

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display font-bold text-[22px] sm:text-[26px] leading-tight text-[#061A3A] truncate">
                  {employee.name}
                </h1>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#061A3A] text-white text-[12px] font-mono font-semibold tabular-nums whitespace-nowrap">
                  {employee.id}
                </span>
              </div>

              <div className="text-[13.5px] font-medium text-[#475569] truncate">
                {employee.title} · {employee.branch || 'Mohakhali Branch'}
              </div>

              {/* Quick Status Badges (Explicit semantic text + icons, clean corporate styling) */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[12px] font-semibold whitespace-nowrap ${
                    profile.employmentStatus === 'Active'
                      ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#0E7C5B]'
                      : 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{profile.employmentStatus}</span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-[#CBD5E1] text-[#334155] text-[12px] font-semibold whitespace-nowrap">
                  <Briefcase className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                  <span>{profile.employmentType}</span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-[#CBD5E1] text-[#334155] text-[12px] font-semibold whitespace-nowrap">
                  <Building2 className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                  <span>{employee.department}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Right: Employee Switcher + 3 Quick Action Buttons */}
          <div className="flex flex-col sm:flex-row xl:flex-col items-stretch sm:items-center xl:items-end gap-2.5 shrink-0">
            <select
              value={employee.id}
              onChange={(e) => onSelectEmployee(e.target.value)}
              aria-label="Select employee profile"
              className="px-3.5 py-2 rounded-lg bg-white text-[#0F1E36] text-[12.5px] font-semibold border border-[#CBD5E1] focus:outline-none focus:border-[#081C3E] cursor-pointer sm:max-w-[260px]"
            >
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.id})
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDrawerMode('edit');
                  setDrawerOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F1F5F9] text-[#0F1E36] border border-[#CBD5E1] text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#475569]" />
                <span>Edit Profile</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setUploadTargetDocId(profile.documents[0]?.id || null);
                  setUploadModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F1F5F9] text-[#0F1E36] border border-[#CBD5E1] text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5 text-[#475569]" />
                <span>Upload Document</span>
              </button>

              <button
                type="button"
                disabled={downloadingPdf}
                onClick={() => void handleDownloadDossier()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#081C3E] hover:bg-[#0F2A56] text-white text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5 text-[#C8A04B]" />
                <span>{downloadingPdf ? 'Preparing PDF...' : 'Download Dossier (PDF)'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
       * 2. INTERACTIVE MODULE NAVIGATION TABS
       * ================================================================== */}
      <div
        role="tablist"
        aria-label="Employee portfolio sections"
        className="flex items-center gap-1.5 overflow-x-auto bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl p-1.5"
      >
        {TAB_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(id)}
              className={`relative px-4 py-2 rounded-lg text-[13px] font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive ? 'text-white' : 'text-[#475569] hover:text-[#0F1E36]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="emp-portfolio-subtab-pill"
                  animate={{ scaleX: [1.08, 0.98, 1], scaleY: [0.94, 1.02, 1] }}
                  transition={{
                    layout: { type: 'spring', stiffness: 185, damping: 18, mass: 1.05 },
                    duration: 0.34,
                  }}
                  className="absolute inset-0 rounded-lg bg-[#081C3E] shadow-xs"
                />
              )}
              <Icon
                className={`relative z-10 w-4 h-4 ${
                  isActive ? 'text-[#C8A04B]' : 'text-[#64748B]'
                }`}
              />
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </div>

      {/* ====================================================================
       * 3. TAB VIEWPORTS
       * ================================================================== */}
      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div
            key="tab-overview"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-5"
          >
            {/* Row 1: Job Info + Personal Identity Info */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Job & Employment Info */}
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
                  <h2 className="font-display font-bold text-[17px] text-[#061A3A]">
                    Job &amp; Employment Information
                  </h2>
                  <span className="text-[12px] text-[#64748B] font-medium">Onboarding Record</span>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-4 mt-4 text-[13px]">
                  <div>
                    <dt className="text-[11.5px] font-medium text-[#64748B]">Department</dt>
                    <dd className="font-semibold text-[#0F1E36] mt-0.5">{employee.department}</dd>
                  </div>

                  <div>
                    <dt className="text-[11.5px] font-medium text-[#64748B]">Reporting Manager</dt>
                    <dd className="mt-1 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-[#061A3A] text-[#E5B95B] text-[10px] font-bold flex items-center justify-center shrink-0">
                        {makeInitials(employee.teamLeadName || 'Team Leader')}
                      </span>
                      <span className="font-semibold text-[#0F1E36] truncate">
                        {employee.teamLeadName || 'Team Leader'}
                      </span>
                    </dd>
                  </div>

                  <div>
                    <dt className="text-[11.5px] font-medium text-[#64748B]">Joining Date</dt>
                    <dd className="font-semibold text-[#0F1E36] mt-0.5 tabular-nums">
                      {profile.joiningDate}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-[11.5px] font-medium text-[#64748B]">Probation End Date</dt>
                    <dd className="font-semibold text-[#0F1E36] mt-0.5 tabular-nums">
                      {profile.probationEndDate}
                    </dd>
                  </div>

                  <div className="sm:col-span-2">
                    <dt className="text-[11.5px] font-medium text-[#64748B]">
                      Work Shift / Schedule
                    </dt>
                    <dd className="font-semibold text-[#0F1E36] mt-0.5 flex items-center gap-1.5 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-[#9A6B16]" />
                      <span>{profile.workShift}</span>
                    </dd>
                  </div>

                  <div className="sm:col-span-2">
                    <dt className="text-[11.5px] font-medium text-[#64748B]">Office Location</dt>
                    <dd className="font-medium text-[#334155] mt-0.5 flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#64748B] shrink-0 mt-0.5" />
                      <span>{profile.officeLocation}</span>
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Personal & Identity Info */}
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
                  <h2 className="font-display font-bold text-[17px] text-[#061A3A]">
                    Personal &amp; Identity Information
                  </h2>
                  <span className="text-[12px] text-[#64748B] font-medium">Privacy Protected</span>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-4 mt-4 text-[13px]">
                  <div>
                    <dt className="text-[11.5px] font-medium text-[#64748B]">Date of Birth</dt>
                    <dd className="font-semibold text-[#0F1E36] mt-0.5 tabular-nums">
                      {profile.dateOfBirth}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-[11.5px] font-medium text-[#64748B]">
                      Gender / Marital Status
                    </dt>
                    <dd className="font-semibold text-[#0F1E36] mt-0.5">
                      {profile.gender} · {profile.maritalStatus}
                    </dd>
                  </div>

                  <div className="sm:col-span-2">
                    <dt className="text-[11.5px] font-medium text-[#64748B]">
                      National ID (NID) / Passport Number
                    </dt>
                    <dd className="mt-1 flex items-center justify-between gap-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2">
                      <span className="font-mono font-semibold text-[#0F1E36] tabular-nums">
                        {showNid ? profile.nidOrPassport || 'Not provided' : maskSecretValue(profile.nidOrPassport, 4)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowNid((v) => !v)}
                        aria-label={showNid ? 'Hide NID number' : 'Reveal NID number'}
                        className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#475569] hover:text-[#061A3A] cursor-pointer"
                      >
                        {showNid ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{showNid ? 'Hide' : 'Show'}</span>
                      </button>
                    </dd>
                  </div>

                  <div className="sm:col-span-2">
                    <dt className="text-[11.5px] font-medium text-[#64748B]">Present Address</dt>
                    <dd className="font-medium text-[#334155] mt-0.5">
                      {profile.presentAddress || '—'}
                    </dd>
                  </div>

                  <div className="sm:col-span-2">
                    <dt className="text-[11.5px] font-medium text-[#64748B]">Permanent Address</dt>
                    <dd className="font-medium text-[#334155] mt-0.5">
                      {profile.permanentAddress || '—'}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Row 2: Contact & Highlighted Emergency Contact */}
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
                <h2 className="font-display font-bold text-[17px] text-[#061A3A]">
                  Contact &amp; Emergency Details
                </h2>
                <span className="text-[12px] font-mono text-[#64748B] tabular-nums">
                  {profile.systemUserId}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-4 items-stretch">
                <dl className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
                  <div>
                    <dt className="text-[11.5px] font-medium text-[#64748B]">Official Email</dt>
                    <dd className="font-semibold text-[#0F1E36] mt-0.5 flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                      <span className="truncate">{profile.officialEmail}</span>
                    </dd>
                  </div>

                  <div>
                    <dt className="text-[11.5px] font-medium text-[#64748B]">Personal Email</dt>
                    <dd className="font-medium text-[#334155] mt-0.5 truncate">
                      {profile.personalEmail || '—'}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-[11.5px] font-medium text-[#64748B]">
                      Personal Phone Number
                    </dt>
                    <dd className="font-semibold text-[#0F1E36] mt-0.5 flex items-center gap-1.5 tabular-nums">
                      <Phone className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                      <span>{profile.personalPhone}</span>
                    </dd>
                  </div>

                  <div>
                    <dt className="text-[11.5px] font-medium text-[#64748B]">System User ID</dt>
                    <dd className="font-mono font-semibold text-[#0F1E36] mt-0.5">
                      {profile.systemUserId}
                    </dd>
                  </div>
                </dl>

                {/* Highlighted Emergency Contact Box */}
                <div className="lg:col-span-5 rounded-xl bg-[#FBF8F1] border border-[#E6DEC8] p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-bold text-[#9A6B16] uppercase tracking-wide">
                      Emergency Contact
                    </span>
                    <span className="text-[11.5px] font-semibold text-[#64748B]">
                      {profile.emergencyContactRelation}
                    </span>
                  </div>
                  <div className="mt-2">
                    <div className="font-display font-bold text-[16px] text-[#061A3A]">
                      {profile.emergencyContactName || 'Not specified'}
                    </div>
                    <div className="text-[13px] font-semibold text-[#334155] mt-1 tabular-nums flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#9A6B16]" />
                      <span>{profile.emergencyContactPhone || '—'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Row 3: Leave Quota & Current Attendance Snapshot + HR Remarks */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-5">
                <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
                  <h2 className="font-display font-bold text-[16.5px] text-[#061A3A]">
                    Leave Balances &amp; Monthly Attendance
                  </h2>
                  <span className="text-[12px] text-[#64748B] tabular-nums">
                    Punctuality: <strong className="text-[#0E7C5B]">{attendanceSummary.punctualityPercent}%</strong>
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 tabular-nums">
                  {(['earn', 'sick', 'half', 'others'] as const).map((t) => {
                    const meta = LEAVE_TYPE_META[t];
                    const b = balances[t];
                    return (
                      <div
                        key={t}
                        className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2.5"
                      >
                        <div className="text-[11px] font-medium text-[#64748B]">{meta.label}</div>
                        <div className="font-display font-bold text-[19px] text-[#061A3A] mt-0.5">
                          {b.hasLimit ? `${b.left} left` : `${b.taken} taken`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-5 flex flex-col justify-between">
                <div>
                  <h2 className="font-display font-bold text-[16.5px] text-[#061A3A] pb-2 border-b border-[#F1F5F9]">
                    HR Dossier Remarks
                  </h2>
                  <textarea
                    rows={2}
                    value={noteDraft}
                    onChange={(e) => {
                      setNoteDraft(e.target.value);
                      setNoteSaved(false);
                    }}
                    placeholder="Add onboarding or HR evaluation remarks..."
                    className="mt-3 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[12.5px] text-[#0F1E36] focus:outline-none focus:border-[#081C3E]"
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between">
                  <span className="text-[11.5px] font-medium text-[#0E7C5B]">
                    {noteSaved ? 'Saved to dossier' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSaveNote(employee.id, noteDraft);
                      setNoteSaved(true);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-[#081C3E] hover:bg-[#0F2A56] text-white text-[12px] font-semibold cursor-pointer"
                  >
                    Save Remarks
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ==================================================================
         * TAB 2: COMPENSATION, BANK & TAX (RESTRICTED HR VIEW)
         * ================================================================ */}
        {activeTab === 'compensation' && (
          <motion.div
            key="tab-compensation"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-5"
          >
            {/* Privacy Lock Banner */}
            <div className="rounded-xl border border-[#E6DEC8] bg-[#FBF8F1] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#061A3A] text-[#C8A04B] flex items-center justify-center shrink-0">
                  {payrollUnlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                </div>
                <div>
                  <div className="text-[13px] font-bold text-[#061A3A]">
                    Sensitive Payroll Data · Restricted HR View
                  </div>
                  <div className="text-[12px] text-[#64748B]">
                    Salary figures, bank account numbers, and TIN details are masked by default for workplace privacy.
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleMasterPayroll}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#081C3E] hover:bg-[#0F2A56] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                {payrollUnlocked ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5 text-[#C8A04B]" />
                    <span>Mask All Fields</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5 text-[#C8A04B]" />
                    <span>Reveal All Payroll Data</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Salary Structure */}
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
                  <h2 className="font-display font-bold text-[17px] text-[#061A3A]">
                    Salary Structure (Monthly)
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowSalaryFields((v) => !v)}
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#475569] hover:text-[#061A3A] cursor-pointer"
                  >
                    {showSalaryFields ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                    <span>{showSalaryFields ? 'Hide Amounts' : 'Reveal Amounts'}</span>
                  </button>
                </div>

                <div className="mt-4 space-y-3 text-[13px] tabular-nums">
                  <div className="flex items-center justify-between rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3">
                    <span className="font-semibold text-[#0F1E36]">Gross Monthly Salary</span>
                    <span className="font-display font-bold text-[20px] text-[#061A3A]">
                      {showSalaryFields ? formatBdt(profile.grossSalary) : '৳ ••,•••'}
                    </span>
                  </div>

                  <div className="divide-y divide-[#F1F5F9]">
                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-[#475569]">Basic Salary (55%)</span>
                      <span className="font-semibold text-[#0F1E36]">
                        {showSalaryFields ? formatBdt(profile.basicSalary) : '৳ ••,•••'}
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-[#475569]">House Rent Allowance (25%)</span>
                      <span className="font-semibold text-[#0F1E36]">
                        {showSalaryFields ? formatBdt(profile.houseAllowance) : '৳ ••,•••'}
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-[#475569]">Medical Allowance (12%)</span>
                      <span className="font-semibold text-[#0F1E36]">
                        {showSalaryFields ? formatBdt(profile.medicalAllowance) : '৳ •,•••'}
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-[#475569]">Conveyance Allowance (8%)</span>
                      <span className="font-semibold text-[#0F1E36]">
                        {showSalaryFields ? formatBdt(profile.conveyanceAllowance) : '৳ •,•••'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2 text-[12px]">
                    <span>
                      Festival Bonus:{' '}
                      <strong className={profile.bonusEligible ? 'text-[#0E7C5B]' : 'text-[#64748B]'}>
                        {profile.bonusEligible ? 'Eligible (2x/yr)' : 'After Confirmation'}
                      </strong>
                    </span>
                    <span>
                      Overtime Policy:{' '}
                      <strong className={profile.overtimeEligible ? 'text-[#0E7C5B]' : 'text-[#64748B]'}>
                        {profile.overtimeEligible ? 'Eligible' : 'Exempt / Fixed'}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Disbursement Details */}
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-5">
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
                    <h2 className="font-display font-bold text-[17px] text-[#061A3A]">
                      Disbursement &amp; Bank Details
                    </h2>
                    <span className="text-[12px] text-[#64748B]">Salary Transfer</span>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 text-[13px]">
                    <div>
                      <dt className="text-[11.5px] font-medium text-[#64748B]">Bank Name</dt>
                      <dd className="font-semibold text-[#0F1E36] mt-0.5">{profile.bankName}</dd>
                    </div>
                    <div>
                      <dt className="text-[11.5px] font-medium text-[#64748B]">
                        Branch / Routing No.
                      </dt>
                      <dd className="font-medium text-[#334155] mt-0.5 tabular-nums">
                        {profile.branchRouting}
                      </dd>
                    </div>

                    <div className="sm:col-span-2">
                      <dt className="text-[11.5px] font-medium text-[#64748B]">
                        Bank Account Number
                      </dt>
                      <dd className="mt-1 flex items-center justify-between gap-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2">
                        <span className="font-mono font-semibold text-[#0F1E36] tabular-nums">
                          {showAccountNumber
                            ? profile.accountNumber || 'Not configured'
                            : maskSecretValue(profile.accountNumber, 4)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowAccountNumber((v) => !v)}
                          aria-label={showAccountNumber ? 'Hide bank account' : 'Show bank account'}
                          className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#475569] hover:text-[#061A3A] cursor-pointer"
                        >
                          {showAccountNumber ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                          <span>{showAccountNumber ? 'Hide' : 'Show'}</span>
                        </button>
                      </dd>
                    </div>

                    <div className="sm:col-span-2">
                      <dt className="text-[11.5px] font-medium text-[#64748B]">
                        Mobile Financial Service ({profile.mfsProvider})
                      </dt>
                      <dd className="mt-1 flex items-center justify-between gap-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2">
                        <span className="font-mono font-semibold text-[#0F1E36] tabular-nums">
                          {showMfsNumber
                            ? profile.mfsNumber || '—'
                            : maskSecretValue(profile.mfsNumber, 3)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowMfsNumber((v) => !v)}
                          className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#475569] hover:text-[#061A3A] cursor-pointer"
                        >
                          {showMfsNumber ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                          <span>{showMfsNumber ? 'Hide' : 'Show'}</span>
                        </button>
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Compliance & Benefits */}
                <div className="pt-4 border-t border-[#F1F5F9]">
                  <h3 className="font-display font-bold text-[15.5px] text-[#061A3A] mb-3">
                    Compliance &amp; Benefits
                  </h3>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                    <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5">
                      <dt className="text-[11px] font-medium text-[#64748B] flex items-center justify-between">
                        <span>TIN / Tax ID</span>
                        <button
                          type="button"
                          onClick={() => setShowTinNumber((v) => !v)}
                          className="text-[#475569] hover:text-[#061A3A] cursor-pointer"
                          aria-label="Toggle TIN visibility"
                        >
                          {showTinNumber ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </dt>
                      <dd className="font-mono font-semibold text-[#0F1E36] mt-1 tabular-nums">
                        {showTinNumber
                          ? profile.tinNumber || 'Not filed'
                          : maskSecretValue(profile.tinNumber, 4)}
                      </dd>
                    </div>

                    <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5">
                      <dt className="text-[11px] font-medium text-[#64748B]">
                        Group Health Insurance
                      </dt>
                      <dd className="font-mono font-semibold text-[#0F1E36] mt-1 tabular-nums">
                        {profile.insurancePolicyNo}
                      </dd>
                    </div>

                    <div className="sm:col-span-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5">
                      <dt className="text-[11px] font-medium text-[#64748B]">
                        Provident Fund (PF) Status
                      </dt>
                      <dd className="font-semibold text-[#0F1E36] mt-0.5 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-[#0E7C5B]" />
                        <span>{profile.pfStatus}</span>
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ==================================================================
         * TAB 3: DOCUMENTS & VERIFICATION CHECKLIST
         * ================================================================ */}
        {activeTab === 'documents' && (
          <motion.div
            key="tab-documents"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden"
          >
            <div className="p-5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-[18px] text-[#061A3A]">
                  Documents &amp; Verification Checklist
                </h2>
                <div className="text-[12.5px] text-[#64748B] mt-0.5 tabular-nums">
                  {verifiedDocsCount} Verified · {pendingDocsCount} Pending · {missingDocsCount} Missing
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setUploadTargetDocId('new');
                  setUploadModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#081C3E] hover:bg-[#0F2A56] text-white text-[12.5px] font-semibold cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 text-[#C8A04B]" />
                <span>Add / Upload Document</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-semibold text-[#64748B]">
                    <th className="py-3 px-5">Required Onboarding Document</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Verification Status</th>
                    <th className="py-3 px-4">File Reference &amp; Date</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] text-[13px]">
                  {profile.documents.map((doc) => {
                    const statusConfig =
                      doc.status === 'Verified'
                        ? {
                            cls: 'bg-[#ECFDF5] border-[#A7F3D0] text-[#0E7C5B]',
                            Icon: CheckCircle2,
                          }
                        : doc.status === 'Pending'
                        ? {
                            cls: 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]',
                            Icon: Clock,
                          }
                        : {
                            cls: 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]',
                            Icon: AlertCircle,
                          };
                    const StatusIcon = statusConfig.Icon;

                    return (
                      <tr key={doc.id} className="hover:bg-[#F8FAFC]/70 transition-colors">
                        <td className="py-3.5 px-5 font-semibold text-[#0F1E36]">
                          <div className="flex items-center gap-2.5">
                            <FileText className="w-4 h-4 text-[#64748B] shrink-0" />
                            <span>{doc.title}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[#475569]">{doc.category}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[12px] font-semibold whitespace-nowrap ${statusConfig.cls}`}
                          >
                            <StatusIcon className="w-3.5 h-3.5" />
                            <span>{doc.status}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-[#475569] tabular-nums">
                          {doc.fileName ? (
                            <div>
                              <div className="font-mono text-[12px] text-[#0F1E36] truncate max-w-[200px]">
                                {doc.fileName}
                              </div>
                              <div className="text-[11px] text-[#64748B]">
                                {doc.uploadedAt || 'Logged'}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[12px] text-[#94A3B8]">Awaiting upload</span>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewDoc(doc)}
                              className="px-2.5 py-1.5 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[12px] font-semibold text-[#0F1E36] cursor-pointer"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadDocument(doc)}
                              className="px-2.5 py-1.5 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[12px] font-semibold text-[#0F1E36] cursor-pointer"
                            >
                              Download
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setUploadTargetDocId(doc.id);
                                setUploadModalOpen(true);
                              }}
                              className="px-2.5 py-1.5 rounded-md bg-[#081C3E] hover:bg-[#0F2A56] text-white text-[12px] font-semibold cursor-pointer"
                            >
                              Upload
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {/* ==================================================================
         * TAB 4: EDUCATION, EXPERIENCE & ASSIGNED ASSETS
         * ================================================================ */}
        {activeTab === 'background' && (
          <motion.div
            key="tab-background"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-5"
          >
            {/* Background Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-5">
                <div className="flex items-center gap-2 pb-3 border-b border-[#F1F5F9]">
                  <GraduationCap className="w-4 h-4 text-[#C49635]" />
                  <h2 className="font-display font-bold text-[17px] text-[#061A3A]">
                    Educational Background
                  </h2>
                </div>

                <div className="mt-4 space-y-3 text-[13px]">
                  <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-4">
                    <div className="text-[11px] font-medium text-[#64748B]">
                      Highest Qualification
                    </div>
                    <div className="font-bold text-[15px] text-[#061A3A] mt-0.5">
                      {profile.highestQualification || 'Not specified'}
                    </div>
                    <div className="text-[#475569] mt-1.5">{profile.institution}</div>
                    <div className="text-[12px] text-[#64748B] mt-1 tabular-nums">
                      Graduated · {profile.passingYear}
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-5">
                <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
                  <h2 className="font-display font-bold text-[17px] text-[#061A3A]">
                    Work Experience Timeline
                  </h2>
                  <span className="text-[12px] text-[#64748B] tabular-nums">
                    {profile.experiences.length} roles
                  </span>
                </div>

                {profile.experiences.length === 0 ? (
                  <div className="py-8 text-center text-[13px] text-[#64748B]">
                    No prior work experience logged. Click Edit Profile to add roles.
                  </div>
                ) : (
                  <div className="divide-y divide-[#F1F5F9] mt-2">
                    {profile.experiences.map((exp, idx) => (
                      <div
                        key={exp.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-2 text-[13px]"
                      >
                        <div>
                          <div className="font-semibold text-[#0F1E36]">{exp.role}</div>
                          <div className="text-[12.5px] text-[#475569]">{exp.company}</div>
                        </div>
                        <span className="text-[12px] font-semibold text-[#64748B] tabular-nums">
                          {exp.duration}
                          {idx === 0 ? ' · Current' : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Company Asset Handover Log */}
            <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
              <div className="p-5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-[17.5px] text-[#061A3A]">
                    Company Asset Handover Log
                  </h2>
                  <p className="text-[12.5px] text-[#64748B] mt-0.5">
                    Official hardware, ID credentials, and branch keys issued to {employee.name}.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setDrawerMode('edit');
                    setDrawerOpen(true);
                  }}
                  className="px-3.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[12px] font-semibold text-[#0F1E36] cursor-pointer"
                >
                  Update Assets
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-semibold text-[#64748B]">
                      <th className="py-3 px-5">Assigned Item</th>
                      <th className="py-3 px-4">Serial / Asset ID</th>
                      <th className="py-3 px-4">Handover Date</th>
                      <th className="py-3 px-5 text-right">Condition Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] text-[13px] tabular-nums">
                    {profile.assets.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-[#64748B]">
                          No company assets assigned yet.
                        </td>
                      </tr>
                    ) : (
                      profile.assets.map((asset) => (
                        <tr key={asset.id} className="hover:bg-[#F8FAFC]/60">
                          <td className="py-3 px-5 font-semibold text-[#0F1E36]">
                            {asset.itemName}
                          </td>
                          <td className="py-3 px-4 font-mono text-[12.5px] text-[#334155]">
                            {asset.assetCode}
                          </td>
                          <td className="py-3 px-4 text-[#475569]">{asset.handoverDate}</td>
                          <td className="py-3 px-5 text-right">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[12px] font-semibold ${
                                asset.condition === 'Excellent' || asset.condition === 'Good'
                                  ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#0E7C5B]'
                                  : asset.condition === 'Fair'
                                  ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                                  : 'bg-[#F1F5F9] border-[#CBD5E1] text-[#475569]'
                              }`}
                            >
                              {asset.condition}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
        </>
      )}

      {/* Modals & Drawers */}
      <EmployeeProfileDrawer
        isOpen={drawerOpen}
        initialMode={drawerMode}
        employee={employee}
        nextEmployeeId={nextEmployeeId}
        departments={departments}
        onClose={() => setDrawerOpen(false)}
        onSaveEdit={onUpdateEmployee}
        onCreateNew={(created) => {
          onCreateEmployee(created);
          onSelectEmployee(created.id);
        }}
      />

      <UploadDocumentModal
        isOpen={uploadModalOpen}
        documents={profile.documents}
        targetDocId={uploadTargetDocId}
        onClose={() => setUploadModalOpen(false)}
        onSaveDocument={handleSaveDocument}
      />

      <DocumentPreviewModal
        doc={previewDoc}
        employee={employee}
        onClose={() => setPreviewDoc(null)}
        onDownload={handleDownloadDocument}
      />
    </div>
  );
};
