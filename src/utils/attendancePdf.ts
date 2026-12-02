import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import {
  AttendanceRecord,
  Employee,
  LeaveRequest,
  PublicHoliday,
} from '../types/leave';
import {
  calcDurationLabel,
  classifyInTime,
  computeEmployeeMonthlySummary,
  EmployeeMonthlyAttendanceSummary,
  formatTime12h,
  formatYearMonthLabel,
  getMonthDates,
  getWeekdayShort,
} from './attendanceHelpers';
import { formatShortDate, isSundayIso } from './leaveHelpers';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function captureElementToCanvas(el: HTMLElement): Promise<HTMLCanvasElement> {
  document.body.appendChild(el);
  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    return await html2canvas(el, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#FFFFFF',
      logging: false,
      windowWidth: 920,
    });
  } finally {
    document.body.removeChild(el);
  }
}

export async function downloadMonthlyAttendanceSummaryPdf(params: {
  month: string;
  employees: Employee[];
  records: AttendanceRecord[];
  requests: LeaveRequest[];
  holidays: PublicHoliday[];
  departmentLabel?: string;
}): Promise<void> {
  const { month, employees, records, requests, holidays, departmentLabel } = params;
  const monthLabel = formatYearMonthLabel(month);

  const summaries: EmployeeMonthlyAttendanceSummary[] = employees.map((emp) =>
    computeEmployeeMonthlySummary(emp, month, records, requests, holidays)
  );

  const totals = summaries.reduce(
    (acc, s) => {
      acc.present += s.presentDays;
      acc.onTime += s.onTimeDays;
      acc.within15 += s.within15Days;
      acc.late += s.lateDays;
      acc.leave += s.leaveDays;
      return acc;
    },
    { present: 0, onTime: 0, within15: 0, late: 0, leave: 0 }
  );

  const overallRate =
    totals.present > 0 ? Math.round((totals.onTime / totals.present) * 100) : 0;

  // Paginate cleanly so no table row gets cut across pages
  const FIRST_PAGE_ROWS = 15;
  const NEXT_PAGE_ROWS = 22;
  const chunks: EmployeeMonthlyAttendanceSummary[][] = [];
  if (summaries.length <= FIRST_PAGE_ROWS) {
    chunks.push(summaries);
  } else {
    chunks.push(summaries.slice(0, FIRST_PAGE_ROWS));
    for (let i = FIRST_PAGE_ROWS; i < summaries.length; i += NEXT_PAGE_ROWS) {
      chunks.push(summaries.slice(i, i + NEXT_PAGE_ROWS));
    }
  }

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const margin = 10;
  const usableWidth = pageWidth - margin * 2;

  for (let pageIdx = 0; pageIdx < chunks.length; pageIdx++) {
    const chunk = chunks[pageIdx];
    const isFirst = pageIdx === 0;
    const isLast = pageIdx === chunks.length - 1;

    const rowsHtml = chunk
      .map((s, idx) => {
        const borderTop = idx === 0 ? '' : 'border-top:1px solid #F1EDE4;';
        const rateColor =
          s.punctualityPercent >= 80
            ? '#0E7C5B'
            : s.punctualityPercent >= 55
            ? '#9A6B16'
            : '#B91C1C';
        return `
          <tr style="${borderTop}">
            <td style="padding:9px 12px;">
              <div style="font-size:12.5px;font-weight:600;color:#0F1E36;">${escapeHtml(s.employee.name)}</div>
              <div style="font-size:11px;color:#64748B;">${escapeHtml(s.employee.id)} · ${escapeHtml(s.employee.department)}</div>
            </td>
            <td style="padding:9px 10px;text-align:right;font-size:12.5px;font-weight:600;color:#0F1E36;font-variant-numeric:tabular-nums;">${s.presentDays}</td>
            <td style="padding:9px 10px;text-align:right;font-size:12.5px;font-weight:700;color:#0E7C5B;font-variant-numeric:tabular-nums;">${s.onTimeDays}</td>
            <td style="padding:9px 10px;text-align:right;font-size:12.5px;font-weight:700;color:#9A6B16;font-variant-numeric:tabular-nums;">${s.within15Days}</td>
            <td style="padding:9px 10px;text-align:right;font-size:12.5px;font-weight:700;color:#B91C1C;font-variant-numeric:tabular-nums;">${s.lateDays}</td>
            <td style="padding:9px 10px;text-align:right;font-size:12.5px;color:#475569;font-variant-numeric:tabular-nums;">${s.leaveDays}</td>
            <td style="padding:9px 10px;font-size:11.5px;color:#334155;font-variant-numeric:tabular-nums;white-space:nowrap;">
              ${s.avgInTime ? formatTime12h(s.avgInTime) : '—'} / ${s.avgOutTime ? formatTime12h(s.avgOutTime) : '—'}
            </td>
            <td style="padding:9px 12px;text-align:right;font-size:12.5px;font-weight:700;color:${rateColor};font-variant-numeric:tabular-nums;">
              ${s.punctualityPercent}%
            </td>
          </tr>
        `;
      })
      .join('');

    const wrapper = document.createElement('div');
    wrapper.setAttribute('aria-hidden', 'true');
    wrapper.style.position = 'fixed';
    wrapper.style.left = '-10000px';
    wrapper.style.top = '0';
    wrapper.style.width = '920px';
    wrapper.style.background = '#FFFFFF';
    wrapper.style.fontFamily =
      '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    wrapper.style.color = '#0F1E36';

    wrapper.innerHTML = `
      <div style="width:920px;background:#FFFFFF;border:1px solid #E2DDD1;border-radius:16px;overflow:hidden;">
        ${
          isFirst
            ? `
          <div style="background:#061A3A;padding:22px 26px;color:#FFFFFF;display:flex;align-items:center;justify-content:space-between;gap:20px;">
            <div>
              <div style="font-size:10.5px;font-weight:700;letter-spacing:0.12em;color:#C8A04B;text-transform:uppercase;">
                EDU-LEAVE HR ATTENDANCE REPORT · ${escapeHtml(monthLabel.toUpperCase())}
              </div>
              <div style="font-family:'Fraunces',Georgia,serif;font-size:24px;font-weight:700;margin-top:4px;color:#FFFFFF;">
                Monthly Staff Attendance &amp; Punctuality Ledger
              </div>
              <div style="font-size:12px;color:#A8B7CE;margin-top:4px;">
                ${departmentLabel ? `Department: ${escapeHtml(departmentLabel)} · ` : ''}${employees.length} Staff · Rules: 7:00–8:00 AM On Time · 8:01–8:15 AM Within 15m · 8:16 AM+ Late
              </div>
            </div>
            <div style="text-align:right;flex-shrink:0;">
              <div style="font-size:11px;color:#A8B7CE;">Overall On-Time Rate</div>
              <div style="font-family:'Fraunces',Georgia,serif;font-size:28px;font-weight:700;color:#C8A04B;line-height:1.1;margin-top:2px;font-variant-numeric:tabular-nums;">
                ${overallRate}%
              </div>
            </div>
          </div>

          <div style="padding:18px 26px 8px;display:grid;grid-template-columns:repeat(4,1fr);gap:12px;">
            <div style="background:#FAF8F2;border:1px solid #EAE5D9;border-radius:12px;padding:12px 14px;">
              <div style="font-size:11px;color:#64748B;font-weight:600;">On Time (7:00–8:00 AM)</div>
              <div style="font-family:'Fraunces',Georgia,serif;font-size:22px;font-weight:700;color:#0E7C5B;margin-top:4px;font-variant-numeric:tabular-nums;">${totals.onTime}</div>
            </div>
            <div style="background:#FAF8F2;border:1px solid #EAE5D9;border-radius:12px;padding:12px 14px;">
              <div style="font-size:11px;color:#64748B;font-weight:600;">Within 15 Min (8:01–8:15)</div>
              <div style="font-family:'Fraunces',Georgia,serif;font-size:22px;font-weight:700;color:#9A6B16;margin-top:4px;font-variant-numeric:tabular-nums;">${totals.within15}</div>
            </div>
            <div style="background:#FAF8F2;border:1px solid #EAE5D9;border-radius:12px;padding:12px 14px;">
              <div style="font-size:11px;color:#64748B;font-weight:600;">Late (8:16 AM+)</div>
              <div style="font-family:'Fraunces',Georgia,serif;font-size:22px;font-weight:700;color:#B91C1C;margin-top:4px;font-variant-numeric:tabular-nums;">${totals.late}</div>
            </div>
            <div style="background:#FAF8F2;border:1px solid #EAE5D9;border-radius:12px;padding:12px 14px;">
              <div style="font-size:11px;color:#64748B;font-weight:600;">Total Present Check-Ins</div>
              <div style="font-family:'Fraunces',Georgia,serif;font-size:22px;font-weight:700;color:#071A3C;margin-top:4px;font-variant-numeric:tabular-nums;">${totals.present}</div>
            </div>
          </div>
          `
            : `
          <div style="background:#061A3A;padding:14px 26px;color:#FFFFFF;display:flex;align-items:center;justify-content:space-between;">
            <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;color:#C8A04B;text-transform:uppercase;">
              MONTHLY ATTENDANCE REPORT · ${escapeHtml(monthLabel.toUpperCase())} (CONTINUED)
            </div>
            <div style="font-size:11.5px;color:#A8B7CE;font-variant-numeric:tabular-nums;">
              Page ${pageIdx + 1} of ${chunks.length}
            </div>
          </div>
          `
        }

        <div style="padding:16px 26px 22px;">
          <div style="border:1px solid #EAE5DA;border-radius:12px;overflow:hidden;">
            <table style="width:100%;border-collapse:collapse;text-align:left;">
              <thead>
                <tr style="background:#FAF8F2;border-bottom:1px solid #EAE5DA;font-size:11.5px;font-weight:600;color:#64748B;">
                  <th style="padding:10px 12px;">Employee</th>
                  <th style="padding:10px 10px;text-align:right;">Present</th>
                  <th style="padding:10px 10px;text-align:right;">On Time</th>
                  <th style="padding:10px 10px;text-align:right;">Within 15m</th>
                  <th style="padding:10px 10px;text-align:right;">Late</th>
                  <th style="padding:10px 10px;text-align:right;">Leave</th>
                  <th style="padding:10px 10px;">Avg In / Out</th>
                  <th style="padding:10px 12px;text-align:right;">On-Time %</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>

          ${
            isLast
              ? `
            <div style="margin-top:18px;display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:#64748B;">
              <span>Authorized by HR Office · Edu-Leave Attendance System</span>
              <span>Page ${pageIdx + 1} of ${chunks.length}</span>
            </div>
            `
              : ''
          }
        </div>
      </div>
    `;

    const canvas = await captureElementToCanvas(wrapper);
    const imgHeightMm = (canvas.height * usableWidth) / canvas.width;
    if (pageIdx > 0) pdf.addPage();
    pdf.addImage(
      canvas.toDataURL('image/png'),
      'PNG',
      margin,
      margin,
      usableWidth,
      imgHeightMm,
      undefined,
      'FAST'
    );
  }

  pdf.save(`Edu-Leave_Attendance_Report_${month}.pdf`);
}

export async function downloadEmployeeMonthlyAttendancePdf(params: {
  employee: Employee;
  month: string;
  records: AttendanceRecord[];
  requests: LeaveRequest[];
  holidays: PublicHoliday[];
}): Promise<void> {
  const { employee, month, records, requests, holidays } = params;
  const monthLabel = formatYearMonthLabel(month);
  const summary = computeEmployeeMonthlySummary(
    employee,
    month,
    records,
    requests,
    holidays
  );
  const monthDates = getMonthDates(month);
  const holidayMap = new Map(holidays.map((h) => [h.date, h.name]));
  const approvedLeaves = new Set<string>();
  for (const r of requests) {
    if (r.employeeId === employee.id && r.status === 'approved') {
      for (const d of r.dates) approvedLeaves.add(d);
    }
  }
  const recMap = new Map<string, AttendanceRecord>();
  for (const rec of records) {
    if (rec.employeeId === employee.id && rec.date.startsWith(month)) {
      recMap.set(rec.date, rec);
    }
  }

  // Split 30/31 days across 2 clean halves if needed so rows never slice
  const FIRST_DAYS = 18;
  const chunks: string[][] =
    monthDates.length <= FIRST_DAYS
      ? [monthDates]
      : [monthDates.slice(0, FIRST_DAYS), monthDates.slice(FIRST_DAYS)];

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const margin = 10;
  const usableWidth = pageWidth - margin * 2;

  for (let pageIdx = 0; pageIdx < chunks.length; pageIdx++) {
    const datesChunk = chunks[pageIdx];
    const isFirst = pageIdx === 0;
    const isLast = pageIdx === chunks.length - 1;

    const rowsHtml = datesChunk
      .map((iso, idx) => {
        const borderTop = idx === 0 ? '' : 'border-top:1px solid #F1EDE4;';
        const rec = recMap.get(iso);
        const holidayName = holidayMap.get(iso);
        const sunday = isSundayIso(iso);
        const onLeave = approvedLeaves.has(iso);

        let statusLabel = 'Not Logged';
        let badgeBg = '#F1F5F9';
        let badgeColor = '#64748B';

        if (rec && rec.inTime) {
          const st = classifyInTime(rec.inTime);
          if (st === 'on_time') {
            statusLabel = 'On Time (7:00–8:00)';
            badgeBg = '#E5F5EE';
            badgeColor = '#0E7C5B';
          } else if (st === 'within_15') {
            statusLabel = 'Within 15 Min';
            badgeBg = '#F6EFE0';
            badgeColor = '#9A6B16';
          } else {
            statusLabel = 'Late (8:16+)';
            badgeBg = '#FEE2E2';
            badgeColor = '#B91C1C';
          }
        } else if (onLeave) {
          statusLabel = 'Approved Leave';
          badgeBg = '#EBF0FA';
          badgeColor = '#1D4ED8';
        } else if (holidayName) {
          statusLabel = `Holiday: ${holidayName}`;
          badgeBg = '#FBF0CE';
          badgeColor = '#9A7422';
        } else if (sunday) {
          statusLabel = 'Weekly Off (Sun)';
          badgeBg = '#F8FAFC';
          badgeColor = '#94A3B8';
        }

        return `
          <tr style="${borderTop}">
            <td style="padding:8px 12px;font-size:12px;font-weight:600;color:#0F1E36;font-variant-numeric:tabular-nums;">${escapeHtml(formatShortDate(iso))}</td>
            <td style="padding:8px 12px;font-size:12px;color:#64748B;">${escapeHtml(getWeekdayShort(iso))}</td>
            <td style="padding:8px 12px;font-size:12px;font-weight:600;color:#0F1E36;font-variant-numeric:tabular-nums;">${rec?.inTime ? formatTime12h(rec.inTime) : '—'}</td>
            <td style="padding:8px 12px;font-size:12px;color:#334155;font-variant-numeric:tabular-nums;">${rec?.outTime ? formatTime12h(rec.outTime) : '—'}</td>
            <td style="padding:8px 12px;font-size:12px;color:#475569;font-variant-numeric:tabular-nums;">${rec?.inTime && rec?.outTime ? calcDurationLabel(rec.inTime, rec.outTime) : '—'}</td>
            <td style="padding:8px 12px;">
              <span style="display:inline-block;padding:3px 9px;border-radius:9999px;font-size:11px;font-weight:600;background:${badgeBg};color:${badgeColor};">
                ${escapeHtml(statusLabel)}
              </span>
            </td>
          </tr>
        `;
      })
      .join('');

    const wrapper = document.createElement('div');
    wrapper.setAttribute('aria-hidden', 'true');
    wrapper.style.position = 'fixed';
    wrapper.style.left = '-10000px';
    wrapper.style.top = '0';
    wrapper.style.width = '920px';
    wrapper.style.background = '#FFFFFF';
    wrapper.style.fontFamily =
      '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    wrapper.style.color = '#0F1E36';

    wrapper.innerHTML = `
      <div style="width:920px;background:#FFFFFF;border:1px solid #E2DDD1;border-radius:16px;overflow:hidden;">
        ${
          isFirst
            ? `
          <div style="background:#061A3A;padding:22px 26px;color:#FFFFFF;display:flex;align-items:center;justify-content:space-between;">
            <div>
              <div style="font-size:10.5px;font-weight:700;letter-spacing:0.12em;color:#C8A04B;text-transform:uppercase;">
                EMPLOYEE MONTHLY TIMECARD · ${escapeHtml(monthLabel.toUpperCase())}
              </div>
              <div style="font-family:'Fraunces',Georgia,serif;font-size:23px;font-weight:700;margin-top:4px;color:#FFFFFF;">
                ${escapeHtml(employee.name)}
              </div>
              <div style="font-size:12.5px;color:#A8B7CE;margin-top:2px;">
                ${escapeHtml(employee.id)} · ${escapeHtml(employee.title)} · ${escapeHtml(employee.department)}
              </div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px;color:#A8B7CE;">On-Time Punctuality</div>
              <div style="font-family:'Fraunces',Georgia,serif;font-size:26px;font-weight:700;color:#C8A04B;line-height:1.1;margin-top:2px;font-variant-numeric:tabular-nums;">
                ${summary.punctualityPercent}%
              </div>
            </div>
          </div>

          <div style="padding:18px 26px 8px;display:grid;grid-template-columns:repeat(5,1fr);gap:10px;">
            <div style="background:#FAF8F2;border:1px solid #EAE5D9;border-radius:10px;padding:10px 12px;">
              <div style="font-size:10.5px;color:#64748B;font-weight:600;">Present Days</div>
              <div style="font-family:'Fraunces',Georgia,serif;font-size:20px;font-weight:700;color:#071A3C;margin-top:2px;font-variant-numeric:tabular-nums;">${summary.presentDays}</div>
            </div>
            <div style="background:#FAF8F2;border:1px solid #EAE5D9;border-radius:10px;padding:10px 12px;">
              <div style="font-size:10.5px;color:#64748B;font-weight:600;">On Time (≤8:00)</div>
              <div style="font-family:'Fraunces',Georgia,serif;font-size:20px;font-weight:700;color:#0E7C5B;margin-top:2px;font-variant-numeric:tabular-nums;">${summary.onTimeDays}</div>
            </div>
            <div style="background:#FAF8F2;border:1px solid #EAE5D9;border-radius:10px;padding:10px 12px;">
              <div style="font-size:10.5px;color:#64748B;font-weight:600;">Within 15 Min</div>
              <div style="font-family:'Fraunces',Georgia,serif;font-size:20px;font-weight:700;color:#9A6B16;margin-top:2px;font-variant-numeric:tabular-nums;">${summary.within15Days}</div>
            </div>
            <div style="background:#FAF8F2;border:1px solid #EAE5D9;border-radius:10px;padding:10px 12px;">
              <div style="font-size:10.5px;color:#64748B;font-weight:600;">Late (8:16+)</div>
              <div style="font-family:'Fraunces',Georgia,serif;font-size:20px;font-weight:700;color:#B91C1C;margin-top:2px;font-variant-numeric:tabular-nums;">${summary.lateDays}</div>
            </div>
            <div style="background:#FAF8F2;border:1px solid #EAE5D9;border-radius:10px;padding:10px 12px;">
              <div style="font-size:10.5px;color:#64748B;font-weight:600;">Leave Days</div>
              <div style="font-family:'Fraunces',Georgia,serif;font-size:20px;font-weight:700;color:#1D4ED8;margin-top:2px;font-variant-numeric:tabular-nums;">${summary.leaveDays}</div>
            </div>
          </div>
          `
            : `
          <div style="background:#061A3A;padding:14px 26px;color:#FFFFFF;display:flex;align-items:center;justify-content:space-between;">
            <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;color:#C8A04B;text-transform:uppercase;">
              ${escapeHtml(employee.name.toUpperCase())} · ${escapeHtml(monthLabel.toUpperCase())} TIMECARD (CONT.)
            </div>
            <div style="font-size:11.5px;color:#A8B7CE;">Page ${pageIdx + 1} of ${chunks.length}</div>
          </div>
          `
        }

        <div style="padding:14px 26px 22px;">
          <div style="border:1px solid #EAE5DA;border-radius:12px;overflow:hidden;">
            <table style="width:100%;border-collapse:collapse;text-align:left;">
              <thead>
                <tr style="background:#FAF8F2;border-bottom:1px solid #EAE5DA;font-size:11.5px;font-weight:600;color:#64748B;">
                  <th style="padding:9px 12px;">Date</th>
                  <th style="padding:9px 12px;">Day</th>
                  <th style="padding:9px 12px;">In Time</th>
                  <th style="padding:9px 12px;">Out Time</th>
                  <th style="padding:9px 12px;">Worked</th>
                  <th style="padding:9px 12px;">Status</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>

          ${
            isLast
              ? `
            <div style="margin-top:24px;display:grid;grid-template-columns:1fr 1fr;gap:48px;">
              <div style="border-top:1px solid #94A3B8;padding-top:6px;font-size:11.5px;color:#475569;">
                Employee Signature (${escapeHtml(employee.name)})
              </div>
              <div style="border-top:1px solid #94A3B8;padding-top:6px;font-size:11.5px;color:#475569;">
                HR Office Authorization
              </div>
            </div>
            `
              : ''
          }
        </div>
      </div>
    `;

    const canvas = await captureElementToCanvas(wrapper);
    const imgHeightMm = (canvas.height * usableWidth) / canvas.width;
    if (pageIdx > 0) pdf.addPage();
    pdf.addImage(
      canvas.toDataURL('image/png'),
      'PNG',
      margin,
      margin,
      usableWidth,
      imgHeightMm,
      undefined,
      'FAST'
    );
  }

  const safeName = employee.name.replace(/[^a-z0-9]+/gi, '_');
  pdf.save(`${employee.id}_${safeName}_Attendance_${month}.pdf`);
}
