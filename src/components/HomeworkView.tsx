import { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import { SUBJECTS, SUBJECT_MAP } from '../data/curriculum';
import type { HomeworkItem, SubjectId } from '../types';

interface HomeworkViewProps {
  items: HomeworkItem[];
  initialSubject?: SubjectId;
  onAdd: (payload: { title: string; subject: SubjectId; dueDate: string; notes: string }) => Promise<void>;
  onToggle: (item: HomeworkItem) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function HomeworkView({
  items,
  initialSubject = 'urdu',
  onAdd,
  onToggle,
  onDelete,
}: HomeworkViewProps) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<SubjectId>(initialSubject);
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const filtered = useMemo(() => {
    return items
      .filter((item) => (statusFilter === 'all' ? true : item.status === statusFilter))
      .filter((item) => (subjectFilter === 'all' ? true : item.subject === subjectFilter))
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
        return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99');
      });
  }, [items, statusFilter, subjectFilter]);

  const pendingCount = items.filter((i) => i.status === 'pending').length;
  const doneCount = items.filter((i) => i.status === 'completed').length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setErrorMsg('Please write your homework task first.');
      return;
    }
    setErrorMsg('');
    setSubmitting(true);
    try {
      await onAdd({
        title: cleanTitle.slice(0, 140),
        subject,
        dueDate,
        notes: notes.trim().slice(0, 1000),
      });
      setTitle('');
      setDueDate('');
      setNotes('');
    } catch {
      setErrorMsg('Could not add this task right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#2B193D] tracking-tight">Homework Planner</h1>
          <p className="text-sm sm:text-base text-[#6C537E]">
            Keep all your daily tasks tidy and check them off as you finish.
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm text-[#6C537E]">
          <span>
            <strong className="text-[#DB2777] tabular-nums">{pendingCount}</strong> pending
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-[#7C3AED] tabular-nums">{doneCount}</strong> completed
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="lg:col-span-5 bg-white border border-[#EDDCEF] rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-[#2B193D]">Add New Homework</h2>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#6C537E]">Task title</span>
            <input
              type="text"
              value={title}
              maxLength={140}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Write 5 sentences on Mera School"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#EDDCEF] bg-[#FDF8FC] text-sm text-[#2B193D] placeholder:text-[#9D84B0] focus:bg-white focus:border-[#C084FC] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#6C537E]">Subject</span>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value as SubjectId)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EDDCEF] bg-[#FDF8FC] text-sm text-[#2B193D] focus:bg-white focus:border-[#C084FC] focus:outline-none"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#6C537E]">Due date</span>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EDDCEF] bg-[#FDF8FC] text-sm text-[#2B193D] focus:bg-white focus:border-[#C084FC] focus:outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#6C537E]">Short note (optional)</span>
            <textarea
              rows={2}
              value={notes}
              maxLength={1000}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Page number, exercise, or reminder..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#EDDCEF] bg-[#FDF8FC] text-sm text-[#2B193D] placeholder:text-[#9D84B0] focus:bg-white focus:border-[#C084FC] focus:outline-none resize-none"
            />
          </label>

          {errorMsg && (
            <p className="text-xs text-[#BE123C] bg-[#FFF1F2] border border-[#FECDD3] rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#DB2777] text-white text-sm font-semibold hover:bg-[#BE185D] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {submitting ? 'Saving...' : 'Add Homework'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-[#FAF5FF] border border-[#E9D5FF] rounded-xl">
              {(['all', 'pending', 'completed'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === st
                      ? 'bg-white text-[#2B193D] shadow-sm'
                      : 'text-[#6C537E] hover:text-[#2B193D]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value as SubjectId | 'all')}
              aria-label="Filter homework by subject"
              className="px-3.5 py-2 rounded-xl border border-[#EDDCEF] bg-white text-xs font-medium text-[#2B193D] focus:border-[#C084FC] focus:outline-none"
            >
              <option value="all">All Subjects</option>
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white border border-[#EDDCEF] rounded-2xl divide-y divide-[#F3E8F6]">
            {filtered.length === 0 ? (
              <div className="p-10 text-center space-y-1">
                <p className="text-sm font-semibold text-[#2B193D]">All tidy here!</p>
                <p className="text-xs text-[#6C537E]">Add a homework task on the left or change your filter.</p>
              </div>
            ) : (
              filtered.map((task) => {
                const subj = SUBJECT_MAP[task.subject];
                const isDone = task.status === 'completed';
                return (
                  <div
                    key={task.id}
                    className="p-4 sm:p-5 flex items-start justify-between gap-4 hover:bg-[#FDF9FE] transition-colors"
                  >
                    <button
                      onClick={() => void onToggle(task)}
                      className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-[#7C3AED] shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#D8B4FE] hover:text-[#DB2777] shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 space-y-1">
                        <p
                          className={`text-sm sm:text-base font-semibold ${
                            isDone ? 'line-through text-[#8B7699]' : 'text-[#2B193D]'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#6C537E]">
                          <span className={subj?.accentTextClass || 'text-[#7C3AED]'}>
                            {subj?.name || task.subject}
                          </span>
                          {task.dueDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">Due {task.dueDate}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{isDone ? 'Done' : 'Pending'}</span>
                        </div>
                        {task.notes && (
                          <p className="text-xs text-[#6C537E] leading-relaxed pt-0.5">{task.notes}</p>
                        )}
                      </div>
                    </button>

                    <button
                      onClick={() => void onDelete(task.id)}
                      aria-label={`Delete ${task.title}`}
                      className="p-2 rounded-lg text-[#9D84B0] hover:text-[#BE123C] hover:bg-[#FFF1F2] transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
