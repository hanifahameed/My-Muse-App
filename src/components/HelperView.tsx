import { useEffect, useRef, useState } from 'react';
import { Loader2, NotebookPen, Send, Trash2 } from 'lucide-react';
import { SUBJECTS, SUBJECT_MAP } from '../data/curriculum';
import type {
  ChatMessage,
  LanguageMode,
  QuizSubjectId,
  SubjectId,
} from '../types';

interface HelperViewProps {
  language: LanguageMode;
  onLanguageChange: (lang: LanguageMode) => void;
  initialSubject?: QuizSubjectId;
  initialPrompt?: string;
  onClearPrompt: () => void;
  onSaveAnswerToNotes: (subject: SubjectId, title: string, content: string) => void;
}

const STARTER_PROMPTS: Array<{ subject: SubjectId; text: string }> = [
  { subject: 'urdu', text: 'Ism, Fail aur Harf asaan misalon se samjhao' },
  { subject: 'math', text: 'Fractions ko add karna step by step batao' },
  { subject: 'science', text: 'Photosynthesis kya hota hai? Simple words mein samjhao' },
  { subject: 'english', text: 'Write a short 5-line paragraph on My Favorite Book' },
  { subject: 'islamiyat', text: 'Five Pillars of Islam aur unka matlab batao' },
];

export function HelperView({
  language,
  onLanguageChange,
  initialSubject = 'all',
  initialPrompt = '',
  onClearPrompt,
  onSaveAnswerToNotes,
}: HelperViewProps) {
  const [subject, setSubject] = useState<QuizSubjectId>(initialSubject);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      subject: 'all',
      text: 'Assalam o Alaikum! Main Muse Helper hoon. Aaj aap kis subject mein madad chahte hain — Urdu, English, Math, Science ya Islamiyat?',
      createdAtMs: Date.now(),
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSubject(initialSubject);
  }, [initialSubject]);

  useEffect(() => {
    if (initialPrompt) {
      setInput(initialPrompt);
      onClearPrompt();
    }
  }, [initialPrompt, onClearPrompt]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textOverride?: string) => {
    const clean = (textOverride ?? input).trim();
    if (!clean || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
      subject,
      createdAtMs: Date.now(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setErrorMsg('');
    setSending(true);

    try {
      const response = await fetch('/api/helper/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          language,
          messages: nextHistory
            .filter((m) => m.id !== 'welcome-msg')
            .map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not reach Muse Helper right now.');
      }

      const replyMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        subject,
        createdAtMs: Date.now(),
      };
      setMessages((prev) => [...prev, replyMsg]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSending(false);
    }
  };

  const handleResetChat = () => {
    setErrorMsg('');
    setMessages([
      {
        id: 'welcome-msg',
        role: 'assistant',
        subject,
        text: 'Assalam o Alaikum! Naya sawal poochhein — main asaan lafzon mein samjha doongi.',
        createdAtMs: Date.now(),
      },
    ]);
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#2B193D] tracking-tight">Muse Helper</h1>
          <p className="text-sm sm:text-base text-[#6C537E]">
            Ask any study question in Easy English, Roman Urdu, or Urdu script.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 bg-[#FAF5FF] border border-[#E9D5FF] rounded-xl">
            {(
              [
                { id: 'roman-ur', label: 'Roman Urdu' },
                { id: 'en', label: 'English' },
                { id: 'ur', label: 'اردو' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => onLanguageChange(opt.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  language === opt.id
                    ? 'bg-white text-[#2B193D] shadow-sm'
                    : 'text-[#6C537E] hover:text-[#2B193D]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleResetChat}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#EDDCEF] bg-white text-xs font-medium text-[#6C537E] hover:text-[#2B193D] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Chat
          </button>
        </div>
      </div>

      {/* Subject Focus Bar */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSubject('all')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
            subject === 'all'
              ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
              : 'bg-white text-[#6C537E] border-[#EDDCEF] hover:bg-[#FAF5FF]'
          }`}
        >
          All Subjects
        </button>
        {SUBJECTS.map((s) => (
          <button
            key={s.id}
            onClick={() => setSubject(s.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              subject === s.id
                ? 'bg-[#DB2777] text-white border-[#DB2777]'
                : 'bg-white text-[#6C537E] border-[#EDDCEF] hover:bg-[#FDF2F8]'
            }`}
          >
            {s.name}
          </button>
        ))}
      </div>

      {/* Chat Surface */}
      <div className="bg-white border border-[#EDDCEF] rounded-2xl overflow-hidden flex flex-col min-h-[460px] max-h-[640px]">
        <div className="flex-1 overflow-y-auto muse-soft-scroll p-5 sm:p-6 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const isUrduText = language === 'ur' && /[\u0600-\u06FF]/.test(msg.text);
            const saveSubj: SubjectId = msg.subject === 'all' ? 'english' : msg.subject;
            return (
              <div
                key={msg.id}
                className={`flex flex-col gap-1.5 ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  dir={isUrduText ? 'rtl' : 'ltr'}
                  className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-[#7C3AED] text-white rounded-br-md'
                      : 'bg-[#FDF2F8] border border-[#FBCFE8] text-[#2B193D] rounded-bl-md'
                  } ${isUrduText ? 'font-urdu text-right' : ''}`}
                >
                  {msg.text}
                </div>
                {!isUser && msg.id !== 'welcome-msg' && (
                  <button
                    onClick={() =>
                      onSaveAnswerToNotes(
                        saveSubj,
                        `Muse Helper — ${SUBJECT_MAP[saveSubj].name}`,
                        msg.text,
                      )
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#7C3AED] hover:text-[#5B21B6] px-1 cursor-pointer"
                  >
                    <NotebookPen className="w-3 h-3" />
                    Save answer to Notes
                  </button>
                )}
              </div>
            );
          })}

          {sending && (
            <div className="flex items-center gap-2 text-sm text-[#6C537E] bg-[#FAF5FF] border border-[#E9D5FF] rounded-2xl px-4 py-3 w-fit">
              <Loader2 className="w-4 h-4 animate-spin text-[#7C3AED]" />
              Muse Helper is writing...
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-sm text-[#BE123C]">
              {errorMsg}
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Starter Suggestions */}
        {messages.length <= 2 && (
          <div className="px-5 py-3 border-t border-[#F3E8F6] bg-[#FDF9FE] flex flex-wrap gap-2">
            {STARTER_PROMPTS.map((sp) => (
              <button
                key={sp.text}
                onClick={() => {
                  setSubject(sp.subject);
                  void sendMessage(sp.text);
                }}
                className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white border border-[#EDDCEF] text-[#4C3460] hover:border-[#C084FC] hover:text-[#6D28D9] transition-colors cursor-pointer"
              >
                {sp.text}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="p-4 border-t border-[#EDDCEF] bg-white flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              language === 'ur'
                ? 'اپنا سوال یہاں لکھیں...'
                : 'Ask a question about Urdu, English, Math, Science, or Islamiyat...'
            }
            dir={language === 'ur' ? 'rtl' : 'ltr'}
            className={`flex-1 px-4 py-2.5 rounded-xl border border-[#EDDCEF] bg-[#FDF8FC] text-sm text-[#2B193D] placeholder:text-[#9D84B0] focus:bg-white focus:border-[#C084FC] focus:outline-none ${
              language === 'ur' ? 'font-urdu text-right' : ''
            }`}
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#DB2777] text-white text-sm font-semibold hover:bg-[#BE185D] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Ask
          </button>
        </form>
      </div>
    </section>
  );
}
