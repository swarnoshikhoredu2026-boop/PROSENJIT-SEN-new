import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Plus,
  Trash2,
  Printer,
  AlertTriangle,
  Clock,
  X,
  User,
  MapPin,
  Coffee,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import {
  PRIMARY_SUBJECTS,
  ROUTINE_DAYS,
  RoutineDay,
  RoutineSlot,
  SCHOOL_CLASSES,
  SECTION_LIST,
} from '../../types/school';

// Single Shift (একক শিফট: সকাল ৯:০০ – দুপুর ১:৩০)
const SINGLE_SHIFT_PERIODS = [
  { period: 1, label: '১ম পিরিয়ড', time: '০৯:০০ - ০৯:৪০' },
  { period: 2, label: '২য় পিরিয়ড', time: '০৯:৪০ - ১০:২০' },
  { period: 3, label: '৩য় পিরিয়ড', time: '১০:২০ - ১১:০০' },
  { period: 4, label: '৪র্থ পিরিয়ড', time: '১১:৩০ - ১২:১০' },
  { period: 5, label: '৫ম পিরিয়ড', time: '১২:১০ - ১২:৫০' },
  { period: 6, label: '৬ষ্ঠ পিরিয়ড', time: '১২:৫০ - ০১:৩০' },
] as const;

const DEFAULT_ROOMS = [
  'শিশু কক্ষ ১০১',
  'শিশু কক্ষ ১০২',
  'কক্ষ ১০৩',
  'কক্ষ ১০৪',
  'কক্ষ ২০১',
  'কক্ষ ২০২',
  'আর্ট রুম',
];

export function RoutineView() {
  const {
    routineSlots,
    teachers,
    settings,
    saveRoutineSlot,
    deleteRoutineSlot,
  } = useSchool();

  const [selectedClass, setSelectedClass] = useState<string>('৫ম শ্রেণি');
  const [selectedSection, setSelectedSection] = useState<string>('ক');

  // Add Slot Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [formDay, setFormDay] = useState<RoutineDay>('রবিবার');
  const [formPeriod, setFormPeriod] = useState<number>(1);
  const [formSubject, setFormSubject] = useState<string>(PRIMARY_SUBJECTS[0]);
  const [formTeacher, setFormTeacher] = useState<string>(
    teachers[0]?.name ?? ''
  );
  const [formRoom, setFormRoom] = useState<string>('কক্ষ ২০১');

  const classSlots = useMemo(() => {
    return routineSlots.filter(
      (s) => s.className === selectedClass && s.section === selectedSection
    );
  }, [routineSlots, selectedClass, selectedSection]);

  const slotMap = useMemo(() => {
    const map = new Map<string, RoutineSlot>();
    for (const s of classSlots) {
      map.set(`${s.day}-${s.period}`, s);
    }
    return map;
  }, [classSlots]);

  // Conflict detection across ALL classes on the same day + period
  const conflicts = useMemo(() => {
    const warnings: string[] = [];
    const sameTimeSlots = routineSlots.filter(
      (s) => s.day === formDay && s.period === formPeriod
    );

    const classConflict = sameTimeSlots.find(
      (s) => s.className === selectedClass && s.section === selectedSection
    );
    if (classConflict) {
      warnings.push(
        `এই শ্রেণি ও পিরিয়ডে ইতিমধ্যেই "${classConflict.subject}" ক্লাস নির্ধারিত আছে (সংরক্ষণ করলে সেটি প্রতিস্থাপিত হবে)।`
      );
    }

    const teacherConflict = sameTimeSlots.find(
      (s) =>
        s.teacherName === formTeacher &&
        !(s.className === selectedClass && s.section === selectedSection)
    );
    if (teacherConflict) {
      warnings.push(
        `শিক্ষক সংঘাত: ${formTeacher} একই সময়ে ${teacherConflict.className} (শাখা ${teacherConflict.section})-এ "${teacherConflict.subject}" ক্লাসে নিযুক্ত আছেন!`
      );
    }

    const roomConflict = sameTimeSlots.find(
      (s) =>
        s.room === formRoom &&
        !(s.className === selectedClass && s.section === selectedSection)
    );
    if (roomConflict) {
      warnings.push(
        `কক্ষ সংঘাত: "${formRoom}" একই সময়ে ${roomConflict.className} (শাখা ${roomConflict.section})-এর জন্য বরাদ্দ আছে!`
      );
    }

    return warnings;
  }, [
    routineSlots,
    formDay,
    formPeriod,
    formTeacher,
    formRoom,
    selectedClass,
    selectedSection,
  ]);

  const openAddModal = (day?: RoutineDay, period?: number) => {
    setFormDay(day ?? 'রবিবার');
    setFormPeriod(period ?? 1);
    setFormSubject(PRIMARY_SUBJECTS[0]);
    setFormTeacher(teachers[0]?.name ?? '');
    setFormRoom(
      selectedClass === 'নার্সারি'
        ? 'শিশু কক্ষ ১০১'
        : selectedClass === 'কেজি'
        ? 'শিশু কক্ষ ১০২'
        : 'কক্ষ ২০১'
    );
    setModalOpen(true);
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    const periodInfo =
      SINGLE_SHIFT_PERIODS.find((p) => p.period === formPeriod) ??
      SINGLE_SHIFT_PERIODS[0];

    const existing = slotMap.get(`${formDay}-${formPeriod}`);

    saveRoutineSlot({
      id: existing?.id,
      day: formDay,
      period: formPeriod,
      time: periodInfo.time,
      className: selectedClass,
      section: selectedSection,
      subject: formSubject,
      teacherName: formTeacher,
      room: formRoom,
    });

    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <CalendarDays className="h-6 w-6 text-emerald-700" />
            সাপ্তাহিক ক্লাস রুটিন
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {settings.shiftInfo} • রবিবার থেকে বৃহস্পতিবার
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <Printer className="h-4 w-4 text-emerald-700" />
            রুটিন প্রিন্ট
          </button>
          <button
            onClick={() => openAddModal()}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 transition"
          >
            <Plus className="h-4 w-4" />
            ক্লাস স্লট যুক্ত করুন
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="no-print rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              শ্রেণি
            </label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
            >
              {SCHOOL_CLASSES.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              শাখা
            </label>
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
            >
              {SECTION_LIST.map((sec) => (
                <option key={sec} value={sec}>
                  শাখা {sec}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs font-semibold text-amber-900">
          <Clock className="h-4 w-4 text-amber-600" />
          {settings.shiftInfo}
        </div>
      </div>

      {/* Printable Routine Table */}
      <div className="print-sheet rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-900 to-teal-800 px-6 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">
              {settings.nameBn} — ক্লাস রুটিন ({selectedClass}, শাখা {selectedSection})
            </h2>
            <p className="text-xs text-emerald-100">
              {settings.shiftInfo} • শিক্ষাবর্ষ {settings.academicYear}
            </p>
          </div>
          <span className="text-xs bg-white/15 border border-white/20 rounded-full px-3 py-1 self-start sm:self-center">
            মোট নির্ধারিত ক্লাস: {classSlots.length}টি
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left min-w-[780px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700">
                <th className="py-3.5 px-4 w-36 border-r border-slate-200">
                  পিরিয়ড ও সময়
                </th>
                {ROUTINE_DAYS.map((day) => (
                  <th
                    key={day}
                    className="py-3.5 px-3 text-center border-r border-slate-200 last:border-r-0"
                  >
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {SINGLE_SHIFT_PERIODS.map((p) => (
                <React.Fragment key={p.period}>
                  {/* Tiffin Break Banner between Period 3 and 4 */}
                  {p.period === 4 && (
                    <tr className="bg-amber-50/70">
                      <td
                        colSpan={ROUTINE_DAYS.length + 1}
                        className="py-2 px-4 text-center text-xs font-bold text-amber-800"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Coffee className="h-3.5 w-3.5" />
                          টিফিন বিরতি — সকাল ১১:০০ থেকে ১১:৩০ (৩০ মিনিট)
                        </span>
                      </td>
                    </tr>
                  )}

                  <tr className="hover:bg-slate-50/40">
                    <td className="py-3 px-4 border-r border-slate-200 bg-slate-50/50">
                      <div className="font-bold text-slate-800 text-xs">
                        {p.label}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {p.time}
                      </div>
                    </td>

                    {ROUTINE_DAYS.map((day) => {
                      const slot = slotMap.get(`${day}-${p.period}`);
                      return (
                        <td
                          key={day}
                          className="p-2 border-r border-slate-200 last:border-r-0 align-top"
                        >
                          {slot ? (
                            <div className="group relative rounded-xl border border-emerald-200 bg-emerald-50/60 p-2.5 transition hover:border-emerald-400">
                              <div className="font-bold text-emerald-950 text-xs pr-5">
                                {slot.subject}
                              </div>
                              <div className="text-[11px] text-slate-700 mt-1 flex items-center gap-1">
                                <User className="h-3 w-3 text-emerald-700 shrink-0" />
                                <span className="truncate">{slot.teacherName}</span>
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                                <MapPin className="h-3 w-3 text-amber-600 shrink-0" />
                                <span>{slot.room}</span>
                              </div>
                              <button
                                onClick={() => deleteRoutineSlot(slot.id)}
                                title="স্লট মুছুন"
                                className="no-print absolute top-2 right-2 opacity-0 group-hover:opacity-100 rounded-md p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600 transition"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => openAddModal(day, p.period)}
                              className="no-print w-full h-16 rounded-xl border border-dashed border-slate-200 text-slate-400 hover:border-emerald-400 hover:bg-emerald-50/40 hover:text-emerald-700 transition flex items-center justify-center text-xs gap-1"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              যুক্ত করুন
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Routine Slot Modal */}
      {modalOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-800 to-teal-800 px-6 py-4 text-white flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">ক্লাস রুটিন স্লট যুক্ত করুন</h2>
                <p className="text-xs text-emerald-100">
                  {selectedClass} (শাখা {selectedSection}) • {settings.shiftInfo}
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-emerald-100 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSlot} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    বার
                  </label>
                  <select
                    value={formDay}
                    onChange={(e) => setFormDay(e.target.value as RoutineDay)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  >
                    {ROUTINE_DAYS.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    পিরিয়ড (একক শিফট)
                  </label>
                  <select
                    value={formPeriod}
                    onChange={(e) => setFormPeriod(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  >
                    {SINGLE_SHIFT_PERIODS.map((p) => (
                      <option key={p.period} value={p.period}>
                        {p.label} ({p.time})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  বিষয়
                </label>
                <select
                  value={formSubject}
                  onChange={(e) => setFormSubject(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                >
                  {PRIMARY_SUBJECTS.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  শিক্ষক
                </label>
                <select
                  value={formTeacher}
                  onChange={(e) => setFormTeacher(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name} ({t.subject})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  শ্রেণিকক্ষ
                </label>
                <select
                  value={formRoom}
                  onChange={(e) => setFormRoom(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                >
                  {DEFAULT_ROOMS.map((room) => (
                    <option key={room} value={room}>
                      {room}
                    </option>
                  ))}
                </select>
              </div>

              {/* Conflict Warning Box */}
              {conflicts.length > 0 && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                    সময়সূচি সংঘাত সতর্কতা
                  </div>
                  <ul className="list-disc pl-5 text-xs text-amber-800 space-y-1">
                    {conflicts.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 transition"
                >
                  রুটিনে সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
