# CodeFlow Visualizer

> **See How Your Code Actually Works.**

An interactive developer education and code execution visualization platform built with **React**, **Vite**, **Ant Design**, **Tailwind CSS**, **Framer Motion**, **Monaco Editor**, and **Redux Toolkit**.

Instead of acting like a plain compiler, **CodeFlow Visualizer** steps through code line by line and reveals what happens internally across the Call Stack, Memory Heap, Execution Contexts, Event Loop, DOM Tree, Virtual DOM, Stack/Heap memory, and SQL Query Plans—with step-by-step **Flow (From → To)**, **How**, and **Why** explanations in **English**, **Hinglish**, and **Español**.

---

## Supported Technologies (14 Live Visualizers)

| Category | Technologies | What Is Visualized |
| --- | --- | --- |
| **Main Languages** | **JavaScript**, **Python**, **Java**, **C**, **C++**, **PHP**, **SQL** | Call Stack, Variables, Memory Heap, Closures, Async Event Loop (`Promise`, `setTimeout`, `async/await`), Python `id()` Object References, PHP Request Lifecycle & `$pdo`, JVM/C++ Stack vs Heap, SQL Query Plan & Table Row Filtering |
| **Web Technologies** | **HTML5**, **CSS3** | HTML Tokenizing, Live DOM Tree, Element Attributes, CSSOM Rules, Selector Specificity `(ID, Class, Tag)`, Cascade, and Sandboxed Live Preview |
| **Frontend Frameworks** | **React.js** | Component Tree, Props, State, Hooks (`useState`, `useEffect`, `useRef`), Virtual DOM Diffing, Component Lifecycle, and Interactive Re-renders |
| **Backend Concepts** | **Node.js** | 6-Phase Event Loop, V8 Call Stack, 4-Worker Libuv Thread Pool (`fs.readFile`), `process.nextTick`, Callback Queue, and HTTP Request Flow |
| **Databases** | **MySQL**, **PostgreSQL**, **SQLite** | Logical SQL Execution (`FROM` → `JOIN` → `WHERE` → `SELECT` → `ORDER BY` → `LIMIT`), Query Plan, Table Highlights, and Result Set |

---

## Key Features

- **Step-by-Step Execution Engine**: Run & Trace, Auto Play / Pause / Resume, Next Step, Previous Step, Restart, Speed Control (`0.5x`–`4x`), interactive Timeline Scrubber, and **Flow / How / Why** narration in **English**, **Hinglish**, and **Español**.
- **Dynamic Technology Themes & Light/Dark Modes**: Light-grey workspace with bright yellow panels for JavaScript, adapting accent colors, panel tints, and button colors dynamically per technology (with custom button color presets in Settings).
- **Monaco Code Editor**: Active execution line highlighting, syntax & error markers, code formatting, copy, download, local snippet saving, workspace reset, fullscreen mode, and draggable split pane resizing.
- **Examples Library & Learning Mode**: Categorized Beginner, Intermediate, and Advanced examples plus structured *What / Why / How Internally / Real-World Usage* lessons.
- **Zero-Backend Shareable Links**: Portable URL-hash snippet sharing (`#share=...`) that works natively on static hosting such as Vercel.

---

## Project Structure

```text
Visualizer/
├── package.json                 # Root scripts (dev, build, preview, test)
├── vercel.json                  # Zero-config Vercel build settings
├── .gitignore
├── README.md
└── client/                      # React + Vite frontend
    ├── src/
    │   ├── components/          # HeaderBar, CodeEditorPanel, ExecutionControls, Modals, visualizers/
    │   ├── data/                # Categorized examples & Learning Mode curriculum
    │   ├── engines/             # Modular tracers (js, react, node, python, php, sql, compiled, web)
    │   ├── i18n/                # English, Hinglish & Español explanations + Flow/How/Why narrator
    │   ├── registry/            # Technology registry
    │   ├── store/               # Redux Toolkit store & visualizerSlice
    │   └── themes/              # Centralized dynamic technology themes
    └── tests/
        └── runEngineTests.mjs   # Execution engine & adapter test suite (12 tests)
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20`
- **npm**

### Local Development

```bash
git clone https://github.com/badalvarshney/-Codeflow-Visualizer.git
cd -Codeflow-Visualizer
npm --prefix client install
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite React development server (`http://localhost:5173`) |
| `npm run build` | Builds the production bundle into `client/dist/` |
| `npm run preview` | Previews the production build locally |
| `npm test` | Runs all 12 execution engine & adapter tests |

---

## Deploying to Vercel

1. Import this repository in **Vercel**.
2. Set **Root Directory** to **`client`** (Framework: `Vite`, Build Command: `npm run build`, Output Directory: `dist`).
3. Click **Deploy**.
