import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Plus,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  DocumentStatus,
  Employee,
  EmployeeAssetItem,
  EmployeeBranch,
  EmployeeDocumentItem,
  EmployeeExperienceItem,
  EmployeeProfileData,
  EmploymentStatus,
  EmploymentType,
} from '../types/leave';
import { DEFAULT_QUOTAS } from '../data/seedData';
import { getHydratedEmployeeProfile } from '../utils/employeeProfileDefaults';

/* ============================================================================
 * 1. EDIT / ADD EMPLOYEE PROFILE DRAWER
 * ========================================================================== */

type DrawerTab = 'job' | 'contact' | 'payroll' | 'background';

interface EmployeeProfileDrawerProps {
  isOpen: boolean;
  initialMode: 'edit' | 'add';
  employee: Employee;
  nextEmployeeId: string;
  departments: string[];
  onClose: () => void;
  onSaveEdit: (updated: Employee) => void;
  onCreateNew: (created: Employee) => void;
}

function makeBlankProfile(id: string, name: string, branch: EmployeeBranch): EmployeeProfileData {
  const emailSlug = (name || 'new.employee')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '');
  const todayIso = new Date().toISOString().slice(0, 10);
  return {
    employmentStatus: 'Probation',
    employmentType: 'Full-time',
    joiningDate: todayIso,
    probationEndDate: todayIso,
    workShift: '8:15 AM – 4:15 PM (Sun Off)',
    officeLocation:
      branch === 'Banani Branch'
        ? 'Banani Branch · Road 11, Block F, Banani, Dhaka 1213'
        : 'Mohakhali Branch · Bir Uttam AK Khandakar Rd, Mohakhali, Dhaka 1212',
    dateOfBirth: '1997-01-15',
    gender: 'Male',
    maritalStatus: 'Single',
    nidOrPassport: '',
    presentAddress: '',
    permanentAddress: '',
    officialEmail: `${emailSlug}@malishaedu.com`,
    personalEmail: '',
    personalPhone: '+880 ',
    systemUserId: `USR-${id.replace('EMP-', '')}-NEW`,
    emergencyContactName: '',
    emergencyContactRelation: 'Parent / Sibling',
    emergencyContactPhone: '+880 ',
    grossSalary: 45000,
    basicSalary: 24750,
    houseAllowance: 11250,
    medicalAllowance: 5400,
    conveyanceAllowance: 3600,
    bonusEligible: true,
    overtimeEligible: false,
    bankName: 'BRAC Bank PLC',
    accountNumber: '',
    branchRouting: 'Mohakhali Corporate · 060263580',
    mfsProvider: 'bKash Payroll',
    mfsNumber: '+880 ',
    tinNumber: '',
    pfStatus: 'Eligible after confirmation',
    insurancePolicyNo: `ME-GRP-2026-${id.replace(/\D/g, '') || '0099'}`,
    highestQualification: '',
    institution: '',
    passingYear: '2022',
    experiences: [],
    documents: [
      {
        id: `${id}-doc-nid`,
        title: 'NID / Passport Copy',
        category: 'National Identity',
        status: 'Pending',
      },
      {
        id: `${id}-doc-edu`,
        title: 'Academic Certificates & Prior Experience / Relieving Letters',
        category: 'Education & Experience',
        status: 'Pending',
      },
      {
        id: `${id}-doc-offer`,
        title: 'Signed Offer Letter & Appointment Letter',
        category: 'Onboarding Contract',
        status: 'Pending',
      },
      {
        id: `${id}-doc-nda`,
        title: 'Signed NDA & Company Policy Acknowledgment',
        category: 'Compliance & Policy',
        status: 'Missing',
      },
    ],
    assets: [],
  };
}

export const EmployeeProfileDrawer: React.FC<EmployeeProfileDrawerProps> = ({
  isOpen,
  initialMode,
  employee,
  nextEmployeeId,
  departments,
  onClose,
  onSaveEdit,
  onCreateNew,
}) => {
  const [mode, setMode] = useState<'edit' | 'add'>(initialMode);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('job');

  const [empId, setEmpId] = useState(employee.id);
  const [name, setName] = useState(employee.name);
  const [title, setTitle] = useState(employee.title);
  const [department, setDepartment] = useState(employee.department);
  const [branch, setBranch] = useState<EmployeeBranch>(employee.branch || 'Mohakhali Branch');
  const [teamLeadName, setTeamLeadName] = useState(employee.teamLeadName || 'Team Leader');
  const [profile, setProfile] = useState<EmployeeProfileData>(() =>
    getHydratedEmployeeProfile(employee)
  );
  const [formError, setFormError] = useState('');

  const loadStateForMode = (targetMode: 'edit' | 'add') => {
    setMode(targetMode);
    setFormError('');
    setDrawerTab('job');
    if (targetMode === 'edit') {
      setEmpId(employee.id);
      setName(employee.name);
      setTitle(employee.title);
      setDepartment(employee.department);
      setBranch(employee.branch || 'Mohakhali Branch');
      setTeamLeadName(employee.teamLeadName || 'Team Leader');
      setProfile(getHydratedEmployeeProfile(employee));
    } else {
      setEmpId(nextEmployeeId);
      setName('');
      setTitle('');
      setDepartment(departments[0] || 'IT Executive');
      setBranch('Mohakhali Branch');
      setTeamLeadName('Team Leader');
      setProfile(makeBlankProfile(nextEmployeeId, 'new.staff', 'Mohakhali Branch'));
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadStateForMode(initialMode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialMode, employee.id]);

  const updateProfile = <K extends keyof EmployeeProfileData>(
    key: K,
    value: EmployeeProfileData[K]
  ) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateProfile('photoDataUrl', reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddAssetRow = () => {
    const nextAsset: EmployeeAssetItem = {
      id: `${empId}-ast-${Date.now()}`,
      itemName: '',
      assetCode: `ME-AST-${Math.floor(1000 + Math.random() * 8999)}`,
      handoverDate: new Date().toISOString().slice(0, 10),
      condition: 'Good',
    };
    updateProfile('assets', [...profile.assets, nextAsset]);
  };

  const handleAddExperienceRow = () => {
    const nextExp: EmployeeExperienceItem = {
      id: `${empId}-exp-${Date.now()}`,
      role: '',
      company: '',
      duration: '',
    };
    updateProfile('experiences', [...profile.experiences, nextExp]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !title.trim() || !department.trim()) {
      setFormError('Full legal name, job title, and department are required.');
      setDrawerTab('job');
      return;
    }

    const cleanName = name.trim();
    const parts = cleanName.replace(/\./g, ' ').split(/\s+/).filter(Boolean);
    const initials =
      parts.length === 0
        ? 'EM'
        : parts.length === 1
        ? parts[0].slice(0, 2).toUpperCase()
        : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();

    const cleanedProfile: EmployeeProfileData = {
      ...profile,
      officialEmail:
        profile.officialEmail.trim() ||
        `${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@malishaedu.com`,
      experiences: profile.experiences.filter((x) => x.role.trim() || x.company.trim()),
      assets: profile.assets.filter((a) => a.itemName.trim() || a.assetCode.trim()),
    };

    if (mode === 'edit') {
      onSaveEdit({
        ...employee,
        name: cleanName,
        initials,
        title: title.trim(),
        department: department.trim(),
        branch,
        teamLeadName: teamLeadName.trim() || 'Team Leader',
        profile: cleanedProfile,
      });
    } else {
      onCreateNew({
        id: empId.trim() || nextEmployeeId,
        name: cleanName,
        initials,
        title: title.trim(),
        department: department.trim(),
        branch,
        teamLeadName: teamLeadName.trim() || 'Team Leader',
        quotas: { ...DEFAULT_QUOTAS },
        profile: cleanedProfile,
      });
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="emp-profile-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 bg-[#061A3A]/45 backdrop-blur-[2px] flex justify-end"
          onClick={onClose}
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 280, damping: 30 }}
            className="w-full max-w-[680px] bg-white h-full shadow-2xl border-l border-[#E2E8F0] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-[#061A3A] text-white px-6 py-4 flex items-center justify-between gap-4 shrink-0">
              <div>
                <div className="text-[11px] font-semibold tracking-[0.08em] text-[#C8A04B]">
                  HR DIGITAL RECORD EDITOR · {empId}
                </div>
                <h2 className="font-display font-bold text-[20px] leading-snug text-white mt-0.5">
                  {mode === 'edit' ? `Edit Profile · ${employee.name}` : 'Onboard New Employee'}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="inline-flex bg-white/10 rounded-lg p-1 text-[12px]">
                  <button
                    type="button"
                    onClick={() => loadStateForMode('edit')}
                    className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      mode === 'edit' ? 'bg-white text-[#061A3A]' : 'text-white/80 hover:text-white'
                    }`}
                  >
                    Edit Current
                  </button>
                  <button
                    type="button"
                    onClick={() => loadStateForMode('add')}
                    className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap ${
                      mode === 'add' ? 'bg-[#C49635] text-[#061A3A]' : 'text-white/80 hover:text-white'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Add Employee</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close drawer"
                  className="p-2 rounded-lg text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Section Sub-Tabs */}
            <div className="bg-[#F8FAFC] border-b border-[#E2E8F0] px-6 py-2.5 flex items-center gap-2 overflow-x-auto shrink-0">
              {(
                [
                  { id: 'job', label: 'Job & Identity' },
                  { id: 'contact', label: 'Contact & Emergency' },
                  { id: 'payroll', label: 'Compensation & Bank' },
                  { id: 'background', label: 'Education & Assets' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDrawerTab(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    drawerTab === tab.id
                      ? 'bg-[#081C3E] text-white'
                      : 'text-[#475569] hover:text-[#0F1E36] hover:bg-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Form Body */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {formError && (
                <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-4 py-2.5 text-[12.5px] font-medium text-[#B91C1C]">
                  {formError}
                </div>
              )}

              {drawerTab === 'job' && (
                <div className="space-y-5">
                  {/* Photo upload row */}
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4">
                    <div className="flex items-center gap-3.5">
                      {profile.photoDataUrl ? (
                        <img
                          src={profile.photoDataUrl}
                          alt={name || 'Employee photo'}
                          className="w-14 h-14 rounded-xl object-cover border border-[#CBD5E1]"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-[#081C3E] text-[#E5B95B] flex items-center justify-center font-bold text-[16px]">
                          {(name || 'EM').slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div className="text-[13px] font-semibold text-[#0F1E36]">
                          Official Profile Photo
                        </div>
                        <div className="text-[11.5px] text-[#64748B]">
                          PNG or JPG · Appears in portfolio header card
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] hover:border-[#081C3E] text-[12px] font-semibold text-[#0F1E36] cursor-pointer">
                        Choose Photo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                      {profile.photoDataUrl && (
                        <button
                          type="button"
                          onClick={() => updateProfile('photoDataUrl', undefined)}
                          className="px-2.5 py-1.5 rounded-lg text-[12px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Employee ID
                      </label>
                      <input
                        type="text"
                        value={empId}
                        disabled={mode === 'edit'}
                        onChange={(e) => setEmpId(e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white disabled:bg-[#F1F5F9] text-[#0F1E36] font-semibold tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Full Legal Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Nehal Uddin"
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Job Title / Designation *
                      </label>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Senior IT Executive"
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Department *
                      </label>
                      <input
                        type="text"
                        list="drawer-dept-options"
                        required
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                      />
                      <datalist id="drawer-dept-options">
                        {departments.map((d) => (
                          <option key={d} value={d} />
                        ))}
                      </datalist>
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Employment Status
                      </label>
                      <select
                        value={profile.employmentStatus}
                        onChange={(e) =>
                          updateProfile('employmentStatus', e.target.value as EmploymentStatus)
                        }
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                      >
                        <option value="Active">Active</option>
                        <option value="Probation">Probation</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Employment Type
                      </label>
                      <select
                        value={profile.employmentType}
                        onChange={(e) =>
                          updateProfile('employmentType', e.target.value as EmploymentType)
                        }
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                      >
                        <option value="Full-time">Full-time</option>
                        <option value="Part-time">Part-time</option>
                        <option value="Contract">Contract</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Office Branch
                      </label>
                      <select
                        value={branch}
                        onChange={(e) => setBranch(e.target.value as EmployeeBranch)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                      >
                        <option value="Mohakhali Branch">Mohakhali Branch</option>
                        <option value="Banani Branch">Banani Branch</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Reporting Manager
                      </label>
                      <input
                        type="text"
                        value={teamLeadName}
                        onChange={(e) => setTeamLeadName(e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Joining Date
                      </label>
                      <input
                        type="date"
                        value={profile.joiningDate}
                        onChange={(e) => updateProfile('joiningDate', e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Probation End Date
                      </label>
                      <input
                        type="date"
                        value={profile.probationEndDate}
                        onChange={(e) => updateProfile('probationEndDate', e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Work Shift / Schedule
                      </label>
                      <input
                        type="text"
                        value={profile.workShift}
                        onChange={(e) => updateProfile('workShift', e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Office Location
                      </label>
                      <input
                        type="text"
                        value={profile.officeLocation}
                        onChange={(e) => updateProfile('officeLocation', e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Date of Birth
                      </label>
                      <input
                        type="date"
                        value={profile.dateOfBirth}
                        onChange={(e) => updateProfile('dateOfBirth', e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Gender &amp; Marital Status
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={profile.gender}
                          onChange={(e) =>
                            updateProfile('gender', e.target.value as EmployeeProfileData['gender'])
                          }
                          className="rounded-lg border border-[#CBD5E1] px-2.5 py-2 bg-white text-[#0F1E36]"
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                        <select
                          value={profile.maritalStatus}
                          onChange={(e) =>
                            updateProfile(
                              'maritalStatus',
                              e.target.value as EmployeeProfileData['maritalStatus']
                            )
                          }
                          className="rounded-lg border border-[#CBD5E1] px-2.5 py-2 bg-white text-[#0F1E36]"
                        >
                          <option value="Single">Single</option>
                          <option value="Married">Married</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        National ID (NID) / Passport Number
                      </label>
                      <input
                        type="text"
                        value={profile.nidOrPassport}
                        onChange={(e) => updateProfile('nidOrPassport', e.target.value)}
                        placeholder="e.g. 1995269184821"
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36] font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Present Address
                      </label>
                      <input
                        type="text"
                        value={profile.presentAddress}
                        onChange={(e) => updateProfile('presentAddress', e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Permanent Address
                      </label>
                      <input
                        type="text"
                        value={profile.permanentAddress}
                        onChange={(e) => updateProfile('permanentAddress', e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {drawerTab === 'contact' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Official Email
                    </label>
                    <input
                      type="email"
                      value={profile.officialEmail}
                      onChange={(e) => updateProfile('officialEmail', e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Personal Email
                    </label>
                    <input
                      type="email"
                      value={profile.personalEmail}
                      onChange={(e) => updateProfile('personalEmail', e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Personal Phone Number
                    </label>
                    <input
                      type="text"
                      value={profile.personalPhone}
                      onChange={(e) => updateProfile('personalPhone', e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      System User ID
                    </label>
                    <input
                      type="text"
                      value={profile.systemUserId}
                      onChange={(e) => updateProfile('systemUserId', e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36] font-mono"
                    />
                  </div>

                  <div className="sm:col-span-2 rounded-xl bg-[#FBF8F1] border border-[#E6DEC8] p-4 space-y-3 mt-1">
                    <div className="text-[12.5px] font-bold text-[#071A3C]">
                      Emergency Contact Details
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                          Contact Name
                        </label>
                        <input
                          type="text"
                          value={profile.emergencyContactName}
                          onChange={(e) => updateProfile('emergencyContactName', e.target.value)}
                          className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                          Relationship
                        </label>
                        <input
                          type="text"
                          value={profile.emergencyContactRelation}
                          onChange={(e) =>
                            updateProfile('emergencyContactRelation', e.target.value)
                          }
                          className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                          Phone Number
                        </label>
                        <input
                          type="text"
                          value={profile.emergencyContactPhone}
                          onChange={(e) => updateProfile('emergencyContactPhone', e.target.value)}
                          className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36] tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {drawerTab === 'payroll' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Gross Salary (BDT)
                    </label>
                    <input
                      type="number"
                      value={profile.grossSalary}
                      onChange={(e) => updateProfile('grossSalary', Number(e.target.value) || 0)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Basic Salary (BDT)
                    </label>
                    <input
                      type="number"
                      value={profile.basicSalary}
                      onChange={(e) => updateProfile('basicSalary', Number(e.target.value) || 0)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      House Rent Allowance (BDT)
                    </label>
                    <input
                      type="number"
                      value={profile.houseAllowance}
                      onChange={(e) => updateProfile('houseAllowance', Number(e.target.value) || 0)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Medical Allowance (BDT)
                    </label>
                    <input
                      type="number"
                      value={profile.medicalAllowance}
                      onChange={(e) =>
                        updateProfile('medicalAllowance', Number(e.target.value) || 0)
                      }
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Conveyance Allowance (BDT)
                    </label>
                    <input
                      type="number"
                      value={profile.conveyanceAllowance}
                      onChange={(e) =>
                        updateProfile('conveyanceAllowance', Number(e.target.value) || 0)
                      }
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36] tabular-nums"
                    />
                  </div>
                  <div className="flex items-center gap-5 pt-5">
                    <label className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#0F1E36] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={profile.bonusEligible}
                        onChange={(e) => updateProfile('bonusEligible', e.target.checked)}
                        className="rounded border-[#CBD5E1]"
                      />
                      <span>Bonus Eligible</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#0F1E36] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={profile.overtimeEligible}
                        onChange={(e) => updateProfile('overtimeEligible', e.target.checked)}
                        className="rounded border-[#CBD5E1]"
                      />
                      <span>Overtime Eligible</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Bank Name
                    </label>
                    <input
                      type="text"
                      value={profile.bankName}
                      onChange={(e) => updateProfile('bankName', e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Bank Account Number
                    </label>
                    <input
                      type="text"
                      value={profile.accountNumber}
                      onChange={(e) => updateProfile('accountNumber', e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Branch &amp; Routing Number
                    </label>
                    <input
                      type="text"
                      value={profile.branchRouting}
                      onChange={(e) => updateProfile('branchRouting', e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      MFS Provider &amp; Number
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={profile.mfsProvider}
                        onChange={(e) => updateProfile('mfsProvider', e.target.value)}
                        placeholder="bKash Payroll"
                        className="rounded-lg border border-[#CBD5E1] px-2.5 py-2 bg-white text-[#0F1E36]"
                      />
                      <input
                        type="text"
                        value={profile.mfsNumber}
                        onChange={(e) => updateProfile('mfsNumber', e.target.value)}
                        placeholder="+880..."
                        className="rounded-lg border border-[#CBD5E1] px-2.5 py-2 bg-white text-[#0F1E36] tabular-nums"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      TIN / Tax ID
                    </label>
                    <input
                      type="text"
                      value={profile.tinNumber}
                      onChange={(e) => updateProfile('tinNumber', e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Group Insurance Policy No.
                    </label>
                    <input
                      type="text"
                      value={profile.insurancePolicyNo}
                      onChange={(e) => updateProfile('insurancePolicyNo', e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36] font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                      Provident Fund (PF) Status
                    </label>
                    <input
                      type="text"
                      value={profile.pfStatus}
                      onChange={(e) => updateProfile('pfStatus', e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                    />
                  </div>
                </div>
              )}

              {drawerTab === 'background' && (
                <div className="space-y-5 text-[13px]">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Highest Educational Qualification
                      </label>
                      <input
                        type="text"
                        value={profile.highestQualification}
                        onChange={(e) => updateProfile('highestQualification', e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Passing Year
                      </label>
                      <input
                        type="text"
                        value={profile.passingYear}
                        onChange={(e) => updateProfile('passingYear', e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36] tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                        Institution / University
                      </label>
                      <input
                        type="text"
                        value={profile.institution}
                        onChange={(e) => updateProfile('institution', e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                      />
                    </div>
                  </div>

                  {/* Experience rows */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-bold text-[#071A3C]">
                        Work Experience Timeline
                      </span>
                      <button
                        type="button"
                        onClick={handleAddExperienceRow}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#081C3E] hover:text-[#9A6B16] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Role</span>
                      </button>
                    </div>
                    {profile.experiences.map((exp, idx) => (
                      <div key={exp.id} className="grid grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={exp.role}
                          placeholder="Role / Title"
                          onChange={(e) => {
                            const next = [...profile.experiences];
                            next[idx] = { ...exp, role: e.target.value };
                            updateProfile('experiences', next);
                          }}
                          className="col-span-4 rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-[12.5px]"
                        />
                        <input
                          type="text"
                          value={exp.company}
                          placeholder="Organization"
                          onChange={(e) => {
                            const next = [...profile.experiences];
                            next[idx] = { ...exp, company: e.target.value };
                            updateProfile('experiences', next);
                          }}
                          className="col-span-4 rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-[12.5px]"
                        />
                        <input
                          type="text"
                          value={exp.duration}
                          placeholder="2023 – 2025"
                          onChange={(e) => {
                            const next = [...profile.experiences];
                            next[idx] = { ...exp, duration: e.target.value };
                            updateProfile('experiences', next);
                          }}
                          className="col-span-3 rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-[12.5px] tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateProfile(
                              'experiences',
                              profile.experiences.filter((x) => x.id !== exp.id)
                            )
                          }
                          aria-label="Remove experience"
                          className="col-span-1 p-1.5 text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Asset rows */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-bold text-[#071A3C]">
                        Assigned Company Assets
                      </span>
                      <button
                        type="button"
                        onClick={handleAddAssetRow}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#081C3E] hover:text-[#9A6B16] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Assign Asset</span>
                      </button>
                    </div>
                    {profile.assets.map((asset, idx) => (
                      <div key={asset.id} className="grid grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={asset.itemName}
                          placeholder="Item (e.g. ThinkPad E14)"
                          onChange={(e) => {
                            const next = [...profile.assets];
                            next[idx] = { ...asset, itemName: e.target.value };
                            updateProfile('assets', next);
                          }}
                          className="col-span-4 rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-[12.5px]"
                        />
                        <input
                          type="text"
                          value={asset.assetCode}
                          placeholder="Asset ID"
                          onChange={(e) => {
                            const next = [...profile.assets];
                            next[idx] = { ...asset, assetCode: e.target.value };
                            updateProfile('assets', next);
                          }}
                          className="col-span-3 rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-[12.5px] font-mono"
                        />
                        <input
                          type="date"
                          value={asset.handoverDate}
                          onChange={(e) => {
                            const next = [...profile.assets];
                            next[idx] = { ...asset, handoverDate: e.target.value };
                            updateProfile('assets', next);
                          }}
                          className="col-span-2 rounded-lg border border-[#CBD5E1] px-1.5 py-1.5 text-[11.5px] tabular-nums"
                        />
                        <select
                          value={asset.condition}
                          onChange={(e) => {
                            const next = [...profile.assets];
                            next[idx] = {
                              ...asset,
                              condition: e.target.value as EmployeeAssetItem['condition'],
                            };
                            updateProfile('assets', next);
                          }}
                          className="col-span-2 rounded-lg border border-[#CBD5E1] px-1.5 py-1.5 text-[12px]"
                        >
                          <option value="Excellent">Excellent</option>
                          <option value="Good">Good</option>
                          <option value="Fair">Fair</option>
                          <option value="Returned">Returned</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            updateProfile(
                              'assets',
                              profile.assets.filter((a) => a.id !== asset.id)
                            )
                          }
                          aria-label="Remove asset"
                          className="col-span-1 p-1.5 text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </form>

            {/* Footer */}
            <div className="bg-[#F8FAFC] border-t border-[#E2E8F0] px-6 py-3.5 flex items-center justify-between gap-3 shrink-0">
              <span className="text-[12px] text-[#64748B]">
                {mode === 'edit'
                  ? 'Changes save directly to official HR records.'
                  : `Assigning ID ${empId || nextEmployeeId} in directory.`}
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-[13px] font-semibold text-[#334155] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="px-4 py-2 rounded-lg bg-[#081C3E] hover:bg-[#0F2A56] text-white text-[13px] font-semibold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#C8A04B]" />
                  <span>{mode === 'edit' ? 'Save Profile Changes' : 'Create Employee Record'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* ============================================================================
 * 2. DOCUMENT UPLOAD MODAL
 * ========================================================================== */

interface UploadDocumentModalProps {
  isOpen: boolean;
  documents: EmployeeDocumentItem[];
  targetDocId: string | null;
  onClose: () => void;
  onSaveDocument: (doc: EmployeeDocumentItem) => void;
}

export const UploadDocumentModal: React.FC<UploadDocumentModalProps> = ({
  isOpen,
  documents,
  targetDocId,
  onClose,
  onSaveDocument,
}) => {
  const [selectedDocId, setSelectedDocId] = useState<string>(
    targetDocId || documents[0]?.id || 'new'
  );
  const [customTitle, setCustomTitle] = useState('');
  const [status, setStatus] = useState<DocumentStatus>('Verified');
  const [fileName, setFileName] = useState('');
  const [fileDataUrl, setFileDataUrl] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (isOpen) {
      const target = documents.find((d) => d.id === targetDocId) || documents[0];
      setSelectedDocId(targetDocId || target?.id || 'new');
      setCustomTitle('');
      setStatus(target?.status === 'Missing' ? 'Verified' : target?.status || 'Verified');
      setFileName(target?.fileName || '');
      setFileDataUrl(target?.fileDataUrl);
    }
  }, [isOpen, targetDocId, documents]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    if (file.size <= 1_200_000) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setFileDataUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setFileDataUrl(undefined);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const todayIso = new Date().toISOString().slice(0, 10);
    if (selectedDocId === 'new') {
      if (!customTitle.trim()) return;
      onSaveDocument({
        id: `doc-${Date.now()}`,
        title: customTitle.trim(),
        category: 'Additional Record',
        status,
        uploadedAt: status === 'Missing' ? undefined : todayIso,
        fileName: fileName.trim() || `${customTitle.trim().replace(/\s+/g, '_')}.pdf`,
        fileDataUrl,
      });
    } else {
      const existing = documents.find((d) => d.id === selectedDocId);
      if (!existing) return;
      onSaveDocument({
        ...existing,
        status,
        uploadedAt: status === 'Missing' ? undefined : todayIso,
        fileName:
          status === 'Missing'
            ? undefined
            : fileName.trim() || existing.fileName || `${existing.title.slice(0, 16)}.pdf`,
        fileDataUrl: status === 'Missing' ? undefined : fileDataUrl ?? existing.fileDataUrl,
      });
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="upload-doc-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#061A3A]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            className="w-full max-w-[480px] bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#061A3A] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Upload className="w-4 h-4 text-[#C8A04B]" />
                <h3 className="font-display font-bold text-[17px]">
                  Upload &amp; Verify Document
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1 text-white/75 hover:text-white cursor-pointer"
                aria-label="Close upload modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-[13px]">
              <div>
                <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                  Document Slot
                </label>
                <select
                  value={selectedDocId}
                  onChange={(e) => setSelectedDocId(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                >
                  {documents.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                  <option value="new">+ Add New Supporting Document</option>
                </select>
              </div>

              {selectedDocId === 'new' && (
                <div>
                  <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                    Document Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="e.g. Police Clearance / TIN Certificate"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                  Verification Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as DocumentStatus)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 bg-white text-[#0F1E36]"
                >
                  <option value="Verified">Verified</option>
                  <option value="Pending">Pending Verification</option>
                  <option value="Missing">Missing</option>
                </select>
              </div>

              <div>
                <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                  Attach File (PDF / Image)
                </label>
                <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#081C3E] px-4 py-5 cursor-pointer transition-colors">
                  <FileText className="w-5 h-5 text-[#64748B] mb-1.5" />
                  <span className="text-[12.5px] font-semibold text-[#0F1E36]">
                    {fileName || 'Click to choose a file from device'}
                  </span>
                  <span className="text-[11px] text-[#64748B] mt-0.5">
                    PDF, JPG, or PNG · Saved to employee vault
                  </span>
                  <input
                    type="file"
                    accept=".pdf,image/*,.doc,.docx"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-[#475569] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#081C3E] hover:bg-[#0F2A56] text-white font-semibold cursor-pointer"
                >
                  Save to Vault
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* ============================================================================
 * 3. DOCUMENT VIEW / PREVIEW MODAL
 * ========================================================================== */

interface DocumentPreviewModalProps {
  doc: EmployeeDocumentItem | null;
  employee: Employee;
  onClose: () => void;
  onDownload: (doc: EmployeeDocumentItem) => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  doc,
  employee,
  onClose,
  onDownload,
}) => {
  const isImage = Boolean(doc?.fileDataUrl?.startsWith('data:image/'));

  return (
    <AnimatePresence>
      {doc && (
        <motion.div
          key="preview-doc-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#061A3A]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="w-full max-w-[560px] bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#061A3A] text-white px-5 py-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#C8A04B]">
                  {employee.id} · {doc.category}
                </div>
                <h3 className="font-display font-bold text-[16px] truncate">{doc.title}</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1 text-white/75 hover:text-white cursor-pointer"
                aria-label="Close document preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {isImage && doc.fileDataUrl ? (
                <div className="rounded-xl border border-[#E2E8F0] overflow-hidden bg-[#F8FAFC] flex items-center justify-center max-h-[320px]">
                  <img
                    src={doc.fileDataUrl}
                    alt={doc.title}
                    className="max-h-[320px] w-auto object-contain"
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 space-y-3 text-[13px]">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                    <span className="font-bold text-[#071A3C]">
                      Official MalishaEdu Onboarding Record
                    </span>
                    <span
                      className={`text-[12px] font-semibold ${
                        doc.status === 'Verified'
                          ? 'text-[#0E7C5B]'
                          : doc.status === 'Pending'
                          ? 'text-[#9A6B16]'
                          : 'text-[#B91C1C]'
                      }`}
                    >
                      {doc.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-[12.5px]">
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Employee</span>
                      <span className="font-semibold text-[#0F1E36]">
                        {employee.name} ({employee.id})
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Department</span>
                      <span className="font-semibold text-[#0F1E36]">{employee.department}</span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[11px]">File Reference</span>
                      <span className="font-mono text-[12px] text-[#0F1E36]">
                        {doc.fileName || 'No file attached yet'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Last Verified / Logged</span>
                      <span className="font-semibold text-[#0F1E36] tabular-nums">
                        {doc.uploadedAt || 'Pending upload'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-[#334155] text-[13px] font-semibold cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => onDownload(doc)}
                  className="px-4 py-2 rounded-lg bg-[#081C3E] hover:bg-[#0F2A56] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#C8A04B]" />
                  <span>Download Copy</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
