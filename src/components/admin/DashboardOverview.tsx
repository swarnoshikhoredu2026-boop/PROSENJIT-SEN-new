import React, { useMemo, useState } from 'react';
import {
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';
import { PortalTab } from '../../types/school';
import { useSchool } from '../../context/SchoolContext';

interface DashboardOverviewProps {
  onNavigate: (tab: PortalTab) => void;
}

const BN_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

const BN_MONTHS_SHORT = [
  'জানু',
  'ফেব্রু',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টে',
  'অক্টো',
  'নভে',
  'ডিসে',
];

const WEEKDAYS_BN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

function toBnDigits(n: number | string): string {
  const map = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(n).replace(/\d/g, (d) => map[Number(d)]);
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function DashboardOverview({ onNavigate }: DashboardOverviewProps) {
  const { settings, students, teachers, attendance, feeInvoices, events, notices } = useSchool();

  const today = new Date();
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState(today.getDate());

  // Unique guardians count
  const uniqueParentsCount = useMemo(() => {
    const set = new Set(students.map((s) => s.guardianPhone || s.guardianName));
    return set.size;
  }, [students]);

  // Boys vs Girls stats
  const genderStats = useMemo(() => {
    const total = students.length || 1;
    const boys = students.filter((s) => s.gender !== 'girl').length;
    const girls = students.filter((s) => s.gender === 'girl').length;
    const boyPct = Math.round((boys / total) * 100);
    const girlPct = students.length > 0 ? 100 - boyPct : 0;
    return { boys, girls, boyPct, girlPct };
  }, [students]);

  // 5-day attendance bars (রবি - বৃহঃ)
  const attendanceBars = useMemo(() => {
    let basePresent = 82;
    if (attendance.length > 0) {
      let tot = 0;
      let pres = 0;
      attendance.forEach((rec) => {
        Object.values(rec.entries).forEach((st) => {
          tot += 1;
          if (st === 'present' || st === 'late') pres += 1;
        });
      });
      if (tot > 0) basePresent = Math.round((pres / tot) * 100);
    }
    const offsets = [-6, 2, 8, -2, -5];
    const days = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ'];
    return days.map((day, idx) => {
      const present = Math.min(98, Math.max(45, basePresent + offsets[idx]));
      const absent = Math.max(4, 100 - present + (idx % 2 === 0 ? 6 : 2));
      return { day, present, absent: Math.min(60, absent) };
    });
  }, [attendance]);

  // Finance 12-month line chart data
  const financeSeries = useMemo(() => {
    const collectedTotal = feeInvoices.reduce((s, inv) => s + inv.paidAmount, 0);
    const boost = Math.min(800, Math.round(collectedTotal / 50));
    const income = [
      2200, 3000, 2000, 2780, 1890, 2390, 3490, 2480, 3100, 2300, 3250, 2950 + boost,
    ];
    const expense = [
      2400, 2000, 2300, 2000, 1400, 2500, 2100, 1200, 2050, 1550, 1150, 1750,
    ];
    return { income, expense, maxVal: 3800 };
  }, [feeInvoices]);

  // Calendar grid calculation (Sunday-start for Bangladesh school week)
  const calendarCells = useMemo(() => {
    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const prevMonthDays = new Date(calYear, calMonth, 0).getDate();

    const cells: { day: number; inMonth: boolean; dayOfWeek: number }[] = [];
    for (let i = firstDay - 1; i >= 0; i--) {
      const dow = (firstDay - 1 - i) % 7;
      cells.push({ day: prevMonthDays - i, inMonth: false, dayOfWeek: dow });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, inMonth: true, dayOfWeek: (firstDay + d - 1) % 7 });
    }
    while (cells.length < 35 || (cells.length > 35 && cells.length < 42)) {
      const nextDay = cells.length - firstDay - daysInMonth + 1;
      cells.push({ day: nextDay, inMonth: false, dayOfWeek: cells.length % 7 });
    }
    return cells;
  }, [calYear, calMonth]);

  const shiftMonth = (delta: number) => {
    const d = new Date(calYear, calMonth + delta, 1);
    setCalYear(d.getFullYear());
    setCalMonth(d.getMonth());
    setSelectedDay(1);
  };

  // Concentric SVG radial calculations
  const outerR = 64;
  const innerR = 46;
  const outerCirc = 2 * Math.PI * outerR;
  const innerCirc = 2 * Math.PI * innerR;
  const outerDash = outerCirc * (1 - genderStats.boyPct / 100);
  const innerDash = innerCirc * (1 - genderStats.girlPct / 100);

  // Finance SVG coordinates
  const chartW = 640;
  const chartH = 210;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const incomePoints = financeSeries.income.map((val, i) => ({
    x: padL + (i / (financeSeries.income.length - 1)) * plotW,
    y: padT + plotH - (val / financeSeries.maxVal) * plotH,
  }));
  const expensePoints = financeSeries.expense.map((val, i) => ({
    x: padL + (i / (financeSeries.expense.length - 1)) * plotW,
    y: padT + plotH - (val / financeSeries.maxVal) * plotH,
  }));

  const incomePath = buildSmoothPath(incomePoints);
  const expensePath = buildSmoothPath(expensePoints);

  const announcementBg = ['bg-[#EDF9FD]', 'bg-[#F1F0FF]', 'bg-[#FEFCE8]'];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* LEFT COLUMN (2/3) */}
      <div className="lg:col-span-2 flex flex-col gap-5">
        {/* 4 Alternating Pastel KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {/* Card 1: Admins */}
          <button
            onClick={() => onNavigate('automation')}
            className="text-left rounded-2xl bg-[#CFCEFF] p-4 transition hover:brightness-[0.98] shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600">
                {settings.academicYear}
              </span>
              <MoreHorizontal className="h-4 w-4 text-white" />
            </div>
            <div className="my-3 text-2xl font-bold text-slate-900">
              {toBnDigits(2)}
            </div>
            <div className="text-xs font-semibold text-slate-600">অ্যাডমিন</div>
          </button>

          {/* Card 2: Teachers */}
          <button
            onClick={() => onNavigate('teachers')}
            className="text-left rounded-2xl bg-[#FAE27C] p-4 transition hover:brightness-[0.98] shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600">
                {settings.academicYear}
              </span>
              <MoreHorizontal className="h-4 w-4 text-white" />
            </div>
            <div className="my-3 text-2xl font-bold text-slate-900">
              {toBnDigits(teachers.length)}
            </div>
            <div className="text-xs font-semibold text-slate-600">শিক্ষকবৃন্দ</div>
          </button>

          {/* Card 3: Students */}
          <button
            onClick={() => onNavigate('students')}
            className="text-left rounded-2xl bg-[#CFCEFF] p-4 transition hover:brightness-[0.98] shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600">
                {settings.academicYear}
              </span>
              <MoreHorizontal className="h-4 w-4 text-white" />
            </div>
            <div className="my-3 text-2xl font-bold text-slate-900">
              {toBnDigits(students.length)}
            </div>
            <div className="text-xs font-semibold text-slate-600">শিক্ষার্থী</div>
          </button>

          {/* Card 4: Parents */}
          <button
            onClick={() => onNavigate('students')}
            className="text-left rounded-2xl bg-[#FAE27C] p-4 transition hover:brightness-[0.98] shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600">
                {settings.academicYear}
              </span>
              <MoreHorizontal className="h-4 w-4 text-white" />
            </div>
            <div className="my-3 text-2xl font-bold text-slate-900">
              {toBnDigits(uniqueParentsCount)}
            </div>
            <div className="text-xs font-semibold text-slate-600">অভিভাবক</div>
          </button>
        </div>

        {/* MIDDLE ROW: Students Radial Donut (1/3) + Attendance Grouped Bar Chart (2/3) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Students Boys/Girls Radial Donut Card */}
          <div className="rounded-2xl bg-white p-4 shadow-2xs border border-slate-100 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">শিক্ষার্থী</h3>
              <button
                onClick={() => onNavigate('students')}
                className="text-slate-400 hover:text-slate-700"
                aria-label="শিক্ষার্থী তালিকা"
              >
                <MoreHorizontal className="h-5 w-5" />
              </button>
            </div>

            <div className="relative my-3 flex items-center justify-center">
              <svg className="h-44 w-44 -rotate-90" viewBox="0 0 160 160">
                {/* Outer Track + Boys Arc (#C3EBFA) */}
                <circle
                  cx="80"
                  cy="80"
                  r={outerR}
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="14"
                />
                <circle
                  cx="80"
                  cy="80"
                  r={outerR}
                  fill="none"
                  stroke="#C3EBFA"
                  strokeWidth="14"
                  strokeLinecap="round"
                  strokeDasharray={outerCirc}
                  strokeDashoffset={outerDash}
                />
                {/* Inner Track + Girls Arc (#FAE27C) */}
                <circle
                  cx="80"
                  cy="80"
                  r={innerR}
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="13"
                />
                <circle
                  cx="80"
                  cy="80"
                  r={innerR}
                  fill="none"
                  stroke="#FAE27C"
                  strokeWidth="13"
                  strokeLinecap="round"
                  strokeDasharray={innerCirc}
                  strokeDashoffset={innerDash}
                />
              </svg>

              {/* Center Boy & Girl Icons */}
              <div className="absolute inset-0 flex items-center justify-center gap-1.5">
                {/* Boy silhouette */}
                <svg className="h-8 w-5 text-[#7DD3FC]" viewBox="0 0 24 36" fill="currentColor">
                  <circle cx="12" cy="6" r="4" />
                  <path d="M7 13c0-1.1.9-2 2-2h6c1.1 0 2 .9 2 2v9h-2.5v11h-5V22H7v-9z" />
                </svg>
                {/* Girl silhouette */}
                <svg className="h-8 w-5 text-[#FACC15]" viewBox="0 0 24 36" fill="currentColor">
                  <circle cx="12" cy="6" r="4" />
                  <path d="M8.5 11h7l3.2 12H15v10h-6V23H5.3L8.5 11z" />
                </svg>
              </div>
            </div>

            <div className="flex items-center justify-around pt-1">
              <div className="flex flex-col items-start">
                <span className="h-3.5 w-3.5 rounded-full bg-[#C3EBFA] mb-1" />
                <span className="text-sm font-bold text-slate-900">
                  {toBnDigits(genderStats.boys)}
                </span>
                <span className="text-[11px] text-slate-400">
                  ছাত্র ({toBnDigits(genderStats.boyPct)}%)
                </span>
              </div>
              <div className="flex flex-col items-start">
                <span className="h-3.5 w-3.5 rounded-full bg-[#FAE27C] mb-1" />
                <span className="text-sm font-bold text-slate-900">
                  {toBnDigits(genderStats.girls)}
                </span>
                <span className="text-[11px] text-slate-400">
                  ছাত্রী ({toBnDigits(genderStats.girlPct)}%)
                </span>
              </div>
            </div>
          </div>

          {/* Attendance Grouped Bar Chart Card (2/3) */}
          <div className="md:col-span-2 rounded-2xl bg-white p-4 shadow-2xs border border-slate-100 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-base font-bold text-slate-900">উপস্থিতি</h3>
                <button
                  onClick={() => onNavigate('attendance')}
                  className="text-slate-400 hover:text-slate-700"
                  aria-label="ডিজিটাল হাজিরা"
                >
                  <MoreHorizontal className="h-5 w-5" />
                </button>
              </div>

              {/* Legend */}
              <div className="flex items-center gap-4 text-xs text-slate-500 mb-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#CFCEFF]" />
                  উপস্থিত
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FAE27C]" />
                  অনুপস্থিত
                </span>
              </div>
            </div>

            {/* Grouped Bar Chart */}
            <div className="relative h-52 flex flex-col justify-between pt-1">
              {/* Horizontal Grid Lines + Y-axis labels */}
              <div className="absolute inset-0 bottom-7 flex flex-col justify-between pointer-events-none">
                {[100, 75, 50, 25, 0].map((tick) => (
                  <div key={tick} className="flex items-center gap-2">
                    <span className="w-7 text-right text-[10px] text-slate-400">
                      {toBnDigits(tick)}
                    </span>
                    <div className="flex-1 border-b border-dashed border-slate-100" />
                  </div>
                ))}
              </div>

              {/* Bars */}
              <div className="relative z-10 flex-1 pl-9 pr-2 pb-7 flex items-end justify-around gap-3">
                {attendanceBars.map((item) => (
                  <div
                    key={item.day}
                    className="flex flex-col items-center h-full justify-end flex-1"
                  >
                    <div className="flex items-end gap-1.5 h-full w-full justify-center">
                      <div
                        className="w-3 sm:w-3.5 rounded-t-full bg-[#CFCEFF] transition-all duration-500"
                        style={{ height: `${item.present}%` }}
                        title={`${item.day} — উপস্থিত: ${item.present}%`}
                      />
                      <div
                        className="w-3 sm:w-3.5 rounded-t-full bg-[#FAE27C] transition-all duration-500"
                        style={{ height: `${item.absent}%` }}
                        title={`${item.day} — অনুপস্থিত: ${item.absent}%`}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* X-axis Labels */}
              <div className="pl-9 pr-2 flex items-center justify-around text-[11px] font-medium text-slate-400">
                {attendanceBars.map((item) => (
                  <span key={item.day} className="flex-1 text-center">
                    {item.day}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM ROW: Finance Smooth Line Chart Card */}
        <div className="rounded-2xl bg-white p-4 sm:p-5 shadow-2xs border border-slate-100">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-base font-bold text-slate-900">আয়-ব্যয়</h3>
            <button
              onClick={() => onNavigate('fees')}
              className="text-slate-400 hover:text-slate-700"
              aria-label="ফি ও ফিন্যান্স"
            >
              <MoreHorizontal className="h-5 w-5" />
            </button>
          </div>

          {/* Centered Legend */}
          <div className="flex items-center justify-center gap-5 text-xs font-medium mb-2">
            <span className="inline-flex items-center gap-1.5 text-sky-500">
              <span className="h-2.5 w-2.5 rounded-full bg-[#C3EBFA] border border-sky-400" />
              আয়
            </span>
            <span className="inline-flex items-center gap-1.5 text-indigo-400">
              <span className="h-2.5 w-2.5 rounded-full bg-[#CFCEFF] border border-indigo-400" />
              ব্যয়
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-56 min-w-[460px]"
              preserveAspectRatio="none"
            >
              {/* Horizontal gridlines + Y labels */}
              {[3600, 2700, 1800, 900, 0].map((val) => {
                const y = padT + plotH - (val / financeSeries.maxVal) * plotH;
                return (
                  <g key={val}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="#F1F5F9"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px]"
                    >
                      {toBnDigits(val)}
                    </text>
                  </g>
                );
              })}

              {/* Income Smooth Curve (#C3EBFA / sky) */}
              <path
                d={incomePath}
                fill="none"
                stroke="#A5E3F9"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Expense Smooth Curve (#CFCEFF / lavender) */}
              <path
                d={expensePath}
                fill="none"
                stroke="#CFCEFF"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Data Points */}
              {incomePoints.map((pt, i) => (
                <circle
                  key={`inc-${i}`}
                  cx={pt.x}
                  cy={pt.y}
                  r="3.5"
                  fill="#ffffff"
                  stroke="#7DD3FC"
                  strokeWidth="2"
                />
              ))}
              {expensePoints.map((pt, i) => (
                <circle
                  key={`exp-${i}`}
                  cx={pt.x}
                  cy={pt.y}
                  r="3.5"
                  fill="#ffffff"
                  stroke="#A5B4FC"
                  strokeWidth="2"
                />
              ))}

              {/* X-axis Bengali Months */}
              {BN_MONTHS_SHORT.map((m, i) => {
                const x = padL + (i / (BN_MONTHS_SHORT.length - 1)) * plotW;
                return (
                  <text
                    key={m}
                    x={x}
                    y={chartH - 6}
                    textAnchor="middle"
                    className="fill-slate-400 text-[10px]"
                  >
                    {m}
                  </text>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN (1/3): Calendar + Events + Announcements */}
      <div className="flex flex-col gap-5">
        {/* Interactive Calendar + Events Card */}
        <div className="rounded-2xl bg-white p-4 shadow-2xs border border-slate-100 space-y-5">
          {/* Calendar Header */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => shiftMonth(-12)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="আগের বছর"
                >
                  <ChevronsLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => shiftMonth(-1)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="আগের মাস"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>

              <div className="text-xs font-bold text-slate-800">
                {BN_MONTHS[calMonth]} {toBnDigits(calYear)}
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => shiftMonth(1)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="পরের মাস"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  onClick={() => shiftMonth(12)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="পরের বছর"
                >
                  <ChevronsRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Weekday Headers */}
            <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-500 mb-2">
              {WEEKDAYS_BN.map((wd, idx) => (
                <div
                  key={wd}
                  className={idx === 5 || idx === 6 ? 'text-rose-500' : 'text-slate-500'}
                >
                  {wd}
                </div>
              ))}
            </div>

            {/* Calendar Days */}
            <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
              {calendarCells.map((cell, idx) => {
                const isSelected = cell.inMonth && cell.day === selectedDay;
                const isWeekend = cell.dayOfWeek === 5 || cell.dayOfWeek === 6;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => cell.inMonth && setSelectedDay(cell.day)}
                    className={`mx-auto flex h-7 w-7 items-center justify-center rounded-md text-[11px] font-medium transition ${
                      isSelected
                        ? 'bg-[#C3EBFA] text-slate-900 font-bold'
                        : !cell.inMonth
                          ? 'text-slate-300'
                          : isWeekend
                            ? 'text-rose-500 hover:bg-rose-50'
                            : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {toBnDigits(cell.day)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Events List */}
          <div className="pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-slate-900">ইভেন্টস</h3>
              <button
                onClick={() => onNavigate('cms')}
                className="text-slate-400 hover:text-slate-700"
                aria-label="সব ইভেন্ট"
              >
                <MoreHorizontal className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              {events.slice(0, 3).map((ev, idx) => (
                <div
                  key={ev.id}
                  className={`rounded-xl border border-slate-100 border-t-4 p-3.5 bg-white shadow-2xs ${
                    idx % 2 === 0 ? 'border-t-[#C3EBFA]' : 'border-t-[#CFCEFF]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-800 truncate">{ev.title}</h4>
                    <span className="text-[10px] text-slate-400 shrink-0">{ev.time}</span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 leading-relaxed line-clamp-2">
                    {ev.description}
                  </p>
                </div>
              ))}
              {events.length === 0 && (
                <div className="text-xs text-slate-400 text-center py-4">
                  কোনো আসন্ন ইভেন্ট নেই।
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Announcements Card */}
        <div className="rounded-2xl bg-white p-4 shadow-2xs border border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">নোটিশ ও ঘোষণা</h3>
            <button
              onClick={() => onNavigate('cms')}
              className="text-xs font-medium text-slate-400 hover:text-slate-700 transition"
            >
              সব দেখুন
            </button>
          </div>

          <div className="space-y-3">
            {notices.slice(0, 3).map((notice, idx) => (
              <div
                key={notice.id}
                className={`rounded-xl p-3.5 ${announcementBg[idx % announcementBg.length]}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-800 leading-snug">
                    {notice.title}
                  </h4>
                  <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-medium text-slate-500 shrink-0 font-latin">
                    {notice.date}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500 leading-relaxed line-clamp-2">
                  {notice.content}
                </p>
              </div>
            ))}
            {notices.length === 0 && (
              <div className="text-xs text-slate-400 text-center py-4">
                কোনো নোটিশ পাওয়া যায়নি।
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
