import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const SUBJECT_NAMES: Record<string, string> = {
  all: 'All Subjects (Urdu, English, Math, Science, Islamiyat)',
  urdu: 'Urdu',
  english: 'English',
  math: 'Mathematics',
  science: 'Science',
  islamiyat: 'Islamiyat',
};

const LANGUAGE_INSTRUCTIONS: Record<string, string> = {
  en: 'Reply in simple, warm, encouraging English that a school student can easily understand.',
  'roman-ur':
    'Reply in friendly, clear Roman Urdu (Urdu written in English letters, like "Assalam o Alaikum! Aaj hum..."), mixing simple English terms for Math/Science where helpful.',
  ur: 'Reply primarily in clear, simple Urdu script (اردو). Keep Math equations and symbols clean and easy to read.',
};

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function getFriendlyError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Please check your GEMINI_API_KEY in Settings > Secrets and try again.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Muse Helper is busy right now (rate limit reached). Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: 'Could not reach Muse Helper right now. Please try again in a moment.',
  };
}

app.post('/api/helper/chat', async (req, res) => {
  try {
    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const subjectKey = sanitizeString(req.body?.subject, 30) || 'all';
    const langKey = sanitizeString(req.body?.language, 20) || 'roman-ur';

    const messages = rawMessages
      .slice(-12)
      .map((m: { role?: unknown; text?: unknown }) => ({
        role: m?.role === 'assistant' ? 'assistant' : 'user',
        text: sanitizeString(m?.text, 2000),
      }))
      .filter((m: { text: string }) => m.text.length > 0);

    if (messages.length === 0) {
      res.status(400).json({ error: 'Please type a question first.' });
      return;
    }

    const subjectLabel = SUBJECT_NAMES[subjectKey] || SUBJECT_NAMES.all;
    const langInstruction = LANGUAGE_INSTRUCTIONS[langKey] || LANGUAGE_INSTRUCTIONS['roman-ur'];

    const systemInstruction = [
      'You are Muse Helper, a kind, patient, and cheerful school study tutor.',
      `Current focus subject: ${subjectLabel}.`,
      langInstruction,
      'Give step-by-step explanations with short bullet points or examples. Keep answers concise, warm, respectful, and easy to read (avoid heavy markdown symbols like ## or **; use plain clean lines and dashes).',
      'For Islamiyat questions, be deeply respectful, accurate, and focus on widely agreed core teachings.',
    ].join('\n');

    const conversationText = messages
      .map((m: { role: string; text: string }) => (m.role === 'assistant' ? `Muse Helper: ${m.text}` : `Student: ${m.text}`))
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: conversationText,
      system_instruction: systemInstruction,
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'Muse Helper sent an empty answer. Please try asking in another way.' });
      return;
    }

    res.json({ reply });
  } catch (err) {
    console.error('Helper chat error:', err);
    const info = getFriendlyError(err);
    res.status(info.status).json({ error: info.message });
  }
});

app.post('/api/helper/summarize', async (req, res) => {
  try {
    const title = sanitizeString(req.body?.title, 120) || 'Study Note';
    const subjectKey = sanitizeString(req.body?.subject, 30) || 'all';
    const content = sanitizeString(req.body?.content, 8000);
    const langKey = sanitizeString(req.body?.language, 20) || 'en';

    if (content.length < 15) {
      res.status(400).json({ error: 'Write a little more in your note before summarizing.' });
      return;
    }

    const subjectLabel = SUBJECT_NAMES[subjectKey] || SUBJECT_NAMES.all;
    const langInstruction = LANGUAGE_INSTRUCTIONS[langKey] || LANGUAGE_INSTRUCTIONS.en;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Title: ${title}\nSubject: ${subjectLabel}\n\nNote:\n${content}\n\nPlease make a neat, short study summary with 3 to 5 clear revision points and 1 quick memory tip.`,
      system_instruction: `You are Muse Helper summarizing a student's own study note. ${langInstruction} Use plain lines starting with "- " without markdown bold asterisks or hash symbols.`,
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const summary = interaction.output_text?.trim();
    if (!summary) {
      res.status(502).json({ error: 'Could not summarize this note right now.' });
      return;
    }

    res.json({ summary });
  } catch (err) {
    console.error('Summarize error:', err);
    const info = getFriendlyError(err);
    res.status(info.status).json({ error: info.message });
  }
});

app.post('/api/helper/quiz', async (req, res) => {
  try {
    const subjectKey = sanitizeString(req.body?.subject, 30) || 'all';
    const difficulty = ['easy', 'medium', 'hard'].includes(req.body?.difficulty)
      ? req.body.difficulty
      : 'easy';
    const countRaw = Number(req.body?.count);
    const count = Number.isFinite(countRaw) ? Math.min(8, Math.max(3, Math.round(countRaw))) : 5;
    const langKey = sanitizeString(req.body?.language, 20) || 'en';

    const subjectLabel = SUBJECT_NAMES[subjectKey] || SUBJECT_NAMES.all;
    const langNote =
      langKey === 'ur'
        ? 'Write Urdu subject questions in Urdu script and other subjects clearly in Urdu or simple English.'
        : langKey === 'roman-ur'
          ? 'Keep questions in very clear, friendly English or Roman Urdu (use actual Urdu script for Urdu words when testing Urdu reading).'
          : 'Write all questions, options, and explanations in clear, simple English (use short Urdu words in Nastaliq script only when helpful for the Urdu subject).';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Create ${count} multiple-choice quiz questions for a school student.\nSubject: ${subjectLabel}\nDifficulty: ${difficulty}\n${langNote}\nEvery question must have exactly 4 distinct options, 1 correct index (0-3), and a short friendly explanation.`,
      system_instruction:
        'You are Muse, a cheerful educational quiz generator for school students covering Urdu, English, Math, Science, and Islamiyat. Make sure every answer is factually accurate and age-appropriate.',
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  subject: {
                    type: 'string',
                    enum: ['urdu', 'english', 'math', 'science', 'islamiyat'],
                  },
                  prompt: { type: 'string' },
                  options: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                },
                required: ['subject', 'prompt', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['questions'],
        },
      },
      store: false,
    });

    const jsonText = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(jsonText) as {
      questions?: Array<{
        subject?: string;
        prompt?: string;
        options?: string[];
        correctIndex?: number;
        explanation?: string;
      }>;
    };

    const validSubjects = ['urdu', 'english', 'math', 'science', 'islamiyat'];
    const questions = (parsed.questions || [])
      .filter(
        (q) =>
          q &&
          typeof q.prompt === 'string' &&
          Array.isArray(q.options) &&
          q.options.length === 4 &&
          typeof q.correctIndex === 'number' &&
          q.correctIndex >= 0 &&
          q.correctIndex <= 3 &&
          typeof q.explanation === 'string',
      )
      .slice(0, count)
      .map((q, idx) => ({
        id: `ai-${Date.now()}-${idx}`,
        subject: validSubjects.includes(q.subject || '')
          ? q.subject
          : subjectKey === 'all'
            ? validSubjects[idx % validSubjects.length]
            : subjectKey,
        difficulty,
        prompt: q.prompt as string,
        options: q.options as string[],
        correctIndex: q.correctIndex as number,
        explanation: q.explanation as string,
      }));

    if (questions.length === 0) {
      res.status(502).json({ error: 'Could not prepare fresh quiz questions. Please try again.' });
      return;
    }

    res.json({ questions });
  } catch (err) {
    console.error('Quiz generation error:', err);
    const info = getFriendlyError(err);
    res.status(info.status).json({ error: info.message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.use('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Muse server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Muse server:', err);
  process.exit(1);
});
