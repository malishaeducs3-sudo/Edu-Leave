import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  Layout,
  Lock,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Employee,
  EmployeeBranch,
  HolidayCategory,
  LeaveQuota,
  LeaveRequest,
  LeaveRule,
  NoticeCategory,
  NoticeItem,
  OfficeHoursSettings,
  PublicHoliday,
  RequestStatus,
  WorkspaceConfig,
  WorkspaceStructureConfig,
} from '../types/leave';
import {
  DEFAULT_EMPLOYEE_PASSWORD,
  DEFAULT_QUOTAS,
  DEFAULT_WORKSPACE_CONFIG,
  LEAVE_TYPE_META,
} from '../data/seedData';
import {
  DEFAULT_OFFICE_HOURS_SETTINGS,
  formatTime12h,
  getLiveTodayIso,
  getOfficeHoursLabels,
} from '../utils/attendanceHelpers';
import {
  calculateEmployeeBalances,
  formatRequestDateRange,
  formatShortDate,
} from '../utils/leaveHelpers';

type ControlModule =
  | 'visibility'
  | 'approvals'
  | 'style'
  | 'office'
  | 'holidays_rules'
  | 'users';

type VisibilityPortalTab = 'employee' | 'team_lead' | 'hr';

interface ControlPanelViewProps {
  adminEmail: string;
  adminPassword: string;
  employees: Employee[];
  departments: string[];
  requests: LeaveRequest[];
  holidays: PublicHoliday[];
  notices: NoticeItem[];
  leaveRules: LeaveRule[];
  officeSettings: OfficeHoursSettings;
  workspaceConfig: WorkspaceConfig;
  teamLeadPin: string;
  hrPin: string;
  onSignOut: () => void;
  onUpdateAdminCredentials: (nextEmail: string, nextPassword: string) => void;
  onUpdateWorkspaceConfig: (next: WorkspaceConfig) => void;
  onLeadDecision: (requestId: string, decision: 'approve' | 'decline', note: string) => void;
  onHrDecision: (requestId: string, decision: 'approve' | 'decline', note: string) => void;
  onDirectControlDecision: (
    requestId: string,
    decision: 'approved' | 'declined' | 'pending_lead',
    note: string
  ) => void;
  onDeleteRequest: (requestId: string) => void;
  onTogglePublishNotice: (noticeId: string) => void;
  onSaveNotice: (notice: NoticeItem) => void;
  onDeleteNotice: (noticeId: string) => void;
  onUpdateOfficeSettings: (next: OfficeHoursSettings) => void;
  onApplyQuotasToAll: (quotas: LeaveQuota) => void;
  onAddHoliday: (holiday: PublicHoliday) => void;
  onRemoveHoliday: (date: string) => void;
  onToggleApproveHoliday: (date: string) => void;
  onAddRule: (rule: Omit<LeaveRule, 'id'>) => void;
  onDeleteRule: (ruleId: string) => void;
  onAddEmployee: (
    employee: Omit<Employee, 'initials' | 'teamLeadName'> & { teamLeadName?: string }
  ) => void;
  onUpdateEmployee: (employee: Employee) => void;
  onDeleteEmployee: (employeeId: string) => void;
  onUpdatePins: (nextLeadPin: string, nextHrPin: string) => void;
}

const ACCENT_PRESETS = [
  { label: 'Classic Gold', value: '#C49635' },
  { label: 'Royal Navy', value: '#081C3E' },
  { label: 'Emerald Green', value: '#0E7C5B' },
  { label: 'Crimson Red', value: '#B91C1C' },
  { label: 'Deep Indigo', value: '#3730A3' },
];

const PRIMARY_PRESETS = [
  { label: 'Edu-Leave Navy', value: '#061A3A' },
  { label: 'Midnight Slate', value: '#0F172A' },
  { label: 'Charcoal Ink', value: '#1E293B' },
  { label: 'Forest Pine', value: '#14382B' },
];

const CANVAS_PRESETS = [
  { label: 'Warm Cream', value: '#FAF8F2' },
  { label: 'Pure White', value: '#FFFFFF' },
  { label: 'Cool Mist', value: '#F1F5F9' },
  { label: 'Soft Ivory', value: '#F7F5EE' },
];

interface VisibilityItemDef {
  key: keyof WorkspaceStructureConfig;
  label: string;
  description: string;
}

const EMPLOYEE_VISIBILITY_ITEMS: VisibilityItemDef[] = [
  {
    key: 'showDashboardSection',
    label: 'Dashboard Tab (Sidebar)',
    description: 'Home workspace tab with wall clock & live notice bar',
  },
  {
    key: 'showPortfolioSection',
    label: 'Employee Tab (Sidebar)',
    description: 'Employee directory & profile cards inside Employee workspace',
  },
  {
    key: 'showLeaveSection',
    label: 'Leave Application Tab (Sidebar)',
    description: 'Leave application form, balances & request tracker',
  },
  {
    key: 'showAttendanceSection',
    label: 'Attendance Tab (Sidebar)',
    description: 'Daily employee check-in, check-out & punctuality log',
  },
  {
    key: 'showHolidaySection',
    label: 'Govt. Holiday Tab (Sidebar)',
    description: 'Approved annual public holidays calendar view',
  },
  {
    key: 'showNoticeTicker',
    label: 'Dashboard: Recent Notice Bar',
    description: 'Scrolling live notice headlines banner at top of Dashboard',
  },
  {
    key: 'showWallBackdrop',
    label: 'Dashboard: Office Wall Photo Scene',
    description: 'Architectural wall backdrop behind the live clock & calendar',
  },
  {
    key: 'showDashboardTimingStrip',
    label: 'Dashboard: Office Timing Strip',
    description: 'Bottom bar showing official office hours, grace window & timezone',
  },
  {
    key: 'showLeaveBalanceCards',
    label: 'Leave App: 4 Balance Summary Cards',
    description: 'Earn, Sick, Half Day & Others balance cards at top',
  },
  {
    key: 'showLeaveHistoryBox',
    label: 'Leave App: Track My Leave Box',
    description: 'Submitted request status & 4-step milestone tracker box',
  },
];

const TEAM_LEAD_VISIBILITY_ITEMS: VisibilityItemDef[] = [
  {
    key: 'showTeamLeadPortal',
    label: 'Team Lead Portal Tab (Top Switcher)',
    description: 'Show or hide Team Lead option in the top-right switcher',
  },
  {
    key: 'leadShowSummaryStrip',
    label: 'Team Lead: Summary KPI Strip',
    description: 'Top 3 count cards (Awaiting review, Forwarded, Approved)',
  },
  {
    key: 'leadShowRequestsBox',
    label: 'Team Lead: Team Requests Box',
    description: 'Pending review & approval queue section',
  },
  {
    key: 'leadShowCalendarBox',
    label: 'Team Lead: Team Calendar Box',
    description: '28-day leave schedule matrix inside Team Lead portal',
  },
  {
    key: 'leadShowPortfolioBox',
    label: 'Team Lead: Employee Portfolio Box',
    description: 'Staff profiles, leave balances & employee directory box',
  },
  {
    key: 'leadShowHolidaysBox',
    label: 'Team Lead: Public Holidays Box',
    description: 'Public holidays schedule & management box',
  },
];

const HR_VISIBILITY_ITEMS: VisibilityItemDef[] = [
  {
    key: 'showHrPortal',
    label: 'HR Portal Tab (Top Switcher)',
    description: 'Show or hide HR option in the top-right switcher',
  },
  {
    key: 'hrShowSummaryStrip',
    label: 'HR: Summary KPI Strip',
    description: 'Top 3 count cards (Waiting for HR, Final approved, Staff)',
  },
  {
    key: 'hrShowApprovalsBox',
    label: 'HR: Final Approvals Box',
    description: 'Review forwarded leave requests & final HR sign-off queue',
  },
  {
    key: 'hrShowCalendarBox',
    label: 'HR: Team Calendar Box',
    description: '28-day team leave calendar box inside HR portal',
  },
  {
    key: 'hrShowPortfolioBox',
    label: 'HR: Employee Portfolio Box',
    description: 'Digital employee files, salary, documents & assets box',
  },
  {
    key: 'hrShowHolidaysBox',
    label: 'HR: Public Holidays Box',
    description: 'Public holidays approval & management box',
  },
  {
    key: 'hrShowAttendanceBox',
    label: 'HR: Attendance Box',
    description: 'Register book, attendance logs & PDF report generator',
  },
  {
    key: 'hrShowNoticeBox',
    label: 'HR: Notice Board Box',
    description: 'Create, publish & manage official circulars inside HR',
  },
];

export const ControlPanelView: React.FC<ControlPanelViewProps> = ({
  adminEmail,
  adminPassword,
  employees,
  departments: configuredDepartments,
  requests,
  holidays,
  notices,
  leaveRules,
  officeSettings,
  workspaceConfig,
  teamLeadPin,
  hrPin,
  onSignOut,
  onUpdateAdminCredentials,
  onUpdateWorkspaceConfig,
  onLeadDecision,
  onHrDecision,
  onDirectControlDecision,
  onDeleteRequest,
  onTogglePublishNotice,
  onSaveNotice,
  onDeleteNotice,
  onUpdateOfficeSettings,
  onApplyQuotasToAll,
  onAddHoliday,
  onRemoveHoliday,
  onToggleApproveHoliday,
  onAddRule,
  onDeleteRule,
  onAddEmployee,
  onUpdateEmployee,
  onDeleteEmployee,
  onUpdatePins,
}) => {
  // Null = clean Main Control Menu (no clutter); non-null = focused module view
  const [selectedModule, setSelectedModule] = useState<ControlModule | null>(null);

  // Module sub-tabs so related controls stay neat and uncrowded
  const [visibilityTab, setVisibilityTab] = useState<VisibilityPortalTab>('employee');
  const [visibilitySavedMsg, setVisibilitySavedMsg] = useState('');
  const [approvalsSubTab, setApprovalsSubTab] = useState<'leaves' | 'notices'>('leaves');
  const [holidayRulesSubTab, setHolidayRulesSubTab] = useState<'holidays' | 'rules'>('holidays');
  const [usersSubTab, setUsersSubTab] = useState<'accounts' | 'security'>('accounts');

  // Leave Approvals & Notices
  const [statusFilter, setStatusFilter] = useState<'pending_all' | 'all' | RequestStatus>(
    'pending_all'
  );
  const [branchFilter, setBranchFilter] = useState<'all' | EmployeeBranch>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [approvalSearch, setApprovalSearch] = useState('');
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [confirmDeleteNoticeId, setConfirmDeleteNoticeId] = useState<string | null>(null);
  const [newNoticeTitle, setNewNoticeTitle] = useState('');
  const [newNoticeSummary, setNewNoticeSummary] = useState('');
  const [newNoticeCategory, setNewNoticeCategory] = useState<NoticeCategory>('General');
  const [newNoticeBranch, setNewNoticeBranch] = useState<'All Branches' | EmployeeBranch>(
    'All Branches'
  );

  // Style Config
  const [styleSavedMsg, setStyleSavedMsg] = useState('');

  // Office Hours & Quotas
  const [hoursDraft, setHoursDraft] = useState<OfficeHoursSettings>(officeSettings);
  const [hoursSavedMsg, setHoursSavedMsg] = useState('');
  const [bulkEarnQuota, setBulkEarnQuota] = useState<number>(DEFAULT_QUOTAS.earn);
  const [quotaSyncedMsg, setQuotaSyncedMsg] = useState('');

  // Holidays & Rules
  const [holidaySearch, setHolidaySearch] = useState('');
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayName, setNewHolidayName] = useState('');
  const [newHolidayCategory, setNewHolidayCategory] = useState<HolidayCategory>('national');
  const [newHolidayNote, setNewHolidayNote] = useState('');
  const [newHolidayApproved, setNewHolidayApproved] = useState(true);
  const [newRuleTitle, setNewRuleTitle] = useState('');
  const [newRuleCategory, setNewRuleCategory] = useState('Policy');
  const [newRuleDesc, setNewRuleDesc] = useState('');

  // Users & Credentials
  const [userSearch, setUserSearch] = useState('');
  const [userBranchFilter, setUserBranchFilter] = useState<'all' | EmployeeBranch>('all');
  const [userDeptFilter, setUserDeptFilter] = useState<string>('all');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'leads' | 'staff'>('all');
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUserId, setNewUserId] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserBranch, setNewUserBranch] = useState<EmployeeBranch>('Mohakhali Branch');
  const [newUserDept, setNewUserDept] = useState<string>(configuredDepartments[0] || 'IT');
  const [newUserCustomDept, setNewUserCustomDept] = useState('');
  const [newUserTitle, setNewUserTitle] = useState('');
  const [newUserLeadName, setNewUserLeadName] = useState('Team Leader');
  const [newUserIsLead, setNewUserIsLead] = useState(false);
  const [newUserEarnQuota, setNewUserEarnQuota] = useState<number>(DEFAULT_QUOTAS.earn);
  const [newUserLoginEmail, setNewUserLoginEmail] = useState('');
  const [newUserLoginPassword, setNewUserLoginPassword] = useState(DEFAULT_EMPLOYEE_PASSWORD);
  const [editingUser, setEditingUser] = useState<Employee | null>(null);

  const [adminEmailDraft, setAdminEmailDraft] = useState(adminEmail);
  const [adminPassDraft, setAdminPassDraft] = useState(adminPassword);
  const [leadPinDraft, setLeadPinDraft] = useState(teamLeadPin);
  const [hrPinDraft, setHrPinDraft] = useState(hrPin);
  const [credSavedMsg, setCredSavedMsg] = useState('');

  const employeeMap = useMemo(() => {
    const map = new Map<string, Employee>();
    employees.forEach((e) => map.set(e.id, e));
    return map;
  }, [employees]);

  const departments = useMemo(
    () =>
      Array.from(
        new Set([...configuredDepartments, ...employees.map((e) => e.department)])
      ).sort(),
    [configuredDepartments, employees]
  );

  const pendingActionCount = useMemo(
    () => requests.filter((r) => r.status === 'pending_lead' || r.status === 'with_hr').length,
    [requests]
  );

  const approvedHolidaysCount = useMemo(
    () => holidays.filter((h) => h.approved !== false).length,
    [holidays]
  );

  const publishedNoticesCount = useMemo(
    () => notices.filter((n) => Boolean(n.published)).length,
    [notices]
  );

  const visibilityStats = useMemo(() => {
    const allKeys: Array<keyof WorkspaceStructureConfig> = [
      ...EMPLOYEE_VISIBILITY_ITEMS.map((i) => i.key),
      ...TEAM_LEAD_VISIBILITY_ITEMS.map((i) => i.key),
      ...HR_VISIBILITY_ITEMS.map((i) => i.key),
    ];
    const enabledCount = allKeys.filter((k) => workspaceConfig.structure[k]).length;
    return { enabledCount, totalCount: allKeys.length };
  }, [workspaceConfig.structure]);

  const officeLabels = useMemo(() => getOfficeHoursLabels(officeSettings), [officeSettings]);

  const filteredRequests = useMemo(() => {
    const q = approvalSearch.trim().toLowerCase();
    return requests
      .filter((r) => {
        if (statusFilter === 'pending_all') {
          if (r.status !== 'pending_lead' && r.status !== 'with_hr') return false;
        } else if (statusFilter !== 'all' && r.status !== statusFilter) {
          return false;
        }
        const emp = employeeMap.get(r.employeeId);
        if (!emp) return false;
        if (branchFilter !== 'all' && (emp.branch || 'Mohakhali Branch') !== branchFilter) {
          return false;
        }
        if (deptFilter !== 'all' && emp.department !== deptFilter) return false;
        if (q) {
          return (
            emp.name.toLowerCase().includes(q) ||
            emp.id.toLowerCase().includes(q) ||
            r.reason.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [requests, statusFilter, branchFilter, deptFilter, approvalSearch, employeeMap]);

  const filteredHolidays = useMemo(() => {
    const q = holidaySearch.trim().toLowerCase();
    return holidays
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .filter((h) => {
        if (!q) return true;
        return (
          h.name.toLowerCase().includes(q) ||
          h.date.includes(q) ||
          (h.note || '').toLowerCase().includes(q)
        );
      });
  }, [holidays, holidaySearch]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return employees.filter((emp) => {
      if (userBranchFilter !== 'all' && (emp.branch || 'Mohakhali Branch') !== userBranchFilter) {
        return false;
      }
      if (userDeptFilter !== 'all' && emp.department !== userDeptFilter) return false;
      if (userRoleFilter === 'leads' && !emp.isTeamLead) return false;
      if (userRoleFilter === 'staff' && emp.isTeamLead) return false;
      if (!q) return true;
      return (
        emp.name.toLowerCase().includes(q) ||
        emp.id.toLowerCase().includes(q) ||
        emp.department.toLowerCase().includes(q) ||
        emp.title.toLowerCase().includes(q)
      );
    });
  }, [employees, userSearch, userBranchFilter, userDeptFilter, userRoleFilter]);

  const suggestedNextEmpId = useMemo(() => {
    let maxNum = employees.length;
    for (const emp of employees) {
      const m = emp.id.match(/^EMP-(\d+)$/i);
      if (m) maxNum = Math.max(maxNum, Number(m[1]));
    }
    return `EMP-${String(maxNum + 1).padStart(3, '0')}`;
  }, [employees]);

  const flashVisibilitySaved = (msg = 'Updated live') => {
    setVisibilitySavedMsg(msg);
    window.setTimeout(() => setVisibilitySavedMsg(''), 2400);
  };

  const toggleStructureKey = (key: keyof WorkspaceStructureConfig) => {
    onUpdateWorkspaceConfig({
      ...workspaceConfig,
      structure: {
        ...workspaceConfig.structure,
        [key]: !workspaceConfig.structure[key],
      },
    });
    flashVisibilitySaved('Updated live across workspace');
  };

  const setPortalItemsVisibility = (items: VisibilityItemDef[], visible: boolean) => {
    const nextStructure = { ...workspaceConfig.structure };
    for (const item of items) {
      nextStructure[item.key] = visible;
    }
    onUpdateWorkspaceConfig({
      ...workspaceConfig,
      structure: nextStructure,
    });
    flashVisibilitySaved(visible ? 'All items shown' : 'All items hidden');
  };

  const updateStyleField = <K extends keyof WorkspaceConfig['style']>(
    key: K,
    value: WorkspaceConfig['style'][K]
  ) => {
    onUpdateWorkspaceConfig({
      ...workspaceConfig,
      style: {
        ...workspaceConfig.style,
        [key]: value,
      },
    });
    setStyleSavedMsg('Style applied live');
    window.setTimeout(() => setStyleSavedMsg(''), 2200);
  };

  const handleOpenCreateUser = () => {
    setNewUserId(suggestedNextEmpId);
    setNewUserName('');
    setNewUserBranch('Mohakhali Branch');
    setNewUserDept(departments[0] || 'IT');
    setNewUserCustomDept('');
    setNewUserTitle('');
    setNewUserLeadName('Team Leader');
    setNewUserIsLead(false);
    setNewUserEarnQuota(DEFAULT_QUOTAS.earn);
    setNewUserLoginEmail('');
    setNewUserLoginPassword(DEFAULT_EMPLOYEE_PASSWORD);
    setShowCreateUser(true);
  };

  const handleCreateUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedDept =
      newUserDept === '__custom__' ? newUserCustomDept.trim() : newUserDept.trim();
    if (!newUserId.trim() || !newUserName.trim() || !resolvedDept) return;
    const cleanId = newUserId.trim().toUpperCase();
    onAddEmployee({
      id: cleanId,
      name: newUserName.trim(),
      branch: newUserBranch,
      department: resolvedDept,
      title: newUserTitle.trim() || resolvedDept,
      isTeamLead: newUserIsLead,
      teamLeadName: newUserLeadName.trim() || 'Team Leader',
      loginEmail: newUserLoginEmail.trim() || `${cleanId.toLowerCase()}@malishaedu.com`,
      loginPassword: newUserLoginPassword.trim() || DEFAULT_EMPLOYEE_PASSWORD,
      quotas: {
        earn: Math.max(0, newUserEarnQuota),
        sick: 0,
        half: 0,
        others: 0,
      },
    });
    setShowCreateUser(false);
  };

  const handleSaveOfficeHours = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateOfficeSettings(hoursDraft);
    setHoursSavedMsg('Office hours & attendance threshold updated.');
    window.setTimeout(() => setHoursSavedMsg(''), 3500);
  };

  const handleResetOfficeHours = () => {
    setHoursDraft(DEFAULT_OFFICE_HOURS_SETTINGS);
    onUpdateOfficeSettings(DEFAULT_OFFICE_HOURS_SETTINGS);
    setHoursSavedMsg('Restored default schedule (8:15 AM – 4:15 PM).');
    window.setTimeout(() => setHoursSavedMsg(''), 3500);
  };

  const handleCreateHolidaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHolidayDate || !newHolidayName.trim()) return;
    onAddHoliday({
      date: newHolidayDate,
      name: newHolidayName.trim(),
      category: newHolidayCategory,
      note: newHolidayNote.trim() || undefined,
      approved: newHolidayApproved,
    });
    setNewHolidayDate('');
    setNewHolidayName('');
    setNewHolidayNote('');
    setNewHolidayApproved(true);
  };

  const handleQuickCreateNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoticeTitle.trim()) return;
    onSaveNotice({
      id: `notice-${Date.now()}`,
      title: newNoticeTitle.trim(),
      summary: newNoticeSummary.trim() || newNoticeTitle.trim(),
      body: newNoticeSummary.trim() || newNoticeTitle.trim(),
      date: getLiveTodayIso(),
      category: newNoticeCategory,
      branch: newNoticeBranch,
      important: false,
      published: true,
    });
    setNewNoticeTitle('');
    setNewNoticeSummary('');
  };

  const mainModules: Array<{
    id: ControlModule;
    title: string;
    subtitle: string;
    badge: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    {
      id: 'visibility',
      title: 'Interface Visibility (Show / Hide)',
      subtitle: 'Hide or show boxes & tabs across Employee, Team Lead, and HR interfaces.',
      badge: `${visibilityStats.enabledCount}/${visibilityStats.totalCount} active`,
      icon: Layout,
    },
    {
      id: 'approvals',
      title: 'Leave Approvals & Notices',
      subtitle: 'Approve, reject/deny, reset or delete leave requests & live ticker notices.',
      badge: `${pendingActionCount} pending · ${publishedNoticesCount} live`,
      icon: ClipboardCheck,
    },
    {
      id: 'style',
      title: 'Theme Style & Branding',
      subtitle: 'Adjust brand title, colors, corner rounding & Employee sidebar side.',
      badge: workspaceConfig.style.brandName,
      icon: Palette,
    },
    {
      id: 'office',
      title: 'Office Hours & Leave Quota',
      subtitle: 'Set daily shift schedule, check-in cutoff, off day & global earn quota.',
      badge: officeLabels.rangeLabel,
      icon: Clock,
    },
    {
      id: 'holidays_rules',
      title: 'Holidays & Policy Rules',
      subtitle: 'Add, approve/deny or delete public holidays and company policy rules.',
      badge: `${approvedHolidaysCount} holidays`,
      icon: CalendarCheck,
    },
    {
      id: 'users',
      title: 'Users, Roles & Security',
      subtitle: 'Manage staff accounts, Team Lead access, Admin Email & portal passwords.',
      badge: `${employees.length} users`,
      icon: Users,
    },
  ];

  const activeModuleMeta = mainModules.find((m) => m.id === selectedModule) || null;
  const primaryColor = workspaceConfig.style.primaryColor || '#061A3A';
  const accentColor = workspaceConfig.style.accentColor || '#C49635';

  const currentVisibilityItems =
    visibilityTab === 'employee'
      ? EMPLOYEE_VISIBILITY_ITEMS
      : visibilityTab === 'team_lead'
      ? TEAM_LEAD_VISIBILITY_ITEMS
      : HR_VISIBILITY_ITEMS;

  return (
    <div className="space-y-6">
      {/* Classic Admin Header Banner */}
      <section
        style={{ backgroundColor: primaryColor }}
        className="rounded-2xl px-7 sm:px-9 py-7 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div>
          <div
            style={{ color: accentColor }}
            className="flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-[0.1em] uppercase mb-2"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>ADMIN CONTROL PANEL</span>
            <span aria-hidden="true">·</span>
            <span>{adminEmail}</span>
          </div>
          <h1 className="font-display font-bold text-[28px] sm:text-[32px] leading-tight text-white">
            {activeModuleMeta ? activeModuleMeta.title : 'Master Workspace Control'}
          </h1>
          <p className="text-[14px] text-[#CBD5E1] mt-1.5">
            {activeModuleMeta
              ? activeModuleMeta.subtitle
              : 'Select any category below to configure style, hide/show modules, or manage approvals & users.'}
          </p>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.96 }}
          onClick={onSignOut}
          style={{ backgroundColor: accentColor }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-[13px] font-semibold transition-opacity hover:opacity-90 cursor-pointer self-start lg:self-auto shrink-0"
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Sign Out &amp; Lock</span>
        </motion.button>
      </section>

      <AnimatePresence mode="wait">
        {/* ================================================================
         * LEVEL 1: CLEAN MAIN TITLE MENU (NO CLUTTER)
         * ============================================================== */}
        {selectedModule === null ? (
          <motion.section
            key="cp-main-menu"
            aria-label="Control Panel Categories"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {mainModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <motion.button
                  key={mod.id}
                  type="button"
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => setSelectedModule(mod.id)}
                  className="group text-left bg-white border border-[#EAE5DA] hover:border-[#C49635] rounded-2xl p-6 transition-all cursor-pointer flex flex-col justify-between gap-5 shadow-[0_6px_18px_-10px_rgba(15,23,42,0.12)] hover:shadow-[0_12px_24px_-10px_rgba(15,23,42,0.16)]"
                >
                  <div className="flex items-center justify-between gap-3 w-full">
                    <div className="w-11 h-11 rounded-xl bg-[#FAF8F2] border border-[#EAE5DA] group-hover:bg-[#061A3A] group-hover:border-[#061A3A] group-hover:text-[#E5B95B] text-[#061A3A] flex items-center justify-center transition-colors shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#FAF8F2] border border-[#EAE5DA] text-[11.5px] font-semibold text-[#475569] tabular-nums">
                      {mod.badge}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display font-bold text-[19px] text-[#071A3C] group-hover:text-[#061A3A] leading-snug">
                        {mod.title}
                      </h2>
                      <ChevronRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#C49635] group-hover:translate-x-1 transition-all shrink-0" />
                    </div>
                    <p className="text-[13px] text-[#64748B] mt-1.5 leading-relaxed">
                      {mod.subtitle}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </motion.section>
        ) : (
          /* ================================================================
           * LEVEL 2: FOCUSED MODULE VIEW WITH CLEAN BACK NAVIGATION
           * ============================================================== */
          <motion.div
            key={`cp-module-${selectedModule}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-5"
          >
            {/* Clean Breadcrumb Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#EAE5DA] rounded-xl px-4 py-3">
              <button
                type="button"
                onClick={() => setSelectedModule(null)}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#FAF8F2] hover:bg-[#F2EFE7] border border-[#E2DDD1] text-[13px] font-semibold text-[#071A3C] cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-4 h-4 text-[#C49635]" />
                <span>All Control Categories</span>
              </button>

              <div className="flex flex-wrap items-center gap-1.5">
                {mainModules.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedModule(m.id)}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer transition-colors ${
                      selectedModule === m.id
                        ? 'bg-[#081C3E] text-white'
                        : 'text-[#64748B] hover:text-[#081C3E] hover:bg-[#FAF8F2]'
                    }`}
                  >
                    {m.title.split('(')[0].trim()}
                  </button>
                ))}
              </div>
            </div>

            {/* ----------------------------------------------------------------
             * MODULE 1: INTERFACE VISIBILITY (SHOW / HIDE ACROSS PORTALS)
             * -------------------------------------------------------------- */}
            {selectedModule === 'visibility' && (
              <section className="bg-white border border-[#EAE5DA] rounded-2xl p-6 sm:p-7 space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#EFECE4]">
                  {/* Portal Sub-Tabs */}
                  <div className="inline-flex flex-wrap items-center gap-1 bg-[#FAF8F2] border border-[#E8E3D8] rounded-xl p-1 self-start">
                    {(
                      [
                        {
                          id: 'employee',
                          label: 'Employee Interface',
                          items: EMPLOYEE_VISIBILITY_ITEMS,
                        },
                        {
                          id: 'team_lead',
                          label: 'Team Lead Interface',
                          items: TEAM_LEAD_VISIBILITY_ITEMS,
                        },
                        {
                          id: 'hr',
                          label: 'HR Interface',
                          items: HR_VISIBILITY_ITEMS,
                        },
                      ] as const
                    ).map((tab) => {
                      const activeCount = tab.items.filter(
                        (it) => workspaceConfig.structure[it.key]
                      ).length;
                      const isActive = visibilityTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setVisibilityTab(tab.id)}
                          className={`px-4 py-2 rounded-lg text-[13px] font-semibold cursor-pointer transition-colors flex items-center gap-2 ${
                            isActive
                              ? 'bg-[#081C3E] text-white shadow-xs'
                              : 'text-[#475569] hover:text-[#081C3E]'
                          }`}
                        >
                          <span>{tab.label}</span>
                          <span
                            className={`text-[11px] px-1.5 py-0.5 rounded-md tabular-nums ${
                              isActive
                                ? 'bg-white/15 text-[#FDE68A]'
                                : 'bg-white border border-[#E2DDD1] text-[#64748B]'
                            }`}
                          >
                            {activeCount}/{tab.items.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick Bulk Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {visibilitySavedMsg && (
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0E7C5B] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg px-3 py-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {visibilitySavedMsg}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setPortalItemsVisibility(currentVisibilityItems, true)}
                      className="px-3 py-1.5 rounded-lg bg-[#ECFDF5] hover:bg-[#D1FAE5] border border-[#A7F3D0] text-[#0E7C5B] text-[12px] font-semibold cursor-pointer"
                    >
                      Show All in Tab
                    </button>
                    <button
                      type="button"
                      onClick={() => setPortalItemsVisibility(currentVisibilityItems, false)}
                      className="px-3 py-1.5 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-[12px] font-semibold cursor-pointer"
                    >
                      Hide All in Tab
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateWorkspaceConfig({
                          ...workspaceConfig,
                          structure: { ...DEFAULT_WORKSPACE_CONFIG.structure },
                        });
                        flashVisibilitySaved('Restored all default modules');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-[#475569] hover:text-[#0F1E36] text-[12px] font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Default</span>
                    </button>
                  </div>
                </div>

                {/* Clean 2-Column Show/Hide List */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {currentVisibilityItems.map((item) => {
                    const isVisible = workspaceConfig.structure[item.key];
                    return (
                      <div
                        key={item.key}
                        className={`rounded-xl border px-4 py-3.5 flex items-center justify-between gap-4 transition-colors ${
                          isVisible
                            ? 'bg-[#FAF8F2]/80 border-[#DDD6C7]'
                            : 'bg-white border-[#E2E8F0] opacity-80'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            {isVisible ? (
                              <Eye className="w-4 h-4 text-[#0E7C5B] shrink-0" />
                            ) : (
                              <EyeOff className="w-4 h-4 text-[#94A3B8] shrink-0" />
                            )}
                            <span className="text-[14px] font-bold text-[#071A3C] truncate">
                              {item.label}
                            </span>
                          </div>
                          <p className="text-[12px] text-[#64748B] mt-0.5 pl-6 leading-snug">
                            {item.description}
                          </p>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={isVisible}
                          onClick={() => toggleStructureKey(item.key)}
                          className={`px-3.5 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer transition-colors shrink-0 border ${
                            isVisible
                              ? 'bg-[#0E7C5B] border-[#0E7C5B] text-white hover:bg-[#0B664B]'
                              : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#64748B] hover:text-[#0F1E36]'
                          }`}
                        >
                          {isVisible ? 'Visible' : 'Hidden'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* ----------------------------------------------------------------
             * MODULE 2: LEAVE APPROVALS & NOTICES
             * -------------------------------------------------------------- */}
            {selectedModule === 'approvals' && (
              <div className="space-y-4">
                <div className="inline-flex items-center gap-1 bg-white border border-[#EAE5DA] rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setApprovalsSubTab('leaves')}
                    className={`px-4 py-2 rounded-lg text-[13px] font-semibold cursor-pointer transition-colors ${
                      approvalsSubTab === 'leaves'
                        ? 'bg-[#081C3E] text-white'
                        : 'text-[#475569] hover:text-[#081C3E]'
                    }`}
                  >
                    Leave Applications ({requests.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setApprovalsSubTab('notices')}
                    className={`px-4 py-2 rounded-lg text-[13px] font-semibold cursor-pointer transition-colors ${
                      approvalsSubTab === 'notices'
                        ? 'bg-[#081C3E] text-white'
                        : 'text-[#475569] hover:text-[#081C3E]'
                    }`}
                  >
                    Dashboard Notices ({notices.length})
                  </button>
                </div>

                {approvalsSubTab === 'leaves' ? (
                  <section className="bg-white border border-[#EAE5DA] rounded-2xl p-6 sm:p-7 space-y-5">
                    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-4 border-b border-[#EFECE4]">
                      <div>
                        <h2 className="font-display font-bold text-[20px] text-[#071A3C]">
                          Leave Applications
                        </h2>
                        <p className="text-[12.5px] text-[#64748B] mt-0.5">
                          Approve, forward to HR, reject/deny, reset to pending, or delete.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={approvalSearch}
                            onChange={(e) => setApprovalSearch(e.target.value)}
                            placeholder="Search name, ID..."
                            className="pl-7 pr-2.5 py-1.5 rounded-xl bg-[#FAF8F2] border border-[#E8E3D8] text-[12px] text-[#0F1E36] w-40 focus:outline-none focus:border-[#C49E48]"
                          />
                        </div>

                        <div className="inline-flex items-center gap-0.5 bg-[#FAF8F2] border border-[#E8E3D8] rounded-xl p-1">
                          {(
                            [
                              { id: 'pending_all', label: 'Pending' },
                              { id: 'pending_lead', label: 'Team Lead' },
                              { id: 'with_hr', label: 'With HR' },
                              { id: 'approved', label: 'Approved' },
                              { id: 'declined', label: 'Denied' },
                              { id: 'all', label: 'All' },
                            ] as const
                          ).map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setStatusFilter(f.id)}
                              className={`px-2.5 py-1 rounded-lg text-[11.5px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                                statusFilter === f.id
                                  ? 'bg-[#081C3E] text-white'
                                  : 'text-[#64748B] hover:text-[#081C3E]'
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>

                        <select
                          value={branchFilter}
                          onChange={(e) => setBranchFilter(e.target.value as 'all' | EmployeeBranch)}
                          className="px-2.5 py-1.5 rounded-xl bg-[#FAF8F2] border border-[#E8E3D8] text-[12px] font-medium text-[#0F1E36]"
                        >
                          <option value="all">All Branches</option>
                          <option value="Mohakhali Branch">Mohakhali Branch</option>
                          <option value="Banani Branch">Banani Branch</option>
                        </select>

                        <select
                          value={deptFilter}
                          onChange={(e) => setDeptFilter(e.target.value)}
                          className="px-2.5 py-1.5 rounded-xl bg-[#FAF8F2] border border-[#E8E3D8] text-[12px] font-medium text-[#0F1E36] max-w-[155px]"
                        >
                          <option value="all">All Departments</option>
                          {departments.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {filteredRequests.length === 0 ? (
                      <div className="rounded-xl bg-[#FAF8F2] border border-[#EAE5D9] p-8 text-center">
                        <CheckCircle2 className="w-6 h-6 text-[#0E7C5B] mx-auto mb-2" />
                        <div className="text-[14px] font-semibold text-[#0F1E36]">
                          No requests in this filter
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3.5">
                        {filteredRequests.map((req) => {
                          const emp = employeeMap.get(req.employeeId);
                          if (!emp) return null;
                          const meta = LEAVE_TYPE_META[req.leaveType];
                          const bal = calculateEmployeeBalances(emp, requests)[req.leaveType];
                          const noteVal = reviewNotes[req.id] || '';

                          const badge =
                            req.status === 'approved'
                              ? { label: 'Approved', cls: 'bg-[#E5F5EE] text-[#0E7C5B]' }
                              : req.status === 'with_hr'
                              ? { label: 'With HR', cls: 'bg-[#F6EFE0] text-[#9A6B16]' }
                              : req.status === 'pending_lead'
                              ? { label: 'Pending Lead', cls: 'bg-[#EBF0FA] text-[#1D4ED8]' }
                              : { label: 'Denied / Rejected', cls: 'bg-[#FEE2E2] text-[#B91C1C]' };

                          return (
                            <div
                              key={req.id}
                              className="bg-[#FAF8F2] border border-[#E7E2D6] rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                            >
                              <div className="space-y-1.5 min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[14.5px] font-bold text-[#0F1E36]">
                                    {emp.name}
                                  </span>
                                  <span className="text-[12px] text-[#64748B] tabular-nums">
                                    · {emp.id} · {emp.department} · {emp.branch || 'Mohakhali Branch'}
                                  </span>
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${badge.cls}`}
                                  >
                                    {badge.label}
                                  </span>
                                </div>
                                <div className="text-[12.5px] text-[#475569] tabular-nums">
                                  <strong className="text-[#0F1E36]">
                                    {meta.label} ({req.daysCount}d)
                                  </strong>{' '}
                                  · {formatRequestDateRange(req.dates)}
                                  {bal.hasLimit ? ` · ${bal.left}/${bal.total} left` : ''}
                                </div>
                                <p className="text-[12.5px] text-[#334155]">
                                  Reason: &ldquo;{req.reason}&rdquo;
                                  {req.coveringOfficerName ? ` · Cover: ${req.coveringOfficerName}` : ''}
                                </p>
                              </div>

                              <div className="flex flex-col gap-2 shrink-0 lg:w-96">
                                <input
                                  type="text"
                                  value={noteVal}
                                  onChange={(e) =>
                                    setReviewNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                                  }
                                  placeholder="Optional admin decision note..."
                                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E2DDD1] text-[12.5px] text-[#0F1E36]"
                                />
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {req.status === 'pending_lead' && (
                                    <button
                                      type="button"
                                      onClick={() => onLeadDecision(req.id, 'approve', noteVal)}
                                      className="px-2.5 py-1.5 rounded-lg bg-[#081C3E] text-white text-[11.5px] font-semibold cursor-pointer whitespace-nowrap"
                                    >
                                      Forward HR
                                    </button>
                                  )}
                                  {req.status !== 'approved' && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        req.status === 'with_hr'
                                          ? onHrDecision(req.id, 'approve', noteVal)
                                          : onDirectControlDecision(req.id, 'approved', noteVal)
                                      }
                                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0E7C5B] hover:bg-[#0B664B] text-white text-[11.5px] font-semibold cursor-pointer whitespace-nowrap"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>Approve</span>
                                    </button>
                                  )}
                                  {req.status !== 'declined' && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        req.status === 'with_hr'
                                          ? onHrDecision(req.id, 'decline', noteVal)
                                          : onDirectControlDecision(req.id, 'declined', noteVal)
                                      }
                                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#FECACA] hover:bg-[#FEF2F2] text-[#B91C1C] text-[11.5px] font-semibold cursor-pointer whitespace-nowrap"
                                    >
                                      <XCircle className="w-3.5 h-3.5" />
                                      <span>Reject / Deny</span>
                                    </button>
                                  )}
                                  {(req.status === 'approved' || req.status === 'declined') && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onDirectControlDecision(req.id, 'pending_lead', noteVal)
                                      }
                                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-[#475569] hover:text-[#0F1E36] text-[11.5px] font-semibold cursor-pointer whitespace-nowrap"
                                    >
                                      Set Pending
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => onDeleteRequest(req.id)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E5E0D5] hover:bg-[#FEF2F2] text-[#64748B] hover:text-[#B91C1C] text-[11.5px] font-semibold cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                ) : (
                  <section className="bg-white border border-[#EAE5DA] rounded-2xl p-6 sm:p-7 space-y-5">
                    <div className="pb-4 border-b border-[#EFECE4]">
                      <h2 className="font-display font-bold text-[20px] text-[#071A3C]">
                        Notices &amp; Live Ticker Control
                      </h2>
                      <p className="text-[12.5px] text-[#64748B] mt-0.5">
                        Create announcements, approve onto Dashboard ticker, hide/deny, or delete.
                      </p>
                    </div>

                    <form
                      onSubmit={handleQuickCreateNotice}
                      className="bg-[#FAF8F2] border border-[#EAE5DA] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
                    >
                      <div className="lg:col-span-2">
                        <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                          Notice Headline *
                        </label>
                        <input
                          type="text"
                          required
                          value={newNoticeTitle}
                          onChange={(e) => setNewNoticeTitle(e.target.value)}
                          placeholder="Enter notice title..."
                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E2DDD1] text-[12.5px]"
                        />
                      </div>
                      <div className="lg:col-span-2">
                        <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                          Summary / Message
                        </label>
                        <input
                          type="text"
                          value={newNoticeSummary}
                          onChange={(e) => setNewNoticeSummary(e.target.value)}
                          placeholder="Shown on Dashboard ticker..."
                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E2DDD1] text-[12.5px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                          Branch &amp; Type
                        </label>
                        <div className="flex gap-1.5">
                          <select
                            value={newNoticeCategory}
                            onChange={(e) => setNewNoticeCategory(e.target.value as NoticeCategory)}
                            className="w-1/2 px-2 py-1.5 rounded-lg bg-white border border-[#E2DDD1] text-[11.5px]"
                          >
                            <option value="General">General</option>
                            <option value="Attendance">Attendance</option>
                            <option value="Leave Policy">Leave Policy</option>
                            <option value="Holiday">Holiday</option>
                          </select>
                          <select
                            value={newNoticeBranch}
                            onChange={(e) =>
                              setNewNoticeBranch(e.target.value as 'All Branches' | EmployeeBranch)
                            }
                            className="w-1/2 px-2 py-1.5 rounded-lg bg-white border border-[#E2DDD1] text-[11.5px]"
                          >
                            <option value="All Branches">All</option>
                            <option value="Mohakhali Branch">Mohakhali</option>
                            <option value="Banani Branch">Banani</option>
                          </select>
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#081C3E] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Add &amp; Publish</span>
                      </button>
                    </form>

                    <div className="space-y-2.5">
                      {notices.map((notice) => {
                        const isPublished = Boolean(notice.published);
                        return (
                          <div
                            key={notice.id}
                            className="rounded-xl border border-[#EAE5DA] bg-[#FAF8F2]/60 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-[11.5px] text-[#64748B] tabular-nums">
                                <Bell className="w-3.5 h-3.5 text-[#C49635]" />
                                <span>{formatShortDate(notice.date)}</span>
                                <span>·</span>
                                <span className="font-semibold text-[#0F1E36]">{notice.category}</span>
                                <span>·</span>
                                <span>{notice.branch}</span>
                              </div>
                              <div className="font-semibold text-[14px] text-[#071A3C] mt-0.5">
                                {notice.title}
                              </div>
                              <div className="text-[12px] text-[#475569] truncate">
                                {notice.summary}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => onTogglePublishNotice(notice.id)}
                                className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer border whitespace-nowrap ${
                                  isPublished
                                    ? 'bg-[#E5F5EE] border-[#A7F3D0] text-[#0E7C5B]'
                                    : 'bg-white border-[#FCD34D] text-[#9A6B16]'
                                }`}
                              >
                                {isPublished ? 'Live (Click to Hide)' : 'Hidden (Click to Publish)'}
                              </button>

                              {confirmDeleteNoticeId === notice.id ? (
                                <div className="inline-flex items-center gap-1 bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-2 py-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDeleteNotice(notice.id);
                                      setConfirmDeleteNoticeId(null);
                                    }}
                                    className="px-2 py-0.5 rounded bg-[#B91C1C] text-white text-[11px] font-semibold cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteNoticeId(null)}
                                    className="px-1 text-[11px] text-[#475569] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteNoticeId(notice.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#FECACA] bg-white hover:bg-[#FEF2F2] text-[#B91C1C] text-[12px] font-semibold cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Delete</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>
            )}

            {/* ----------------------------------------------------------------
             * MODULE 3: THEME STYLE & BRANDING
             * -------------------------------------------------------------- */}
            {selectedModule === 'style' && (
              <section className="bg-white border border-[#EAE5DA] rounded-2xl p-6 sm:p-7 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFECE4]">
                  <div>
                    <h2 className="font-display font-bold text-[20px] text-[#071A3C] flex items-center gap-2">
                      <Sliders className="w-5 h-5 text-[#C49635]" />
                      <span>Theme Style &amp; Branding Controls</span>
                    </h2>
                    <p className="text-[12.5px] text-[#64748B] mt-0.5">
                      Changes apply instantly across Employee, Team Lead, HR &amp; Control Panel.
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    {styleSavedMsg && (
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0E7C5B] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg px-3 py-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {styleSavedMsg}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateWorkspaceConfig({
                          ...workspaceConfig,
                          style: { ...DEFAULT_WORKSPACE_CONFIG.style },
                        });
                        setStyleSavedMsg('Default style restored');
                        window.setTimeout(() => setStyleSavedMsg(''), 2500);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#CBD5E1] text-[12.5px] font-semibold text-[#475569] hover:text-[#0F1E36] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Default Style</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <label className="block text-[12px] font-semibold text-[#334155] mb-1.5">
                      Brand / Logo Name
                    </label>
                    <input
                      type="text"
                      value={workspaceConfig.style.brandName}
                      onChange={(e) => updateStyleField('brandName', e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-[#FAF8F2] border border-[#E2DDD1] text-[13.5px] font-semibold text-[#0F1E36]"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#334155] mb-1.5">
                      Card Corner Style
                    </label>
                    <select
                      value={workspaceConfig.style.cardCorner}
                      onChange={(e) =>
                        updateStyleField(
                          'cardCorner',
                          e.target.value as WorkspaceConfig['style']['cardCorner']
                        )
                      }
                      className="w-full px-3.5 py-2 rounded-xl bg-[#FAF8F2] border border-[#E2DDD1] text-[13px] font-semibold text-[#0F1E36]"
                    >
                      <option value="sharp">Compact Sharp</option>
                      <option value="standard">Standard Corporate</option>
                      <option value="soft">Soft Rounded</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#334155] mb-1.5">
                      Employee Sidebar Position
                    </label>
                    <select
                      value={workspaceConfig.style.sidebarPosition}
                      onChange={(e) =>
                        updateStyleField('sidebarPosition', e.target.value as 'left' | 'right')
                      }
                      className="w-full px-3.5 py-2 rounded-xl bg-[#FAF8F2] border border-[#E2DDD1] text-[13px] font-semibold text-[#0F1E36]"
                    >
                      <option value="left">Left Sidebar (Default)</option>
                      <option value="right">Right Sidebar</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 pt-2">
                  <div className="bg-[#FAF8F2] border border-[#EAE5DA] rounded-xl p-4 space-y-2.5">
                    <div className="text-[12px] font-semibold text-[#071A3C]">
                      Primary Header &amp; Banner Color
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {PRIMARY_PRESETS.map((p) => (
                        <button
                          key={p.value}
                          type="button"
                          onClick={() => updateStyleField('primaryColor', p.value)}
                          title={p.label}
                          style={{ backgroundColor: p.value }}
                          className={`w-8 h-8 rounded-lg cursor-pointer border-2 ${
                            workspaceConfig.style.primaryColor === p.value
                              ? 'border-[#C49635] ring-2 ring-[#C49635]/40'
                              : 'border-white'
                          }`}
                        />
                      ))}
                      <input
                        type="color"
                        value={workspaceConfig.style.primaryColor}
                        onChange={(e) => updateStyleField('primaryColor', e.target.value)}
                        aria-label="Custom primary color"
                        className="w-8 h-8 rounded cursor-pointer border border-[#CBD5E1]"
                      />
                    </div>
                  </div>

                  <div className="bg-[#FAF8F2] border border-[#EAE5DA] rounded-xl p-4 space-y-2.5">
                    <div className="text-[12px] font-semibold text-[#071A3C]">
                      Brand Accent Color
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {ACCENT_PRESETS.map((p) => (
                        <button
                          key={p.value}
                          type="button"
                          onClick={() => updateStyleField('accentColor', p.value)}
                          title={p.label}
                          style={{ backgroundColor: p.value }}
                          className={`w-8 h-8 rounded-lg cursor-pointer border-2 ${
                            workspaceConfig.style.accentColor === p.value
                              ? 'border-[#061A3A] ring-2 ring-[#061A3A]/30'
                              : 'border-white'
                          }`}
                        />
                      ))}
                      <input
                        type="color"
                        value={workspaceConfig.style.accentColor}
                        onChange={(e) => updateStyleField('accentColor', e.target.value)}
                        aria-label="Custom accent color"
                        className="w-8 h-8 rounded cursor-pointer border border-[#CBD5E1]"
                      />
                    </div>
                  </div>

                  <div className="bg-[#FAF8F2] border border-[#EAE5DA] rounded-xl p-4 space-y-2.5">
                    <div className="text-[12px] font-semibold text-[#071A3C]">
                      Workspace Canvas Background
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {CANVAS_PRESETS.map((p) => (
                        <button
                          key={p.value}
                          type="button"
                          onClick={() => updateStyleField('canvasBg', p.value)}
                          title={p.label}
                          style={{ backgroundColor: p.value }}
                          className={`w-8 h-8 rounded-lg cursor-pointer border-2 ${
                            workspaceConfig.style.canvasBg === p.value
                              ? 'border-[#061A3A] ring-2 ring-[#061A3A]/25'
                              : 'border-[#CBD5E1]'
                          }`}
                        />
                      ))}
                      <input
                        type="color"
                        value={workspaceConfig.style.canvasBg}
                        onChange={(e) => updateStyleField('canvasBg', e.target.value)}
                        aria-label="Custom canvas color"
                        className="w-8 h-8 rounded cursor-pointer border border-[#CBD5E1]"
                      />
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* ----------------------------------------------------------------
             * MODULE 4: OFFICE HOURS & LEAVE QUOTA
             * -------------------------------------------------------------- */}
            {selectedModule === 'office' && (
              <section className="bg-white border border-[#EAE5DA] rounded-2xl p-6 sm:p-7 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFECE4]">
                  <div>
                    <h2 className="font-display font-bold text-[20px] text-[#071A3C]">
                      Office Hours &amp; Punctuality Cutoff
                    </h2>
                    <p className="text-[12.5px] text-[#64748B] mt-0.5">
                      Configure shift hours &amp; check-in cutoff applied across Dashboard and Attendance.
                    </p>
                  </div>
                  {hoursSavedMsg && (
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0E7C5B] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg px-3 py-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      {hoursSavedMsg}
                    </span>
                  )}
                </div>

                <form onSubmit={handleSaveOfficeHours} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    <div>
                      <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                        Office Start Time
                      </label>
                      <input
                        type="time"
                        value={hoursDraft.startTime}
                        onChange={(e) =>
                          setHoursDraft((prev) => ({ ...prev, startTime: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[#FAF8F2] border border-[#E2DDD1] text-[13px] font-semibold text-[#0F1E36] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                        Office End Time
                      </label>
                      <input
                        type="time"
                        value={hoursDraft.endTime}
                        onChange={(e) =>
                          setHoursDraft((prev) => ({ ...prev, endTime: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[#FAF8F2] border border-[#E2DDD1] text-[13px] font-semibold text-[#0F1E36] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                        Grace Window Start
                      </label>
                      <input
                        type="time"
                        value={hoursDraft.graceWindowStart}
                        onChange={(e) =>
                          setHoursDraft((prev) => ({ ...prev, graceWindowStart: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[#FAF8F2] border border-[#E2DDD1] text-[13px] font-semibold text-[#0F1E36] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                        On-Time Cutoff (Max)
                      </label>
                      <input
                        type="time"
                        value={hoursDraft.graceCutoffTime}
                        onChange={(e) =>
                          setHoursDraft((prev) => ({ ...prev, graceCutoffTime: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[#FAF8F2] border border-[#E2DDD1] text-[13px] font-semibold text-[#0F1E36] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                        Weekly Off Day
                      </label>
                      <select
                        value={hoursDraft.weeklyOffDay}
                        onChange={(e) =>
                          setHoursDraft((prev) => ({
                            ...prev,
                            weeklyOffDay: e.target.value as OfficeHoursSettings['weeklyOffDay'],
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[#FAF8F2] border border-[#E2DDD1] text-[13px] font-semibold text-[#0F1E36]"
                      >
                        <option value="Sunday">Sunday</option>
                        <option value="Friday">Friday</option>
                        <option value="Saturday">Saturday</option>
                      </select>
                    </div>
                  </div>

                  <div className="bg-[#FAF8F2] border border-[#EAE5DA] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-[12.5px] text-[#475569] tabular-nums">
                      <span className="font-semibold text-[#071A3C]">Active Preview:</span>{' '}
                      {formatTime12h(hoursDraft.startTime)} – {formatTime12h(hoursDraft.endTime)} · On
                      Time ≤ {formatTime12h(hoursDraft.graceCutoffTime)} · {hoursDraft.weeklyOffDay} Off
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleResetOfficeHours}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#CBD5E1] text-[12.5px] font-semibold text-[#475569] cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset Default</span>
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#081C3E] text-white text-[12.5px] font-semibold cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Set Office Hours</span>
                      </button>
                    </div>
                  </div>
                </form>

                <div className="pt-4 border-t border-[#EFECE4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-[14px] font-bold text-[#071A3C]">
                      Set Global Annual Earn Leave Quota
                    </div>
                    <p className="text-[12px] text-[#64748B]">
                      Apply a uniform Earn Leave day quota to all {employees.length} employees.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <input
                      type="number"
                      min={0}
                      max={365}
                      value={bulkEarnQuota}
                      onChange={(e) => setBulkEarnQuota(Math.max(0, Number(e.target.value) || 0))}
                      className="w-24 px-3 py-1.5 rounded-lg bg-[#FAF8F2] border border-[#E2DDD1] text-[13px] font-semibold tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onApplyQuotasToAll({
                          earn: bulkEarnQuota,
                          sick: 0,
                          half: 0,
                          others: 0,
                        });
                        setQuotaSyncedMsg(`Applied ${bulkEarnQuota}d quota to all employees.`);
                        window.setTimeout(() => setQuotaSyncedMsg(''), 3000);
                      }}
                      className="px-4 py-2 rounded-lg bg-[#C49635] hover:bg-[#B38628] text-white text-[12.5px] font-semibold cursor-pointer"
                    >
                      Set for All Staff
                    </button>
                    {quotaSyncedMsg && (
                      <span className="text-[12px] font-semibold text-[#0E7C5B]">
                        {quotaSyncedMsg}
                      </span>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* ----------------------------------------------------------------
             * MODULE 5: HOLIDAYS & POLICY RULES
             * -------------------------------------------------------------- */}
            {selectedModule === 'holidays_rules' && (
              <div className="space-y-4">
                <div className="inline-flex items-center gap-1 bg-white border border-[#EAE5DA] rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setHolidayRulesSubTab('holidays')}
                    className={`px-4 py-2 rounded-lg text-[13px] font-semibold cursor-pointer transition-colors ${
                      holidayRulesSubTab === 'holidays'
                        ? 'bg-[#081C3E] text-white'
                        : 'text-[#475569] hover:text-[#081C3E]'
                    }`}
                  >
                    Public Holidays ({holidays.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setHolidayRulesSubTab('rules')}
                    className={`px-4 py-2 rounded-lg text-[13px] font-semibold cursor-pointer transition-colors ${
                      holidayRulesSubTab === 'rules'
                        ? 'bg-[#081C3E] text-white'
                        : 'text-[#475569] hover:text-[#081C3E]'
                    }`}
                  >
                    Company Policy Rules ({leaveRules.length})
                  </button>
                </div>

                {holidayRulesSubTab === 'holidays' ? (
                  <section className="bg-white border border-[#EAE5DA] rounded-2xl p-6 sm:p-7 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFECE4]">
                      <div>
                        <h2 className="font-display font-bold text-[20px] text-[#071A3C]">
                          Holidays (Set, Approve / Deny, Delete)
                        </h2>
                        <p className="text-[12.5px] text-[#64748B] mt-0.5">
                          Only Approved holidays appear on Employee portal calendars.
                        </p>
                      </div>

                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={holidaySearch}
                          onChange={(e) => setHolidaySearch(e.target.value)}
                          placeholder="Search holidays..."
                          className="pl-8 pr-3 py-1.5 rounded-xl bg-[#FAF8F2] border border-[#E8E3D8] text-[12.5px] w-52"
                        />
                      </div>
                    </div>

                    <form
                      onSubmit={handleCreateHolidaySubmit}
                      className="bg-[#FAF8F2] border border-[#EAE5DA] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
                    >
                      <div>
                        <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                          Date *
                        </label>
                        <input
                          type="date"
                          required
                          value={newHolidayDate}
                          onChange={(e) => setNewHolidayDate(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E2DDD1] text-[12.5px] tabular-nums"
                        />
                      </div>
                      <div className="lg:col-span-2">
                        <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                          Holiday Title *
                        </label>
                        <input
                          type="text"
                          required
                          value={newHolidayName}
                          onChange={(e) => setNewHolidayName(e.target.value)}
                          placeholder="e.g. Victory Day"
                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E2DDD1] text-[12.5px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                          Category
                        </label>
                        <select
                          value={newHolidayCategory}
                          onChange={(e) => setNewHolidayCategory(e.target.value as HolidayCategory)}
                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E2DDD1] text-[12.5px]"
                        >
                          <option value="national">National</option>
                          <option value="islamic">Islamic</option>
                          <option value="cultural">Cultural</option>
                          <option value="spiritual">Spiritual</option>
                          <option value="global">Global</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                          Note
                        </label>
                        <input
                          type="text"
                          value={newHolidayNote}
                          onChange={(e) => setNewHolidayNote(e.target.value)}
                          placeholder="Optional note..."
                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E2DDD1] text-[12.5px]"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#0F1E36] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={newHolidayApproved}
                            onChange={(e) => setNewHolidayApproved(e.target.checked)}
                          />
                          <span>Approved</span>
                        </label>
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#081C3E] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" />
                          <span>Set Holiday</span>
                        </button>
                      </div>
                    </form>

                    <div className="overflow-x-auto border border-[#EAE5DA] rounded-xl">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#FAF8F2] border-b border-[#EAE5DA] text-[11.5px] font-semibold text-[#64748B]">
                            <th className="py-2.5 px-4">Date</th>
                            <th className="py-2.5 px-4">Holiday Title</th>
                            <th className="py-2.5 px-4">Status</th>
                            <th className="py-2.5 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1EDE4] text-[13px]">
                          {filteredHolidays.map((h) => {
                            const isApproved = h.approved !== false;
                            return (
                              <tr key={h.date} className="hover:bg-[#FAF8F2]/60">
                                <td className="py-2.5 px-4 font-semibold tabular-nums whitespace-nowrap">
                                  {formatShortDate(h.date)} ({h.date})
                                </td>
                                <td className="py-2.5 px-4">
                                  <div className="font-semibold text-[#071A3C]">{h.name}</div>
                                  {h.note && <div className="text-[11.5px] text-[#64748B]">{h.note}</div>}
                                </td>
                                <td className="py-2.5 px-4">
                                  <button
                                    type="button"
                                    onClick={() => onToggleApproveHoliday(h.date)}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer ${
                                      isApproved
                                        ? 'bg-[#E5F5EE] text-[#0E7C5B]'
                                        : 'bg-[#FEE2E2] text-[#B91C1C]'
                                    }`}
                                  >
                                    <CalendarCheck className="w-3.5 h-3.5" />
                                    <span>
                                      {isApproved
                                        ? 'Approved (Click to Deny)'
                                        : 'Denied (Click to Approve)'}
                                    </span>
                                  </button>
                                </td>
                                <td className="py-2.5 px-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() => onRemoveHoliday(h.date)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#FECACA] bg-white hover:bg-[#FEF2F2] text-[#B91C1C] text-[11.5px] font-semibold cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Delete</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>
                ) : (
                  <section className="bg-white border border-[#EAE5DA] rounded-2xl p-6 sm:p-7 space-y-4">
                    <div className="pb-3 border-b border-[#EFECE4]">
                      <h2 className="font-display font-bold text-[19px] text-[#071A3C]">
                        Company Leave &amp; Attendance Rules ({leaveRules.length})
                      </h2>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!newRuleTitle.trim() || !newRuleDesc.trim()) return;
                        onAddRule({
                          title: newRuleTitle.trim(),
                          category: newRuleCategory.trim() || 'Policy',
                          description: newRuleDesc.trim(),
                        });
                        setNewRuleTitle('');
                        setNewRuleDesc('');
                      }}
                      className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end bg-[#FAF8F2] border border-[#EAE5DA] rounded-xl p-4"
                    >
                      <div>
                        <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                          Rule Title *
                        </label>
                        <input
                          type="text"
                          required
                          value={newRuleTitle}
                          onChange={(e) => setNewRuleTitle(e.target.value)}
                          placeholder="e.g. Carry-forward Limit"
                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E2DDD1] text-[12.5px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                          Category
                        </label>
                        <input
                          type="text"
                          value={newRuleCategory}
                          onChange={(e) => setNewRuleCategory(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E2DDD1] text-[12.5px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">
                          Description *
                        </label>
                        <input
                          type="text"
                          required
                          value={newRuleDesc}
                          onChange={(e) => setNewRuleDesc(e.target.value)}
                          placeholder="Rule details..."
                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E2DDD1] text-[12.5px]"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#081C3E] text-white text-[12px] font-semibold cursor-pointer"
                      >
                        Add Policy Rule
                      </button>
                    </form>

                    <div className="space-y-2">
                      {leaveRules.map((rule) => (
                        <div
                          key={rule.id}
                          className="rounded-xl border border-[#EAE5DA] px-4 py-3 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-[13.5px] font-semibold text-[#071A3C]">
                              {rule.title}{' '}
                              <span className="text-[11px] font-medium text-[#9A6B16]">
                                · {rule.category}
                              </span>
                            </div>
                            <p className="text-[12px] text-[#475569] mt-0.5">{rule.description}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteRule(rule.id)}
                            className="p-1.5 rounded-lg border border-[#FECACA] text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer shrink-0"
                            title="Delete rule"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}

            {/* ----------------------------------------------------------------
             * MODULE 6: USERS, ROLES & SECURITY CREDENTIALS
             * -------------------------------------------------------------- */}
            {selectedModule === 'users' && (
              <div className="space-y-4">
                <div className="inline-flex items-center gap-1 bg-white border border-[#EAE5DA] rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setUsersSubTab('accounts')}
                    className={`px-4 py-2 rounded-lg text-[13px] font-semibold cursor-pointer transition-colors ${
                      usersSubTab === 'accounts'
                        ? 'bg-[#081C3E] text-white'
                        : 'text-[#475569] hover:text-[#081C3E]'
                    }`}
                  >
                    Employee &amp; User Accounts ({employees.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setUsersSubTab('security')}
                    className={`px-4 py-2 rounded-lg text-[13px] font-semibold cursor-pointer transition-colors ${
                      usersSubTab === 'security'
                        ? 'bg-[#081C3E] text-white'
                        : 'text-[#475569] hover:text-[#081C3E]'
                    }`}
                  >
                    Admin Email &amp; Passwords
                  </button>
                </div>

                {usersSubTab === 'accounts' ? (
                  <section className="bg-white border border-[#EAE5DA] rounded-2xl p-6 sm:p-7 space-y-5">
                    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-4 border-b border-[#EFECE4]">
                      <div>
                        <h2 className="font-display font-bold text-[20px] text-[#071A3C]">
                          Employee &amp; User Accounts ({filteredUsers.length})
                        </h2>
                        <p className="text-[12.5px] text-[#64748B] mt-0.5">
                          Create staff, edit branch &amp; role access, or remove accounts.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={userSearch}
                            onChange={(e) => setUserSearch(e.target.value)}
                            placeholder="Search user, ID..."
                            className="pl-7 pr-2.5 py-1.5 rounded-xl bg-[#FAF8F2] border border-[#E8E3D8] text-[12px] w-40"
                          />
                        </div>

                        <select
                          value={userBranchFilter}
                          onChange={(e) =>
                            setUserBranchFilter(e.target.value as 'all' | EmployeeBranch)
                          }
                          className="px-2.5 py-1.5 rounded-xl bg-[#FAF8F2] border border-[#E8E3D8] text-[12px]"
                        >
                          <option value="all">All Branches</option>
                          <option value="Mohakhali Branch">Mohakhali Branch</option>
                          <option value="Banani Branch">Banani Branch</option>
                        </select>

                        <select
                          value={userDeptFilter}
                          onChange={(e) => setUserDeptFilter(e.target.value)}
                          className="px-2.5 py-1.5 rounded-xl bg-[#FAF8F2] border border-[#E8E3D8] text-[12px] max-w-[155px]"
                        >
                          <option value="all">All Departments</option>
                          {departments.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>

                        <select
                          value={userRoleFilter}
                          onChange={(e) =>
                            setUserRoleFilter(e.target.value as 'all' | 'leads' | 'staff')
                          }
                          className="px-2.5 py-1.5 rounded-xl bg-[#FAF8F2] border border-[#E8E3D8] text-[12px]"
                        >
                          <option value="all">All Roles</option>
                          <option value="leads">Team Leads</option>
                          <option value="staff">Staff</option>
                        </select>

                        <button
                          type="button"
                          onClick={handleOpenCreateUser}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#C49635] hover:bg-[#B38628] text-white text-[12.5px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Add Employee</span>
                        </button>
                      </div>
                    </div>

                    {showCreateUser && (
                      <form
                        onSubmit={handleCreateUserSubmit}
                        className="bg-[#FAF8F2] border border-[#C49635] rounded-xl p-4 sm:p-5 space-y-4"
                      >
                        <div className="flex items-center justify-between border-b border-[#E8E2D4] pb-2">
                          <h3 className="font-display font-bold text-[17px] text-[#071A3C]">
                            Create Employee Account
                          </h3>
                          <button
                            type="button"
                            onClick={() => setShowCreateUser(false)}
                            className="text-[12px] font-semibold text-[#64748B] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[12.5px]">
                          <div>
                            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                              Employee ID *
                            </label>
                            <input
                              type="text"
                              required
                              value={newUserId}
                              onChange={(e) => setNewUserId(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                              Full Name *
                            </label>
                            <input
                              type="text"
                              required
                              value={newUserName}
                              onChange={(e) => setNewUserName(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                              Branch
                            </label>
                            <select
                              value={newUserBranch}
                              onChange={(e) => setNewUserBranch(e.target.value as EmployeeBranch)}
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                            >
                              <option value="Mohakhali Branch">Mohakhali Branch</option>
                              <option value="Banani Branch">Banani Branch</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                              Department
                            </label>
                            <select
                              value={newUserDept}
                              onChange={(e) => setNewUserDept(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                            >
                              {departments.map((d) => (
                                <option key={d} value={d}>
                                  {d}
                                </option>
                              ))}
                              <option value="__custom__">+ Custom Dept</option>
                            </select>
                            {newUserDept === '__custom__' && (
                              <input
                                type="text"
                                required
                                value={newUserCustomDept}
                                onChange={(e) => setNewUserCustomDept(e.target.value)}
                                placeholder="Dept name..."
                                className="mt-1.5 w-full px-3 py-1 rounded-lg bg-white border border-[#C49635]"
                              />
                            )}
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                              Designation
                            </label>
                            <input
                              type="text"
                              value={newUserTitle}
                              onChange={(e) => setNewUserTitle(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                              Reporting Lead
                            </label>
                            <input
                              type="text"
                              value={newUserLeadName}
                              onChange={(e) => setNewUserLeadName(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                              Earn Leave Quota
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={365}
                              value={newUserEarnQuota}
                              onChange={(e) =>
                                setNewUserEarnQuota(Math.max(0, Number(e.target.value) || 0))
                              }
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                              Employee Login Email
                            </label>
                            <input
                              type="email"
                              value={newUserLoginEmail}
                              onChange={(e) => setNewUserLoginEmail(e.target.value)}
                              placeholder={`${(newUserId || 'emp-043').toLowerCase()}@malishaedu.com`}
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                              Login Password
                            </label>
                            <input
                              type="text"
                              value={newUserLoginPassword}
                              onChange={(e) => setNewUserLoginPassword(e.target.value)}
                              placeholder={DEFAULT_EMPLOYEE_PASSWORD}
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                            />
                          </div>
                          <div className="flex items-end pb-1.5">
                            <label className="inline-flex items-center gap-2 font-semibold text-[#071A3C] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={newUserIsLead}
                                onChange={(e) => setNewUserIsLead(e.target.checked)}
                              />
                              <span>Team Lead Privilege</span>
                            </label>
                          </div>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowCreateUser(false)}
                            className="px-3.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-[12.5px] font-semibold text-[#475569] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#081C3E] text-white text-[12.5px] font-semibold cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Create User</span>
                          </button>
                        </div>
                      </form>
                    )}

                    {editingUser && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          onUpdateEmployee(editingUser);
                          setEditingUser(null);
                        }}
                        className="bg-[#FAF8F2] border border-[#081C3E] rounded-xl p-4 sm:p-5 space-y-4"
                      >
                        <div className="flex items-center justify-between border-b border-[#E8E2D4] pb-2">
                          <h3 className="font-display font-bold text-[17px] text-[#071A3C]">
                            Edit User · {editingUser.name} ({editingUser.id})
                          </h3>
                          <button
                            type="button"
                            onClick={() => setEditingUser(null)}
                            className="text-[12px] font-semibold text-[#64748B] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[12.5px]">
                          <div>
                            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                              Full Name
                            </label>
                            <input
                              type="text"
                              required
                              value={editingUser.name}
                              onChange={(e) =>
                                setEditingUser((prev) =>
                                  prev ? { ...prev, name: e.target.value } : prev
                                )
                              }
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                              Branch
                            </label>
                            <select
                              value={editingUser.branch || 'Mohakhali Branch'}
                              onChange={(e) =>
                                setEditingUser((prev) =>
                                  prev ? { ...prev, branch: e.target.value as EmployeeBranch } : prev
                                )
                              }
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                            >
                              <option value="Mohakhali Branch">Mohakhali Branch</option>
                              <option value="Banani Branch">Banani Branch</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                              Department
                            </label>
                            <select
                              value={editingUser.department}
                              onChange={(e) =>
                                setEditingUser((prev) =>
                                  prev ? { ...prev, department: e.target.value } : prev
                                )
                              }
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                            >
                              {departments.map((d) => (
                                <option key={d} value={d}>
                                  {d}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                              Job Title
                            </label>
                            <input
                              type="text"
                              value={editingUser.title}
                              onChange={(e) =>
                                setEditingUser((prev) =>
                                  prev ? { ...prev, title: e.target.value } : prev
                                )
                              }
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                              Earn Leave Quota
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={365}
                              value={editingUser.quotas.earn}
                              onChange={(e) =>
                                setEditingUser((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        quotas: {
                                          ...prev.quotas,
                                          earn: Math.max(0, Number(e.target.value) || 0),
                                        },
                                      }
                                    : prev
                                )
                              }
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                              Employee Login Email
                            </label>
                            <input
                              type="email"
                              value={
                                editingUser.loginEmail ??
                                `${editingUser.id.toLowerCase()}@malishaedu.com`
                              }
                              onChange={(e) =>
                                setEditingUser((prev) =>
                                  prev ? { ...prev, loginEmail: e.target.value } : prev
                                )
                              }
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                              Employee Login Password
                            </label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                required
                                value={editingUser.loginPassword ?? DEFAULT_EMPLOYEE_PASSWORD}
                                onChange={(e) =>
                                  setEditingUser((prev) =>
                                    prev ? { ...prev, loginPassword: e.target.value } : prev
                                  )
                                }
                                className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingUser((prev) =>
                                    prev
                                      ? {
                                          ...prev,
                                          loginPassword: DEFAULT_EMPLOYEE_PASSWORD,
                                          loginEmail: `${prev.id.toLowerCase()}@malishaedu.com`,
                                          accountActivated: false,
                                        }
                                      : prev
                                  )
                                }
                                className="px-2 py-1.5 rounded-lg bg-white border border-[#CBD5E1] hover:border-[#C49635] text-[11px] font-semibold text-[#475569] whitespace-nowrap cursor-pointer"
                                title={`Reset password to ${DEFAULT_EMPLOYEE_PASSWORD} & allow re-activation`}
                              >
                                Reset
                              </button>
                            </div>
                          </div>
                          <div className="flex items-end pb-1.5">
                            <label className="inline-flex items-center gap-2 font-semibold text-[#071A3C] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(editingUser.isTeamLead)}
                                onChange={(e) =>
                                  setEditingUser((prev) =>
                                    prev ? { ...prev, isTeamLead: e.target.checked } : prev
                                  )
                                }
                              />
                              <span>Team Lead Privilege</span>
                            </label>
                          </div>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingUser(null)}
                            className="px-3.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-[12.5px] font-semibold text-[#475569] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-4 py-1.5 rounded-lg bg-[#C49635] text-white text-[12.5px] font-semibold cursor-pointer"
                          >
                            Save User Changes
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="overflow-x-auto border border-[#EAE5DA] rounded-xl">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#FAF8F2] border-b border-[#EAE5DA] text-[11.5px] font-semibold text-[#64748B]">
                            <th className="py-2.5 px-4">Employee</th>
                            <th className="py-2.5 px-4">Branch &amp; Dept</th>
                            <th className="py-2.5 px-4">Role Access</th>
                            <th className="py-2.5 px-4 text-right">Earn Balance</th>
                            <th className="py-2.5 px-4 text-right">Manage</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1EDE4] text-[13px]">
                          {filteredUsers.map((emp) => {
                            const earnBal = calculateEmployeeBalances(emp, requests).earn;
                            return (
                              <tr key={emp.id} className="hover:bg-[#FAF8F2]/60">
                                <td className="py-2.5 px-4">
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-full bg-[#EAF0F9] text-[#1E3A63] text-[11.5px] font-bold flex items-center justify-center shrink-0">
                                      {emp.initials}
                                    </div>
                                    <div>
                                      <div className="font-semibold text-[#0F1E36]">{emp.name}</div>
                                      <div className="text-[11.5px] text-[#64748B] tabular-nums">
                                        {emp.id} · {emp.title}
                                      </div>
                                      <div className="text-[11px] text-[#9A6B16] flex items-center gap-1.5">
                                        <span>{emp.loginEmail || `${emp.id.toLowerCase()}@malishaedu.com`}</span>
                                        {emp.accountActivated && (
                                          <span className="px-1.5 py-0.2 rounded bg-[#E5F5EE] text-[#0E7C5B] font-semibold text-[10px]">
                                            Registered
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-2.5 px-4">
                                  <div className="font-medium text-[#0F1E36]">{emp.department}</div>
                                  <div className="text-[11.5px] text-[#64748B]">
                                    {emp.branch || 'Mohakhali Branch'}
                                  </div>
                                </td>
                                <td className="py-2.5 px-4">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateEmployee({ ...emp, isTeamLead: !emp.isTeamLead })
                                    }
                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                                      emp.isTeamLead
                                        ? 'bg-[#081C3E] text-[#E5B95B]'
                                        : 'bg-[#FAF8F2] border border-[#E2DDD1] text-[#475569]'
                                    }`}
                                  >
                                    {emp.isTeamLead ? (
                                      <Sparkles className="w-3 h-3" />
                                    ) : (
                                      <UserCheck className="w-3 h-3" />
                                    )}
                                    <span>{emp.isTeamLead ? 'Team Lead' : 'Staff'}</span>
                                  </button>
                                </td>
                                <td className="py-2.5 px-4 text-right tabular-nums">
                                  <span className="font-bold text-[#0E7C5B]">{earnBal.left}</span>
                                  <span className="text-[#64748B]"> / {earnBal.total}d</span>
                                </td>
                                <td className="py-2.5 px-4 text-right">
                                  <div className="inline-flex items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setEditingUser({ ...emp })}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#CBD5E1] bg-white text-[11.5px] font-semibold text-[#0F1E36] cursor-pointer"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      <span>Edit</span>
                                    </button>

                                    {confirmDeleteUserId === emp.id ? (
                                      <div className="inline-flex items-center gap-1 bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-2 py-0.5">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            onDeleteEmployee(emp.id);
                                            setConfirmDeleteUserId(null);
                                          }}
                                          className="px-2 py-0.5 rounded bg-[#B91C1C] text-white text-[11px] font-semibold cursor-pointer"
                                        >
                                          Confirm
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteUserId(null)}
                                          className="px-1.5 text-[11px] text-[#475569] cursor-pointer"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={employees.length <= 1}
                                        onClick={() => setConfirmDeleteUserId(emp.id)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#FECACA] bg-white hover:bg-[#FEF2F2] text-[11.5px] font-semibold text-[#B91C1C] cursor-pointer disabled:opacity-40"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                        <span>Delete</span>
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>
                ) : (
                  <section className="bg-white border border-[#EAE5DA] rounded-2xl p-6 sm:p-7 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#EFECE4]">
                      <div>
                        <h2 className="font-display font-bold text-[19px] text-[#071A3C]">
                          Admin Login &amp; Portal Passwords
                        </h2>
                        <p className="text-[12.5px] text-[#64748B] mt-0.5">
                          Update Admin Email &amp; Password for this Control Panel plus Team Lead and HR passwords.
                        </p>
                      </div>
                      {credSavedMsg && (
                        <span className="text-[12.5px] font-semibold text-[#0E7C5B]">
                          {credSavedMsg}
                        </span>
                      )}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        onUpdateAdminCredentials(adminEmailDraft, adminPassDraft);
                        onUpdatePins(leadPinDraft, hrPinDraft);
                        setCredSavedMsg('Credentials & passwords saved.');
                        window.setTimeout(() => setCredSavedMsg(''), 3500);
                      }}
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
                    >
                      <div>
                        <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                          Admin Login Email
                        </label>
                        <input
                          type="email"
                          required
                          value={adminEmailDraft}
                          onChange={(e) => setAdminEmailDraft(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF8F2] border border-[#E2DDD1] text-[13px] font-semibold text-[#0F1E36]"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                          Admin Password
                        </label>
                        <input
                          type="text"
                          required
                          value={adminPassDraft}
                          onChange={(e) => setAdminPassDraft(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF8F2] border border-[#E2DDD1] text-[13px] font-semibold text-[#0F1E36]"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                          Team Lead Password
                        </label>
                        <input
                          type="text"
                          required
                          value={leadPinDraft}
                          onChange={(e) => setLeadPinDraft(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF8F2] border border-[#E2DDD1] text-[13px] font-semibold text-[#0F1E36]"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                          HR Password
                        </label>
                        <input
                          type="text"
                          required
                          value={hrPinDraft}
                          onChange={(e) => setHrPinDraft(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF8F2] border border-[#E2DDD1] text-[13px] font-semibold text-[#0F1E36]"
                        />
                      </div>
                      <div>
                        <button
                          type="submit"
                          className="w-full px-4 py-2 rounded-xl bg-[#081C3E] hover:bg-[#0F2A56] text-white text-[13px] font-semibold cursor-pointer"
                        >
                          Save Credentials
                        </button>
                      </div>
                    </form>
                  </section>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
