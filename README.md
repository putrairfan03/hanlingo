# HànLingo (汉乐)

A modern, interactive Mandarin Chinese learning web application covering the complete **HSK 1 through HSK 6 (A1–C2) curriculum**.

## Highlights

- **Modern Editorial Ink & Jade Aesthetic** — Warm Rice Paper light mode, Deep Ink dark mode, Vermilion Seal Red & Jade Green accents, and toggleable Pinyin tone color-coding.
- **Mascot Companion (`小乐`)** — Place your animated mascot at `public/Motion_Self.gif` to bring the Dashboard hero showcase, sidebar buddy, and live speaking indicator pill to life.
- **Soulful Boy Voice Actor (`小乐 · Yunxia Neural`)** — 449 pre-generated studio neural Mandarin boy voice clips (`public/audio/`) at a balanced, warm, not-too-fast / not-too-slow pace, with pitch-preserving speed control (`0.65x–1.15x`) and automatic male-voice browser fallback.
- **7 Interactive Modules:**
  - **Dashboard** with Daily Goal ring, clickable HSK 1–6 mastery bars, Word of the Day, and an interactive **Daily 5-Minute Mix**.
  - **Vocabulary Explorer** across 15 HSK 1–6 topic clusters (266 core words & Chengyu idioms) with instant Hanzi/pinyin/English search, Normal & Slow audio, and learned tracking.
  - **3D Flashcards** with smooth flip animations (`Space` shortcut), weak-word review, and confidence self-rating (`Again` / `Hard` / `Got It`).
  - **4-Mode Quizzes** (Meaning Match, Listening Quiz, Tone Trainer, Fill-in-the-Blank across HSK 1–6) with combo multipliers.
  - **Graded Short Stories** (14 HSK 1–6 stories & essays) with clickable word definition popovers, `<ruby>` Pinyin toggle, live paragraph narration sync, and comprehension questions.
  - **Hanzi Writing Studio** powered by `hanzi-writer` over a traditional 4-quadrant **Tian Zi Ge (田字格)** grid with 84 HSK 1–6 characters in Watch, Guided Trace, and Freehand Quiz modes.
  - **Games Hub** featuring Hanzi Memory Match, Sentence Builder, and Falling Words Arcade.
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
