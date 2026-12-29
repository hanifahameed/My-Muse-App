import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  RefreshCw,
  Wand2,
  XCircle,
} from 'lucide-react';
import { BUILTIN_QUIZ_BANK, SUBJECTS, SUBJECT_MAP } from '../data/curriculum';
import type {
  Difficulty,
  LanguageMode,
  QuizQuestion,
  QuizResultRecord,
  QuizSubjectId,
} from '../types';

interface QuizViewProps {
  initialSubject: QuizSubjectId;
  language: LanguageMode;
  quizHistory: QuizResultRecord[];
  onSaveResult: (subject: QuizSubjectId, difficulty: Difficulty, score: number, total: number) => Promise<void>;
  isSignedIn: boolean;
}

export function QuizView({
  initialSubject,
  language,
  quizHistory,
  onSaveResult,
  isSignedIn,
}: QuizViewProps) {
  const [selectedSubject, setSelectedSubject] = useState<QuizSubjectId>(initialSubject);
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<'setup' | 'active' | 'done'>('setup');
  const [loadingAi, setLoadingAi] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const availableBuiltInCount = useMemo(() => {
    const bySubj =
      selectedSubject === 'all'
        ? BUILTIN_QUIZ_BANK
        : BUILTIN_QUIZ_BANK.filter((q) => q.subject === selectedSubject);
    return bySubj.length;
  }, [selectedSubject]);

  const startBuiltInQuiz = () => {
    setErrorMsg('');
    setSavedNotice('');
    const pool =
      selectedSubject === 'all'
        ? BUILTIN_QUIZ_BANK
        : BUILTIN_QUIZ_BANK.filter((q) => q.subject === selectedSubject);

    const diffPool = pool.filter((q) => q.difficulty === difficulty);
    const ordered = [
      ...diffPool,
      ...pool.filter((q) => q.difficulty !== difficulty),
    ].slice(0, 5);

    setQuestions(ordered);
    setCurrentIndex(0);
    setSelectedOption(null);
    setScore(0);
    setPhase('active');
  };

  const startAiQuiz = async () => {
    setLoadingAi(true);
    setErrorMsg('');
    setSavedNotice('');
    try {
      const response = await fetch('/api/helper/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: selectedSubject,
          difficulty,
          count: 5,
          language,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not create fresh questions right now.');
      }
      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error('No quiz questions returned. Please try again.');
      }
      setQuestions(data.questions);
      setCurrentIndex(0);
      setSelectedOption(null);
      setScore(0);
      setPhase('active');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoadingAi(false);
    }
  };

  const handleChooseOption = (optionIdx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(optionIdx);
    const currentQ = questions[currentIndex];
    if (currentQ && optionIdx === currentQ.correctIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNextQuestion = async () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      return;
    }

    setPhase('done');
    try {
      await onSaveResult(selectedSubject, difficulty, score, questions.length);
      setSavedNotice(isSignedIn ? 'Score saved to your Muse account.' : 'Score saved in this browser.');
    } catch {
      setSavedNotice('Could not save score to the cloud right now.');
    }
  };

  const currentQuestion = questions[currentIndex];
  const pct = phase === 'done' && questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;

  return (
    <section className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-[#2B193D] tracking-tight">Practice Quiz</h1>
        <p className="text-sm sm:text-base text-[#6C537E]">
          Test yourself across Urdu, English, Math, Science, and Islamiyat with friendly instant feedback.
        </p>
      </div>

      {phase === 'setup' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-[#EDDCEF] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-[#2B193D]">Choose a Subject</label>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setSelectedSubject('all')}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    selectedSubject === 'all'
                      ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                      : 'bg-[#FAF5FF] text-[#4C3460] border-[#E9D5FF] hover:bg-[#F3E8FF]'
                  }`}
                >
                  All Mixed
                </button>
                {SUBJECTS.map((subj) => (
                  <button
                    key={subj.id}
                    onClick={() => setSelectedSubject(subj.id)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                      selectedSubject === subj.id
                        ? 'bg-[#DB2777] text-white border-[#DB2777]'
                        : 'bg-white text-[#4C3460] border-[#EDDCEF] hover:bg-[#FDF2F8]'
                    }`}
                  >
                    {subj.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-semibold text-[#2B193D]">Difficulty</label>
              <div className="inline-flex items-center gap-1 p-1 bg-[#FAF5FF] border border-[#E9D5FF] rounded-xl">
                {(['easy', 'medium', 'hard'] as Difficulty[]).map((level) => (
                  <button
                    key={level}
                    onClick={() => setDifficulty(level)}
                    className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      difficulty === level
                        ? 'bg-white text-[#2B193D] shadow-sm'
                        : 'text-[#6C537E] hover:text-[#2B193D]'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-sm text-[#BE123C]">
                {errorMsg}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={startBuiltInQuiz}
                className="px-6 py-2.5 rounded-xl bg-[#DB2777] text-white text-sm font-semibold hover:bg-[#BE185D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Start Quick Quiz ({Math.min(5, availableBuiltInCount)} Qs)
              </button>
              <button
                onClick={startAiQuiz}
                disabled={loadingAi}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] text-[#6D28D9] text-sm font-semibold hover:bg-[#EDE9FE] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {loadingAi ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Preparing Fresh Quiz...
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4" />
                    Generate Fresh AI Quiz
                  </>
                )}
              </button>
            </div>
          </div>

          <aside className="lg:col-span-5 bg-white border border-[#EDDCEF] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#2B193D]">Recent Quiz Scores</h2>
              <span className="text-xs text-[#6C537E] tabular-nums">{quizHistory.length} saved</span>
            </div>
            {quizHistory.length === 0 ? (
              <p className="text-sm text-[#6C537E] py-6 text-center leading-relaxed">
                No quiz results yet. Finish your first practice quiz to see your progress here!
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#F3E8F6] text-xs text-[#6C537E]">
                      <th className="py-2 font-medium">Subject</th>
                      <th className="py-2 font-medium">Level</th>
                      <th className="py-2 font-medium text-right">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F7EEF9]">
                    {quizHistory.slice(0, 6).map((item) => {
                      const label = item.subject === 'all' ? 'Mixed' : SUBJECT_MAP[item.subject]?.name || item.subject;
                      return (
                        <tr key={item.id}>
                          <td className="py-2.5 font-medium text-[#2B193D]">{label}</td>
                          <td className="py-2.5 text-[#6C537E] capitalize">{item.difficulty}</td>
                          <td className="py-2.5 text-right font-mono font-semibold text-[#7C3AED] tabular-nums">
                            {item.score}/{item.totalQuestions}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </aside>
        </div>
      )}

      {phase === 'active' && currentQuestion && (
        <div className="max-w-2xl mx-auto bg-white border border-[#EDDCEF] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-4 text-xs text-[#6C537E]">
            <span>
              {SUBJECT_MAP[currentQuestion.subject]?.name || currentQuestion.subject}
              <span aria-hidden="true"> · </span>
              Question <strong className="text-[#2B193D] tabular-nums">{currentIndex + 1}</strong> of{' '}
              <span className="tabular-nums">{questions.length}</span>
            </span>
            <span className="font-mono font-semibold text-[#DB2777] tabular-nums">
              Score: {score}
            </span>
          </div>

          <div className="w-full h-2 bg-[#F5ECFA] rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#EC4899] to-[#7C3AED] transition-all duration-200"
              style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
            />
          </div>

          <div className="space-y-2">
            {currentQuestion.promptUrdu && (
              <p className="font-urdu text-2xl text-[#581C87] text-right" dir="rtl">
                {currentQuestion.promptUrdu}
              </p>
            )}
            <h2 className="text-xl font-bold text-[#2B193D] leading-snug">
              {currentQuestion.prompt}
            </h2>
          </div>

          <div className="space-y-3">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrect = idx === currentQuestion.correctIndex;
              const revealed = selectedOption !== null;

              let btnClass =
                'bg-[#FDF8FC] border-[#EDDCEF] text-[#2B193D] hover:border-[#C084FC] hover:bg-[#FAF5FF]';
              if (revealed) {
                if (isCorrect) {
                  btnClass = 'bg-[#F0FDF4] border-[#86EFAC] text-[#166534]';
                } else if (isSelected && !isCorrect) {
                  btnClass = 'bg-[#FFF1F2] border-[#FDA4AF] text-[#9F1239]';
                } else {
                  btnClass = 'bg-[#FAF8FB] border-[#EFE8F2] text-[#8B7699]';
                }
              }

              return (
                <button
                  key={idx}
                  disabled={revealed}
                  onClick={() => handleChooseOption(idx)}
                  className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm sm:text-base font-medium flex items-center justify-between gap-3 transition-colors cursor-pointer disabled:cursor-default ${btnClass}`}
                >
                  <span>{opt}</span>
                  {revealed && isCorrect && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      Correct
                    </span>
                  )}
                  {revealed && isSelected && !isCorrect && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#BE123C] shrink-0">
                      <XCircle className="w-4 h-4" />
                      Try again
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {selectedOption !== null && (
            <div className="bg-[#FAF5FF] border border-[#E9D5FF] rounded-xl p-4 space-y-2">
              <p className="text-xs font-semibold text-[#6D28D9]">
                {selectedOption === currentQuestion.correctIndex ? 'MashaAllah, well done!' : 'Good try — here is why:'}
              </p>
              <p className="text-sm text-[#4C3460] leading-relaxed">{currentQuestion.explanation}</p>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setPhase('setup')}
              className="text-sm font-medium text-[#6C537E] hover:text-[#2B193D] cursor-pointer"
            >
              Change Quiz
            </button>
            <button
              disabled={selectedOption === null}
              onClick={() => void handleNextQuestion()}
              className="px-6 py-2.5 rounded-xl bg-[#7C3AED] text-white text-sm font-semibold hover:bg-[#6D28D9] disabled:opacity-45 transition-colors whitespace-nowrap cursor-pointer"
            >
              {currentIndex + 1 === questions.length ? 'See Result' : 'Next Question'}
            </button>
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="max-w-lg mx-auto bg-white border border-[#EDDCEF] rounded-2xl p-8 text-center space-y-5">
          <p className="text-xs font-semibold text-[#9333EA]">Quiz Complete</p>
          <h2 className="text-3xl font-bold text-[#2B193D]">
            {pct >= 80 ? 'MashaAllah, wonderful job!' : pct >= 50 ? 'Nice effort, keep shining!' : 'Great practice — try once more!'}
          </h2>
          <div className="py-2">
            <p className="font-mono text-5xl font-bold text-[#DB2777] tabular-nums">
              {score}/{questions.length}
            </p>
            <p className="text-sm text-[#6C537E] mt-1 tabular-nums">{pct}% accuracy</p>
          </div>
          {savedNotice && <p className="text-xs text-[#6C537E]">{savedNotice}</p>}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={startBuiltInQuiz}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#DB2777] text-white text-sm font-semibold hover:bg-[#BE185D] transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Practice Again
            </button>
            <button
              onClick={() => setPhase('setup')}
              className="px-5 py-2.5 rounded-xl bg-[#FAF5FF] border border-[#E9D5FF] text-[#6D28D9] text-sm font-semibold hover:bg-[#F3E8FF] transition-colors whitespace-nowrap cursor-pointer"
            >
              Pick Another Subject
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
