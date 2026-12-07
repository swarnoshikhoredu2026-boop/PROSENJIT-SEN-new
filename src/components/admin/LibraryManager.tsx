import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Search,
  Plus,
  BookMarked,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';

export function LibraryManager() {
  const { libraryBooks, bookIssues, students, addLibraryBook, issueBook, returnBook } =
    useSchool();

  const [tab, setTab] = useState<'catalog' | 'issues'>('catalog');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  // Add Book Modal
  const [addBookOpen, setAddBookOpen] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newCategory, setNewCategory] = useState('শিশু সাহিত্য');
  const [newCopies, setNewCopies] = useState(5);

  // Issue Book Modal
  const [issueOpen, setIssueOpen] = useState(false);
  const [selectedBookId, setSelectedBookId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [dueDate, setDueDate] = useState(() =>
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );

  const activeStudents = useMemo(
    () => students.filter((s) => s.status === 'active'),
    [students]
  );

  const availableBooks = useMemo(
    () => libraryBooks.filter((b) => b.availableCopies > 0),
    [libraryBooks]
  );

  const stats = useMemo(() => {
    const totalTitles = libraryBooks.length;
    const totalCopies = libraryBooks.reduce((s, b) => s + b.totalCopies, 0);
    const availCopies = libraryBooks.reduce((s, b) => s + b.availableCopies, 0);
    const activeIssues = bookIssues.filter((i) => !i.returnDate);
    const overdueCount = activeIssues.filter(
      (i) => new Date(i.dueDate).getTime() < Date.now()
    ).length;
    return {
      totalTitles,
      totalCopies,
      availCopies,
      activeIssuesCount: activeIssues.length,
      overdueCount,
    };
  }, [libraryBooks, bookIssues]);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return libraryBooks;
    return libraryBooks.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
    );
  }, [libraryBooks, search]);

  const filteredIssues = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return bookIssues;
    return bookIssues.filter(
      (i) =>
        i.bookTitle.toLowerCase().includes(q) ||
        i.studentName.toLowerCase().includes(q) ||
        i.studentId.toLowerCase().includes(q)
    );
  }, [bookIssues, search]);

  const getOverdueDays = (dueDateStr: string) => {
    const diff = Math.floor(
      (Date.now() - new Date(dueDateStr).getTime()) / (1000 * 60 * 60 * 24)
    );
    return Math.max(0, diff);
  };

  const handleAddBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newAuthor.trim()) return;
    addLibraryBook({
      code: newCode.trim() || `LIB-${String(libraryBooks.length + 101)}`,
      title: newTitle.trim(),
      author: newAuthor.trim(),
      category: newCategory.trim() || 'সাধারণ',
      totalCopies: Number(newCopies),
      availableCopies: Number(newCopies),
    });
    setToast(`নতুন বই "${newTitle.trim()}" লাইব্রেরি ক্যাটালগে যুক্ত হয়েছে।`);
    setAddBookOpen(false);
    setNewCode('');
    setNewTitle('');
    setNewAuthor('');
    setNewCopies(5);
  };

  const openIssueModal = (preselectBookId?: string) => {
    setSelectedBookId(preselectBookId || availableBooks[0]?.id || '');
    setSelectedStudentId(activeStudents[0]?.studentId || '');
    setDueDate(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
    setIssueOpen(true);
  };

  const handleIssueBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBookId || !selectedStudentId) return;
    const res = issueBook(selectedBookId, selectedStudentId, dueDate);
    setIssueOpen(false);
    if (res) {
      setToast(
        `"${res.bookTitle}" বইটি ${res.studentName} (${res.studentId})-এর নামে ইস্যু করা হয়েছে। ফেরতের তারিখ: ${res.dueDate}`
      );
      setTab('issues');
    }
  };

  const handleReturnBook = (issueId: string, bookTitle: string) => {
    const res = returnBook(issueId);
    if (res) {
      if (res.fine > 0) {
        setToast(
          `"${bookTitle}" বইটি ফেরত গৃহীত হয়েছে। বিলম্বের জন্য স্বয়ংক্রিয় জরিমানা হিসাব করা হয়েছে: ৳${res.fine} (৳৫/দিন)।`
        );
      } else {
        setToast(`"${bookTitle}" বইটি সময়মতো ফেরত গৃহীত হয়েছে (কোনো জরিমানা নেই)।`);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-emerald-700" />
            স্কুল লাইব্রেরি ব্যবস্থাপনা
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            বইয়ের ক্যাটালগ, শিক্ষার্থীকে বই ইস্যু ও ফেরত গ্রহণে স্বয়ংক্রিয় বিলম্ব জরিমানা (৳৫/দিন)।
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setAddBookOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition"
          >
            <Plus className="h-4 w-4 text-emerald-700" />
            নতুন বই যোগ
          </button>
          <button
            onClick={() => openIssueModal()}
            disabled={availableBooks.length === 0 || activeStudents.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition"
          >
            <BookMarked className="h-4 w-4 text-amber-300" />
            বই ইস্যু করুন
          </button>
        </div>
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

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">মোট বইয়ের শিরোনাম</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{stats.totalTitles}</div>
          <div className="text-xs text-slate-500 mt-0.5">মোট কপি: {stats.totalCopies}</div>
        </div>
        <div className="rounded-2xl bg-emerald-50/70 p-4 border border-emerald-200 shadow-sm">
          <div className="text-xs font-semibold text-emerald-800">উপলব্ধ কপি</div>
          <div className="text-2xl font-bold text-emerald-900 mt-1">{stats.availCopies}</div>
          <div className="text-xs text-emerald-700 mt-0.5">ইস্যুর জন্য প্রস্তুত</div>
        </div>
        <div className="rounded-2xl bg-blue-50/70 p-4 border border-blue-200 shadow-sm">
          <div className="text-xs font-semibold text-blue-800">চলমান ইস্যু</div>
          <div className="text-2xl font-bold text-blue-900 mt-1">{stats.activeIssuesCount}</div>
          <div className="text-xs text-blue-700 mt-0.5">শিক্ষার্থীদের নিকট</div>
        </div>
        <div className="rounded-2xl bg-rose-50/70 p-4 border border-rose-200 shadow-sm">
          <div className="text-xs font-semibold text-rose-800 flex items-center gap-1">
            <AlertTriangle className="h-3.5 w-3.5" /> মেয়াদোত্তীর্ণ বই
          </div>
          <div className="text-2xl font-bold text-rose-900 mt-1">{stats.overdueCount}</div>
          <div className="text-xs text-rose-700 mt-0.5">জরিমানা: ৳৫ / দিন</div>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            onClick={() => setTab('catalog')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === 'catalog'
                ? 'bg-emerald-800 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            বইয়ের ক্যাটালগ ({libraryBooks.length})
          </button>
          <button
            onClick={() => setTab('issues')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === 'issues'
                ? 'bg-emerald-800 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            ইস্যু ও ফেরত তালিকা ({bookIssues.length})
          </button>
        </div>

        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tab === 'catalog' ? 'বই, লেখক বা কোড খুঁজুন...' : 'বই বা শিক্ষার্থীর নাম...'}
            className="w-full sm:w-64 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Catalog View */}
      {tab === 'catalog' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredBooks.map((book) => (
            <div
              key={book.id}
              className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm flex flex-col justify-between gap-4 hover:border-emerald-300 transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-latin text-xs font-bold rounded-lg bg-slate-100 text-slate-700 px-2.5 py-0.5">
                    {book.code}
                  </span>
                  <span className="rounded-full bg-emerald-50 text-emerald-800 px-2.5 py-0.5 text-xs font-semibold">
                    {book.category}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{book.title}</h3>
                <p className="text-xs text-slate-600 mt-1">লেখক: {book.author}</p>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <div className="text-xs">
                  <span className="text-slate-500">উপলব্ধ: </span>
                  <strong
                    className={
                      book.availableCopies > 0 ? 'text-emerald-700' : 'text-rose-600'
                    }
                  >
                    {book.availableCopies} / {book.totalCopies} কপি
                  </strong>
                </div>
                <button
                  onClick={() => openIssueModal(book.id)}
                  disabled={book.availableCopies <= 0}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-500 px-3 py-1.5 text-xs font-bold text-white transition"
                >
                  <BookMarked className="h-3.5 w-3.5" />
                  ইস্যু
                </button>
              </div>
            </div>
          ))}
          {filteredBooks.length === 0 && (
            <div className="col-span-full rounded-2xl bg-white p-10 text-center border border-slate-200 text-slate-500 text-sm">
              কোনো বই পাওয়া যায়নি।
            </div>
          )}
        </div>
      ) : (
        /* Issued Books View */
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="py-3.5 px-4">বইয়ের নাম</th>
                  <th className="py-3.5 px-4">শিক্ষার্থী</th>
                  <th className="py-3.5 px-4">ইস্যু ও শেষ তারিখ</th>
                  <th className="py-3.5 px-4">অবস্থা ও জরিমানা</th>
                  <th className="py-3.5 px-4 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredIssues.map((issue) => {
                  const isReturned = Boolean(issue.returnDate);
                  const overdueDays = isReturned ? 0 : getOverdueDays(issue.dueDate);
                  const estFine = isReturned ? issue.fine : overdueDays * 5;
                  return (
                    <tr key={issue.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-bold text-slate-900">{issue.bookTitle}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800">{issue.studentName}</div>
                        <div className="text-xs text-slate-500 font-latin">{issue.studentId}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        <div>ইস্যু: {issue.issueDate}</div>
                        <div className="font-semibold text-slate-800">ফেরত: {issue.dueDate}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        {isReturned ? (
                          <div>
                            <span className="inline-flex items-center rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-xs font-semibold">
                              ফেরত সম্পন্ন ({issue.returnDate})
                            </span>
                            {issue.fine > 0 && (
                              <div className="text-xs font-bold text-rose-700 mt-1">
                                আদায়কৃত জরিমানা: ৳{issue.fine}
                              </div>
                            )}
                          </div>
                        ) : overdueDays > 0 ? (
                          <div>
                            <span className="inline-flex items-center rounded-full bg-rose-100 text-rose-800 px-2.5 py-0.5 text-xs font-semibold">
                              {overdueDays} দিন মেয়াদোত্তীর্ণ
                            </span>
                            <div className="text-xs font-bold text-rose-700 mt-1">
                              আনুমানিক জরিমানা: ৳{estFine} (৳৫/দিন)
                            </div>
                          </div>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-xs font-semibold">
                            চলমান (সময়সীমার মধ্যে)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {!isReturned ? (
                          <button
                            onClick={() => handleReturnBook(issue.id, issue.bookTitle)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 px-3 py-1.5 text-xs font-bold text-white transition"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            বই ফেরত নিন
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">সম্পন্ন</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredIssues.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500 text-sm">
                      কোনো ইস্যুকৃত বইয়ের তথ্য নেই।
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Book Modal */}
      {addBookOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between bg-emerald-900 px-5 py-4 text-white">
              <div className="font-bold flex items-center gap-2">
                <Plus className="h-5 w-5 text-amber-300" />
                নতুন বই ক্যাটালগে যোগ করুন
              </div>
              <button onClick={() => setAddBookOpen(false)} className="p-1 hover:bg-white/10 rounded-lg">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddBook} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">বইয়ের নাম *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="যেমন: ঠাকুরমার ঝুলি"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">লেখকের নাম *</label>
                <input
                  type="text"
                  required
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                  placeholder="যেমন: দক্ষিণারঞ্জন মিত্র মজুমদার"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">বই কোড</label>
                  <input
                    type="text"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="LIB-110"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">মোট কপি *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newCopies}
                    onChange={(e) => setNewCopies(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ক্যাটাগরি</label>
                <input
                  type="text"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddBookOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-sm font-bold text-white"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Issue Book Modal */}
      {issueOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between bg-emerald-900 px-5 py-4 text-white">
              <div className="font-bold flex items-center gap-2">
                <BookMarked className="h-5 w-5 text-amber-300" />
                শিক্ষার্থীকে বই ইস্যু করুন
              </div>
              <button onClick={() => setIssueOpen(false)} className="p-1 hover:bg-white/10 rounded-lg">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleIssueBook} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">বই নির্বাচন করুন</label>
                <select
                  required
                  value={selectedBookId}
                  onChange={(e) => setSelectedBookId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  {availableBooks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} ({b.availableCopies} কপি উপলব্ধ)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  শিক্ষার্থী নির্বাচন করুন
                </label>
                <select
                  required
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  {activeStudents.map((s) => (
                    <option key={s.id} value={s.studentId}>
                      {s.name} — {s.className} ({s.studentId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ফেরত দেওয়ার শেষ তারিখ
                </label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIssueOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-sm font-bold text-white"
                >
                  ইস্যু নিশ্চিত করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
