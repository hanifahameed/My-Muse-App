export type SubjectId = 'urdu' | 'english' | 'math' | 'science' | 'islamiyat';

export type QuizSubjectId = SubjectId | 'all';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type LanguageMode = 'en' | 'roman-ur' | 'ur';

export type NoteColorTag = 'rose' | 'lavender' | 'lilac' | 'blush' | 'plum';

export type AppSection = 'home' | 'subjects' | 'quiz' | 'homework' | 'notes' | 'helper';

export interface FlashcardItem {
  id: string;
  front: string;
  frontUrdu?: string;
  back: string;
  example?: string;
}

export interface LessonItem {
  id: string;
  title: string;
  subtitle: string;
  points: string[];
  urduHighlight?: string;
  urduMeaning?: string;
  formula?: string;
}

export interface SubjectInfo {
  id: SubjectId;
  name: string;
  urduName: string;
  tagline: string;
  shortDescription: string;
  accentHex: string;
  softBgClass: string;
  accentTextClass: string;
  borderClass: string;
  imageUrl?: string;
  lessons: LessonItem[];
  flashcards: FlashcardItem[];
  helperPrompt: string;
}

export interface QuizQuestion {
  id: string;
  subject: SubjectId;
  difficulty: Difficulty;
  prompt: string;
  promptUrdu?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizResultRecord {
  id: string;
  ownerId: string;
  subject: QuizSubjectId;
  difficulty: Difficulty;
  score: number;
  totalQuestions: number;
  createdAtMs: number;
}

export interface HomeworkItem {
  id: string;
  ownerId: string;
  title: string;
  subject: SubjectId;
  dueDate: string;
  notes: string;
  status: 'pending' | 'completed';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface NoteItem {
  id: string;
  ownerId: string;
  title: string;
  subject: SubjectId;
  content: string;
  colorTag: NoteColorTag;
  isRtl: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  subject: QuizSubjectId;
  createdAtMs: number;
}
