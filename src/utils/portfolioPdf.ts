import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import { LEAVE_TYPES_ORDER, LEAVE_TYPE_META } from '../data/seedData';
import { Employee, LeaveRequest } from '../types/leave';
import {
  EmployeeMonthlyAttendanceSummary,
  formatTime12h,
} from './attendanceHelpers';
import {
  calculateEmployeeBalances,
  formatRequestDateRange,
  formatShortDate,
} from './leaveHelpers';
import { getHydratedEmployeeProfile } from './employeeProfileDefaults';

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

export async function downloadEmployeePortfolioPdf(
  emp: Employee,
  requests: LeaveRequest[],
  hrRemark: string,
  attendanceSummary?: EmployeeMonthlyAttendanceSummary
): Promise<void> {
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

  const approvedDays = empRequests
    .filter((r) => r.status === 'approved')
    .reduce((sum, r) => sum + r.daysCount, 0);
  const pendingDays = empRequests
    .filter((r) => r.status === 'pending_lead' || r.status === 'with_hr')
    .reduce((sum, r) => sum + r.daysCount, 0);
  const declinedCount = empRequests.filter((r) => r.status === 'declined').length;
  const replaceCount = empRequests.filter(
    (r) => r.mode === 'replace' && r.status !== 'declined'
  ).length;

  const balanceRowsHtml = LEAVE_TYPES_ORDER.map((type, index) => {
    const meta = LEAVE_TYPE_META[type];
    const b = empBalances[type];
    const borderTop = index === 0 ? '' : 'border-top:1px solid #F1EDE4;';
    return `
      <tr style="${borderTop}">
        <td style="padding:11px 16px;font-size:13px;font-weight:600;color:#0F1E36;">
          <span style="display:inline-flex;align-items:center;gap:8px;">
            <span style="display:inline-block;width:9px;height:9px;border-radius:9999px;background:${meta.dotColor};"></span>
            <span>${escapeHtml(meta.label)}</span>
          </span>
        </td>
        <td style="padding:11px 16px;font-size:13px;text-align:right;color:#475569;font-variant-numeric:tabular-nums;">${b.hasLimit ? b.total : '—'}</td>
        <td style="padding:11px 16px;font-size:13px;text-align:right;font-weight:600;color:#0F1E36;font-variant-numeric:tabular-nums;">${b.taken}</td>
        <td style="padding:11px 16px;font-size:13px;text-align:right;color:#9A6B16;font-variant-numeric:tabular-nums;">${b.pending}</td>
        <td style="padding:11px 16px;font-size:13px;text-align:right;font-weight:700;color:#0E7C5B;font-variant-numeric:tabular-nums;">${b.hasLimit ? b.left : `${b.taken} taken`}</td>
      </tr>
    `;
  }).join('');

  const monthCellsHtml = MONTHS_SHORT.map((month, idx) => {
    const data = monthlyCounts[idx];
    const hasActivity = data.approved > 0 || data.pending > 0;
    const boxStyle = hasActivity
      ? 'background:#FEF2F2;border:1px solid #FECACA;'
      : 'background:#FAF8F2;border:1px solid #EAE5D9;';
    const numColor = hasActivity ? '#B91C1C' : '#0F1E36';
    const subLabel = data.pending > 0 ? `+${data.pending} pend` : 'days';
    return `
      <div style="${boxStyle}border-radius:12px;padding:10px 6px;text-align:center;">
        <div style="font-size:11px;font-weight:600;color:#64748B;">${month}</div>
        <div style="font-family:'Fraunces',Georgia,serif;font-size:18px;font-weight:700;color:${numColor};margin-top:4px;line-height:1;font-variant-numeric:tabular-nums;">${data.approved}</div>
        <div style="font-size:10px;color:#64748B;margin-top:4px;font-variant-numeric:tabular-nums;">${subLabel}</div>
      </div>
    `;
  }).join('');

  const ledgerRowsHtml =
    empRequests.length === 0
      ? `<tr><td colspan="5" style="padding:22px;text-align:center;font-size:13px;color:#64748B;">No leave requests recorded for ${escapeHtml(emp.name)} yet.</td></tr>`
      : empRequests
          .map((req, index) => {
            const meta = LEAVE_TYPE_META[req.leaveType];
            const borderTop = index === 0 ? '' : 'border-top:1px solid #F1EDE4;';
            const statusBg =
              req.status === 'approved'
                ? '#E5F5EE'
                : req.status === 'with_hr'
                ? '#F6EFE0'
                : req.status === 'pending_lead'
                ? '#EBF0FA'
                : '#FEE2E2';
            const statusColor =
              req.status === 'approved'
                ? '#0E7C5B'
                : req.status === 'with_hr'
                ? '#9A6B16'
                : req.status === 'pending_lead'
                ? '#1D4ED8'
                : '#B91C1C';
            const statusLabel =
              req.status === 'approved'
                ? 'Approved'
                : req.status === 'with_hr'
                ? 'With HR'
                : req.status === 'pending_lead'
                ? 'With lead'
                : 'Declined';

            const noteParts: string[] = [];
            if (req.leadNote) noteParts.push(`Lead: ${escapeHtml(req.leadNote)}`);
            if (req.hrNote) noteParts.push(`HR: ${escapeHtml(req.hrNote)}`);

            return `
              <tr style="${borderTop}">
                <td style="padding:11px 14px;font-size:12.5px;font-weight:500;color:#0F1E36;white-space:nowrap;vertical-align:top;">
                  ${escapeHtml(formatRequestDateRange(req.dates))}
                </td>
                <td style="padding:11px 14px;font-size:12.5px;white-space:nowrap;vertical-align:top;">
                  <span style="display:inline-flex;align-items:center;gap:6px;font-weight:500;color:#0F1E36;">
                    <span style="display:inline-block;width:8px;height:8px;border-radius:9999px;background:${meta.dotColor};"></span>
                    <span>${escapeHtml(meta.label)}</span>
                  </span>
                  ${
                    req.mode === 'replace'
                      ? `<span style="margin-left:6px;padding:2px 6px;border-radius:4px;background:#FBF0CE;color:#9A7422;font-size:10.5px;font-weight:600;">Replace</span>`
                      : ''
                  }
                </td>
                <td style="padding:11px 14px;font-size:12.5px;text-align:right;font-weight:600;color:#0F1E36;font-variant-numeric:tabular-nums;vertical-align:top;">
                  ${req.daysCount}
                </td>
                <td style="padding:11px 14px;font-size:12.5px;color:#334155;vertical-align:top;">
                  <div>${escapeHtml(req.reason)}</div>
                  ${
                    req.coveringOfficerName
                      ? `<div style="font-size:11px;color:#0F1E36;font-weight:500;margin-top:2px;">Covering Officer: ${escapeHtml(req.coveringOfficerName)}</div>`
                      : ''
                  }
                  ${
                    req.replaceDutyDate
                      ? `<div style="font-size:11px;color:#9A7422;margin-top:2px;">Duty worked: ${escapeHtml(formatShortDate(req.replaceDutyDate))}</div>`
                      : ''
                  }
                  ${
                    noteParts.length > 0
                      ? `<div style="font-size:11px;color:#64748B;margin-top:2px;">${noteParts.join(' · ')}</div>`
                      : ''
                  }
                </td>
                <td style="padding:11px 14px;white-space:nowrap;vertical-align:top;">
                  <span style="display:inline-block;padding:3px 10px;border-radius:9999px;font-size:11px;font-weight:600;background:${statusBg};color:${statusColor};">
                    ${escapeHtml(statusLabel)}
                  </span>
                </td>
              </tr>
            `;
          })
          .join('');

  const remarkText = hrRemark.trim()
    ? escapeHtml(hrRemark.trim())
    : '<span style="color:#94A3B8;">No annual review remarks recorded yet.</span>';

  const container = document.createElement('div');
  container.setAttribute('aria-hidden', 'true');
  container.style.position = 'fixed';
  container.style.left = '-10000px';
  container.style.top = '0';
  container.style.width = '880px';
  container.style.background = '#FFFFFF';
  container.style.fontFamily =
    '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  container.style.color = '#0F1E36';
  container.style.zIndex = '-1';

  const branchLabel = emp.branch || 'Mohakhali Branch';
  const profile = getHydratedEmployeeProfile(emp);
  const verifiedDocs = profile.documents.filter((d) => d.status === 'Verified').length;

  const attendanceBlockHtml = attendanceSummary
    ? `
        <div style="margin-bottom:22px;background:#FAF8F2;border:1px solid #EAE4D7;border-radius:12px;padding:14px 16px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
            <div style="font-size:13px;font-weight:700;color:#071A3C;">Official Attendance &amp; Punctuality (${escapeHtml(attendanceSummary.month)})</div>
            <div style="font-size:12px;color:#64748B;font-variant-numeric:tabular-nums;">
              Office: 8:15 AM – 4:15 PM · Avg In: ${attendanceSummary.avgInTime ? escapeHtml(formatTime12h(attendanceSummary.avgInTime)) : '—'}
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;text-align:center;">
            <div style="background:#FFFFFF;border:1px solid #EAE5DA;border-radius:8px;padding:8px;">
              <div style="font-size:11px;color:#64748B;">Present Days</div>
              <div style="font-size:17px;font-weight:700;color:#071A3C;font-variant-numeric:tabular-nums;margin-top:2px;">${attendanceSummary.presentDays}</div>
            </div>
            <div style="background:#FFFFFF;border:1px solid #EAE5DA;border-radius:8px;padding:8px;">
              <div style="font-size:11px;color:#64748B;">On Time (≤8:15 AM)</div>
              <div style="font-size:17px;font-weight:700;color:#0E7C5B;font-variant-numeric:tabular-nums;margin-top:2px;">${attendanceSummary.onTimeDays}</div>
            </div>
            <div style="background:#FFFFFF;border:1px solid #EAE5DA;border-radius:8px;padding:8px;">
              <div style="font-size:11px;color:#64748B;">Late (8:16+)</div>
              <div style="font-size:17px;font-weight:700;color:#B91C1C;font-variant-numeric:tabular-nums;margin-top:2px;">${attendanceSummary.lateDays}</div>
            </div>
          </div>
        </div>
      `
    : '';

  container.innerHTML = `
    <div style="width:880px;background:#FFFFFF;border:1px solid #E2DDD1;border-radius:16px;overflow:hidden;box-sizing:border-box;">
      <!-- Navy Header matching modal -->
      <div style="background:#061A3A;padding:22px 26px;color:#FFFFFF;display:flex;align-items:center;justify-content:space-between;gap:20px;">
        <div>
          <div style="font-size:10.5px;font-weight:700;letter-spacing:0.12em;color:#C8A04B;text-transform:uppercase;">
            OFFICIAL EMPLOYEE DOSSIER · ${escapeHtml(branchLabel)} · ${escapeHtml(profile.employmentStatus.toUpperCase())} (${escapeHtml(profile.employmentType.toUpperCase())})
          </div>
          <div style="display:flex;align-items:center;gap:12px;margin-top:8px;">
            <div style="width:42px;height:42px;border-radius:9999px;background:rgba(255,255,255,0.15);color:#FFFFFF;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
              ${escapeHtml(emp.initials)}
            </div>
            <div>
              <div style="font-family:'Fraunces',Georgia,serif;font-size:22px;font-weight:700;line-height:1.2;color:#FFFFFF;">
                ${escapeHtml(emp.name)}
              </div>
              <div style="font-size:12.5px;color:#A8B7CE;margin-top:2px;font-variant-numeric:tabular-nums;">
                ${escapeHtml(emp.id)} · ${escapeHtml(emp.title)} · ${escapeHtml(emp.department)}
              </div>
            </div>
          </div>
        </div>

        <div style="display:flex;align-items:center;gap:16px;text-align:right;flex-shrink:0;">
          <div>
            <div style="font-size:11px;color:#A8B7CE;">Approved Days Off</div>
            <div style="font-family:'Fraunces',Georgia,serif;font-size:24px;font-weight:700;color:#FFFFFF;line-height:1.15;margin-top:2px;font-variant-numeric:tabular-nums;">
              ${approvedDays}
            </div>
          </div>
          <div style="width:1px;height:32px;background:rgba(255,255,255,0.18);"></div>
          <div>
            <div style="font-size:11px;color:#A8B7CE;">Verified Docs</div>
            <div style="font-family:'Fraunces',Georgia,serif;font-size:24px;font-weight:700;color:#C8A04B;line-height:1.15;margin-top:2px;font-variant-numeric:tabular-nums;">
              ${verifiedDocs}/${profile.documents.length}
            </div>
          </div>
        </div>
      </div>

      <!-- Body matching modal -->
      <div style="padding:24px 26px;background:#FFFFFF;">
        <!-- Official Employee Dossier Grid -->
        <div style="margin-bottom:22px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;background:#FAF8F2;border:1px solid #EAE5DA;border-radius:12px;padding:12px 14px;font-size:12px;">
          <div>
            <div style="color:#64748B;font-size:10.5px;">Employee ID &amp; User</div>
            <div style="font-weight:700;color:#0F1E36;margin-top:2px;font-variant-numeric:tabular-nums;">${escapeHtml(emp.id)} · ${escapeHtml(profile.systemUserId)}</div>
          </div>
          <div>
            <div style="color:#64748B;font-size:10.5px;">Joining &amp; Probation</div>
            <div style="font-weight:700;color:#0F1E36;margin-top:2px;font-variant-numeric:tabular-nums;">${escapeHtml(profile.joiningDate)}</div>
          </div>
          <div>
            <div style="color:#64748B;font-size:10.5px;">Reporting Lead</div>
            <div style="font-weight:700;color:#0F1E36;margin-top:2px;">${escapeHtml(emp.teamLeadName || 'Team Leader')}</div>
          </div>
          <div>
            <div style="color:#64748B;font-size:10.5px;">Official Email</div>
            <div style="font-weight:600;color:#0F1E36;margin-top:2px;">${escapeHtml(profile.officialEmail)}</div>
          </div>
          <div>
            <div style="color:#64748B;font-size:10.5px;">Phone &amp; Emergency</div>
            <div style="font-weight:600;color:#0F1E36;margin-top:2px;font-variant-numeric:tabular-nums;">${escapeHtml(profile.personalPhone)}</div>
          </div>
          <div>
            <div style="color:#64748B;font-size:10.5px;">Highest Education</div>
            <div style="font-weight:600;color:#0F1E36;margin-top:2px;">${escapeHtml(profile.highestQualification)} (${escapeHtml(profile.institution)})</div>
          </div>
          <div>
            <div style="color:#64748B;font-size:10.5px;">Assigned Assets</div>
            <div style="font-weight:600;color:#0F1E36;margin-top:2px;">${profile.assets.map((a) => escapeHtml(a.itemName.split(' ')[0])).join(', ')} (${profile.assets.length})</div>
          </div>
          <div>
            <div style="color:#64748B;font-size:10.5px;">Office Branch</div>
            <div style="font-weight:700;color:#0F1E36;margin-top:2px;">${escapeHtml(branchLabel)}</div>
          </div>
        </div>
        ${attendanceBlockHtml}
        <!-- Annual Leave Entitlement & Summary -->
        <div style="margin-bottom:24px;">
          <div style="font-size:13.5px;font-weight:600;color:#071A3C;margin-bottom:10px;display:flex;align-items:center;gap:8px;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#C49E48" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path>
              <path d="M14 2v4a2 2 0 0 0 2 2h4"></path>
              <path d="M10 9H8"></path>
              <path d="M16 13H8"></path>
              <path d="M16 17H8"></path>
            </svg>
            <span>Annual Leave Entitlement &amp; Summary</span>
          </div>
          <div style="border:1px solid #EAE5DA;border-radius:12px;overflow:hidden;">
            <table style="width:100%;border-collapse:collapse;text-align:left;">
              <thead>
                <tr style="background:#FAF8F2;border-bottom:1px solid #EAE5DA;font-size:12px;font-weight:600;color:#64748B;">
                  <th style="padding:10px 16px;">Leave Type</th>
                  <th style="padding:10px 16px;text-align:right;">Annual Quota</th>
                  <th style="padding:10px 16px;text-align:right;">Approved Taken</th>
                  <th style="padding:10px 16px;text-align:right;">Pending</th>
                  <th style="padding:10px 16px;text-align:right;">Remaining</th>
                </tr>
              </thead>
              <tbody>
                ${balanceRowsHtml}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Year-Round Monthly Breakdown (2026) -->
        <div style="margin-bottom:24px;">
          <div style="font-size:13.5px;font-weight:600;color:#071A3C;margin-bottom:10px;">
            Year-Round Monthly Breakdown (2026)
          </div>
          <div style="display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:8px;">
            ${monthCellsHtml}
          </div>
        </div>

        <!-- Complete Leave Activity Ledger -->
        <div style="margin-bottom:24px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
            <div style="font-size:13.5px;font-weight:600;color:#071A3C;">
              Complete Leave Activity Ledger (${empRequests.length})
            </div>
            <div style="font-size:12px;color:#64748B;font-variant-numeric:tabular-nums;">
              Replace: ${replaceCount} · Pending: ${pendingDays}d · Declined: ${declinedCount}
            </div>
          </div>
          <div style="border:1px solid #EAE5DA;border-radius:12px;overflow:hidden;">
            <table style="width:100%;border-collapse:collapse;text-align:left;">
              <thead>
                <tr style="background:#FAF8F2;border-bottom:1px solid #EAE5DA;font-size:12px;font-weight:600;color:#64748B;">
                  <th style="padding:10px 14px;">Dates</th>
                  <th style="padding:10px 14px;">Leave Type</th>
                  <th style="padding:10px 14px;text-align:right;">Days</th>
                  <th style="padding:10px 14px;">Reason &amp; Notes</th>
                  <th style="padding:10px 14px;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${ledgerRowsHtml}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Portfolio Remarks & Annual Review Notes -->
        <div style="background:#FAF8F2;border:1px solid #EAE4D7;border-radius:12px;padding:16px;">
          <div style="font-size:13px;font-weight:600;color:#0F1E36;margin-bottom:8px;">
            Portfolio Remarks &amp; Annual Review Notes
          </div>
          <div style="background:#FFFFFF;border:1px solid #E2DDD1;border-radius:8px;padding:10px 14px;font-size:13px;line-height:1.5;color:#0F1E36;min-height:44px;">
            ${remarkText}
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(container);

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#FFFFFF',
      logging: false,
      windowWidth: 880,
    });

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 10;
    const usableWidth = pageWidth - margin * 2;
    const usableHeight = pageHeight - margin * 2;

    const totalImgHeightMm = (canvas.height * usableWidth) / canvas.width;

    if (totalImgHeightMm <= usableHeight) {
      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', margin, margin, usableWidth, totalImgHeightMm, undefined, 'FAST');
    } else {
      // Multi-page clean slicing for long leave ledgers
      const pxPerMm = canvas.width / usableWidth;
      const pageSlicePx = Math.floor(usableHeight * pxPerMm);
      let yOffsetPx = 0;
      let pageIndex = 0;

      while (yOffsetPx < canvas.height) {
        const sliceHeightPx = Math.min(pageSlicePx, canvas.height - yOffsetPx);
        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = canvas.width;
        pageCanvas.height = sliceHeightPx;
        const ctx = pageCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
          ctx.drawImage(
            canvas,
            0,
            yOffsetPx,
            canvas.width,
            sliceHeightPx,
            0,
            0,
            canvas.width,
            sliceHeightPx
          );
        }

        const sliceHeightMm = sliceHeightPx / pxPerMm;
        const sliceImg = pageCanvas.toDataURL('image/png');
        if (pageIndex > 0) {
          pdf.addPage();
        }
        pdf.addImage(sliceImg, 'PNG', margin, margin, usableWidth, sliceHeightMm, undefined, 'FAST');
        yOffsetPx += sliceHeightPx;
        pageIndex += 1;
      }
    }

    const safeName = emp.name.replace(/[^a-z0-9]+/gi, '_');
    pdf.save(`${emp.id}_${safeName}_Leave_Portfolio_2026.pdf`);
  } finally {
    document.body.removeChild(container);
  }
}
