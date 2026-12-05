import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  AttendanceRecord,
  Employee,
  EmployeeSection,
  LeaveQuota,
  LeaveRequest,
  LeaveRule,
  LeaveType,
  NavTab,
  NoticeItem,
  OfficeHoursSettings,
  PublicHoliday,
  UserRole,
  WorkspaceConfig,
} from './types/leave';
import {
  CONTROL_PANEL_ADMIN_EMAIL,
  CONTROL_PANEL_ADMIN_PASSWORD,
  DEFAULT_EMPLOYEE_PASSWORD,
  DEFAULT_WORKSPACE_CONFIG,
  HR_PIN,
  INITIAL_DEPARTMENTS,
  INITIAL_EMPLOYEES,
  INITIAL_LEAVE_RULES,
  INITIAL_NOTICES,
  INITIAL_PUBLIC_HOLIDAYS,
  INITIAL_REQUESTS,
  TEAM_LEAD_PIN,
} from './data/seedData';
import { DEFAULT_OFFICE_HOURS_SETTINGS } from './utils/attendanceHelpers';
import { Header } from './components/Header';
import { EmployeeOverview } from './components/EmployeeOverview';
import { EmployeeSidebar } from './components/EmployeeSidebar';
import {
  EmployeeAttendanceSection,
  EmployeeDashboardSection,
} from './components/EmployeeWorkspaceSections';
import { EmployeePortfolioSection } from './components/SharedManagementSections';
import { PublicHolidaysShowcase } from './components/PublicHolidaysShowcase';
import { PinGate } from './components/PinGate';
import { EmployeeLoginGate } from './components/EmployeeLoginGate';
import { ControlPanelLoginGate } from './components/ControlPanelLoginGate';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { TeamLeadView } from './components/TeamLeadView';
import { HrView } from './components/HrView';
import { ControlPanelView } from './components/ControlPanelView';
import {
  loadOfficeIpNodes,
  OfficeIpNode,
  saveOfficeIpNodes,
} from './data/officeIpNodes';

const STORAGE_KEY = 'leave_crm_state_v4';
const SESSION_KEY = 'edu_leave_device_session_v2';

interface PersistedState {
  employees: Employee[];
  departments: string[];
  requests: LeaveRequest[];
  holidays: PublicHoliday[];
  leaveRules: LeaveRule[];
  portfolioNotes: Record<string, string>;
  attendanceRecords?: AttendanceRecord[];
  notices?: NoticeItem[];
  readNoticeIds?: string[];
  officeSettings?: OfficeHoursSettings;
  workspaceConfig?: WorkspaceConfig;
  activeEmployeeId: string;
  teamLeadPin?: string;
  hrPin?: string;
  adminEmail?: string;
  adminPassword?: string;
}

interface DeviceSession {
  role?: UserRole;
  homeRole?: 'team_lead' | 'hr' | 'control_panel' | 'employee';
  employeeUnlocked?: boolean;
  loggedInEmployeeId?: string;
  teamLeadUnlocked?: boolean;
  hrUnlocked?: boolean;
  controlUnlocked?: boolean;
}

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

function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.requests) && Array.isArray(parsed.holidays)) {
        const emps =
          Array.isArray(parsed.employees) && parsed.employees.length > 0
            ? parsed.employees
            : INITIAL_EMPLOYEES;
        const HOLIDAY_SEED_FLAG = 'edu_leave_holidays_2027_seeded_v1';
        const seedByDate = new Map(INITIAL_PUBLIC_HOLIDAYS.map((h) => [h.date, h]));
        let mergedHolidays = parsed.holidays.map((h) => {
          const seed = seedByDate.get(h.date);
          if (seed && (!h.category || !h.note)) {
            return { ...seed, ...h, category: h.category || seed.category, note: h.note || seed.note };
          }
          return h;
        });

        if (!localStorage.getItem(HOLIDAY_SEED_FLAG)) {
          const existingDates = new Set(mergedHolidays.map((h) => h.date));
          for (const seed of INITIAL_PUBLIC_HOLIDAYS) {
            if (!existingDates.has(seed.date)) {
              mergedHolidays.push(seed);
            }
          }
          mergedHolidays = mergedHolidays.sort((a, b) => a.date.localeCompare(b.date));
          localStorage.setItem(HOLIDAY_SEED_FLAG, '1');
        }

        const BRANCH_SYNC_FLAG = 'edu_leave_branch_sync_v2';
        const needsBranchSync = !localStorage.getItem(BRANCH_SYNC_FLAG);
        const seedBranchById = new Map(INITIAL_EMPLOYEES.map((e) => [e.id, e.branch]));
        const hydratedEmps = emps.map((emp) => {
          const syncedBranch = seedBranchById.get(emp.id);
          return {
            ...emp,
            branch:
              needsBranchSync && syncedBranch
                ? syncedBranch
                : emp.branch || syncedBranch || 'Mohakhali Branch',
            loginEmail: emp.loginEmail || `${emp.id.toLowerCase()}@malishaedu.com`,
            loginPassword: emp.loginPassword || DEFAULT_EMPLOYEE_PASSWORD,
          };
        });
        if (needsBranchSync) {
          localStorage.setItem(BRANCH_SYNC_FLAG, '1');
        }

        return {
          employees: hydratedEmps,
          departments:
            Array.isArray(parsed.departments) && parsed.departments.length > 0
              ? parsed.departments
              : INITIAL_DEPARTMENTS,
          requests: parsed.requests,
          holidays: mergedHolidays,
          leaveRules: (() => {
            const loaded = Array.isArray(parsed.leaveRules)
              ? parsed.leaveRules
              : INITIAL_LEAVE_RULES;
            const officeRule = INITIAL_LEAVE_RULES.find((r) => r.id === 'rule-5');
            if (officeRule && !loaded.some((r) => r.id === 'rule-5')) {
              return [...loaded, officeRule];
            }
            return loaded;
          })(),
          portfolioNotes:
            parsed.portfolioNotes && typeof parsed.portfolioNotes === 'object'
              ? parsed.portfolioNotes
              : {},
          attendanceRecords: Array.isArray(parsed.attendanceRecords)
            ? parsed.attendanceRecords
            : [],
          notices:
            Array.isArray(parsed.notices) && parsed.notices.length > 0
              ? parsed.notices.map((n) => ({
                  ...n,
                  published:
                    typeof n.published === 'boolean'
                      ? n.published
                      : n.id === 'notice-1' || n.id === 'notice-2',
                }))
              : INITIAL_NOTICES,
          readNoticeIds: Array.isArray(parsed.readNoticeIds) ? parsed.readNoticeIds : [],
          officeSettings: parsed.officeSettings
            ? { ...DEFAULT_OFFICE_HOURS_SETTINGS, ...parsed.officeSettings }
            : DEFAULT_OFFICE_HOURS_SETTINGS,
          workspaceConfig: parsed.workspaceConfig
            ? {
                style: {
                  ...DEFAULT_WORKSPACE_CONFIG.style,
                  ...parsed.workspaceConfig.style,
                },
                structure: {
                  ...DEFAULT_WORKSPACE_CONFIG.structure,
                  ...parsed.workspaceConfig.structure,
                },
              }
            : DEFAULT_WORKSPACE_CONFIG,
          activeEmployeeId: parsed.activeEmployeeId || 'EMP-001',
          teamLeadPin:
            typeof parsed.teamLeadPin === 'string' &&
            parsed.teamLeadPin.trim() &&
            parsed.teamLeadPin.trim() !== '1111'
              ? parsed.teamLeadPin.trim()
              : TEAM_LEAD_PIN,
          hrPin:
            typeof parsed.hrPin === 'string' &&
            parsed.hrPin.trim() &&
            parsed.hrPin.trim() !== '2222'
              ? parsed.hrPin.trim()
              : HR_PIN,
          adminEmail:
            typeof parsed.adminEmail === 'string' && parsed.adminEmail.trim()
              ? parsed.adminEmail.trim()
              : CONTROL_PANEL_ADMIN_EMAIL,
          adminPassword:
            typeof parsed.adminPassword === 'string' && parsed.adminPassword.trim()
              ? parsed.adminPassword
              : CONTROL_PANEL_ADMIN_PASSWORD,
        };
      }
    }
  } catch {
    // Ignore invalid storage
  }
  return {
    employees: INITIAL_EMPLOYEES,
    departments: INITIAL_DEPARTMENTS,
    requests: INITIAL_REQUESTS,
    holidays: INITIAL_PUBLIC_HOLIDAYS,
    leaveRules: INITIAL_LEAVE_RULES,
    portfolioNotes: {},
    attendanceRecords: [],
    notices: INITIAL_NOTICES,
    readNoticeIds: [],
    officeSettings: DEFAULT_OFFICE_HOURS_SETTINGS,
    workspaceConfig: DEFAULT_WORKSPACE_CONFIG,
    activeEmployeeId: 'EMP-001',
    teamLeadPin: TEAM_LEAD_PIN,
    hrPin: HR_PIN,
    adminEmail: CONTROL_PANEL_ADMIN_EMAIL,
    adminPassword: CONTROL_PANEL_ADMIN_PASSWORD,
  };
}

function loadDeviceSession(): DeviceSession {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) {
      return JSON.parse(raw) as DeviceSession;
    }
  } catch {
    // Ignore invalid session
  }
  return {};
}

function loadInitialEntryState(): {
  role: UserRole;
  employeeUnlocked: boolean;
  loggedInEmployeeId?: string;
  teamLeadUnlocked: boolean;
  hrUnlocked: boolean;
  controlUnlocked: boolean;
} {
  const saved = loadDeviceSession();

  let paramPortal = '';
  try {
    const params = new URLSearchParams(window.location.search);
    paramPortal = (params.get('portal') || params.get('role') || '').trim().toLowerCase();
  } catch {
    paramPortal = '';
  }

  const savedEmp = Boolean(saved.employeeUnlocked && saved.loggedInEmployeeId);
  const savedEmpId = saved.loggedInEmployeeId;
  const savedLead = Boolean(saved.teamLeadUnlocked);
  const savedHr = Boolean(saved.hrUnlocked);
  const savedControl = Boolean(saved.controlUnlocked);

  if (paramPortal === 'control' || paramPortal === 'admin') {
    return {
      role: 'control_panel',
      employeeUnlocked: savedEmp,
      loggedInEmployeeId: savedEmpId,
      teamLeadUnlocked: savedLead,
      hrUnlocked: savedHr,
      controlUnlocked: savedControl,
    };
  }
  if (paramPortal === 'hr') {
    return {
      role: 'hr',
      employeeUnlocked: savedEmp,
      loggedInEmployeeId: savedEmpId,
      teamLeadUnlocked: savedLead,
      hrUnlocked: savedHr,
      controlUnlocked: savedControl,
    };
  }
  if (paramPortal === 'lead' || paramPortal === 'team_lead') {
    return {
      role: 'team_lead',
      employeeUnlocked: savedEmp,
      loggedInEmployeeId: savedEmpId,
      teamLeadUnlocked: savedLead,
      hrUnlocked: savedHr,
      controlUnlocked: savedControl,
    };
  }
  if (paramPortal === 'employee') {
    return {
      role: 'employee',
      employeeUnlocked: savedEmp,
      loggedInEmployeeId: savedEmpId,
      teamLeadUnlocked: savedLead,
      hrUnlocked: savedHr,
      controlUnlocked: savedControl,
    };
  }

  // No URL param: always open remembered home portal first if logged in
  const preferredRole = saved.homeRole || saved.role;
  if (preferredRole === 'control_panel' && savedControl) {
    return {
      role: 'control_panel',
      employeeUnlocked: savedEmp,
      loggedInEmployeeId: savedEmpId,
      teamLeadUnlocked: savedLead,
      hrUnlocked: savedHr,
      controlUnlocked: true,
    };
  }
  if (preferredRole === 'hr' && savedHr) {
    return {
      role: 'hr',
      employeeUnlocked: savedEmp,
      loggedInEmployeeId: savedEmpId,
      teamLeadUnlocked: savedLead,
      hrUnlocked: true,
      controlUnlocked: savedControl,
    };
  }
  if (preferredRole === 'team_lead' && savedLead) {
    return {
      role: 'team_lead',
      employeeUnlocked: savedEmp,
      loggedInEmployeeId: savedEmpId,
      teamLeadUnlocked: true,
      hrUnlocked: savedHr,
      controlUnlocked: savedControl,
    };
  }

  return {
    role: 'employee',
    employeeUnlocked: savedEmp,
    loggedInEmployeeId: savedEmpId,
    teamLeadUnlocked: savedLead,
    hrUnlocked: savedHr,
    controlUnlocked: savedControl,
  };
}

function persistDeviceSession(session: DeviceSession) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  const initial = loadPersistedState();
  const initialEntry = loadInitialEntryState();

  const [employees, setEmployees] = useState<Employee[]>(initial.employees);
  const [departments, setDepartments] = useState<string[]>(initial.departments);
  const [requests, setRequests] = useState<LeaveRequest[]>(initial.requests);
  const [holidays, setHolidays] = useState<PublicHoliday[]>(initial.holidays);
  const [leaveRules, setLeaveRules] = useState<LeaveRule[]>(initial.leaveRules);
  const [portfolioNotes, setPortfolioNotes] = useState<Record<string, string>>(
    initial.portfolioNotes
  );
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>(
    initial.attendanceRecords || []
  );
  const [notices, setNotices] = useState<NoticeItem[]>(initial.notices || INITIAL_NOTICES);
  const [readNoticeIds, setReadNoticeIds] = useState<string[]>(initial.readNoticeIds || []);
  const [officeSettings, setOfficeSettings] = useState<OfficeHoursSettings>(
    initial.officeSettings || DEFAULT_OFFICE_HOURS_SETTINGS
  );
  const [workspaceConfig, setWorkspaceConfig] = useState<WorkspaceConfig>(
    initial.workspaceConfig || DEFAULT_WORKSPACE_CONFIG
  );
  const [activeEmployeeId, setActiveEmployeeId] = useState<string>(
    initialEntry.employeeUnlocked &&
      initialEntry.loggedInEmployeeId &&
      initial.employees.some((e) => e.id === initialEntry.loggedInEmployeeId)
      ? initialEntry.loggedInEmployeeId
      : initial.activeEmployeeId
  );
  const [teamLeadPin, setTeamLeadPin] = useState<string>(initial.teamLeadPin || TEAM_LEAD_PIN);
  const [hrPin, setHrPin] = useState<string>(initial.hrPin || HR_PIN);
  const [adminEmail, setAdminEmail] = useState<string>(
    initial.adminEmail || CONTROL_PANEL_ADMIN_EMAIL
  );
  const [adminPassword, setAdminPassword] = useState<string>(
    initial.adminPassword || CONTROL_PANEL_ADMIN_PASSWORD
  );

  const [role, setRole] = useState<UserRole>(initialEntry.role);
  const [activeTab, setActiveTab] = useState<NavTab>('primary');
  const [employeeSection, setEmployeeSection] = useState<EmployeeSection>('dashboard');
  const [empPortfolioModalId, setEmpPortfolioModalId] = useState<string | null>(null);
  const [employeeUnlocked, setEmployeeUnlocked] = useState(initialEntry.employeeUnlocked);
  const [empPasswordModalOpen, setEmpPasswordModalOpen] = useState(false);
  const [teamLeadUnlocked, setTeamLeadUnlocked] = useState(initialEntry.teamLeadUnlocked);
  const [hrUnlocked, setHrUnlocked] = useState(initialEntry.hrUnlocked);
  const [controlUnlocked, setControlUnlocked] = useState(initialEntry.controlUnlocked);
  const [officeIpNodes, setOfficeIpNodes] = useState<OfficeIpNode[]>(() => loadOfficeIpNodes());

  useEffect(() => {
    saveOfficeIpNodes(officeIpNodes);
  }, [officeIpNodes]);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        employees,
        departments,
        requests,
        holidays,
        leaveRules,
        portfolioNotes,
        attendanceRecords,
        notices,
        readNoticeIds,
        officeSettings,
        workspaceConfig,
        activeEmployeeId,
        teamLeadPin,
        hrPin,
        adminEmail,
        adminPassword,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    employees,
    departments,
    requests,
    holidays,
    leaveRules,
    portfolioNotes,
    attendanceRecords,
    notices,
    readNoticeIds,
    officeSettings,
    workspaceConfig,
    activeEmployeeId,
    teamLeadPin,
    hrPin,
    adminEmail,
    adminPassword,
  ]);

  // Keep employeeSection valid if hidden from Control Panel Structure settings
  useEffect(() => {
    const s = workspaceConfig.structure;
    const enabledList: EmployeeSection[] = [];
    if (s.showDashboardSection) enabledList.push('dashboard');
    if (s.showPortfolioSection) enabledList.push('portfolio');
    if (s.showLeaveSection) enabledList.push('leave');
    if (s.showAttendanceSection) enabledList.push('attendance');
    if (s.showHolidaySection) enabledList.push('holiday');
    if (enabledList.length > 0 && !enabledList.includes(employeeSection)) {
      setEmployeeSection(enabledList[0]);
    }
  }, [workspaceConfig.structure, employeeSection]);

  const activeEmployee =
    employees.find((e) => e.id === activeEmployeeId) || employees[0];

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    setActiveTab('primary');
    const currentSession = loadDeviceSession();
    persistDeviceSession({
      ...currentSession,
      role: nextRole,
      employeeUnlocked,
      loggedInEmployeeId: employeeUnlocked ? activeEmployeeId : undefined,
      teamLeadUnlocked,
      hrUnlocked,
      controlUnlocked,
    });
    try {
      const url = new URL(window.location.href);
      if (nextRole === 'employee') {
        url.searchParams.delete('portal');
        url.searchParams.delete('role');
      } else {
        const portalSlug =
          nextRole === 'team_lead'
            ? 'lead'
            : nextRole === 'control_panel'
            ? 'control'
            : 'hr';
        url.searchParams.set('portal', portalSlug);
        url.searchParams.delete('role');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history API errors
    }
  };

  const handleTabChange = (nextTab: NavTab) => {
    if (role === 'employee' && nextTab === 'calendar') {
      setActiveTab('primary');
      return;
    }
    setActiveTab(nextTab);
  };

  const handleSubmitLeave = (payload: {
    leaveType: LeaveType;
    dates: string[];
    reason: string;
    mode?: 'regular' | 'replace';
    replaceDutyDate?: string;
    coveringOfficerId?: string;
    coveringOfficerName?: string;
  }) => {
    const newReq: LeaveRequest = {
      id: `req-${Date.now()}`,
      employeeId: activeEmployee.id,
      leaveType: payload.leaveType,
      dates: payload.dates,
      daysCount: payload.dates.length,
      reason: payload.reason,
      mode: payload.mode || 'regular',
      replaceDutyDate: payload.replaceDutyDate || undefined,
      coveringOfficerId: payload.coveringOfficerId || undefined,
      coveringOfficerName: payload.coveringOfficerName || undefined,
      status: 'pending_lead',
      createdAt: new Date().toISOString(),
    };
    setRequests((prev) => [newReq, ...prev]);
  };

  const handleWithdrawRequest = (requestId: string) => {
    setRequests((prev) =>
      prev.filter((r) => {
        if (r.id !== requestId) return true;
        if (role === 'employee' && r.employeeId !== activeEmployee.id) return true;
        return false;
      })
    );
  };

  const handleDeleteRequest = (requestId: string) => {
    setRequests((prev) => prev.filter((r) => r.id !== requestId));
  };

  const handleLeadDecision = (
    requestId: string,
    decision: 'approve' | 'decline',
    note: string
  ) => {
    setRequests((prev) =>
      prev.map((req) => {
        if (req.id !== requestId) return req;
        return {
          ...req,
          status: decision === 'approve' ? 'with_hr' : 'declined',
          leadNote:
            note.trim() ||
            (decision === 'approve' ? 'Approved by team leader.' : 'Declined by team leader.'),
          leadReviewedAt: new Date().toISOString(),
        };
      })
    );
  };

  const handleHrDecision = (
    requestId: string,
    decision: 'approve' | 'decline',
    note: string
  ) => {
    setRequests((prev) =>
      prev.map((req) => {
        if (req.id !== requestId) return req;
        return {
          ...req,
          status: decision === 'approve' ? 'approved' : 'declined',
          hrNote:
            note.trim() ||
            (decision === 'approve' ? 'Final HR approval granted.' : 'Declined by HR.'),
          hrReviewedAt: new Date().toISOString(),
        };
      })
    );
  };

  const handleDirectControlDecision = (
    requestId: string,
    decision: 'approved' | 'declined' | 'pending_lead',
    note: string
  ) => {
    setRequests((prev) =>
      prev.map((req) => {
        if (req.id !== requestId) return req;
        const nowIso = new Date().toISOString();
        if (decision === 'pending_lead') {
          return {
            ...req,
            status: 'pending_lead',
            hrNote: note.trim() || 'Reset to Pending Lead via Admin Control Panel.',
            hrReviewedAt: nowIso,
          };
        }
        return {
          ...req,
          status: decision,
          hrNote:
            note.trim() ||
            (decision === 'approved'
              ? 'Approved directly via Admin Control Panel.'
              : 'Rejected via Admin Control Panel.'),
          hrReviewedAt: nowIso,
        };
      })
    );
  };

  const ensureDepartmentExists = (deptName: string) => {
    const clean = deptName.trim();
    if (!clean) return;
    setDepartments((prev) => {
      if (prev.some((d) => d.toLowerCase() === clean.toLowerCase())) return prev;
      return [...prev, clean].sort();
    });
  };

  const handleAddDepartment = (deptName: string) => {
    ensureDepartmentExists(deptName);
  };

  const handleDeleteDepartment = (deptName: string) => {
    setDepartments((prev) => prev.filter((d) => d !== deptName));
  };

  const handleAddEmployee = (
    emp: Omit<Employee, 'initials' | 'teamLeadName'> & { teamLeadName?: string }
  ) => {
    ensureDepartmentExists(emp.department);
    const created: Employee = {
      ...emp,
      initials: makeInitials(emp.name),
      teamLeadName: emp.teamLeadName || 'Team Leader',
      loginEmail: emp.loginEmail || `${emp.id.toLowerCase()}@malishaedu.com`,
      loginPassword: emp.loginPassword || DEFAULT_EMPLOYEE_PASSWORD,
    };
    setEmployees((prev) => {
      const exists = prev.some((e) => e.id === created.id);
      if (exists) {
        return prev.map((e) => (e.id === created.id ? created : e));
      }
      return [...prev, created];
    });
  };

  const handleUpdateEmployee = (updated: Employee) => {
    ensureDepartmentExists(updated.department);
    setEmployees((prev) =>
      prev.map((e) =>
        e.id === updated.id
          ? { ...updated, initials: makeInitials(updated.name) }
          : e
      )
    );
  };

  const handleDeleteEmployee = (employeeId: string) => {
    setEmployees((prev) => {
      const remaining = prev.filter((e) => e.id !== employeeId);
      if (activeEmployeeId === employeeId && remaining.length > 0) {
        setActiveEmployeeId(remaining[0].id);
      }
      return remaining;
    });
    setRequests((prev) => prev.filter((r) => r.employeeId !== employeeId));
  };

  const handleApplyQuotasToAll = (quotas: LeaveQuota) => {
    setEmployees((prev) =>
      prev.map((emp) => ({ ...emp, quotas: { ...quotas } }))
    );
  };

  const handleAddRule = (rule: Omit<LeaveRule, 'id'>) => {
    setLeaveRules((prev) => [
      ...prev,
      { id: `rule-${Date.now()}`, ...rule },
    ]);
  };

  const handleDeleteRule = (ruleId: string) => {
    setLeaveRules((prev) => prev.filter((r) => r.id !== ruleId));
  };

  const handleSavePortfolioNote = (employeeId: string, note: string) => {
    setPortfolioNotes((prev) => ({ ...prev, [employeeId]: note }));
  };

  const handleAddHoliday = (holiday: PublicHoliday) => {
    setHolidays((prev) => {
      const filtered = prev.filter((h) => h.date !== holiday.date);
      return [...filtered, holiday];
    });
  };

  const handleRemoveHoliday = (date: string) => {
    setHolidays((prev) => prev.filter((h) => h.date !== date));
  };

  const handleToggleApproveHoliday = (date: string) => {
    setHolidays((prev) =>
      prev.map((h) =>
        h.date === date ? { ...h, approved: h.approved === false } : h
      )
    );
  };

  const handleUpsertAttendance = (record: AttendanceRecord) => {
    setAttendanceRecords((prev) => {
      const filtered = prev.filter(
        (r) => !(r.employeeId === record.employeeId && r.date === record.date)
      );
      return [...filtered, record];
    });
  };

  const handleBulkUpsertAttendance = (newRecords: AttendanceRecord[]) => {
    if (newRecords.length === 0) return;
    setAttendanceRecords((prev) => {
      const keySet = new Set(newRecords.map((r) => `${r.employeeId}_${r.date}`));
      const kept = prev.filter((r) => !keySet.has(`${r.employeeId}_${r.date}`));
      return [...kept, ...newRecords];
    });
  };

  const handleDeleteAttendance = (employeeId: string, date: string) => {
    setAttendanceRecords((prev) =>
      prev.filter((r) => !(r.employeeId === employeeId && r.date === date))
    );
  };

  const handleUpdatePins = (nextLeadPin: string, nextHrPin: string) => {
    if (nextLeadPin.trim()) setTeamLeadPin(nextLeadPin.trim());
    if (nextHrPin.trim()) setHrPin(nextHrPin.trim());
  };

  const handleUpdateAdminCredentials = (nextEmail: string, nextPassword: string) => {
    if (nextEmail.trim()) setAdminEmail(nextEmail.trim());
    if (nextPassword.trim()) setAdminPassword(nextPassword);
  };

  const handleToggleNoticeRead = (noticeId: string) => {
    setReadNoticeIds((prev) =>
      prev.includes(noticeId) ? prev.filter((id) => id !== noticeId) : [...prev, noticeId]
    );
  };

  const handleTogglePublishNotice = (noticeId: string) => {
    setNotices((prev) =>
      prev.map((n) => (n.id === noticeId ? { ...n, published: !n.published } : n))
    );
  };

  const handleSaveNotice = (updated: NoticeItem) => {
    setNotices((prev) => {
      const exists = prev.some((n) => n.id === updated.id);
      if (exists) {
        return prev.map((n) => (n.id === updated.id ? updated : n));
      }
      return [updated, ...prev];
    });
  };

  const handleDeleteNotice = (noticeId: string) => {
    setNotices((prev) => prev.filter((n) => n.id !== noticeId));
    setReadNoticeIds((prev) => prev.filter((id) => id !== noticeId));
  };

  const approvedHolidays = holidays.filter((h) => h.approved !== false);

  const activeEmployeePendingCount = requests.filter(
    (r) =>
      r.employeeId === activeEmployee.id &&
      (r.status === 'pending_lead' || r.status === 'with_hr')
  ).length;

  const selfRequests = requests.filter((r) => r.employeeId === activeEmployee.id);
  const selfAttendance = attendanceRecords.filter((r) => r.employeeId === activeEmployee.id);

  const handleEmployeeLogin = (
    identifier: string,
    password: string,
    rememberDevice: boolean
  ): boolean => {
    const query = identifier.trim().toLowerCase();
    const matched = employees.find((emp) => {
      const empId = emp.id.trim().toLowerCase();
      const loginEmail = (
        emp.loginEmail || `${emp.id.toLowerCase()}@malishaedu.com`
      )
        .trim()
        .toLowerCase();
      const officialEmail = (emp.profile?.officialEmail || '').trim().toLowerCase();
      const personalEmail = (emp.profile?.personalEmail || '').trim().toLowerCase();
      const expectedPassword = emp.loginPassword || DEFAULT_EMPLOYEE_PASSWORD;
      const matchesIdentity =
        query === empId ||
        query === loginEmail ||
        (officialEmail !== '' && query === officialEmail) ||
        (personalEmail !== '' && query === personalEmail);
      return matchesIdentity && password === expectedPassword;
    });

    if (!matched) return false;

    setActiveEmployeeId(matched.id);
    setEmployeeUnlocked(true);
    setRole('employee');
    setEmpPortfolioModalId(null);
    setEmployeeSection(
      workspaceConfig.structure.showDashboardSection ? 'dashboard' : 'leave'
    );

    const current = loadDeviceSession();
    persistDeviceSession({
      ...current,
      role: 'employee',
      homeRole: rememberDevice ? 'employee' : current.homeRole,
      employeeUnlocked: rememberDevice,
      loggedInEmployeeId: rememberDevice ? matched.id : undefined,
      teamLeadUnlocked,
      hrUnlocked,
      controlUnlocked,
    });

    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('portal');
      url.searchParams.delete('role');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history API errors
    }
    return true;
  };

  const handleCreateEmployeeAccount = ({
    employeeId,
    displayName,
    email,
    password,
    rememberDevice,
  }: {
    employeeId: string;
    displayName: string;
    email: string;
    password: string;
    rememberDevice: boolean;
  }): { ok: boolean; error?: string } => {
    const cleanEmail = email.trim().toLowerCase();
    const targetEmp = employees.find((e) => e.id === employeeId);
    if (!targetEmp) {
      return { ok: false, error: 'Selected employee record could not be found.' };
    }
    if (targetEmp.accountActivated) {
      return {
        ok: false,
        error: `An account for ${targetEmp.name} (${targetEmp.id}) is already registered. Please sign in or ask Admin to reset it.`,
      };
    }

    const emailTakenByOther = employees.some((e) => {
      if (e.id === targetEmp.id) return false;
      const existingLogin = (e.loginEmail || `${e.id.toLowerCase()}@malishaedu.com`)
        .trim()
        .toLowerCase();
      const existingOfficial = (e.profile?.officialEmail || '').trim().toLowerCase();
      const existingPersonal = (e.profile?.personalEmail || '').trim().toLowerCase();
      return (
        existingLogin === cleanEmail ||
        (existingOfficial !== '' && existingOfficial === cleanEmail) ||
        (existingPersonal !== '' && existingPersonal === cleanEmail)
      );
    });
    if (emailTakenByOther) {
      return {
        ok: false,
        error: 'This Gmail / email address is already linked to another employee.',
      };
    }

    const formattedDisplayName =
      displayName
        .trim()
        .replace(/\s+/g, ' ')
        .split(' ')
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ') || targetEmp.name;

    setEmployees((prev) =>
      prev.map((e) =>
        e.id === targetEmp.id
          ? {
              ...e,
              loginEmail: cleanEmail,
              loginPassword: password,
              accountActivated: true,
              registeredDisplayName: formattedDisplayName,
              profile: e.profile
                ? { ...e.profile, personalEmail: e.profile.personalEmail || cleanEmail }
                : undefined,
            }
          : e
      )
    );

    setActiveEmployeeId(targetEmp.id);
    setEmployeeUnlocked(true);
    setRole('employee');
    setEmpPortfolioModalId(null);
    setEmployeeSection(
      workspaceConfig.structure.showDashboardSection ? 'dashboard' : 'leave'
    );

    const current = loadDeviceSession();
    persistDeviceSession({
      ...current,
      role: 'employee',
      homeRole: rememberDevice ? 'employee' : current.homeRole,
      employeeUnlocked: rememberDevice,
      loggedInEmployeeId: rememberDevice ? targetEmp.id : undefined,
      teamLeadUnlocked,
      hrUnlocked,
      controlUnlocked,
    });

    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('portal');
      url.searchParams.delete('role');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history API errors
    }

    return { ok: true };
  };

  const handleEmployeeSignOut = () => {
    setEmployeeUnlocked(false);
    setEmpPortfolioModalId(null);
    setEmpPasswordModalOpen(false);
    const current = loadDeviceSession();
    persistDeviceSession({
      ...current,
      role: 'employee',
      homeRole: current.homeRole === 'employee' ? undefined : current.homeRole,
      employeeUnlocked: false,
      loggedInEmployeeId: undefined,
    });
  };

  const renderEmployeeSectionContent = () => {
    const s = workspaceConfig.structure;
    if (
      !s.showDashboardSection &&
      !s.showPortfolioSection &&
      !s.showLeaveSection &&
      !s.showAttendanceSection &&
      !s.showHolidaySection
    ) {
      return (
        <div className="py-12 px-6 text-center space-y-2">
          <div className="font-display font-bold text-[19px] text-[#071A3C]">
            Employee Workspace Hidden
          </div>
          <p className="text-[13px] text-[#64748B]">
            All Employee sections are currently hidden from Control Panel &rarr; Interface Visibility.
          </p>
        </div>
      );
    }

    if (employeeSection === 'dashboard') {
      return (
        <EmployeeDashboardSection
          employee={activeEmployee}
          employees={employees}
          requests={selfRequests}
          holidays={approvedHolidays}
          notices={notices}
          readNoticeIds={readNoticeIds}
          records={attendanceRecords}
          officeSettings={officeSettings}
          workspaceConfig={workspaceConfig}
          onSelectEmployee={setActiveEmployeeId}
          onNavigateSection={setEmployeeSection}
          ipNodes={officeIpNodes}
          onChangeIpNodes={setOfficeIpNodes}
        />
      );
    }

    if (employeeSection === 'portfolio') {
      return (
        <EmployeePortfolioSection
          isActiveTab={true}
          selfOnlyMode={true}
          employees={[activeEmployee]}
          departments={departments}
          requests={selfRequests}
          portfolioNotes={portfolioNotes}
          portfolioModalEmpId={
            empPortfolioModalId === activeEmployee.id ? activeEmployee.id : null
          }
          onOpenPortfolioModal={() => setEmpPortfolioModalId(activeEmployee.id)}
          onClosePortfolioModal={() => setEmpPortfolioModalId(null)}
          onAddEmployee={handleAddEmployee}
          onDeleteEmployee={handleDeleteEmployee}
          onDeleteRequest={handleDeleteRequest}
          onSavePortfolioNote={handleSavePortfolioNote}
        />
      );
    }

    if (employeeSection === 'attendance') {
      return (
        <EmployeeAttendanceSection
          selfOnlyMode={true}
          employee={activeEmployee}
          employees={[activeEmployee]}
          requests={selfRequests}
          holidays={approvedHolidays}
          records={selfAttendance}
          officeSettings={officeSettings}
          onSelectEmployee={setActiveEmployeeId}
        />
      );
    }

    if (employeeSection === 'holiday') {
      return <PublicHolidaysShowcase holidays={approvedHolidays} readOnly />;
    }

    return (
      <EmployeeOverview
        selfOnlyMode={true}
        employee={activeEmployee}
        employees={employees}
        requests={selfRequests}
        holidays={approvedHolidays}
        onSelectEmployee={setActiveEmployeeId}
        onSubmitLeave={handleSubmitLeave}
        onWithdrawRequest={handleWithdrawRequest}
        workspaceConfig={workspaceConfig}
      />
    );
  };

  const renderMainContent = () => {
    const cardCornerClass =
      workspaceConfig.style.cardCorner === 'sharp'
        ? 'rounded-md'
        : workspaceConfig.style.cardCorner === 'soft'
        ? 'rounded-3xl'
        : 'rounded-xl';

    if (role === 'employee') {
      if (!employeeUnlocked) {
        return (
          <EmployeeLoginGate
            employees={employees}
            onLogin={handleEmployeeLogin}
            onCreateAccount={handleCreateEmployeeAccount}
          />
        );
      }

      return (
        <div
          className={`flex flex-col gap-4 lg:gap-0 items-start ${
            workspaceConfig.style.sidebarPosition === 'right'
              ? 'lg:flex-row-reverse'
              : 'lg:flex-row'
          }`}
        >
          <EmployeeSidebar
            activeSection={employeeSection}
            onSelectSection={setEmployeeSection}
            pendingLeaveCount={activeEmployeePendingCount}
            workspaceConfig={workspaceConfig}
            loggedInEmployee={activeEmployee}
            onEmployeeSignOut={handleEmployeeSignOut}
            onOpenChangePassword={() => setEmpPasswordModalOpen(true)}
          />
          <div
            className={`flex-1 min-w-0 w-full bg-white border border-[#CFD5DF] ${cardCornerClass} p-5 sm:p-6 shadow-[0_8px_22px_-10px_rgba(15,23,42,0.12)] overflow-hidden`}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={employeeSection}
                initial={{ opacity: 0, x: -72 }}
                animate={{
                  opacity: 1,
                  x: 0,
                  transition: { duration: 0.68, ease: [0.22, 1, 0.36, 1] },
                }}
                exit={{
                  opacity: 0,
                  x: 42,
                  transition: { duration: 0.24, ease: [0.4, 0, 0.6, 1] },
                }}
              >
                {renderEmployeeSectionContent()}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      );
    }

    const attemptPortalUnlock = (pin: string, rememberDevice: boolean): boolean => {
      if (pin === teamLeadPin) {
        setTeamLeadUnlocked(true);
        setRole('team_lead');
        setActiveTab('primary');
        if (rememberDevice) {
          const current = loadDeviceSession();
          persistDeviceSession({
            ...current,
            role: 'team_lead',
            homeRole: 'team_lead',
            teamLeadUnlocked: true,
            hrUnlocked,
            controlUnlocked,
          });
        }
        try {
          const url = new URL(window.location.href);
          url.searchParams.set('portal', 'lead');
          url.searchParams.delete('role');
          window.history.replaceState({}, '', url.toString());
        } catch {
          // Ignore
        }
        return true;
      }
      if (pin === hrPin) {
        setHrUnlocked(true);
        setRole('hr');
        setActiveTab('primary');
        if (rememberDevice) {
          const current = loadDeviceSession();
          persistDeviceSession({
            ...current,
            role: 'hr',
            homeRole: 'hr',
            teamLeadUnlocked,
            hrUnlocked: true,
            controlUnlocked,
          });
        }
        try {
          const url = new URL(window.location.href);
          url.searchParams.set('portal', 'hr');
          url.searchParams.delete('role');
          window.history.replaceState({}, '', url.toString());
        } catch {
          // Ignore
        }
        return true;
      }
      return false;
    };

    const handleControlPanelLogin = (
      email: string,
      password: string,
      rememberDevice: boolean
    ): boolean => {
      const normalizedInput = email.trim().toLowerCase();
      const normalizedStored = adminEmail.trim().toLowerCase();
      if (normalizedInput === normalizedStored && password === adminPassword) {
        setControlUnlocked(true);
        setRole('control_panel');
        setActiveTab('primary');
        if (rememberDevice) {
          const current = loadDeviceSession();
          persistDeviceSession({
            ...current,
            role: 'control_panel',
            homeRole: 'control_panel',
            teamLeadUnlocked,
            hrUnlocked,
            controlUnlocked: true,
          });
        }
        try {
          const url = new URL(window.location.href);
          url.searchParams.set('portal', 'control');
          url.searchParams.delete('role');
          window.history.replaceState({}, '', url.toString());
        } catch {
          // Ignore
        }
        return true;
      }
      return false;
    };

    if (role === 'control_panel') {
      if (!controlUnlocked) {
        return <ControlPanelLoginGate onLogin={handleControlPanelLogin} />;
      }

      return (
        <ControlPanelView
          adminEmail={adminEmail}
          adminPassword={adminPassword}
          employees={employees}
          departments={departments}
          requests={requests}
          holidays={holidays}
          notices={notices}
          leaveRules={leaveRules}
          officeSettings={officeSettings}
          workspaceConfig={workspaceConfig}
          teamLeadPin={teamLeadPin}
          hrPin={hrPin}
          onSignOut={() => {
            setControlUnlocked(false);
            const current = loadDeviceSession();
            persistDeviceSession({
              ...current,
              role: 'control_panel',
              controlUnlocked: false,
            });
          }}
          onUpdateAdminCredentials={handleUpdateAdminCredentials}
          onUpdateWorkspaceConfig={setWorkspaceConfig}
          onLeadDecision={handleLeadDecision}
          onHrDecision={handleHrDecision}
          onDirectControlDecision={handleDirectControlDecision}
          onDeleteRequest={handleDeleteRequest}
          onTogglePublishNotice={handleTogglePublishNotice}
          onSaveNotice={handleSaveNotice}
          onDeleteNotice={handleDeleteNotice}
          onUpdateOfficeSettings={setOfficeSettings}
          onApplyQuotasToAll={handleApplyQuotasToAll}
          onAddHoliday={handleAddHoliday}
          onRemoveHoliday={handleRemoveHoliday}
          onToggleApproveHoliday={handleToggleApproveHoliday}
          onAddRule={handleAddRule}
          onDeleteRule={handleDeleteRule}
          onAddEmployee={handleAddEmployee}
          onUpdateEmployee={handleUpdateEmployee}
          onDeleteEmployee={handleDeleteEmployee}
          onUpdatePins={handleUpdatePins}
        />
      );
    }

    if (role === 'team_lead') {
      if (!teamLeadUnlocked) {
        return (
          <PinGate
            title="Team leader access"
            onUnlock={attemptPortalUnlock}
          />
        );
      }

      return (
        <TeamLeadView
          employees={employees}
          departments={departments}
          requests={requests}
          holidays={holidays}
          portfolioNotes={portfolioNotes}
          activeTab={activeTab}
          onTabChange={handleTabChange}
          currentPassword={teamLeadPin}
          onChangePassword={(nextPassword) => handleUpdatePins(nextPassword, hrPin)}
          onLeadDecision={handleLeadDecision}
          onDeleteRequest={handleDeleteRequest}
          onAddEmployee={handleAddEmployee}
          onUpdateEmployee={handleUpdateEmployee}
          onDeleteEmployee={handleDeleteEmployee}
          onSavePortfolioNote={handleSavePortfolioNote}
          onAddHoliday={handleAddHoliday}
          onRemoveHoliday={handleRemoveHoliday}
          onToggleApproveHoliday={handleToggleApproveHoliday}
          attendanceRecords={attendanceRecords}
          workspaceConfig={workspaceConfig}
        />
      );
    }

    // role === 'hr'
    if (!hrUnlocked) {
      return (
        <PinGate
          title="HR access"
          onUnlock={attemptPortalUnlock}
        />
      );
    }

    return (
      <HrView
        employees={employees}
        departments={departments}
        requests={requests}
        holidays={holidays}
        leaveRules={leaveRules}
        portfolioNotes={portfolioNotes}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        teamLeadPin={teamLeadPin}
        hrPin={hrPin}
        onUpdatePins={handleUpdatePins}
        onHrDecision={handleHrDecision}
        onDeleteRequest={handleDeleteRequest}
        onAddDepartment={handleAddDepartment}
        onDeleteDepartment={handleDeleteDepartment}
        onAddEmployee={handleAddEmployee}
        onUpdateEmployee={handleUpdateEmployee}
        onDeleteEmployee={handleDeleteEmployee}
        onApplyQuotasToAll={handleApplyQuotasToAll}
        onAddRule={handleAddRule}
        onDeleteRule={handleDeleteRule}
        onSavePortfolioNote={handleSavePortfolioNote}
        onAddHoliday={handleAddHoliday}
        onRemoveHoliday={handleRemoveHoliday}
        onToggleApproveHoliday={handleToggleApproveHoliday}
        attendanceRecords={attendanceRecords}
        onUpsertAttendance={handleUpsertAttendance}
        onBulkUpsertAttendance={handleBulkUpsertAttendance}
        onDeleteAttendance={handleDeleteAttendance}
        notices={notices}
        readNoticeIds={readNoticeIds}
        onToggleNoticeRead={handleToggleNoticeRead}
        onTogglePublishNotice={handleTogglePublishNotice}
        onSaveNotice={handleSaveNotice}
        onDeleteNotice={handleDeleteNotice}
        officeSettings={officeSettings}
        workspaceConfig={workspaceConfig}
        ipNodes={officeIpNodes}
        onChangeIpNodes={setOfficeIpNodes}
      />
    );
  };

  const viewKey = `${role}-${employeeUnlocked}-${activeEmployeeId}-${teamLeadUnlocked}-${hrUnlocked}-${controlUnlocked}`;

  return (
    <MotionConfig reducedMotion="user">
      <div
        style={{ backgroundColor: workspaceConfig.style.canvasBg || '#FAF8F2' }}
        className="min-h-screen text-[#0F1E36] transition-colors duration-300"
      >
        <Header
          role={role}
          onRoleChange={handleRoleChange}
          onTabChange={handleTabChange}
          workspaceConfig={workspaceConfig}
          onLogoClick={() => {
            if (role === 'employee' && employeeUnlocked) {
              setEmployeeSection(
                workspaceConfig.structure.showDashboardSection ? 'dashboard' : 'leave'
              );
            }
          }}
        />

        <main className="max-w-[1640px] mx-auto px-4 sm:px-6 py-7 sm:py-8 overflow-x-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={viewKey}
              initial={{ opacity: 0, x: -64 }}
              animate={{
                opacity: 1,
                x: 0,
                transition: { duration: 0.62, ease: [0.22, 1, 0.36, 1] },
              }}
              exit={{
                opacity: 0,
                x: 36,
                transition: { duration: 0.22, ease: [0.4, 0, 0.6, 1] },
              }}
            >
              {renderMainContent()}
            </motion.div>
          </AnimatePresence>
        </main>

        <ChangePasswordModal
          isOpen={empPasswordModalOpen}
          roleLabel={`${activeEmployee.name} (${activeEmployee.id})`}
          currentPassword={activeEmployee.loginPassword || DEFAULT_EMPLOYEE_PASSWORD}
          onClose={() => setEmpPasswordModalOpen(false)}
          onSave={(nextPassword) =>
            handleUpdateEmployee({
              ...activeEmployee,
              loginPassword: nextPassword,
            })
          }
        />
      </div>
    </MotionConfig>
  );
}
