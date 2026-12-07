import React, { useMemo, useState } from 'react';
import {
  IdCard,
  Printer,
  GraduationCap,
  Droplets,
  Phone,
  CheckSquare,
  Square,
  Search,
  Sparkles,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { SCHOOL_CLASSES, Student } from '../../types/school';

function VisualBarcode({ code }: { code: string }) {
  // Deterministic visual barcode bars derived from studentId characters
  const bars = useMemo(() => {
    const widths: number[] = [];
    for (let i = 0; i < code.length; i++) {
      const charCode = code.charCodeAt(i);
      widths.push((charCode % 3) + 1);
      widths.push(((charCode >> 2) % 2) + 1);
    }
    return widths;
  }, [code]);

  return (
    <div className="flex flex-col items-center">
      <div className="flex items-end gap-[1.5px] h-7 px-2 py-1 bg-white rounded border border-slate-200">
        {bars.map((w, idx) => (
          <div
            key={idx}
            className={idx % 2 === 0 ? 'bg-slate-900 h-full' : 'bg-slate-700 h-4/5'}
            style={{ width: `${w}px` }}
          />
        ))}
      </div>
      <span className="text-[9px] font-mono tracking-widest text-slate-500 mt-0.5">
        {code}
      </span>
    </div>
  );
}

function VisualQrBox({ seed }: { seed: string }) {
  const cells = useMemo(() => {
    const arr: boolean[] = [];
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) % 997;
    }
    for (let i = 0; i < 25; i++) {
      // Corner finder accents
      if (i === 0 || i === 4 || i === 20 || i === 24 || i === 12) {
        arr.push(true);
      } else {
        arr.push(((hash + i * 17) % 3) !== 0);
      }
    }
    return arr;
  }, [seed]);

  return (
    <div className="grid grid-cols-5 gap-[1.5px] p-1 bg-white rounded border border-slate-200 w-10 h-10 shrink-0">
      {cells.map((filled, idx) => (
        <div
          key={idx}
          className={filled ? 'bg-emerald-950 rounded-[1px]' : 'bg-transparent'}
        />
      ))}
    </div>
  );
}

export function StudentIdCardsView() {
  const { students, settings } = useSchool();

  const [classFilter, setClassFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter((s) => s.status === 'active')
      .filter((s) => {
        if (classFilter !== 'all' && s.className !== classFilter) return false;
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          s.studentId.toLowerCase().includes(q) ||
          String(s.roll).includes(q)
        );
      })
      .sort((a, b) => {
        const diff =
          SCHOOL_CLASSES.indexOf(a.className as (typeof SCHOOL_CLASSES)[number]) -
          SCHOOL_CLASSES.indexOf(b.className as (typeof SCHOOL_CLASSES)[number]);
        if (diff !== 0) return diff;
        return a.roll - b.roll;
      });
  }, [students, classFilter, search]);

  const cardsToPreview: Student[] = useMemo(() => {
    if (selectedIds.length === 0) return filteredStudents;
    return filteredStudents.filter((s) => selectedIds.includes(s.id));
  }, [filteredStudents, selectedIds]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAllFiltered = () => {
    setSelectedIds(filteredStudents.map((s) => s.id));
  };

  const clearSelection = () => {
    setSelectedIds([]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <IdCard className="h-6 w-6 text-emerald-700" />
            স্বয়ংক্রিয় শিক্ষার্থী আইডি কার্ড জেনারেটর
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            শ্রেণি বা নির্দিষ্ট শিক্ষার্থী নির্বাচন করে আধুনিক QR ও বারকোডযুক্ত আইডি কার্ড প্রিন্ট করুন
          </p>
        </div>

        <button
          onClick={() => window.print()}
          disabled={cardsToPreview.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50 transition"
        >
          <Printer className="h-4 w-4" />
          আইডি কার্ড প্রিন্ট করুন ({cardsToPreview.length})
        </button>
      </div>

      {/* Filter & Selection Controls */}
      <div className="no-print rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5 relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="নাম, আইডি বা রোল দিয়ে খুঁজুন..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setSelectedIds([]);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
            >
              <option value="all">সকল শ্রেণি (নার্সারি–৫ম)</option>
              {SCHOOL_CLASSES.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={selectAllFiltered}
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition"
            >
              সব নির্বাচন ({filteredStudents.length})
            </button>
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={clearSelection}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                নির্বাচন বাতিল
              </button>
            )}
          </div>
        </div>

        {/* Quick student selector chips */}
        {filteredStudents.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
            {filteredStudents.map((stu) => {
              const isSelected = selectedIds.includes(stu.id);
              return (
                <button
                  key={stu.id}
                  type="button"
                  onClick={() => toggleSelect(stu.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border transition ${
                    isSelected
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
                  }`}
                >
                  {isSelected ? (
                    <CheckSquare className="h-3.5 w-3.5" />
                  ) : (
                    <Square className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  {stu.name} ({stu.className})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Info Hint */}
      <div className="no-print flex items-center gap-2 text-xs text-slate-500">
        <Sparkles className="h-3.5 w-3.5 text-amber-500" />
        {selectedIds.length > 0
          ? `নির্বাচিত ${cardsToPreview.length}টি আইডি কার্ড প্রিন্টের জন্য প্রস্তুত।`
          : `বর্তমান ফিল্টারের সকল ${cardsToPreview.length}টি আইডি কার্ড প্রদর্শিত হচ্ছে। নির্দিষ্ট শিক্ষার্থী বাছাই করতে উপরের নামে ক্লিক করুন।`}
      </div>

      {/* ID Cards Grid */}
      {cardsToPreview.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          কোনো শিক্ষার্থীর আইডি কার্ড পাওয়া যায়নি।
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {cardsToPreview.map((stu) => (
            <div
              key={stu.id}
              className="print-card relative rounded-2xl border border-slate-200 bg-white shadow-md overflow-hidden flex flex-col justify-between"
            >
              {/* Top School Header */}
              <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-800 px-4 py-3.5 text-white relative">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 border border-amber-300/40 text-amber-300">
                    <GraduationCap className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm leading-tight truncate">
                      {settings.nameBn}
                    </div>
                    <div className="text-[10px] text-emerald-100 truncate">
                      {settings.nameEn} • EIIN: {settings.eiin}
                    </div>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between text-[10px]">
                  <span className="rounded-full bg-amber-400/20 border border-amber-300/30 px-2 py-0.5 font-semibold text-amber-200">
                    শিক্ষার্থী পরিচয়পত্র • {settings.academicYear}
                  </span>
                  <span className="text-emerald-100">একক শিফট</span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 space-y-3.5">
                <div className="flex items-center gap-3.5">
                  {/* Avatar Crest */}
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-50 border-2 border-emerald-600 text-2xl font-extrabold text-emerald-900 shadow-inner">
                    {stu.name.slice(0, 1)}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-base text-slate-900 leading-snug truncate">
                      {stu.name}
                    </div>
                    <div className="text-xs font-mono font-semibold text-emerald-700 mt-0.5">
                      ID: {stu.studentId}
                    </div>
                    <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                      <span>{stu.className}</span>
                      <span>•</span>
                      <span>শাখা {stu.section}</span>
                      <span>•</span>
                      <span>রোল {stu.roll}</span>
                    </div>
                  </div>
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-500">অভিভাবক</div>
                    <div className="font-semibold text-slate-800 truncate">
                      {stu.guardianName}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">রক্তের গ্রুপ</div>
                    <div className="font-bold text-rose-700 flex items-center gap-1">
                      <Droplets className="h-3 w-3" />
                      {stu.bloodGroup}
                    </div>
                  </div>
                  <div className="col-span-2 flex items-center justify-between border-t border-slate-200/70 pt-1.5">
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Phone className="h-3 w-3 text-emerald-700" />
                      জরুরি যোগাযোগ:
                    </span>
                    <span className="font-semibold text-slate-800">
                      {stu.guardianPhone}
                    </span>
                  </div>
                </div>

                {/* Barcode & QR Strip */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <VisualQrBox seed={stu.studentId} />
                  <VisualBarcode code={stu.studentId} />
                </div>
              </div>

              {/* Card Footer */}
              <div className="bg-slate-50 border-t border-slate-200 px-4 py-2 flex items-center justify-between text-[10px] text-slate-500">
                <span>{settings.shiftInfo}</span>
                <span className="font-semibold text-emerald-800">
                  প্রধান শিক্ষক
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
