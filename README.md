# HànLingo (汉乐)

A modern, interactive Mandarin Chinese learning web application strictly aligned with the **official revised HSK 3.0 (2025/2026) syllabus** across **Elementary (Levels 1–3), Intermediate (Levels 4–6), and Advanced (Levels 7–9)**.

## Highlights

- **Modern Editorial Ink & Jade Aesthetic** — Warm Rice Paper light mode, Deep Ink dark mode, Vermilion Seal Red & Jade Green accents, and toggleable Pinyin tone color-coding.
- **Mascot Companion (`小乐`)** — Place your animated mascot at `public/Motion_Self.gif` to bring the Dashboard hero showcase, sidebar buddy, and live speaking indicator pill to life.
- **Soulful Boy Voice Actor (`小乐 · Yunxia Neural`)** — 1,242 pre-generated studio neural Mandarin boy voice clips (`public/audio/`) covering HSK 1–9 at a balanced, warm, not-too-fast / not-too-slow pace, with pitch-preserving speed control (`0.65x–1.15x`) and automatic male-voice browser fallback.
- **7 Interactive Modules:**
  - **Dashboard** with Daily Goal ring, clickable HSK 3.0 (Levels 1–9) mastery bars (`300 → 11,000`), Scholar Rank & 8 Achievement Badges, Word of the Day, and an interactive **Daily 5-Minute Mix**.
  - **Vocabulary Explorer** with both **Curated Lessons** (266 rich cards across 15 topics with example sentences) and a lazy-loaded **Full Official HSK 3.0 Lexicon (10,898 words)** featuring Simplified/Traditional Hanzi, toneless Pinyin search, pagination, and Normal/Slow audio.
  - **3D Flashcards** with smooth flip animations (`Space` shortcut), weak-word review, and confidence self-rating (`Again` / `Hard` / `Got It`).
  - **4-Mode Quizzes** (Meaning Match, Listening Quiz, Tone Trainer, Fill-in-the-Blank across HSK 1–9) with combo multipliers.
  - **Graded Short Stories** (22 HSK 1–9 stories & essays) with clickable word definition popovers, Cultural & Grammar Spotlights, `<ruby>` Pinyin toggle, Normal & Slow shadow-reading narration sync, and comprehension questions.
  - **Hanzi Writing Studio** powered by `hanzi-writer` over a traditional 4-quadrant **Tian Zi Ge (田字格)** grid with 84 HSK 3.0 characters in Watch, Guided Trace, and Freehand Quiz modes.
  - **Games Hub** featuring Hanzi Memory Match, Sentence Builder, Falling Words Arcade, and **60s Lightning Sprint** with Fever Combos.
- **Zero Backend Required** — All progress (XP, daily streak, learned/weak words, flashcard mastery, writing stars, high scores, and voice preferences) persists in `localStorage`.

## Tech Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4 + Framer Motion + Lucide React
- `hanzi-writer` + Web Speech API (`zh-CN`)

## Getting Started

```bash
npm install
npm run dev
```

Place your animated chibi mascot file at `public/Motion_Self.gif` to display it across the app.
