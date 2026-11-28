import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DEFAULT_QUOTAS, LEAVE_TYPES_ORDER, LEAVE_TYPE_META } from '../data/seedData';
import { Employee, LeaveQuota, LeaveRequest, PublicHoliday } from '../types/leave';
import {
  calculateEmployeeBalances,
  formatRequestDateRange,
  formatShortDate,
} from '../utils/leaveHelpers';

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function triggerFileDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

interface EmployeePortfolioSectionProps {
  employees: Employee[];
  departments: string[];
  requests: LeaveRequest[];
  portfolioNotes: Record<string, string>;
  portfolioModalEmpId: string | null;
  onOpenPortfolioModal: (empId: string) => void;
  onClosePortfolioModal: () => void;
  onAddEmployee: (employee: Omit<Employee, 'initials' | 'teamLeadName'>) => void;
  onDeleteEmployee: (employeeId: string) => void;
  onDeleteRequest: (requestId: string) => void;
  onSavePortfolioNote: (employeeId: string, note: string) => void;
  isActiveTab?: boolean;
}

export const EmployeePortfolioSection: React.FC<EmployeePortfolioSectionProps> = ({
  employees,
  departments,
  requests,
  portfolioNotes,
  portfolioModalEmpId,
  onOpenPortfolioModal,
  onClosePortfolioModal,
  onAddEmployee,
  onDeleteEmployee,
  onDeleteRequest,
  onSavePortfolioNote,
  isActiveTab = true,
}) => {
  const [portfolioSearch, setPortfolioSearch] = useState('');
  const [portfolioDeptFilter, setPortfolioDeptFilter] = useState<string>('all');
  const [portfolioViewMode, setPortfolioViewMode] = useState<'grid' | 'list'>('grid');
  const [remarkDraft, setRemarkDraft] = useState<Record<string, string>>({});
  const [remarkSavedMsg, setRemarkSavedMsg] = useState('');
  const [confirmDeleteEmpId, setConfirmDeleteEmpId] = useState<string | null>(null);

  // Add New Employee Modal state
  const [showAddEmpForm, setShowAddEmpForm] = useState(false);
  const [newEmpId, setNewEmpId] = useState('');
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpDept, setNewEmpDept] = useState(departments[0] || 'IT Executive');
  const [newEmpCustomDept, setNewEmpCustomDept] = useState('');
  const [newEmpTitle, setNewEmpTitle] = useState('');
  const [newEmpQuotas, setNewEmpQuotas] = useState<LeaveQuota>({ ...DEFAULT_QUOTAS });

  useEffect(() => {
    if (!portfolioModalEmpId) return;
    setConfirmDeleteEmpId(null);
    setRemarkSavedMsg('');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClosePortfolioModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [portfolioModalEmpId, onClosePortfolioModal]);

  const portfolioEmp = useMemo(
    () => (portfolioModalEmpId ? employees.find((e) => e.id === portfolioModalEmpId) || null : null),
    [employees, portfolioModalEmpId]
  );

  const employeeStatsMap = useMemo(() => {
    const map = new Map<string, { approvedDays: number; replaceCount: number }>();
    for (const emp of employees) {
      map.set(emp.id, { approvedDays: 0, replaceCount: 0 });
    }
    for (const req of requests) {
      const entry = map.get(req.employeeId);
      if (!entry) continue;
      if (req.status === 'approved') {
        entry.approvedDays += req.daysCount;
      }
      if (req.mode === 'replace' && req.status !== 'declined') {
        entry.replaceCount += 1;
      }
    }
    return map;
  }, [employees, requests]);

  const portfolioEmployeeList = useMemo(() => {
    const q = portfolioSearch.trim().toLowerCase();
    return employees.filter((e) => {
      if (portfolioDeptFilter !== 'all' && e.department !== portfolioDeptFilter) {
        return false;
      }
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q) ||
        e.title.toLowerCase().includes(q)
      );
    });
  }, [employees, portfolioSearch, portfolioDeptFilter]);

  const portfolioRequests = useMemo(() => {
    if (!portfolioEmp) return [];
    return requests
      .filter((r) => r.employeeId === portfolioEmp.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [requests, portfolioEmp]);

  const portfolioBalances = useMemo(() => {
    if (!portfolioEmp) return null;
    return calculateEmployeeBalances(portfolioEmp, requests);
  }, [portfolioEmp, requests]);

  const monthlyLeaveBreakdown = useMemo(() => {
    const counts = Array.from({ length: 12 }, () => ({ approved: 0, pending: 0 }));
    for (const req of portfolioRequests) {
      if (req.status === 'declined') continue;
      for (const iso of req.dates) {
        const [, monthStr] = iso.split('-');
        const mIdx = Number(monthStr) - 1;
        if (mIdx >= 0 && mIdx < 12) {
          if (req.status === 'approved') {
            counts[mIdx].approved += 1;
          } else {
            counts[mIdx].pending += 1;
          }
        }
      }
    }
    return counts;
  }, [portfolioRequests]);

  const portfolioStats = useMemo(() => {
    const approvedDays = portfolioRequests
      .filter((r) => r.status === 'approved')
      .reduce((sum, r) => sum + r.daysCount, 0);
    const pendingDays = portfolioRequests
      .filter((r) => r.status === 'pending_lead' || r.status === 'with_hr')
      .reduce((sum, r) => sum + r.daysCount, 0);
    const declinedCount = portfolioRequests.filter((r) => r.status === 'declined').length;
    const replaceCount = portfolioRequests.filter(
      (r) => r.mode === 'replace' && r.status !== 'declined'
    ).length;
    return { approvedDays, pendingDays, declinedCount, replaceCount };
  }, [portfolioRequests]);

  const suggestedNextEmpId = useMemo(() => {
    let maxNum = employees.length;
    for (const emp of employees) {
      const m = emp.id.match(/^EMP-(\d+)$/i);
      if (m) {
        maxNum = Math.max(maxNum, Number(m[1]));
      }
    }
    return `EMP-${String(maxNum + 1).padStart(3, '0')}`;
  }, [employees]);

  const handleOpenAddEmployee = () => {
    setNewEmpId(suggestedNextEmpId);
    setNewEmpName('');
    setNewEmpDept(departments[0] || 'IT Executive');
    setNewEmpCustomDept('');
    setNewEmpTitle('');
    setNewEmpQuotas({ ...DEFAULT_QUOTAS });
    setShowAddEmpForm(true);
  };

  const handleAddEmployeeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedDept =
      newEmpDept === '__custom__' ? newEmpCustomDept.trim() : newEmpDept.trim();
    if (!newEmpName.trim() || !newEmpId.trim() || !resolvedDept) return;
    onAddEmployee({
      id: newEmpId.trim().toUpperCase(),
      name: newEmpName.trim(),
      department: resolvedDept,
      title: newEmpTitle.trim() || resolvedDept,
      quotas: { ...newEmpQuotas },
    });
    setShowAddEmpForm(false);
  };

  const downloadPortfolioHtmlFor = (emp: Employee) => {
    const empBalances = calculateEmployeeBalances(emp, requests);
    const empRequests = requests
      .filter((r) => r.employeeId === emp.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const monthlyCounts = Array.from({ length: 12 }, () => ({ approved: 0, pending: 0 }));
    for (const req of empRequests) {
      if (req.status === 'declined') continue;
      for (const iso of req.dates) {
        const [, monthStr] = iso.split('-');
        const mIdx = Number(monthStr) - 1;
        if (mIdx >= 0 && mIdx < 12) {
          if (req.status === 'approved') {
            monthlyCounts[mIdx].approved += 1;
          } else {
            monthlyCounts[mIdx].pending += 1;
          }
        }
      }
    }

    const hrRemark =
      remarkDraft[emp.id] ?? portfolioNotes[emp.id] ?? 'No remarks recorded.';

    const balanceRows = LEAVE_TYPES_ORDER.map((type) => {
      const meta = LEAVE_TYPE_META[type];
      const b = empBalances[type];
      return `
        <tr>
          <td>${escapeHtml(meta.label)}</td>
          <td style="text-align:right;">${b.total}</td>
          <td style="text-align:right;">${b.taken}</td>
          <td style="text-align:right;">${b.pending}</td>
          <td style="text-align:right;font-weight:700;">${b.left}</td>
        </tr>
      `;
    }).join('');

    const ledgerRows =
      empRequests.length === 0
        ? `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:16px;">No leave history recorded for this year.</td></tr>`
        : empRequests
            .map((req) => {
              const meta = LEAVE_TYPE_META[req.leaveType];
              const statusLabel =
                req.status === 'approved'
                  ? 'Approved'
                  : req.status === 'with_hr'
                  ? 'With HR'
                  : req.status === 'pending_lead'
                  ? 'With Team Lead'
                  : 'Declined';
              return `
                <tr>
                  <td>${escapeHtml(formatRequestDateRange(req.dates))}</td>
                  <td>${escapeHtml(meta.label)}</td>
                  <td style="text-align:right;">${req.daysCount}</td>
                  <td>${
                    req.mode === 'replace'
                      ? `Replace${req.replaceDutyDate ? ` (${escapeHtml(formatShortDate(req.replaceDutyDate))})` : ''}`
                      : 'Regular'
                  }</td>
                  <td>${escapeHtml(req.reason)}${
                    req.coveringOfficerName
                      ? `<div style="font-size:11px;color:#475569;margin-top:2px;">Covering Officer: ${escapeHtml(
                          req.coveringOfficerName
                        )}</div>`
                      : ''
                  }</td>
                  <td>${escapeHtml(statusLabel)}</td>
                </tr>
              `;
            })
            .join('');

    const monthCells = MONTHS_SHORT.map((m, idx) => {
      const d = monthlyCounts[idx];
      return `
        <div style="border:1px solid #e2ddd1;border-radius:8px;padding:8px;text-align:center;background:#faf8f2;">
          <div style="font-size:11px;color:#64748b;font-weight:600;">${m}</div>
          <div style="font-size:16px;font-weight:700;color:#071a3c;margin-top:2px;">${d.approved}</div>
          <div style="font-size:10px;color:#64748b;">${d.pending > 0 ? `+${d.pending} pend` : 'days'}</div>
        </div>
      `;
    }).join('');

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Leave Portfolio - ${escapeHtml(emp.id)} ${escapeHtml(emp.name)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f1e36; background: #ffffff; margin: 0; padding: 32px; }
    .sheet { max-width: 860px; margin: 0 auto; border: 1px solid #dcd6c8; border-radius: 14px; overflow: hidden; }
    .header { background: #061a3a; color: #ffffff; padding: 24px 28px; display: flex; justify-content: space-between; align-items: flex-end; }
    .kicker { font-size: 11px; letter-spacing: 0.1em; color: #c8a04b; font-weight: 700; text-transform: uppercase; }
    h1 { margin: 6px 0 2px; font-size: 24px; }
    .sub { color: #a8b7ce; font-size: 13px; margin: 0; }
    .body { padding: 24px 28px; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 22px; }
    .box { background: #faf8f2; border: 1px solid #eae4d7; border-radius: 10px; padding: 12px 14px; }
    .label { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.04em; }
    .val { font-size: 15px; font-weight: 700; margin-top: 4px; color: #071a3c; }
    h2 { font-size: 15px; margin: 22px 0 10px; color: #071a3c; border-bottom: 1px solid #eae4d7; padding-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { border-bottom: 1px solid #efeae0; padding: 9px 10px; text-align: left; }
    th { font-size: 11.5px; color: #64748b; background: #faf8f2; }
    .months { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; }
    .remark { background: #faf8f2; border: 1px solid #eae4d7; border-radius: 10px; padding: 14px; font-size: 13px; line-height: 1.5; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 34px; padding-top: 18px; }
    .sig-line { border-top: 1px solid #94a3b8; padding-top: 6px; font-size: 12px; color: #475569; }
    @media print { body { padding: 0; } .sheet { border: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <div class="kicker">Edu-Leave Human Resources Official Record</div>
        <h1>Employee Annual Leave Portfolio</h1>
        <p class="sub">Calendar Year 2026 Summary Form</p>
      </div>
      <div style="text-align:right;font-size:12px;color:#cbd5e1;">
        Generated: 28 Nov 2026
      </div>
    </div>
    <div class="body">
      <div class="grid">
        <div class="box"><div class="label">Employee Name</div><div class="val">${escapeHtml(emp.name)}</div></div>
        <div class="box"><div class="label">Employee ID</div><div class="val">${escapeHtml(emp.id)}</div></div>
        <div class="box"><div class="label">Department</div><div class="val">${escapeHtml(emp.department)}</div></div>
        <div class="box"><div class="label">Designation</div><div class="val">${escapeHtml(emp.title)}</div></div>
      </div>

      <h2>Annual Leave Quota & Utilization</h2>
      <table>
        <thead>
          <tr>
            <th>Leave Category</th>
            <th style="text-align:right;">Annual Quota</th>
            <th style="text-align:right;">Approved Taken</th>
            <th style="text-align:right;">Pending</th>
            <th style="text-align:right;">Remaining</th>
          </tr>
        </thead>
        <tbody>${balanceRows}</tbody>
      </table>

      <h2>Monthly Activity Breakdown (2026)</h2>
      <div class="months">${monthCells}</div>

      <h2>Complete Leave History Ledger</h2>
      <table>
        <thead>
          <tr>
            <th>Dates</th>
            <th>Type</th>
            <th style="text-align:right;">Days</th>
            <th>Mode</th>
            <th>Reason</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>${ledgerRows}</tbody>
      </table>

      <h2>HR Portfolio Remarks</h2>
      <div class="remark">${escapeHtml(hrRemark)}</div>

      <div class="sigs">
        <div class="sig-line">Employee Signature (${escapeHtml(emp.name)})</div>
        <div class="sig-line">HR Office Authorization</div>
      </div>
    </div>
  </div>
</body>
</html>`;

    const safeName = emp.name.replace(/[^a-z0-9]+/gi, '_');
    triggerFileDownload(
      html,
      `${emp.id}_${safeName}_Leave_Portfolio_2026.html`,
      'text/html;charset=utf-8'
    );
  };

  const handleDownloadPortfolioCsv = () => {
    if (!portfolioEmp || !portfolioBalances) return;
    const escapeCsv = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;

    const rows: string[] = [
      ['Employee Annual Leave Summary (2026)'].map(escapeCsv).join(','),
      ['Employee ID', portfolioEmp.id, 'Name', portfolioEmp.name].map(escapeCsv).join(','),
      ['Department', portfolioEmp.department, 'Designation', portfolioEmp.title]
        .map(escapeCsv)
        .join(','),
      '',
      ['Leave Type', 'Annual Quota', 'Approved Taken', 'Pending', 'Remaining']
        .map(escapeCsv)
        .join(','),
      ...LEAVE_TYPES_ORDER.map((type) => {
        const b = portfolioBalances[type];
        return [LEAVE_TYPE_META[type].label, b.total, b.taken, b.pending, b.left]
          .map(escapeCsv)
          .join(',');
      }),
      '',
      ['Dates', 'Leave Type', 'Days', 'Mode', 'Replace Duty Date', 'Covering Officer', 'Reason', 'Status']
        .map(escapeCsv)
        .join(','),
      ...portfolioRequests.map((req) =>
        [
          formatRequestDateRange(req.dates),
          LEAVE_TYPE_META[req.leaveType].label,
          req.daysCount,
          req.mode === 'replace' ? 'Replace' : 'Regular',
          req.replaceDutyDate || '',
          req.coveringOfficerName || '',
          req.reason,
          req.status,
        ]
          .map(escapeCsv)
          .join(',')
      ),
    ];

    const safeName = portfolioEmp.name.replace(/[^a-z0-9]+/gi, '_');
    triggerFileDownload(
      rows.join('\n'),
      `${portfolioEmp.id}_${safeName}_Leave_Summary_2026.csv`,
      'text/csv;charset=utf-8'
    );
  };

  return (
    <>
      {isActiveTab && (
      <div className="mt-5 space-y-5">
        {/* Search, Department Filter, Add New Employee & View Mode Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#FAF8F2] border border-[#EAE5D9] rounded-2xl p-3.5">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[210px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={portfolioSearch}
                onChange={(e) => setPortfolioSearch(e.target.value)}
                placeholder="Search employee name, ID, or dept..."
                className="w-full pl-8 pr-8 py-2 rounded-xl bg-white border border-[#E2DDD1] text-[12.5px] text-[#0F1E36] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#C49E48]"
              />
              {portfolioSearch && (
                <button
                  type="button"
                  onClick={() => setPortfolioSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F1E36] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={portfolioDeptFilter}
              onChange={(e) => setPortfolioDeptFilter(e.target.value)}
              aria-label="Filter employees by department"
              className="px-3.5 py-2 rounded-xl bg-white border border-[#E2DDD1] text-[12.5px] font-medium text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
            >
              <option value="all">All departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
            <motion.button
              type="button"
              whileHover={{ y: -1, scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={handleOpenAddEmployee}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C49635] hover:bg-[#B38628] text-white text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-xs"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Add new employee
            </motion.button>

            <div className="text-[12.5px] font-medium text-[#64748B] tabular-nums">
              Showing <strong className="text-[#071A3C]">{portfolioEmployeeList.length}</strong>{' '}
              of {employees.length}
            </div>

            {/* Grid / List View Switcher */}
            <div className="inline-flex items-center bg-white border border-[#E2DDD1] rounded-xl p-1 gap-0.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => setPortfolioViewMode('grid')}
                title="Box Grid View"
                aria-label="Box Grid View"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  portfolioViewMode === 'grid'
                    ? 'bg-[#081C3E] text-white'
                    : 'text-[#64748B] hover:text-[#081C3E]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => setPortfolioViewMode('list')}
                title="Compact List View"
                aria-label="Compact List View"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  portfolioViewMode === 'list'
                    ? 'bg-[#081C3E] text-white'
                    : 'text-[#64748B] hover:text-[#081C3E]'
                }`}
              >
                <List className="w-4 h-4" />
              </motion.button>
            </div>
          </div>
        </div>

        {portfolioEmployeeList.length === 0 ? (
          <div className="rounded-xl bg-[#FAF8F2] border border-[#EAE5D9] p-8 text-center text-[13.5px] text-[#64748B]">
            No employees match your filter.
          </div>
        ) : portfolioViewMode === 'grid' ? (
          /* 3-Column Box Cards Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {portfolioEmployeeList.map((emp) => {
              const stats = employeeStatsMap.get(emp.id) || {
                approvedDays: 0,
                replaceCount: 0,
              };
              const hasLeave = stats.approvedDays > 0;

              return (
                <motion.div
                  key={emp.id}
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="bg-white border border-[#E5E0D5] hover:border-[#C49E48] rounded-2xl p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(6,26,58,0.03)] hover:shadow-md transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-[#F6F3EC] border border-[#EAE4D7] text-[11.5px] font-semibold text-[#334155] tabular-nums">
                        {emp.id}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                          hasLeave
                            ? 'bg-[#EBF0FA] text-[#1D4ED8]'
                            : 'bg-[#F1F5F9] text-[#64748B]'
                        }`}
                      >
                        {stats.approvedDays} {stats.approvedDays === 1 ? 'day' : 'days'} off
                      </span>
                    </div>

                    <h3 className="font-display font-bold text-[17.5px] leading-snug text-[#071A3C] mt-3 pb-3 border-b border-[#EFECE4]">
                      {emp.name}
                    </h3>

                    <div className="pt-3">
                      <div className="text-[13.5px] font-semibold text-[#0F1E36]">
                        {emp.department}
                      </div>
                      <div className="text-[12px] text-[#64748B] mt-0.5 tabular-nums">
                        {emp.title}
                        {stats.replaceCount > 0 ? ` · ${stats.replaceCount} replace` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center gap-2">
                    <motion.button
                      type="button"
                      whileHover={{ y: -1, scale: 1.015 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => onOpenPortfolioModal(emp.id)}
                      className="group flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#081C3E] hover:bg-[#0F2A56] text-white text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                    >
                      <Eye className="w-4 h-4 text-[#C8A04B]" />
                      <span>View Details</span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#A8B7CE] transition-transform duration-150 group-hover:translate-x-0.5" />
                    </motion.button>

                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.06 }}
                      whileTap={{ scale: 0.94 }}
                      onClick={() => downloadPortfolioHtmlFor(emp)}
                      title={`Download ${emp.name}'s portfolio form`}
                      aria-label={`Download ${emp.name}'s portfolio form`}
                      className="w-10 h-10 rounded-xl bg-white border border-[#E2DDD1] hover:border-[#C49E48] hover:bg-[#FAF8F2] text-[#081C3E] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                    </motion.button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          /* Compact Navy List View */
          <div className="space-y-3">
            {portfolioEmployeeList.map((emp) => {
              const stats = employeeStatsMap.get(emp.id) || {
                approvedDays: 0,
                replaceCount: 0,
              };

              return (
                <motion.div
                  key={emp.id}
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="bg-[#061A3A] border border-[#142B52] rounded-2xl px-6 py-5 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs"
                >
                  <div>
                    <div className="text-[10.5px] font-semibold tracking-[0.12em] text-[#C8A04B] uppercase">
                      OFFICIAL EMPLOYEE LEAVE PORTFOLIO · YEAR 2026
                    </div>
                    <div className="flex items-center gap-3.5 mt-1.5">
                      <span className="w-10 h-10 rounded-full bg-white/15 text-white text-[13px] font-bold flex items-center justify-center shrink-0">
                        {emp.initials}
                      </span>
                      <div>
                        <h3 className="font-display font-bold text-[21px] leading-tight text-white">
                          {emp.name}
                        </h3>
                        <div className="text-[12.5px] text-[#A8B7CE] tabular-nums">
                          {emp.id} · {emp.title} · {emp.department}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between md:justify-end gap-5">
                    <div className="flex items-center gap-4 text-left md:text-right">
                      <div>
                        <div className="text-[11px] text-[#A8B7CE]">Approved Days Off</div>
                        <div className="font-display font-bold text-[24px] text-white tabular-nums leading-tight">
                          {stats.approvedDays}
                        </div>
                      </div>
                      <div className="h-8 w-px bg-white/15" />
                      <div>
                        <div className="text-[11px] text-[#A8B7CE]">Replace Duties</div>
                        <div className="font-display font-bold text-[24px] text-[#C8A04B] tabular-nums leading-tight">
                          {stats.replaceCount}
                        </div>
                      </div>
                    </div>

                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.03, y: -1 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => onOpenPortfolioModal(emp.id)}
                      className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C49E48] hover:bg-[#D2AE58] text-[#061A3A] text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                    >
                      <Eye className="w-4 h-4" />
                      <span>View Details</span>
                      <ChevronRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </motion.button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
      )}

      {/* ANIMATED EMPLOYEE PORTFOLIO DETAILS POPUP MODAL */}
      <AnimatePresence>
        {portfolioModalEmpId && portfolioEmp && portfolioBalances && (
          <motion.div
            key="portfolio-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClosePortfolioModal}
            className="fixed inset-0 z-50 bg-[#061A3A]/60 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={`Leave portfolio for ${portfolioEmp.name}`}
          >
            <motion.div
              key={portfolioEmp.id}
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl overflow-hidden bg-white border border-[#E2DDD1] shadow-2xl"
            >
              {/* Modal Navy Header */}
              <div className="bg-[#061A3A] px-6 py-5 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 shrink-0">
                <div>
                  <div className="text-[10.5px] font-semibold tracking-[0.12em] text-[#C8A04B] uppercase">
                    OFFICIAL EMPLOYEE LEAVE PORTFOLIO · YEAR 2026
                  </div>
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="w-10 h-10 rounded-full bg-white/15 text-white text-[13px] font-bold flex items-center justify-center shrink-0">
                      {portfolioEmp.initials}
                    </span>
                    <div>
                      <h3 className="font-display font-bold text-[22px] leading-tight">
                        {portfolioEmp.name}
                      </h3>
                      <div className="text-[12.5px] text-[#A8B7CE] tabular-nums">
                        {portfolioEmp.id} · {portfolioEmp.title} · {portfolioEmp.department}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 sm:gap-4">
                  <div className="flex items-center gap-3.5 text-left sm:text-right">
                    <div>
                      <div className="text-[11px] text-[#A8B7CE]">Approved Days Off</div>
                      <div className="font-display font-bold text-[22px] text-white tabular-nums leading-tight">
                        {portfolioStats.approvedDays}
                      </div>
                    </div>
                    <div className="h-7 w-px bg-white/15" />
                    <div>
                      <div className="text-[11px] text-[#A8B7CE]">Replace Duties</div>
                      <div className="font-display font-bold text-[22px] text-[#C8A04B] tabular-nums leading-tight">
                        {portfolioStats.replaceCount}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={handleDownloadPortfolioCsv}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-[#34D399]" />
                      CSV
                    </motion.button>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => downloadPortfolioHtmlFor(portfolioEmp)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C49E48] hover:bg-[#D2AE58] text-[#061A3A] text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Form
                    </motion.button>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.08, rotate: 90 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={onClosePortfolioModal}
                      aria-label="Close portfolio details"
                      className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </motion.button>
                  </div>
                </div>
              </div>

              {/* Scrollable Modal Body */}
              <div className="p-5 sm:p-6 space-y-6 overflow-y-auto">
                <div>
                  <h4 className="text-[13px] font-semibold text-[#071A3C] mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#C49E48]" />
                    Annual Leave Entitlement & Summary
                  </h4>
                  <div className="overflow-x-auto border border-[#EAE5DA] rounded-xl">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#FAF8F2] border-b border-[#EAE5DA] text-[12px] font-semibold text-[#64748B]">
                          <th className="py-2.5 px-4">Leave Type</th>
                          <th className="py-2.5 px-4 text-right">Annual Quota</th>
                          <th className="py-2.5 px-4 text-right">Approved Taken</th>
                          <th className="py-2.5 px-4 text-right">Pending</th>
                          <th className="py-2.5 px-4 text-right">Remaining</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1EDE4] text-[13px] tabular-nums">
                        {LEAVE_TYPES_ORDER.map((type) => {
                          const meta = LEAVE_TYPE_META[type];
                          const b = portfolioBalances[type];
                          return (
                            <tr key={type} className="hover:bg-[#FAF8F2]">
                              <td className="py-2.5 px-4 font-semibold text-[#0F1E36]">
                                <span className="inline-flex items-center gap-2">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full"
                                    style={{ backgroundColor: meta.dotColor }}
                                  />
                                  {meta.label}
                                </span>
                              </td>
                              <td className="py-2.5 px-4 text-right text-[#475569]">{b.total}</td>
                              <td className="py-2.5 px-4 text-right font-semibold text-[#0F1E36]">
                                {b.taken}
                              </td>
                              <td className="py-2.5 px-4 text-right text-[#9A6B16]">
                                {b.pending}
                              </td>
                              <td className="py-2.5 px-4 text-right font-bold text-[#0E7C5B]">
                                {b.left}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h4 className="text-[13px] font-semibold text-[#071A3C] mb-3">
                    Year-Round Monthly Breakdown (2026)
                  </h4>
                  <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-2">
                    {MONTHS_SHORT.map((month, idx) => {
                      const data = monthlyLeaveBreakdown[idx];
                      const hasActivity = data.approved > 0 || data.pending > 0;
                      return (
                        <div
                          key={month}
                          className={`rounded-xl border px-2 py-2.5 text-center ${
                            hasActivity
                              ? 'bg-[#FEF2F2] border-[#FECACA]'
                              : 'bg-[#FAF8F2] border-[#EAE5D9]'
                          }`}
                        >
                          <div className="text-[11px] font-semibold text-[#64748B]">{month}</div>
                          <div
                            className={`font-display font-bold text-[18px] tabular-nums mt-1 leading-none ${
                              hasActivity ? 'text-[#B91C1C]' : 'text-[#0F1E36]'
                            }`}
                          >
                            {data.approved}
                          </div>
                          <div className="text-[10px] text-[#64748B] mt-1 tabular-nums">
                            {data.pending > 0 ? `+${data.pending} pend` : 'days'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-[13px] font-semibold text-[#071A3C]">
                      Complete Leave Activity Ledger ({portfolioRequests.length})
                    </h4>
                    <span className="text-[12px] text-[#64748B] tabular-nums">
                      Pending: {portfolioStats.pendingDays}d · Declined:{' '}
                      {portfolioStats.declinedCount}
                    </span>
                  </div>

                  {portfolioRequests.length === 0 ? (
                    <div className="rounded-xl bg-[#FAF8F2] border border-[#EAE5D9] p-6 text-center text-[13px] text-[#64748B]">
                      No leave requests recorded for {portfolioEmp.name} yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-[#EAE5DA] rounded-xl">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#FAF8F2] border-b border-[#EAE5DA] text-[12px] font-semibold text-[#64748B]">
                            <th className="py-2.5 px-3.5">Dates</th>
                            <th className="py-2.5 px-3.5">Leave Type</th>
                            <th className="py-2.5 px-3.5 text-right">Days</th>
                            <th className="py-2.5 px-3.5">Reason & Notes</th>
                            <th className="py-2.5 px-3.5">Status</th>
                            <th className="py-2.5 px-3.5 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1EDE4] text-[12.5px]">
                          {portfolioRequests.map((req) => {
                            const meta = LEAVE_TYPE_META[req.leaveType];
                            const badge =
                              req.status === 'approved'
                                ? 'bg-[#E5F5EE] text-[#0E7C5B]'
                                : req.status === 'with_hr'
                                ? 'bg-[#F6EFE0] text-[#9A6B16]'
                                : req.status === 'pending_lead'
                                ? 'bg-[#EBF0FA] text-[#1D4ED8]'
                                : 'bg-[#FEE2E2] text-[#B91C1C]';
                            const label =
                              req.status === 'approved'
                                ? 'Approved'
                                : req.status === 'with_hr'
                                ? 'With HR'
                                : req.status === 'pending_lead'
                                ? 'With lead'
                                : 'Declined';

                            return (
                              <tr key={req.id} className="hover:bg-[#FAF8F2]">
                                <td className="py-2.5 px-3.5 whitespace-nowrap text-[#0F1E36] font-medium">
                                  {formatRequestDateRange(req.dates)}
                                </td>
                                <td className="py-2.5 px-3.5 whitespace-nowrap">
                                  <span className="inline-flex items-center gap-1.5 font-medium text-[#0F1E36]">
                                    <span
                                      className="w-2 h-2 rounded-full"
                                      style={{ backgroundColor: meta.dotColor }}
                                    />
                                    {meta.label}
                                  </span>
                                  {req.mode === 'replace' && (
                                    <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#FBF0CE] text-[#9A7422] text-[10.5px] font-semibold">
                                      Replace
                                    </span>
                                  )}
                                </td>
                                <td className="py-2.5 px-3.5 text-right font-semibold tabular-nums text-[#0F1E36]">
                                  {req.daysCount}
                                </td>
                                <td className="py-2.5 px-3.5 text-[#334155] max-w-[300px]">
                                  <div>{req.reason}</div>
                                  {req.coveringOfficerName && (
                                    <div className="text-[11px] text-[#0F1E36] font-medium">
                                      Covering Officer: {req.coveringOfficerName}
                                    </div>
                                  )}
                                  {req.replaceDutyDate && (
                                    <div className="text-[11px] text-[#9A7422]">
                                      Duty worked: {formatShortDate(req.replaceDutyDate)}
                                    </div>
                                  )}
                                  {(req.leadNote || req.hrNote) && (
                                    <div className="text-[11px] text-[#64748B]">
                                      {req.leadNote ? `Lead: ${req.leadNote}` : ''}{' '}
                                      {req.hrNote ? `· HR: ${req.hrNote}` : ''}
                                    </div>
                                  )}
                                </td>
                                <td className="py-2.5 px-3.5 whitespace-nowrap">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${badge}`}
                                  >
                                    {label}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3.5 text-right">
                                  <motion.button
                                    type="button"
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    onClick={() => onDeleteRequest(req.id)}
                                    title="Delete record"
                                    className="p-1 text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </motion.button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="bg-[#FAF8F2] border border-[#EAE4D7] rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="shared-portfolio-remark"
                      className="text-[13px] font-semibold text-[#0F1E36]"
                    >
                      Portfolio Remarks & Annual Review Notes
                    </label>
                    {remarkSavedMsg && (
                      <span className="text-[12px] font-medium text-[#0E7C5B]">
                        {remarkSavedMsg}
                      </span>
                    )}
                  </div>
                  <textarea
                    id="shared-portfolio-remark"
                    rows={2}
                    value={
                      remarkDraft[portfolioEmp.id] ?? portfolioNotes[portfolioEmp.id] ?? ''
                    }
                    onChange={(e) => {
                      setRemarkSavedMsg('');
                      setRemarkDraft((prev) => ({
                        ...prev,
                        [portfolioEmp.id]: e.target.value,
                      }));
                    }}
                    placeholder="Add annual summary notes, attendance conduct, or special leave remarks for this employee..."
                    className="w-full rounded-lg bg-white border border-[#E2DDD1] px-3.5 py-2.5 text-[13px] text-[#0F1E36] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#C49E48]"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div>
                      {confirmDeleteEmpId === portfolioEmp.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteEmployee(portfolioEmp.id);
                              setConfirmDeleteEmpId(null);
                              onClosePortfolioModal();
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-[12px] font-semibold cursor-pointer"
                          >
                            Confirm delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteEmpId(null)}
                            className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E2DDD1] text-[12px] text-[#475569] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteEmpId(portfolioEmp.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5D3D3] hover:bg-[#FEF2F2] text-[#B91C1C] text-[12px] font-medium transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete employee
                        </button>
                      )}
                    </div>

                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        const val =
                          remarkDraft[portfolioEmp.id] ??
                          portfolioNotes[portfolioEmp.id] ??
                          '';
                        onSavePortfolioNote(portfolioEmp.id, val.trim());
                        setRemarkSavedMsg('Saved to employee portfolio');
                      }}
                      className="px-4 py-1.5 rounded-lg bg-[#C49E48] hover:bg-[#B58F3A] text-[#111827] text-[12.5px] font-semibold transition-colors cursor-pointer"
                    >
                      Save remark
                    </motion.button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ADD NEW EMPLOYEE POPUP MODAL */}
      <AnimatePresence>
        {showAddEmpForm && (
          <motion.div
            key="add-emp-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setShowAddEmpForm(false)}
            className="fixed inset-0 z-50 bg-[#061A3A]/60 backdrop-blur-[3px] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Add new employee"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleAddEmployeeSubmit}
              className="w-full max-w-xl rounded-2xl overflow-hidden bg-white border border-[#E2DDD1] shadow-2xl"
            >
              <div className="bg-[#061A3A] px-6 py-4 text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-[#C49635]/20 border border-[#C49635]/40 flex items-center justify-center text-[#C8A04B]">
                    <UserPlus className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-[10.5px] font-semibold tracking-[0.1em] text-[#C8A04B] uppercase">
                      EMPLOYEE DIRECTORY
                    </div>
                    <h3 className="font-display font-bold text-[18px] leading-tight">
                      Add New Employee
                    </h3>
                  </div>
                </div>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.08, rotate: 90 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => setShowAddEmpForm(false)}
                  aria-label="Close add employee modal"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </motion.button>
              </div>

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                      Employee ID
                    </label>
                    <input
                      type="text"
                      required
                      value={newEmpId}
                      onChange={(e) => setNewEmpId(e.target.value)}
                      placeholder="EMP-043"
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8F2] border border-[#E2DDD1] text-[13px] text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      autoFocus
                      value={newEmpName}
                      onChange={(e) => setNewEmpName(e.target.value)}
                      placeholder="Employee full name"
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8F2] border border-[#E2DDD1] text-[13px] text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                      Department
                    </label>
                    <select
                      value={newEmpDept}
                      onChange={(e) => setNewEmpDept(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8F2] border border-[#E2DDD1] text-[13px] text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
                    >
                      {departments.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                      <option value="__custom__">+ New department...</option>
                    </select>
                    {newEmpDept === '__custom__' && (
                      <input
                        type="text"
                        required
                        value={newEmpCustomDept}
                        onChange={(e) => setNewEmpCustomDept(e.target.value)}
                        placeholder="Type new department"
                        className="mt-1.5 w-full px-3 py-1.5 rounded-lg bg-white border border-[#C49E48] text-[12.5px] text-[#0F1E36] focus:outline-none"
                      />
                    )}
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                      Designation / Title
                    </label>
                    <input
                      type="text"
                      value={newEmpTitle}
                      onChange={(e) => setNewEmpTitle(e.target.value)}
                      placeholder="e.g. IT Executive"
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8F2] border border-[#E2DDD1] text-[13px] text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
                    />
                  </div>
                </div>

                <div>
                  <div className="text-[12px] font-semibold text-[#334155] mb-2">
                    Annual Leave Quotas
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {LEAVE_TYPES_ORDER.map((type) => (
                      <div key={type}>
                        <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                          {LEAVE_TYPE_META[type].label}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={365}
                          value={newEmpQuotas[type]}
                          onChange={(e) =>
                            setNewEmpQuotas((prev) => ({
                              ...prev,
                              [type]: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-[#FAF8F2] border border-[#E2DDD1] text-[13px] tabular-nums text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddEmpForm(false)}
                    className="px-4 py-2 rounded-lg bg-white border border-[#E2DDD1] text-[13px] font-medium text-[#475569] hover:bg-[#FAF8F2] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <motion.button
                    type="submit"
                    whileHover={{ y: -1, scale: 1.015 }}
                    whileTap={{ scale: 0.97 }}
                    className="px-4 py-2 rounded-lg bg-[#C49635] hover:bg-[#B38628] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                  >
                    Save Employee
                  </motion.button>
                </div>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

interface PublicHolidaysSectionProps {
  holidays: PublicHoliday[];
  onAddHoliday: (holiday: PublicHoliday) => void;
  onRemoveHoliday: (date: string) => void;
}

export const PublicHolidaysSection: React.FC<PublicHolidaysSectionProps> = ({
  holidays,
  onAddHoliday,
  onRemoveHoliday,
}) => {
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayName, setNewHolidayName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHolidayDate || !newHolidayName.trim()) return;
    onAddHoliday({ date: newHolidayDate, name: newHolidayName.trim() });
    setNewHolidayDate('');
    setNewHolidayName('');
  };

  return (
    <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 space-y-2.5">
        <div className="text-[13px] font-semibold text-[#0F1E36] mb-2">
          Configured public holidays
        </div>
        {holidays
          .slice()
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((h) => (
            <div
              key={h.date}
              className="flex items-center justify-between rounded-xl bg-[#FAF8F2] border border-[#EAE5D9] px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="w-3 h-3 rounded-sm bg-[#FBF0CE] border border-[#EAD8A3] shrink-0" />
                <div>
                  <div className="text-[13.5px] font-semibold text-[#0F1E36]">{h.name}</div>
                  <div className="text-[12px] text-[#64748B] tabular-nums">
                    {formatShortDate(h.date)} ({h.date})
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onRemoveHoliday(h.date)}
                className="p-1.5 text-[#64748B] hover:text-[#B91C1C] transition-colors cursor-pointer"
                title="Remove holiday"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 bg-[#FAF8F2] border border-[#EAE5D9] rounded-xl p-5 space-y-3.5 self-start"
      >
        <div className="text-[14px] font-semibold text-[#0F1E36]">Add public holiday</div>
        <div>
          <label className="block text-[12px] font-medium text-[#475569] mb-1">
            Holiday name
          </label>
          <input
            type="text"
            required
            value={newHolidayName}
            onChange={(e) => setNewHolidayName(e.target.value)}
            placeholder="e.g. Independence Day"
            className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2DDD1] text-[13px] text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
          />
        </div>
        <div>
          <label className="block text-[12px] font-medium text-[#475569] mb-1">Date</label>
          <input
            type="date"
            required
            value={newHolidayDate}
            onChange={(e) => setNewHolidayDate(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2DDD1] text-[13px] text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
          />
        </div>
        <motion.button
          type="submit"
          whileHover={{ y: -1, scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-[#C49E48] hover:bg-[#B58F3A] text-[#111827] text-[13px] font-semibold transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add holiday
        </motion.button>
      </form>
    </div>
  );
};
