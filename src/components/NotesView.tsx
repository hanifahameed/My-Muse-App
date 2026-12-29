import { useEffect, useMemo, useState } from 'react';
import {
  AlignRight,
  Loader2,
  Plus,
  Save,
  Search,
  Trash2,
  Wand2,
} from 'lucide-react';
import { NOTE_COLORS, SUBJECTS, SUBJECT_MAP } from '../data/curriculum';
import type { LanguageMode, NoteColorTag, NoteItem, SubjectId } from '../types';

interface NotesViewProps {
  notes: NoteItem[];
  language: LanguageMode;
  prefill?: { subject: SubjectId; title: string; content: string } | null;
  onClearPrefill: () => void;
  onSaveNote: (payload: {
    id?: string;
    title: string;
    subject: SubjectId;
    content: string;
    colorTag: NoteColorTag;
    isRtl: boolean;
  }) => Promise<NoteItem>;
  onDeleteNote: (id: string) => Promise<void>;
}

const COLOR_KEYS: NoteColorTag[] = ['rose', 'lavender', 'lilac', 'blush', 'plum'];

export function NotesView({
  notes,
  language,
  prefill,
  onClearPrefill,
  onSaveNote,
  onDeleteNote,
}: NotesViewProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<SubjectId>('urdu');
  const [content, setContent] = useState('');
  const [colorTag, setColorTag] = useState<NoteColorTag>('rose');
  const [isRtl, setIsRtl] = useState(false);

  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (prefill) {
      setActiveId(null);
      setTitle(prefill.title);
      setSubject(prefill.subject);
      setContent(prefill.content);
      setIsRtl(prefill.subject === 'urdu' && /[\u0600-\u06FF]/.test(prefill.content));
      setColorTag(prefill.subject === 'urdu' ? 'rose' : 'lavender');
      setStatusMsg('Ready to save this note.');
      onClearPrefill();
    }
  }, [prefill, onClearPrefill]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes
      .filter((n) => (subjectFilter === 'all' ? true : n.subject === subjectFilter))
      .filter((n) =>
        q ? n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q) : true,
      )
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  }, [notes, subjectFilter, searchQuery]);

  const handleSelectNote = (note: NoteItem) => {
    setActiveId(note.id);
    setTitle(note.title);
    setSubject(note.subject);
    setContent(note.content);
    setColorTag(note.colorTag);
    setIsRtl(note.isRtl);
    setStatusMsg('');
  };

  const handleNewNote = () => {
    setActiveId(null);
    setTitle('');
    setContent('');
    setSubject(subjectFilter === 'all' ? 'urdu' : subjectFilter);
    setColorTag('lavender');
    setIsRtl(false);
    setStatusMsg('');
  };

  const handleSave = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setStatusMsg('Please enter a title before saving.');
      return;
    }
    setSaving(true);
    setStatusMsg('');
    try {
      const saved = await onSaveNote({
        id: activeId || undefined,
        title: cleanTitle.slice(0, 120),
        subject,
        content: content.slice(0, 20000),
        colorTag,
        isRtl,
      });
      setActiveId(saved.id);
      setStatusMsg('Saved neatly.');
    } catch {
      setStatusMsg('Could not save right now. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await onDeleteNote(id);
    if (activeId === id) {
      handleNewNote();
    }
  };

  const handleSummarize = async () => {
    if (content.trim().length < 15) {
      setStatusMsg('Write a few lines first so Muse Helper can summarize them.');
      return;
    }
    setSummarizing(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/helper/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, subject, content, language }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not summarize right now.');
      }
      setContent((prev) => `${prev.trim()}\n\nRevision Summary:\n${data.summary}`);
      setStatusMsg('Summary added! Click Save Note to keep it.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Could not summarize right now.');
    } finally {
      setSummarizing(false);
    }
  };

  const activeColor = NOTE_COLORS[colorTag];

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#2B193D] tracking-tight">Muse Notebook</h1>
          <p className="text-sm sm:text-base text-[#6C537E]">
            Write neat study notes in English or right-to-left Urdu, and summarize them whenever you revise.
          </p>
        </div>
        <button
          onClick={handleNewNote}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#DB2777] text-white text-sm font-semibold hover:bg-[#BE185D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Note
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Note List Sidebar */}
        <div className="lg:col-span-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#9D84B0] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes..."
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#EDDCEF] bg-white text-sm text-[#2B193D] placeholder:text-[#9D84B0] focus:border-[#C084FC] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setSubjectFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subjectFilter === 'all'
                  ? 'bg-[#7C3AED] text-white'
                  : 'bg-[#FAF5FF] text-[#6C537E] hover:bg-[#EDE9FE]'
              }`}
            >
              All
            </button>
            {SUBJECTS.map((s) => (
              <button
                key={s.id}
                onClick={() => setSubjectFilter(s.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  subjectFilter === s.id
                    ? 'bg-[#DB2777] text-white'
                    : 'bg-white border border-[#EDDCEF] text-[#6C537E] hover:bg-[#FDF2F8]'
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>

          <div className="space-y-2.5 max-h-[520px] overflow-y-auto muse-soft-scroll pr-1">
            {filteredNotes.length === 0 ? (
              <div className="bg-white border border-[#EDDCEF] rounded-2xl p-6 text-center text-sm text-[#6C537E]">
                No notes match yet. Write your first note on the right!
              </div>
            ) : (
              filteredNotes.map((note) => {
                const c = NOTE_COLORS[note.colorTag] || NOTE_COLORS.rose;
                const selected = activeId === note.id;
                return (
                  <button
                    key={note.id}
                    onClick={() => handleSelectNote(note)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      selected
                        ? `${c.bg} border-[#9333EA]`
                        : 'bg-white border-[#EDDCEF] hover:border-[#F472B6]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#2B193D] truncate">{note.title}</h3>
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 mt-1 ${c.swatch}`} aria-hidden="true" />
                    </div>
                    <p className="text-xs text-[#6C537E] mt-1">
                      {SUBJECT_MAP[note.subject]?.name || note.subject}
                    </p>
                    <p
                      className={`text-xs text-[#5E4870] mt-2 line-clamp-2 leading-relaxed ${
                        note.isRtl ? 'font-urdu text-right' : ''
                      }`}
                      dir={note.isRtl ? 'rtl' : 'ltr'}
                    >
                      {note.content || 'Empty note'}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Editor */}
        <div className={`lg:col-span-8 border rounded-2xl p-6 sm:p-8 space-y-5 transition-colors ${activeColor.bg} ${activeColor.border}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value as SubjectId)}
                aria-label="Note subject"
                className="px-3.5 py-2 rounded-xl border border-[#E9D5FF] bg-white text-xs sm:text-sm font-medium text-[#2B193D] focus:border-[#C084FC] focus:outline-none"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1.5" role="group" aria-label="Note paper tint">
                {COLOR_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setColorTag(key)}
                    aria-label={`${NOTE_COLORS[key].label} tint`}
                    className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                      NOTE_COLORS[key].swatch
                    } ${colorTag === key ? 'ring-2 ring-offset-2 ring-[#581C87] scale-110' : 'opacity-70 hover:opacity-100'}`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsRtl((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isRtl
                  ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                  : 'bg-white text-[#4C3460] border-[#E9D5FF] hover:bg-[#FAF5FF]'
              }`}
            >
              <AlignRight className="w-3.5 h-3.5" />
              {isRtl ? 'Urdu RTL On' : 'Urdu RTL'}
            </button>
          </div>

          <input
            type="text"
            value={title}
            maxLength={120}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isRtl ? 'عنوان لکھیں...' : 'Give your note a sweet title...'}
            dir={isRtl ? 'rtl' : 'ltr'}
            className={`w-full bg-white/80 border border-[#E9D5FF] rounded-xl px-4 py-3 text-lg sm:text-xl font-bold text-[#2B193D] placeholder:text-[#9D84B0] focus:bg-white focus:border-[#C084FC] focus:outline-none ${
              isRtl ? 'font-urdu text-right' : ''
            }`}
          />

          <textarea
            value={content}
            maxLength={20000}
            onChange={(e) => setContent(e.target.value)}
            placeholder={isRtl ? 'یہاں اپنے نوٹس لکھیں...' : 'Write your lesson points, examples, or questions here...'}
            rows={11}
            dir={isRtl ? 'rtl' : 'ltr'}
            className={`w-full bg-white/85 border border-[#E9D5FF] rounded-xl p-4 text-sm sm:text-base text-[#2B193D] placeholder:text-[#9D84B0] focus:bg-white focus:border-[#C084FC] focus:outline-none resize-y leading-relaxed ${
              isRtl ? 'font-urdu text-right' : ''
            }`}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7C3AED] text-white text-sm font-semibold hover:bg-[#6D28D9] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Note'}
              </button>

              <button
                type="button"
                onClick={() => void handleSummarize()}
                disabled={summarizing}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#E9D5FF] text-[#6D28D9] text-sm font-semibold hover:bg-[#FAF5FF] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {summarizing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Wand2 className="w-4 h-4" />
                )}
                {summarizing ? 'Summarizing...' : 'Summarize'}
              </button>

              {activeId && (
                <button
                  type="button"
                  onClick={() => void handleDelete(activeId)}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-medium text-[#BE123C] hover:bg-[#FFF1F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              )}
            </div>

            {statusMsg && (
              <p className="text-xs font-medium text-[#5B21B6]">{statusMsg}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
