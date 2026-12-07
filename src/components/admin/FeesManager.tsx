import React, { useMemo, useState } from 'react';
import {
  Wallet,
  Sparkles,
  Search,
  CreditCard,
  Printer,
  CheckCircle2,
  X,
  Receipt,
  Calendar,
} from 'lucide-react';
import { FeeInvoice, PaymentMethod, SCHOOL_CLASSES } from '../../types/school';
import { useSchool } from '../../context/SchoolContext';

type FeeStatusFilter = 'all' | 'paid' | 'partial' | 'due';

const PAYMENT_METHODS: { id: PaymentMethod; label: string }[] = [
  { id: 'Cash', label: 'নগদ (Cash)' },
  { id: 'bKash', label: 'বিকাশ (bKash)' },
  { id: 'Nagad', label: 'নগদ (Nagad)' },
  { id: 'Bank', label: 'ব্যাংক (Bank)' },
];

const STATUS_BADGE: Record<FeeInvoice['status'], { label: string; className: string }> = {
  paid: { label: 'পরিশোধিত', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  partial: { label: 'আংশিক', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  due: { label: 'বকেয়া', className: 'bg-rose-100 text-rose-800 border-rose-200' },
};

const SUGGESTED_MONTHS = [
  'মে ২০২৬',
  'জুন ২০২৬',
  'জুলাই ২০২৬',
  'আগস্ট ২০২৬',
  'সেপ্টেম্বর ২০২৬',
  'অক্টোবর ২০২৬',
];

export function FeesManager() {
  const { settings, feeInvoices, generateMonthlyFees, recordFeePayment } = useSchool();

  const [statusFilter, setStatusFilter] = useState<FeeStatusFilter>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  // Auto-generate modal
  const [genOpen, setGenOpen] = useState(false);
  const [genMonth, setGenMonth] = useState('মে ২০২৬');
  const [genAmount, setGenAmount] = useState(1200);
  const [genDueDate, setGenDueDate] = useState(() =>
    new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10)
  );

  // Payment modal
  const [payingInvoice, setPayingInvoice] = useState<FeeInvoice | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('bKash');

  // Receipt modal
  const [receiptInvoice, setReceiptInvoice] = useState<FeeInvoice | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const months = useMemo(() => {
    const set = new Set(feeInvoices.map((i) => i.month));
    return Array.from(set);
  }, [feeInvoices]);

  const totals = useMemo(() => {
    const billed = feeInvoices.reduce((sum, i) => sum + i.amount, 0);
    const collected = feeInvoices.reduce((sum, i) => sum + i.paidAmount, 0);
    const due = Math.max(0, billed - collected);
    const rate = billed > 0 ? Math.round((collected / billed) * 100) : 0;
    return { billed, collected, due, rate };
  }, [feeInvoices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return feeInvoices.filter((inv) => {
      if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
      if (classFilter !== 'all' && inv.className !== classFilter) return false;
      if (monthFilter !== 'all' && inv.month !== monthFilter) return false;
      if (!q) return true;
      return (
        inv.studentName.toLowerCase().includes(q) ||
        inv.studentId.toLowerCase().includes(q) ||
        inv.receiptNo.toLowerCase().includes(q) ||
        inv.title.toLowerCase().includes(q)
      );
    });
  }, [feeInvoices, statusFilter, classFilter, monthFilter, search]);

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const count = generateMonthlyFees(genMonth.trim(), Number(genAmount), genDueDate);
    setGenOpen(false);
    if (count > 0) {
      setToast(
        `${genMonth}-এর জন্য ${count} জন সক্রিয় শিক্ষার্থীর মাসিক টিউশন ফি ইনভয়েস (৳${Number(genAmount).toLocaleString('bn-BD')}) অটো-জেনারেট হয়েছে!`
      );
    } else {
      setToast(`${genMonth}-এর জন্য সকল সক্রিয় শিক্ষার্থীর ইনভয়েস আগেই তৈরি করা আছে।`);
    }
  };

  const openPaymentModal = (inv: FeeInvoice) => {
    setPayingInvoice(inv);
    setPayAmount(Math.max(0, inv.amount - inv.paidAmount));
    setPayMethod('bKash');
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingInvoice || payAmount <= 0) return;
    const updated = recordFeePayment(payingInvoice.id, Number(payAmount), payMethod);
    setPayingInvoice(null);
    if (updated) {
      setToast(
        `${updated.studentName}-এর ৳${Number(payAmount).toLocaleString('bn-BD')} পেমেন্ট (${payMethod}) সফলভাবে গ্রহণ করা হয়েছে। রসিদ নং: ${updated.receiptNo}`
      );
      setReceiptInvoice(updated);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Wallet className="h-5 w-5 text-emerald-700" />
            ফি ও বিলিং ব্যবস্থাপনা
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            ব্যাচ-অটোমেশনে মাসিক ফি তৈরি, ডিজিটাল পেমেন্ট গ্রহণ ও অফিসিয়াল রসিদ প্রিন্ট করুন।
          </p>
        </div>

        <button
          onClick={() => setGenOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition"
        >
          <Sparkles className="h-4 w-4 text-amber-300" />
          মাসিক ফি অটো-জেনারেট
        </button>
      </div>

      {/* Feedback Toast */}
      {toast && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span className="font-medium">{toast}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-xs font-semibold text-emerald-700 hover:underline shrink-0"
          >
            বন্ধ করুন
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">মোট বিল (Total Billed)</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            ৳{totals.billed.toLocaleString('bn-BD')}
          </div>
          <div className="text-xs text-slate-500 mt-1">মোট ইনভয়েস: {feeInvoices.length} টি</div>
        </div>

        <div className="rounded-2xl bg-emerald-50/70 p-5 border border-emerald-200 shadow-sm">
          <div className="text-xs font-semibold text-emerald-800">মোট আদায় (Collected)</div>
          <div className="text-2xl font-bold text-emerald-900 mt-1">
            ৳{totals.collected.toLocaleString('bn-BD')}
          </div>
          <div className="text-xs text-emerald-700 mt-1">আদায়ের হার: {totals.rate}%</div>
        </div>

        <div className="rounded-2xl bg-rose-50/70 p-5 border border-rose-200 shadow-sm">
          <div className="text-xs font-semibold text-rose-800">মোট বকেয়া (Due)</div>
          <div className="text-2xl font-bold text-rose-900 mt-1">
            ৳{totals.due.toLocaleString('bn-BD')}
          </div>
          <div className="text-xs text-rose-700 mt-1">
            বকেয়া ইনভয়েস: {feeInvoices.filter((i) => i.status !== 'paid').length} টি
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm flex flex-col justify-center">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-2">
            <span>সংগ্রহ অগ্রগতি</span>
            <span>{totals.rate}%</span>
          </div>
          <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 transition-all duration-500"
              style={{ width: `${totals.rate}%` }}
            />
          </div>
          <div className="text-[11px] text-slate-500 mt-2">
            ক্যাশ, বিকাশ, নগদ ও ব্যাংক সাপোর্ট
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: 'সকল' },
              { id: 'due', label: 'বকেয়া' },
              { id: 'partial', label: 'আংশিক' },
              { id: 'paid', label: 'পরিশোধিত' },
            ] as { id: FeeStatusFilter; label: string }[]
          ).map((s) => (
            <button
              key={s.id}
              onClick={() => setStatusFilter(s.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                statusFilter === s.id
                  ? 'bg-emerald-800 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none"
          >
            <option value="all">সকল শ্রেণি</option>
            {SCHOOL_CLASSES.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none"
          >
            <option value="all">সকল মাস</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <div className="relative flex-1 sm:flex-initial">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="শিক্ষার্থী, আইডি বা রসিদ..."
              className="w-full sm:w-56 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                <th className="py-3.5 px-4">শিক্ষার্থী</th>
                <th className="py-3.5 px-4">শ্রেণি ও মাস</th>
                <th className="py-3.5 px-4 text-right">মোট ফি</th>
                <th className="py-3.5 px-4 text-right">পরিশোধিত</th>
                <th className="py-3.5 px-4 text-right">বকেয়া</th>
                <th className="py-3.5 px-4">স্ট্যাটাস</th>
                <th className="py-3.5 px-4 text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((inv) => {
                const due = Math.max(0, inv.amount - inv.paidAmount);
                const st = STATUS_BADGE[inv.status];
                return (
                  <tr key={inv.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{inv.studentName}</div>
                      <div className="text-xs text-slate-500 font-latin">
                        {inv.studentId} {inv.receiptNo ? `• ${inv.receiptNo}` : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{inv.className}</div>
                      <div className="text-xs text-slate-500">
                        {inv.month} • শেষ তারিখ: {inv.dueDate}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-900">
                      ৳{inv.amount.toLocaleString('bn-BD')}
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-emerald-700">
                      ৳{inv.paidAmount.toLocaleString('bn-BD')}
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-rose-600">
                      ৳{due.toLocaleString('bn-BD')}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${st.className}`}
                      >
                        {st.label}
                      </span>
                      {inv.paymentMethod && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {inv.paymentMethod} {inv.paidAt ? `(${inv.paidAt})` : ''}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {inv.status !== 'paid' && (
                          <button
                            onClick={() => openPaymentModal(inv)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 text-xs font-bold text-white transition"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            পেমেন্ট গ্রহণ
                          </button>
                        )}
                        {inv.paidAmount > 0 && (
                          <button
                            onClick={() => setReceiptInvoice(inv)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition"
                            title="অফিসিয়াল রসিদ দেখুন"
                          >
                            <Receipt className="h-3.5 w-3.5 text-emerald-700" />
                            রসিদ
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500 text-sm">
                    কোনো ফি ইনভয়েস পাওয়া যায়নি।
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Auto-Generate Monthly Fees Modal */}
      {genOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between bg-emerald-900 px-5 py-4 text-white">
              <div className="flex items-center gap-2 font-bold">
                <Sparkles className="h-5 w-5 text-amber-300" />
                মাসিক ফি অটো-জেনারেট
              </div>
              <button
                onClick={() => setGenOpen(false)}
                className="rounded-lg p-1 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleGenerate} className="p-5 space-y-4">
              <p className="text-xs text-slate-600">
                সকল সক্রিয় শিক্ষার্থীর (নার্সারি–৫ম শ্রেণি) জন্য এক ক্লিকে মাসিক টিউশন ফি ইনভয়েস তৈরি হবে। যাদের ইনভয়েস ইতিমধ্যে আছে তাদের ডুপ্লিকেট হবে না।
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">মাসের নাম</label>
                <input
                  type="text"
                  required
                  value={genMonth}
                  onChange={(e) => setGenMonth(e.target.value)}
                  list="suggested-months"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
                <datalist id="suggested-months">
                  {SUGGESTED_MONTHS.map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  মাসিক টিউশন ফি (টাকা)
                </label>
                <input
                  type="number"
                  required
                  min={100}
                  step={50}
                  value={genAmount}
                  onChange={(e) => setGenAmount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-emerald-700" />
                  পরিশোধের শেষ তারিখ
                </label>
                <input
                  type="date"
                  required
                  value={genDueDate}
                  onChange={(e) => setGenDueDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setGenOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-sm font-bold text-white"
                >
                  ইনভয়েস তৈরি করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {payingInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between bg-emerald-900 px-5 py-4 text-white">
              <div className="flex items-center gap-2 font-bold">
                <CreditCard className="h-5 w-5 text-amber-300" />
                পেমেন্ট গ্রহণ (Record Payment)
              </div>
              <button
                onClick={() => setPayingInvoice(null)}
                className="rounded-lg p-1 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="p-5 space-y-4">
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200 text-sm">
                <div className="font-bold text-slate-900">{payingInvoice.studentName}</div>
                <div className="text-xs text-slate-600 mt-0.5">
                  {payingInvoice.studentId} • {payingInvoice.className} • {payingInvoice.month}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs border-t border-slate-200 pt-2">
                  <span>বকেয়া পরিমাণ:</span>
                  <span className="font-bold text-rose-700 text-sm">
                    ৳{(payingInvoice.amount - payingInvoice.paidAmount).toLocaleString('bn-BD')}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  পরিশোধের পরিমাণ (৳)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={payingInvoice.amount - payingInvoice.paidAmount}
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  পেমেন্ট মাধ্যম নির্বাচন করুন
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {PAYMENT_METHODS.map((pm) => (
                    <button
                      type="button"
                      key={pm.id}
                      onClick={() => setPayMethod(pm.id)}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                        payMethod === pm.id
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayingInvoice(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-sm font-bold text-white"
                >
                  পেমেন্ট নিশ্চিত করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Official Printable Fee Receipt Modal */}
      {receiptInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden print-sheet">
            <div className="no-print flex items-center justify-between bg-slate-100 px-5 py-3 border-b border-slate-200">
              <span className="text-xs font-bold text-slate-700">অফিসিয়াল ফি রসিদ প্রিভিউ</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 text-xs font-bold text-white"
                >
                  <Printer className="h-3.5 w-3.5" />
                  রসিদ প্রিন্ট করুন
                </button>
                <button
                  onClick={() => setReceiptInvoice(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5">
              {/* School Header */}
              <div className="text-center border-b-2 border-emerald-800 pb-4">
                <h3 className="text-xl font-bold text-emerald-900">{settings.nameBn}</h3>
                <p className="text-xs text-slate-600">{settings.address}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  EIIN: {settings.eiin} • ফোন: {settings.phone} • {settings.shiftInfo}
                </p>
                <div className="inline-block mt-2 rounded-full bg-emerald-50 border border-emerald-200 px-4 py-1 text-xs font-bold text-emerald-900">
                  অফিসিয়াল ফি পরিশোধের রসিদ (MONEY RECEIPT)
                </div>
              </div>

              {/* Meta */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500">রসিদ নং:</span>{' '}
                  <strong className="font-latin text-slate-900">
                    {receiptInvoice.receiptNo || 'N/A'}
                  </strong>
                </div>
                <div className="text-right">
                  <span className="text-slate-500">তারিখ:</span>{' '}
                  <strong className="font-latin text-slate-900">
                    {receiptInvoice.paidAt || new Date().toISOString().slice(0, 10)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">শিক্ষার্থীর নাম:</span>{' '}
                  <strong className="text-slate-900">{receiptInvoice.studentName}</strong>
                </div>
                <div className="text-right">
                  <span className="text-slate-500">শিক্ষার্থী আইডি:</span>{' '}
                  <strong className="font-latin text-slate-900">{receiptInvoice.studentId}</strong>
                </div>
                <div>
                  <span className="text-slate-500">শ্রেণি:</span>{' '}
                  <strong className="text-slate-900">{receiptInvoice.className}</strong>
                </div>
                <div className="text-right">
                  <span className="text-slate-500">পেমেন্ট মাধ্যম:</span>{' '}
                  <strong className="text-slate-900">{receiptInvoice.paymentMethod || 'Cash'}</strong>
                </div>
              </div>

              {/* Line Items */}
              <table className="w-full text-sm border border-slate-200">
                <thead>
                  <tr className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                    <th className="py-2 px-3 text-left">বিবরণ</th>
                    <th className="py-2 px-3 text-right">পরিমাণ (৳)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-100">
                    <td className="py-2.5 px-3">{receiptInvoice.title}</td>
                    <td className="py-2.5 px-3 text-right font-semibold">
                      ৳{receiptInvoice.amount.toLocaleString('bn-BD')}
                    </td>
                  </tr>
                  <tr className="bg-emerald-50/60">
                    <td className="py-2 px-3 font-bold text-emerald-900">মোট পরিশোধিত</td>
                    <td className="py-2 px-3 text-right font-bold text-emerald-900">
                      ৳{receiptInvoice.paidAmount.toLocaleString('bn-BD')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 text-xs text-slate-600">অবশিষ্ট বকেয়া</td>
                    <td className="py-2 px-3 text-right text-xs font-bold text-rose-700">
                      ৳{Math.max(0, receiptInvoice.amount - receiptInvoice.paidAmount).toLocaleString('bn-BD')}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Signatures */}
              <div className="pt-6 flex items-end justify-between text-xs text-slate-600">
                <div className="text-center">
                  <div className="w-32 border-t border-slate-400 pt-1">অভিভাবকের স্বাক্ষর</div>
                </div>
                <div className="text-center">
                  <div className="w-36 border-t border-slate-400 pt-1">
                    হিসাবরক্ষক / প্রধান শিক্ষক
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
