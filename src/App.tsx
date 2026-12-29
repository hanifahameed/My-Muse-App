import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  HelpCircle,
  MessageCircleHeart,
  NotebookPen,
} from 'lucide-react';
import {
  HERO_IMAGE_URL,
  STARTER_HOMEWORK_SAMPLES,
  STARTER_NOTE_SAMPLES,
  SUBJECTS,
  SUBJECT_MAP,
} from './data/curriculum';
import {
  auth,
  db,
  ensureUserProfile,
  generateDocId,
  handleFirestoreError,
  OperationType,
  sanitizeId,
  signInWithGoogle,
  signOutMuse,
} from './lib/firebase';
import { UrduArtwork } from './components/UrduArtwork';
import { SubjectHub } from './components/SubjectHub';
import { QuizView } from './components/QuizView';
import { HomeworkView } from './components/HomeworkView';
import { NotesView } from './components/NotesView';
import { HelperView } from './components/HelperView';
import type {
  AppSection,
  Difficulty,
  HomeworkItem,
  LanguageMode,
  NoteColorTag,
  NoteItem,
  QuizResultRecord,
  QuizSubjectId,
  SubjectId,
} from './types';

const LS_NOTES_KEY = 'muse_guest_notes_v1';
const LS_HW_KEY = 'muse_guest_homework_v1';
const LS_QUIZ_KEY = 'muse_guest_quizzes_v1';
const LS_LANG_KEY = 'muse_preferred_lang_v1';

function loadGuestData<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveGuestData<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function toMillis(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export default function App() {
  const [section, setSection] = useState<AppSection>('home');
  const [activeSubjectId, setActiveSubjectId] = useState<SubjectId | null>(null);
  const [quizSubject, setQuizSubject] = useState<QuizSubjectId>('all');
  const [homeworkSubject, setHomeworkSubject] = useState<SubjectId>('urdu');
  const [helperSubject, setHelperSubject] = useState<QuizSubjectId>('all');
  const [helperPrompt, setHelperPrompt] = useState('');
  const [notePrefill, setNotePrefill] = useState<{ subject: SubjectId; title: string; content: string } | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [language, setLanguage] = useState<LanguageMode>(() =>
    loadGuestData<LanguageMode>(LS_LANG_KEY, 'roman-ur'),
  );

  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [homework, setHomework] = useState<HomeworkItem[]>([]);
  const [quizHistory, setQuizHistory] = useState<QuizResultRecord[]>([]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          const savedLang = await ensureUserProfile(
            nextUser.uid,
            nextUser.displayName || 'Muse Student',
            language,
          );
          setLanguage(savedLang);
        } catch (err) {
          console.error('Could not load user profile:', err);
        }
      }
    });
    return unsub;
  }, []);

  // Load guest data when signed out, or subscribe to Firestore when signed in
  useEffect(() => {
    if (!authReady) return;

    if (!user) {
      const now = Date.now();
      setNotes(
        loadGuestData<NoteItem[]>(
          LS_NOTES_KEY,
          STARTER_NOTE_SAMPLES.map((n, i) => ({
            ...n,
            ownerId: 'guest',
            createdAtMs: now - i * 1000,
            updatedAtMs: now - i * 1000,
          })),
        ),
      );
      setHomework(
        loadGuestData<HomeworkItem[]>(
          LS_HW_KEY,
          STARTER_HOMEWORK_SAMPLES.map((h, i) => ({
            ...h,
            ownerId: 'guest',
            createdAtMs: now - i * 1000,
            updatedAtMs: now - i * 1000,
          })),
        ),
      );
      setQuizHistory(loadGuestData<QuizResultRecord[]>(LS_QUIZ_KEY, []));
      return;
    }

    const uid = user.uid;
    const notesPath = `users/${uid}/notes`;
    const hwPath = `users/${uid}/homework`;
    const quizPath = `users/${uid}/quizResults`;

    const notesQuery = query(
      collection(db, notesPath),
      where('ownerId', '==', uid),
      limit(50),
    );
    const hwQuery = query(
      collection(db, hwPath),
      where('ownerId', '==', uid),
      limit(50),
    );
    const quizQuery = query(
      collection(db, quizPath),
      where('ownerId', '==', uid),
      limit(30),
    );

    const unsubNotes = onSnapshot(
      notesQuery,
      (snap) => {
        const list: NoteItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || uid),
            title: String(data.title || 'Untitled Note'),
            subject: (data.subject as SubjectId) || 'urdu',
            content: String(data.content || ''),
            colorTag: (data.colorTag as NoteColorTag) || 'rose',
            isRtl: Boolean(data.isRtl),
            createdAtMs: toMillis(data.createdAt),
            updatedAtMs: toMillis(data.updatedAt),
          };
        });
        setNotes(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, notesPath),
    );

    const unsubHw = onSnapshot(
      hwQuery,
      (snap) => {
        const list: HomeworkItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || uid),
            title: String(data.title || 'Homework Task'),
            subject: (data.subject as SubjectId) || 'urdu',
            dueDate: String(data.dueDate || ''),
            notes: String(data.notes || ''),
            status: data.status === 'completed' ? 'completed' : 'pending',
            createdAtMs: toMillis(data.createdAt),
            updatedAtMs: toMillis(data.updatedAt),
          };
        });
        setHomework(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, hwPath),
    );

    const unsubQuiz = onSnapshot(
      quizQuery,
      (snap) => {
        const list: QuizResultRecord[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              subject: (data.subject as QuizSubjectId) || 'all',
              difficulty: (data.difficulty as Difficulty) || 'easy',
              score: Number(data.score || 0),
              totalQuestions: Number(data.totalQuestions || 5),
              createdAtMs: toMillis(data.createdAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setQuizHistory(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, quizPath),
    );

    return () => {
      unsubNotes();
      unsubHw();
      unsubQuiz();
    };
  }, [authReady, user]);

  const handleAuthAction = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      if (user) {
        await signOutMuse();
      } else {
        await signInWithGoogle();
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in could not complete.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLanguageChange = useCallback(
    async (nextLang: LanguageMode) => {
      setLanguage(nextLang);
      saveGuestData(LS_LANG_KEY, nextLang);
      if (user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            ownerId: user.uid,
            displayName: (user.displayName || 'Muse Student').trim().slice(0, 80) || 'Muse Student',
            preferredLanguage: nextLang,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.error('Could not save language preference:', err);
        }
        void path;
      }
    },
    [user],
  );

  // Notes handlers
  const handleSaveNote = async (payload: {
    id?: string;
    title: string;
    subject: SubjectId;
    content: string;
    colorTag: NoteColorTag;
    isRtl: boolean;
  }): Promise<NoteItem> => {
    const cleanTitle = payload.title.trim().slice(0, 120) || 'Untitled Note';
    const cleanContent = payload.content.slice(0, 20000);
    const now = Date.now();

    if (!user) {
      const noteId = payload.id || generateDocId('note');
      const existingItem = notes.find((n) => n.id === noteId);
      const nextItem: NoteItem = {
        id: noteId,
        ownerId: 'guest',
        title: cleanTitle,
        subject: payload.subject,
        content: cleanContent,
        colorTag: payload.colorTag,
        isRtl: payload.isRtl,
        createdAtMs: existingItem?.createdAtMs || now,
        updatedAtMs: now,
      };
      const updated = existingItem
        ? notes.map((n) => (n.id === noteId ? nextItem : n))
        : [nextItem, ...notes];
      setNotes(updated);
      saveGuestData(LS_NOTES_KEY, updated);
      return nextItem;
    }

    const uid = user.uid;
    const noteId = sanitizeId(payload.id || generateDocId('note'));
    const path = `users/${uid}/notes/${noteId}`;
    try {
      if (payload.id && notes.some((n) => n.id === noteId)) {
        await updateDoc(doc(db, 'users', uid, 'notes', noteId), {
          title: cleanTitle,
          subject: payload.subject,
          content: cleanContent,
          colorTag: payload.colorTag,
          isRtl: payload.isRtl,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'users', uid, 'notes', noteId), {
          ownerId: uid,
          title: cleanTitle,
          subject: payload.subject,
          content: cleanContent,
          colorTag: payload.colorTag,
          isRtl: payload.isRtl,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return {
        id: noteId,
        ownerId: uid,
        title: cleanTitle,
        subject: payload.subject,
        content: cleanContent,
        colorTag: payload.colorTag,
        isRtl: payload.isRtl,
        createdAtMs: now,
        updatedAtMs: now,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const handleDeleteNote = async (id: string) => {
    if (!user) {
      const updated = notes.filter((n) => n.id !== id);
      setNotes(updated);
      saveGuestData(LS_NOTES_KEY, updated);
      return;
    }
    const uid = user.uid;
    const safeId = sanitizeId(id);
    const path = `users/${uid}/notes/${safeId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'notes', safeId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  // Homework handlers
  const handleAddHomework = async (payload: {
    title: string;
    subject: SubjectId;
    dueDate: string;
    notes: string;
  }) => {
    const cleanTitle = payload.title.trim().slice(0, 140);
    const cleanNotes = payload.notes.trim().slice(0, 1000);
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(payload.dueDate) ? payload.dueDate : '';
    const now = Date.now();
    const hwId = generateDocId('hw');

    if (!user) {
      const nextItem: HomeworkItem = {
        id: hwId,
        ownerId: 'guest',
        title: cleanTitle,
        subject: payload.subject,
        dueDate: cleanDate,
        notes: cleanNotes,
        status: 'pending',
        createdAtMs: now,
        updatedAtMs: now,
      };
      const updated = [nextItem, ...homework];
      setHomework(updated);
      saveGuestData(LS_HW_KEY, updated);
      return;
    }

    const uid = user.uid;
    const path = `users/${uid}/homework/${hwId}`;
    try {
      await setDoc(doc(db, 'users', uid, 'homework', hwId), {
        ownerId: uid,
        title: cleanTitle,
        subject: payload.subject,
        dueDate: cleanDate,
        notes: cleanNotes,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const handleToggleHomework = async (item: HomeworkItem) => {
    const nextStatus = item.status === 'completed' ? 'pending' : 'completed';
    if (!user) {
      const updated = homework.map((h) =>
        h.id === item.id ? { ...h, status: nextStatus as 'pending' | 'completed', updatedAtMs: Date.now() } : h,
      );
      setHomework(updated);
      saveGuestData(LS_HW_KEY, updated);
      return;
    }

    const uid = user.uid;
    const safeId = sanitizeId(item.id);
    const path = `users/${uid}/homework/${safeId}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'homework', safeId), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleDeleteHomework = async (id: string) => {
    if (!user) {
      const updated = homework.filter((h) => h.id !== id);
      setHomework(updated);
      saveGuestData(LS_HW_KEY, updated);
      return;
    }
    const uid = user.uid;
    const safeId = sanitizeId(id);
    const path = `users/${uid}/homework/${safeId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'homework', safeId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  // Quiz result save
  const handleSaveQuizResult = async (
    subject: QuizSubjectId,
    difficulty: Difficulty,
    score: number,
    totalQuestions: number,
  ) => {
    const safeTotal = Math.min(25, Math.max(1, Math.round(totalQuestions)));
    const safeScore = Math.min(safeTotal, Math.max(0, Math.round(score)));
    const resultId = generateDocId('quiz');

    if (!user) {
      const record: QuizResultRecord = {
        id: resultId,
        ownerId: 'guest',
        subject,
        difficulty,
        score: safeScore,
        totalQuestions: safeTotal,
        createdAtMs: Date.now(),
      };
      const updated = [record, ...quizHistory].slice(0, 30);
      setQuizHistory(updated);
      saveGuestData(LS_QUIZ_KEY, updated);
      return;
    }

    const uid = user.uid;
    const path = `users/${uid}/quizResults/${resultId}`;
    try {
      await setDoc(doc(db, 'users', uid, 'quizResults', resultId), {
        ownerId: uid,
        subject,
        difficulty,
        score: safeScore,
        totalQuestions: safeTotal,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const goTo = (nextSection: AppSection) => {
    setSection(nextSection);
    if (nextSection !== 'subjects') {
      setActiveSubjectId(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openSubject = (id: SubjectId) => {
    setActiveSubjectId(id);
    setSection('subjects');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openNoteWithPrefill = (subject: SubjectId, title = '', content = '') => {
    if (title || content) {
      setNotePrefill({ subject, title, content });
    }
    setSection('notes');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openHelperWithPrompt = (subject: QuizSubjectId, prompt: string) => {
    setHelperSubject(subject);
    setHelperPrompt(prompt);
    setSection('helper');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const pendingHomeworkCount = homework.filter((h) => h.status === 'pending').length;
  const activeSubject = activeSubjectId ? SUBJECT_MAP[activeSubjectId] : null;

  const navItems: Array<{ id: AppSection; label: string; icon: typeof BookOpen }> = [
    { id: 'subjects', label: 'Subjects', icon: BookOpen },
    { id: 'quiz', label: 'Quiz', icon: HelpCircle },
    { id: 'homework', label: 'Homework', icon: ClipboardList },
    { id: 'notes', label: 'Notes', icon: NotebookPen },
    { id: 'helper', label: 'Helper', icon: MessageCircleHeart },
  ];

  return (
    <div className="min-h-screen bg-[#FDF8FC] text-[#2B193D] flex flex-col">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#FDF8FC]/95 backdrop-blur-sm border-b border-[#EDDCEF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            onClick={() => goTo('home')}
            className="font-display text-2xl font-extrabold tracking-tight bg-gradient-to-r from-[#DB2777] to-[#7C3AED] bg-clip-text text-transparent whitespace-nowrap shrink-0 cursor-pointer"
          >
            Muse
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6C537E]" aria-label="Primary navigation">
            {navItems.map((item) => {
              const isActive = section === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => goTo(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-[#2B193D] border-[#DB2777] font-semibold'
                      : 'border-transparent hover:text-[#2B193D] hover:border-[#E9D5FF]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              onClick={() => void handleAuthAction()}
              disabled={authBusy || !authReady}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#7C3AED] text-white hover:bg-[#6D28D9] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {authBusy ? 'Please wait...' : user ? 'Sign out' : 'Sign in'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 pb-24 md:pb-14">
        {authError && (
          <div className="mb-6 p-3.5 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-sm text-[#BE123C]">
            {authError}
          </div>
        )}

        {/* HOME VIEW */}
        {section === 'home' && (
          <div className="space-y-10">
            {/* Hero Greeting Banner */}
            <section className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#EDDCEF] rounded-3xl overflow-hidden items-stretch">
              <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-center gap-5">
                <div className="text-xs font-medium text-[#9333EA] flex items-center gap-2">
                  <span>{user ? `Welcome back, ${user.displayName?.split(' ')[0] || 'friend'}` : 'Your pink & purple study corner'}</span>
                  <span aria-hidden="true">·</span>
                  <span>5 subjects</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-extrabold text-[#2B193D] tracking-tight leading-[1.12]">
                  Assalam o Alaikum,{' '}
                  <span className="bg-gradient-to-r from-[#DB2777] to-[#7C3AED] bg-clip-text text-transparent">
                    Muse
                  </span>
                </h1>

                <p className="text-base text-[#6C537E] leading-relaxed max-w-md">
                  A sweet and simple space to learn Urdu, English, Math, Science, and Islamiyat — take quizzes, finish homework, write notes, and ask your friendly Helper.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    onClick={() => goTo('subjects')}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#DB2777] text-white text-sm font-semibold hover:bg-[#BE185D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Explore Subjects
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => goTo('helper')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#FAF5FF] border border-[#E9D5FF] text-[#6D28D9] text-sm font-semibold hover:bg-[#F3E8FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <MessageCircleHeart className="w-4 h-4" />
                    Ask Helper
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 min-h-[260px] lg:min-h-[380px] bg-[#FDF2F8] relative overflow-hidden">
                <img
                  src={HERO_IMAGE_URL}
                  alt="Cozy watercolor study desk with pink notebook, purple pencils, and wildflowers"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </section>

            {/* Full-width 4-Column Quiet Study Summary Strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                onClick={() => goTo('subjects')}
                className="text-left bg-white border border-[#EDDCEF] rounded-2xl p-5 hover:border-[#F472B6] transition-colors cursor-pointer"
              >
                <p className="text-xs font-medium text-[#6C537E]">Subjects</p>
                <p className="font-display text-3xl font-bold text-[#2B193D] mt-1 tabular-nums">5</p>
                <p className="text-xs text-[#9333EA] mt-1">Urdu to Islamiyat</p>
              </button>

              <button
                onClick={() => goTo('homework')}
                className="text-left bg-white border border-[#EDDCEF] rounded-2xl p-5 hover:border-[#F472B6] transition-colors cursor-pointer"
              >
                <p className="text-xs font-medium text-[#6C537E]">Pending Homework</p>
                <p className="font-display text-3xl font-bold text-[#DB2777] mt-1 tabular-nums">
                  {pendingHomeworkCount}
                </p>
                <p className="text-xs text-[#6C537E] mt-1">Open checklist</p>
              </button>

              <button
                onClick={() => goTo('notes')}
                className="text-left bg-white border border-[#EDDCEF] rounded-2xl p-5 hover:border-[#C084FC] transition-colors cursor-pointer"
              >
                <p className="text-xs font-medium text-[#6C537E]">Saved Notes</p>
                <p className="font-display text-3xl font-bold text-[#7C3AED] mt-1 tabular-nums">
                  {notes.length}
                </p>
                <p className="text-xs text-[#6C537E] mt-1">{user ? 'Synced to cloud' : 'In this browser'}</p>
              </button>

              <button
                onClick={() => goTo('quiz')}
                className="text-left bg-white border border-[#EDDCEF] rounded-2xl p-5 hover:border-[#C084FC] transition-colors cursor-pointer"
              >
                <p className="text-xs font-medium text-[#6C537E]">Quizzes Taken</p>
                <p className="font-display text-3xl font-bold text-[#2B193D] mt-1 tabular-nums">
                  {quizHistory.length}
                </p>
                <p className="text-xs text-[#DB2777] mt-1">Start a new quiz</p>
              </button>
            </section>

            {/* Five Subjects Grid */}
            <section className="space-y-5">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#2B193D] tracking-tight">
                    Choose Your Subject
                  </h2>
                  <p className="text-sm text-[#6C537E] mt-1">
                    Pick any subject to read easy lessons, flip flashcards, or try a quiz.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {SUBJECTS.map((subj) => (
                  <button
                    key={subj.id}
                    onClick={() => openSubject(subj.id)}
                    className="group text-left bg-white border border-[#EDDCEF] rounded-2xl overflow-hidden hover:border-[#C084FC] transition-all flex flex-col cursor-pointer"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#FAF5FF]">
                      {subj.imageUrl ? (
                        <img
                          src={subj.imageUrl}
                          alt={`${subj.name} illustration`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      ) : (
                        <UrduArtwork className="group-hover:scale-[1.03] transition-transform duration-300" />
                      )}
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="text-xl font-bold text-[#2B193D]">{subj.name}</h3>
                          <span className={`font-urdu text-lg ${subj.accentTextClass}`} dir="rtl">
                            {subj.urduName}
                          </span>
                        </div>
                        <p className="text-xs text-[#6C537E]">
                          {subj.tagline} · {subj.lessons.length} lessons
                        </p>
                        <p className="text-sm text-[#574069] leading-relaxed pt-1">
                          {subj.shortDescription}
                        </p>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${subj.accentTextClass}`}>
                        Open {subj.name}
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                  </button>
                ))}

                {/* Cute Quick Tools Card to complete balanced 3x2 grid */}
                <div className="bg-gradient-to-br from-[#FDF2F8] via-[#FAF5FF] to-[#F3E8FF] border border-[#E9D5FF] rounded-2xl p-6 flex flex-col justify-between gap-6">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#9333EA]">Quick Study Tools</p>
                    <h3 className="text-xl font-bold text-[#2B193D]">All in one place</h3>
                    <p className="text-sm text-[#5E4870] leading-relaxed">
                      Jump directly to your notebook, homework checklist, quiz practice, or Muse Helper.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => {
                        setQuizSubject('all');
                        goTo('quiz');
                      }}
                      className="px-3.5 py-2.5 rounded-xl bg-white border border-[#EDDCEF] text-xs font-semibold text-[#2B193D] hover:border-[#DB2777] text-left transition-colors cursor-pointer"
                    >
                      Quick Quiz
                    </button>
                    <button
                      onClick={() => goTo('homework')}
                      className="px-3.5 py-2.5 rounded-xl bg-white border border-[#EDDCEF] text-xs font-semibold text-[#2B193D] hover:border-[#DB2777] text-left transition-colors cursor-pointer"
                    >
                      Homework
                    </button>
                    <button
                      onClick={() => goTo('notes')}
                      className="px-3.5 py-2.5 rounded-xl bg-white border border-[#EDDCEF] text-xs font-semibold text-[#2B193D] hover:border-[#7C3AED] text-left transition-colors cursor-pointer"
                    >
                      Make Notes
                    </button>
                    <button
                      onClick={() => goTo('helper')}
                      className="px-3.5 py-2.5 rounded-xl bg-[#7C3AED] text-white text-xs font-semibold hover:bg-[#6D28D9] text-left transition-colors cursor-pointer"
                    >
                      Ask Helper
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* SUBJECTS LIST OR DETAIL HUB */}
        {section === 'subjects' && !activeSubject && (
          <section className="space-y-8">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold text-[#2B193D] tracking-tight">All Subjects</h1>
              <p className="text-sm sm:text-base text-[#6C537E]">
                Choose a subject below to explore bite-sized lessons, flashcards, and interactive practice.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {SUBJECTS.map((subj) => (
                <button
                  key={subj.id}
                  onClick={() => openSubject(subj.id)}
                  className="group text-left bg-white border border-[#EDDCEF] rounded-2xl overflow-hidden hover:border-[#C084FC] transition-all flex flex-col cursor-pointer"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#FAF5FF]">
                    {subj.imageUrl ? (
                      <img
                        src={subj.imageUrl}
                        alt={`${subj.name} illustration`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <UrduArtwork className="group-hover:scale-[1.03] transition-transform duration-300" />
                    )}
                  </div>
                  <div className="p-5 space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="text-xl font-bold text-[#2B193D]">{subj.name}</h2>
                      <span className={`font-urdu text-lg ${subj.accentTextClass}`} dir="rtl">
                        {subj.urduName}
                      </span>
                    </div>
                    <p className="text-sm text-[#6C537E] leading-relaxed">{subj.shortDescription}</p>
                    <p className="text-xs font-semibold text-[#9333EA] pt-1">
                      {subj.lessons.length} lessons · {subj.flashcards.length} flashcards
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {section === 'subjects' && activeSubject && (
          <SubjectHub
            subject={activeSubject}
            onBack={() => setActiveSubjectId(null)}
            onStartQuiz={(id) => {
              setQuizSubject(id);
              goTo('quiz');
            }}
            onOpenNotes={(id, title, content) => openNoteWithPrefill(id, title, content)}
            onOpenHomework={(id) => {
              setHomeworkSubject(id);
              goTo('homework');
            }}
            onAskHelper={(id, prompt) => openHelperWithPrompt(id, prompt)}
          />
        )}

        {/* QUIZ VIEW */}
        {section === 'quiz' && (
          <QuizView
            initialSubject={quizSubject}
            language={language}
            quizHistory={quizHistory}
            onSaveResult={handleSaveQuizResult}
            isSignedIn={Boolean(user)}
          />
        )}

        {/* HOMEWORK VIEW */}
        {section === 'homework' && (
          <HomeworkView
            items={homework}
            initialSubject={homeworkSubject}
            onAdd={handleAddHomework}
            onToggle={handleToggleHomework}
            onDelete={handleDeleteHomework}
          />
        )}

        {/* NOTES VIEW */}
        {section === 'notes' && (
          <NotesView
            notes={notes}
            language={language}
            prefill={notePrefill}
            onClearPrefill={() => setNotePrefill(null)}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
          />
        )}

        {/* HELPER VIEW */}
        {section === 'helper' && (
          <HelperView
            language={language}
            onLanguageChange={(next) => void handleLanguageChange(next)}
            initialSubject={helperSubject}
            initialPrompt={helperPrompt}
            onClearPrompt={() => setHelperPrompt('')}
            onSaveAnswerToNotes={(subj, title, content) => openNoteWithPrefill(subj, title, content)}
          />
        )}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-[#EDDCEF] bg-white/70">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between text-xs text-[#6C537E]">
          <span>Assalam o Alaikum, Muse — Urdu, English, Math, Science &amp; Islamiyat</span>
          <span className="font-urdu text-sm text-[#7C3AED]" dir="rtl">
            رَبِّ زِدْنِي عِلْمًا
          </span>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (Compact <= 15% viewport) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-sm border-t border-[#EDDCEF] h-16 px-2 flex items-center justify-around"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              onClick={() => goTo(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-xl min-w-[54px] transition-colors cursor-pointer ${
                active ? 'text-[#DB2777]' : 'text-[#6C537E]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-semibold whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
