# CodeFlow Visualizer

> **See How Your Code Actually Works.**

An interactive developer education and code execution visualization platform built with **React**, **Vite**, **Ant Design**, **Tailwind CSS**, **Framer Motion**, **Monaco Editor**, **Redux Toolkit**, and **Node.js / Express**.

Instead of acting like a plain compiler, **CodeFlow Visualizer** steps through code line by line and reveals what happens internally across the Call Stack, Memory Heap, Execution Contexts, Event Loop, DOM Tree, Virtual DOM, Stack/Heap memory, and SQL Query Plans.

---

## Supported Technologies (14 Live Visualizers)

| Category | Technologies | What Is Visualized |
| --- | --- | --- |
| **Main Languages** | **JavaScript**, **Python**, **Java**, **C**, **C++**, **PHP**, **SQL** | Call Stack, Variables, Memory Heap, Closures, Async Event Loop (`Promise`, `setTimeout`, `async/await`), Python `id()` Object References, PHP Request Lifecycle & `$pdo`, JVM/C++ Stack vs Heap, SQL Query Plan & Table Row Filtering |
| **Web Technologies** | **HTML5**, **CSS3** | HTML Tokenizing, Live DOM Tree, Element Attributes, CSSOM Rules, Selector Specificity `(ID, Class, Tag)`, Cascade, and Sandboxed Live Preview |
| **Frontend Frameworks** | **React.js** | Component Tree, Props, State, Hooks (`useState`, `useEffect`, `useRef`), Virtual DOM Diffing, Component Lifecycle, and Interactive Re-renders |
| **Backend Technologies** | **Node.js** | 6-Phase Event Loop, V8 Call Stack, 4-Worker Libuv Thread Pool (`fs.readFile`), `process.nextTick`, Callback Queue, and HTTP Request Flow |
| **Databases** | **MySQL**, **PostgreSQL**, **SQLite** | Logical SQL Execution (`FROM` → `JOIN` → `WHERE` → `SELECT` → `ORDER BY` → `LIMIT`), Query Plan, Table Highlights, and Result Set |

---

## Key Features

- **Step-by-Step Execution Engine**: Run & Trace, Auto Play / Pause / Resume, Next Step, Previous Step, Restart, Speed Control (`0.5x`–`4x`), interactive Timeline Scrubber, and plain-language step explanations (`English` and `Español (Preview)`).
- **Dynamic Technology Themes**: Light-grey workspace with bright yellow panels for JavaScript, dynamically adapting accent colors and panel tints for React, Python, Node.js, PHP, Java, C/C++, HTML5, CSS3, and SQL—with Light and Dark modes.
- **Monaco Code Editor**: Active execution line highlighting, syntax & error markers, code formatting, copy, download, local snippet saving, workspace reset, fullscreen mode, and keyboard shortcuts (`Ctrl/Cmd + Enter`, `←`, `→`, `Space`).
- **Examples Library & Learning Mode**: Ready-to-run Beginner, Intermediate, and Advanced examples plus structured *What / Why / How Internally / Real-World Usage* lessons.
- **Searchable Technology Explorer**: Filter and launch visualizers by category, name, or topic.
- **Isolated Sandbox & Shareable Snippets API**: Express backend executes JS checks inside an isolated `node:worker_threads` + `vm` sandbox (`codeGeneration` disabled, memory limits, and timeout termination) and supports short share links.

---

## Tech Stack

- **Frontend (`client/`)**: React 19, Vite 6, JavaScript (ES Modules), Ant Design 5, Tailwind CSS 3, Framer Motion, Monaco Editor (`@monaco-editor/react`), Redux Toolkit, Acorn, Lucide Icons
- **Backend (`server/`)**: Node.js, Express, Helmet, CORS, Acorn, `node:worker_threads`, `node:vm`

---

## Project Structure

```text
Visualizer/
├── package.json                 # Root scripts (dev, build, test)
├── .gitignore
├── README.md
├── client/                      # React + Vite frontend
│   ├── src/
│   │   ├── components/          # HeaderBar, CodeEditorPanel, ExecutionControls, Modals, visualizers/
│   │   ├── data/                # Categorized examples & Learning Mode curriculum
│   │   ├── engines/             # Modular tracers (js, react, node, python, php, sql, compiled, web)
│   │   ├── i18n/                # Multilingual-ready explanation templates
│   │   ├── registry/            # Scalable technology registry
│   │   ├── store/               # Redux Toolkit store & visualizerSlice
│   │   └── themes/              # Centralized dynamic technology themes
│   └── tests/
│       └── runEngineTests.mjs   # Execution engine & adapter test suite (12 tests)
└── server/                      # Express backend & sandboxed runner
    ├── src/
    │   ├── middleware/          # In-memory rate limiter
    │   ├── routes/              # /api/execute and /api/snippets
    │   └── sandbox/             # Isolated Worker thread + VM runner
    └── tests/
        └── runTests.js          # Backend API & sandbox security tests (6 tests)
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20` (tested on Node `v26.13.1`)
- **npm**

### Installation

```bash
git clone https://github.com/<your-username>/codeflow-visualizer.git
cd codeflow-visualizer
npm install
npm --prefix client install
npm --prefix server install
```

### Run in Development

Start both the Express backend (`http://localhost:4000`) and Vite frontend (`http://localhost:5173`) from the root directory:

```bash
npm run dev
```

Or run them separately in two terminals:

```bash
# Terminal 1 (Backend)
npm run dev:server

# Terminal 2 (Frontend)
npm run dev:client
```

Open **http://localhost:5173** in your browser.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Runs both `server` (`:4000`) and `client` (`:5173`) concurrently |
| `npm run dev:server` | Starts the Express backend with `node --watch` |
| `npm run dev:client` | Starts the Vite React development server |
| `npm run build` | Builds the production frontend bundle into `client/dist/` |
| `npm start` | Starts the Express production server |
| `npm test` | Runs all 6 backend API/sandbox tests and 12 execution engine tests |

---

## API Endpoints

- `GET /api/health` — Service health check
- `POST /api/execute` — Validates and runs JavaScript inside an isolated Worker VM sandbox (`{ language: "javascript", code }`)
- `POST /api/snippets` — Saves a code snippet and returns a shareable ID
- `GET /api/snippets/:id` — Retrieves a shared snippet by ID
