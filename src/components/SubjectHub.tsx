import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ClipboardList,
  HelpCircle,
  MessageCircleHeart,
  NotebookPen,
  RotateCcw,
} from 'lucide-react';
import type { SubjectId, SubjectInfo } from '../types';
import { UrduArtwork } from './UrduArtwork';

interface SubjectHubProps {
  subject: SubjectInfo;
  onBack: () => void;
  onStartQuiz: (subjectId: SubjectId) => void;
  onOpenNotes: (subjectId: SubjectId, prefillTitle?: string, prefillContent?: string) => void;
  onOpenHomework: (subjectId: SubjectId) => void;
  onAskHelper: (subjectId: SubjectId, prompt: string) => void;
}

export function SubjectHub({
  subject,
  onBack,
  onStartQuiz,
  onOpenNotes,
  onOpenHomework,
  onAskHelper,
}: SubjectHubProps) {
  const [activeTab, setActiveTab] = useState<'lessons' | 'flashcards' | 'lab'>('lessons');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Math interactive fraction state
  const [numerator, setNumerator] = useState(3);
  const [denominator, setDenominator] = useState(6);

  // Science interactive photosynthesis sunlight level
  const [sunlight, setSunlight] = useState(70);

  const currentCard = subject.flashcards[cardIndex] || subject.flashcards[0];

  const handleNextCard = () => {
    setFlipped(false);
    setCardIndex((prev) => (prev + 1) % subject.flashcards.length);
  };

  const handlePrevCard = () => {
    setFlipped(false);
    setCardIndex((prev) => (prev - 1 + subject.flashcards.length) % subject.flashcards.length);
  };

  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const divisor = gcd(numerator, denominator);
  const simpNum = numerator / divisor;
  const simpDen = denominator / divisor;
  const fractionPct = Math.round((numerator / denominator) * 100);

  const oxygenRate = Math.min(100, Math.round(sunlight * 0.95));

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#6C537E] hover:text-[#2B193D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          All Subjects
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onStartQuiz(subject.id)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#DB2777] text-white text-sm font-semibold hover:bg-[#BE185D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            Take Quiz
          </button>
          <button
            onClick={() => onOpenHomework(subject.id)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#EDDCFE] text-[#2B193D] text-sm font-medium hover:bg-[#FAF5FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ClipboardList className="w-4 h-4 text-[#7C3AED]" />
            Add Homework
          </button>
          <button
            onClick={() => onAskHelper(subject.id, subject.helperPrompt)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] text-[#6D28D9] text-sm font-semibold hover:bg-[#EDE9FE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageCircleHeart className="w-4 h-4" />
            Ask Helper
          </button>
        </div>
      </div>

      {/* Header Split Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#EDDCEF] rounded-2xl overflow-hidden items-stretch">
        <div className="lg:col-span-7 p-8 flex flex-col justify-center gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#6C537E]">
            <span>{subject.tagline}</span>
            <span aria-hidden="true">·</span>
            <span>{subject.lessons.length} easy lessons</span>
            <span aria-hidden="true">·</span>
            <span>{subject.flashcards.length} flashcards</span>
          </div>
          <div className="flex items-baseline gap-4 flex-wrap">
            <h1 className="text-3xl sm:text-4xl font-bold text-[#2B193D] tracking-tight">
              {subject.name}
            </h1>
            <span className="font-urdu text-2xl text-[#9333EA]" dir="rtl">
              {subject.urduName}
            </span>
          </div>
          <p className="text-base text-[#6C537E] leading-relaxed max-w-xl">
            {subject.shortDescription}
          </p>

          <div className="pt-3">
            <div className="inline-flex items-center gap-1 p-1 bg-[#FAF5FF] border border-[#E9D5FF] rounded-xl">
              <button
                onClick={() => setActiveTab('lessons')}
                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'lessons'
                    ? 'bg-white text-[#2B193D] shadow-sm'
                    : 'text-[#6C537E] hover:text-[#2B193D]'
                }`}
              >
                Easy Lessons
              </button>
              <button
                onClick={() => setActiveTab('flashcards')}
                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'flashcards'
                    ? 'bg-white text-[#2B193D] shadow-sm'
                    : 'text-[#6C537E] hover:text-[#2B193D]'
                }`}
              >
                Flashcards
              </button>
              {(subject.id === 'math' || subject.id === 'science') && (
                <button
                  onClick={() => setActiveTab('lab')}
                  className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'lab'
                      ? 'bg-white text-[#2B193D] shadow-sm'
                      : 'text-[#6C537E] hover:text-[#2B193D]'
                  }`}
                >
                  {subject.id === 'math' ? 'Fraction Explorer' : 'Leaf Sun Lab'}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 min-h-[220px] bg-[#FAF5FF] relative overflow-hidden">
          {subject.imageUrl ? (
            <img
              src={subject.imageUrl}
              alt={`${subject.name} watercolor illustration`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <UrduArtwork />
          )}
        </div>
      </div>

      {/* Lessons Tab */}
      {activeTab === 'lessons' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {subject.lessons.map((lesson, idx) => (
            <article
              key={lesson.id}
              className="bg-white border border-[#EDDCEF] rounded-2xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#9333EA] mb-1">
                      0{idx + 1}. {lesson.subtitle}
                    </p>
                    <h2 className="text-lg font-bold text-[#2B193D] leading-snug">
                      {lesson.title}
                    </h2>
                  </div>
                  <BookOpen className="w-4 h-4 text-[#DB2777] shrink-0 mt-1" />
                </div>

                {lesson.urduHighlight && (
                  <div className="bg-[#FDF2F8] border border-[#FBCFE8] rounded-xl p-4 text-right space-y-1">
                    <p className="font-urdu text-lg text-[#581C87]" dir="rtl">
                      {lesson.urduHighlight}
                    </p>
                    {lesson.urduMeaning && (
                      <p className="text-xs text-[#6C537E] text-left leading-relaxed">
                        {lesson.urduMeaning}
                      </p>
                    )}
                  </div>
                )}

                {lesson.formula && (
                  <div className="bg-[#F5F3FF] border border-[#DDD6FE] rounded-xl px-4 py-3 font-mono text-xs sm:text-sm text-[#5B21B6] font-medium">
                    {lesson.formula}
                  </div>
                )}

                <ul className="space-y-2.5 text-sm text-[#4C3460] leading-relaxed">
                  {lesson.points.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#DB2777] shrink-0" aria-hidden="true" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-[#F3E8F6] flex items-center justify-between gap-2">
                <button
                  onClick={() =>
                    onOpenNotes(
                      subject.id,
                      lesson.title,
                      `${lesson.urduHighlight ? `${lesson.urduHighlight}\n\n` : ''}${lesson.formula ? `${lesson.formula}\n\n` : ''}${lesson.points.map((p) => `- ${p}`).join('\n')}`,
                    )
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C3AED] hover:text-[#5B21B6] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <NotebookPen className="w-3.5 h-3.5" />
                  Save to Notes
                </button>
                <button
                  onClick={() => onAskHelper(subject.id, `Explain "${lesson.title}" in simple steps with an example.`)}
                  className="text-xs font-semibold text-[#DB2777] hover:text-[#BE185D] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Ask Helper
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Flashcards Tab */}
      {activeTab === 'flashcards' && (
        <div className="max-w-2xl mx-auto space-y-5">
          <div className="flex items-center justify-between text-sm text-[#6C537E]">
            <span>
              Card <strong className="text-[#2B193D] tabular-nums">{cardIndex + 1}</strong> of{' '}
              <span className="tabular-nums">{subject.flashcards.length}</span>
            </span>
            <button
              onClick={() => {
                setFlipped(false);
                setCardIndex(0);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C3AED] hover:text-[#5B21B6] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restart deck
            </button>
          </div>

          <button
            onClick={() => setFlipped((prev) => !prev)}
            className={`w-full min-h-[260px] rounded-2xl border p-8 sm:p-10 text-center flex flex-col items-center justify-center gap-4 transition-all cursor-pointer ${
              flipped
                ? 'bg-[#FAF5FF] border-[#D8B4FE]'
                : 'bg-white border-[#EDDCEF] hover:border-[#F472B6]'
            }`}
          >
            <span className="text-xs font-semibold text-[#9333EA]">
              {flipped ? 'Answer' : 'Question · Tap to reveal'}
            </span>
            {!flipped ? (
              <div className="space-y-2">
                {currentCard.frontUrdu && (
                  <p className="font-urdu text-2xl text-[#581C87]" dir="rtl">
                    {currentCard.frontUrdu}
                  </p>
                )}
                <p className="text-xl sm:text-2xl font-bold text-[#2B193D]">{currentCard.front}</p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-2xl font-bold text-[#BE185D]">{currentCard.back}</p>
                {currentCard.example && (
                  <p className="text-sm text-[#6C537E] max-w-md leading-relaxed">
                    {currentCard.example}
                  </p>
                )}
              </div>
            )}
          </button>

          <div className="flex items-center justify-between gap-4">
            <button
              onClick={handlePrevCard}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-[#EDDCEF] text-sm font-medium text-[#2B193D] hover:bg-[#FDF2F8] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </button>
            <button
              onClick={handleNextCard}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7C3AED] text-white text-sm font-semibold hover:bg-[#6D28D9] transition-colors cursor-pointer"
            >
              Next Card
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Interactive Math Fraction Explorer */}
      {activeTab === 'lab' && subject.id === 'math' && (
        <div className="bg-white border border-[#EDDCEF] rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <h2 className="text-2xl font-bold text-[#2B193D]">Visual Fraction Explorer</h2>
            <p className="text-sm text-[#6C537E] leading-relaxed">
              Move the sliders to see how equal parts fill a whole strip and simplify automatically.
            </p>
            <div className="flex flex-wrap gap-2 py-2" aria-label="Fraction bar visualization">
              {Array.from({ length: denominator }).map((_, idx) => {
                const filled = idx < numerator;
                return (
                  <div
                    key={idx}
                    className={`flex-1 min-w-[28px] h-16 rounded-xl border transition-colors ${
                      filled
                        ? 'bg-gradient-to-br from-[#EC4899] to-[#9333EA] border-[#9333EA]'
                        : 'bg-[#FAF5FF] border-[#E9D5FF]'
                    }`}
                  />
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <div>
                <p className="text-xs text-[#6C537E]">Fraction</p>
                <p className="font-mono text-2xl font-semibold text-[#2B193D] tabular-nums">
                  {numerator}/{denominator}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6C537E]">Simplified</p>
                <p className="font-mono text-2xl font-semibold text-[#DB2777] tabular-nums">
                  {simpNum}/{simpDen}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6C537E]">Percentage</p>
                <p className="font-mono text-2xl font-semibold text-[#7C3AED] tabular-nums">
                  {fractionPct}%
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6 bg-[#FDF8FC] border border-[#EDDCEF] rounded-2xl p-6">
            <label className="block space-y-2">
              <div className="flex justify-between text-sm font-medium text-[#2B193D]">
                <span>Numerator (shaded parts)</span>
                <span className="font-mono tabular-nums text-[#DB2777]">{numerator}</span>
              </div>
              <input
                type="range"
                min={0}
                max={denominator}
                value={numerator}
                onChange={(e) => setNumerator(Number(e.target.value))}
                className="w-full accent-[#DB2777]"
              />
            </label>

            <label className="block space-y-2">
              <div className="flex justify-between text-sm font-medium text-[#2B193D]">
                <span>Denominator (total parts)</span>
                <span className="font-mono tabular-nums text-[#7C3AED]">{denominator}</span>
              </div>
              <input
                type="range"
                min={2}
                max={12}
                value={denominator}
                onChange={(e) => {
                  const nextDen = Number(e.target.value);
                  setDenominator(nextDen);
                  if (numerator > nextDen) setNumerator(nextDen);
                }}
                className="w-full accent-[#7C3AED]"
              />
            </label>
          </div>
        </div>
      )}

      {/* Interactive Science Sunlight / Photosynthesis Lab */}
      {activeTab === 'lab' && subject.id === 'science' && (
        <div className="bg-white border border-[#EDDCEF] rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <h2 className="text-2xl font-bold text-[#2B193D]">Photosynthesis Sunlight Lab</h2>
            <p className="text-sm text-[#6C537E] leading-relaxed">
              Adjust the sunlight reaching a green leaf and watch how food (glucose) and fresh oxygen output change.
            </p>
            <div className="grid grid-cols-3 gap-4 pt-2">
              <div className="bg-[#FDF2F8] border border-[#FBCFE8] rounded-xl p-4">
                <p className="text-xs text-[#6C537E]">Sunlight</p>
                <p className="font-mono text-2xl font-semibold text-[#DB2777] tabular-nums">{sunlight}%</p>
              </div>
              <div className="bg-[#F5F3FF] border border-[#DDD6FE] rounded-xl p-4">
                <p className="text-xs text-[#6C537E]">Oxygen Output</p>
                <p className="font-mono text-2xl font-semibold text-[#7C3AED] tabular-nums">{oxygenRate}%</p>
              </div>
              <div className="bg-[#FAF5FF] border border-[#E9D5FF] rounded-xl p-4">
                <p className="text-xs text-[#6C537E]">Leaf State</p>
                <p className="text-base font-bold text-[#2B193D] mt-1">
                  {sunlight < 25 ? 'Resting' : sunlight < 65 ? 'Growing' : 'Very Active'}
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-[#6C537E]">
                <span>Glucose &amp; Oxygen Progress</span>
                <span className="font-mono tabular-nums">{oxygenRate}%</span>
              </div>
              <div className="w-full h-3 bg-[#F3E8FF] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#EC4899] to-[#7C3AED] transition-all duration-200 rounded-full"
                  style={{ width: `${oxygenRate}%` }}
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5 bg-[#FDF8FC] border border-[#EDDCEF] rounded-2xl p-6">
            <label className="block space-y-2">
              <div className="flex justify-between text-sm font-medium text-[#2B193D]">
                <span>Sunlight Level</span>
                <span className="font-mono tabular-nums text-[#DB2777]">{sunlight}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={sunlight}
                onChange={(e) => setSunlight(Number(e.target.value))}
                className="w-full accent-[#DB2777]"
              />
            </label>
            <p className="text-xs text-[#6C537E] leading-relaxed">
              {sunlight < 25
                ? 'Low sunlight: Like evening or shade, the leaf makes very little glucose right now.'
                : sunlight < 65
                  ? 'Gentle sunlight: Photosynthesis runs steadily and releases calm bubbles of oxygen.'
                  : 'Bright morning sunlight: Chlorophyll works at full energy, making glucose and fresh oxygen quickly!'}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
