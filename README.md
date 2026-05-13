# ⚙ ATS Auditor — AI-Powered Resume Optimization Engine

> Reverse-engineering ATS algorithms so your resume lands interviews, not the void.

ATS Auditor is a **client-side AI application** that analyzes, scores, and redesigns resumes for maximum Applicant Tracking System (ATS) compatibility. Built with React, TypeScript, and the Google Gemini API, it provides real-time audit feedback, visual CV generation, and intelligent job-tailoring — all running entirely in the browser.

---

## ✨ Features

### 🔬 ATS Audit Engine
- **F-Pattern Analysis** — Validates visual hierarchy and scanning flow for recruiter eye-tracking patterns.
- **Parsing Safety Score** — Detects formatting elements that break ATS parsers (tables, columns, headers/footers).
- **XYZ Formula Compliance** — Checks each bullet for the `Accomplished [X] as measured by [Y] by doing [Z]` structure.
- **Impact Score** — Evaluates quantified achievements, metrics, and action verbs.
- **Red Flag Detection** — Identifies fatal errors, missing sections, and ATS-hostile patterns.
- **Optimized CV Output** — Generates a rewritten, ATS-optimized version of the resume.

### 🎨 Visual CV Generator
- **12+ Industrial Design Themes** — Curated palettes inspired by engineering aesthetics (Bauhaus, Swiss Grid, Nordic, Japanese Minimalism, and more).
- **AI Original Theme** — Let Gemini invent a unique visual identity from scratch.
- **Parallel Generation** — Creates 3 themed variants simultaneously for comparison.
- **Print-Ready HTML** — Clean, self-contained HTML with embedded fonts and print media queries.

### 🎯 Smart Match (AI Tailoring)
- **Master Profile System** — Store your complete career history once; the AI selects only relevant content per application.
- **Job Description Analysis** — Parses role requirements and maps them to your experience.
- **Brand Match** — Upload company logos/assets and the AI extracts brand colors to style your CV.
- **Company Context** — Automatically researches company culture to adapt tone and emphasis.

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19, TypeScript, Vite |
| **AI Engine** | Google Gemini API (gemini-3-flash, gemini-2.5-flash) |
| **PDF Processing** | PDF.js (Mozilla) |
| **State** | React Hooks + localStorage |
| **Icons** | Lucide React |
| **Styling** | Custom CSS (no framework) |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- A [Google Gemini API Key](https://aistudio.google.com/apikey) (free tier available)

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/ats-auditor.git
cd ats-auditor

# Install dependencies
npm install

# Start the development server
npm run dev
```

### Configuration

On first launch, the app will prompt you to enter your **Gemini API Key**. The key is stored locally in your browser's `localStorage` — it never leaves your machine and is not sent to any server other than Google's Gemini API.

You can manage your key at any time via the **⚙ Settings** button in the header.

---

## 📐 Architecture

```
src/
├── App.tsx                    # Main application shell, state management & UI
├── App.css                    # Application-specific styles
├── index.css                  # Design system tokens & base styles
├── utils/
│   ├── geminiService.ts       # Gemini API client, themes, prompts, retry logic
│   ├── atsAuditor.ts          # ATS scoring types and audit mode definitions
│   ├── pdfService.ts          # PDF text extraction via PDF.js
│   ├── profileStorage.ts      # Master Profile localStorage persistence
│   └── exportUtils.ts         # Report generation, clipboard, file download
```

### Key Design Decisions
- **Zero Backend** — All processing happens client-side. No server, no database, no user data collection.
- **Bring Your Own Key** — Users provide their own Gemini API key, eliminating hosting costs and API abuse concerns.
- **Retry with Fallback** — API calls implement exponential backoff with automatic fallback to a secondary model endpoint.
- **Theme System** — CV themes are defined as typed configuration objects with font stacks, color palettes, and layout metadata — not hard-coded templates.

---

## 📄 License

MIT — Use it, fork it, make it yours.
