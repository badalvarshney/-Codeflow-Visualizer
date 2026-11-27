import React, { useEffect, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import { Button, Tooltip, message } from 'antd';
import {
  Copy,
  RotateCcw,
  Download,
  BookmarkPlus,
  Maximize2,
  Minimize2,
  Wand2,
  FolderOpen,
  ShieldCheck,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import {
  setCode,
  resetWorkspace,
  saveSnippet,
  setFullscreenTarget,
} from '../store/visualizerSlice.js';
import TechIcon from './TechIcon.jsx';

const EXT_MAP = {
  javascript: 'js',
  typescript: 'ts',
  python: 'py',
  java: 'java',
  c: 'c',
  cpp: 'cpp',
  php: 'php',
  sql: 'sql',
  react: 'jsx',
  nodejs: 'js',
  rust: 'rs',
  go: 'go',
  html5: 'html',
  css3: 'css',
};

export default function CodeEditorPanel({ tech, theme, onOpenExamples }) {
  const dispatch = useDispatch();
  const {
    code,
    steps,
    currentStepIndex,
    traceError,
    isDarkMode,
    fullscreenTarget,
    settings,
  } = useSelector((s) => s.visualizer);

  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const decorationsRef = useRef([]);
  const [sandboxRunning, setSandboxRunning] = useState(false);

  const currentStep = steps[currentStepIndex] || null;
  const activeLine = currentStep?.line || null;
  const isFullscreen = fullscreenTarget === 'editor';

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    if (activeLine) {
      decorationsRef.current = editor.deltaDecorations(decorationsRef.current, [
        {
          range: new monaco.Range(activeLine, 1, activeLine, 1),
          options: {
            isWholeLine: true,
            className: 'codeflow-highlight-line',
            glyphMarginClassName: 'codeflow-highlight-glyph',
          },
        },
      ]);
      editor.revealLineInCenterIfOutsideViewport(activeLine);
    } else {
      decorationsRef.current = editor.deltaDecorations(decorationsRef.current, []);
    }
  }, [activeLine, code]);

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;
    const model = editor.getModel();
    if (!model) return;

    if (traceError && traceError.line) {
      monaco.editor.setModelMarkers(model, 'codeflow', [
        {
          startLineNumber: traceError.line,
          startColumn: (traceError.column || 0) + 1,
          endLineNumber: traceError.line,
          endColumn: 120,
          message: `${traceError.name}: ${traceError.message}`,
          severity: monaco.MarkerSeverity.Error,
        },
      ]);
    } else {
      monaco.editor.setModelMarkers(model, 'codeflow', []);
    }
  }, [traceError]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      message.success('Code copied to clipboard');
    } catch {
      message.error('Clipboard permission unavailable');
    }
  };

  const handleDownload = () => {
    const ext = EXT_MAP[tech.id] || 'txt';
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `codeflow-${tech.id}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFormat = () => {
    const editor = editorRef.current;
    if (editor) {
      editor.getAction('editor.action.formatDocument')?.run();
      message.success('Formatted code');
    }
  };

  const handleSave = () => {
    dispatch(saveSnippet(`${tech.name} (${new Date().toLocaleTimeString()})`));
    message.success('Saved snippet to local library');
  };

  const handleSandboxVerify = async () => {
    setSandboxRunning(true);
    try {
      const res = await fetch('/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: 'javascript', code }),
      });
      const data = await res.json();
      if (data.ok) {
        const out = data.logs?.map((l) => l.message).join(' | ') || 'No stdout';
        message.success(`Node Worker Sandbox verified (${data.durationMs}ms): ${out}`, 4);
      } else {
        message.warning(`Sandbox reported ${data.error?.name}: ${data.error?.message}`, 4);
      }
    } catch {
      message.info('Backend sandbox server unavailable — client AST tracer remains active.');
    } finally {
      setSandboxRunning(false);
    }
  };

  return (
    <div
      className={`rounded-xl border flex flex-col overflow-hidden ${
        isFullscreen ? 'fixed inset-3 z-50 shadow-2xl' : 'h-[470px] lg:h-[680px]'
      }`}
      style={{
        backgroundColor: theme.surfaceBg,
        borderColor: theme.borderColor,
        '--cf-line-bg': theme.highlightLineBg,
        '--cf-line-border': theme.highlightLineBorder,
      }}
    >
      {/* Editor Toolbar */}
      <div
        className="px-3 py-2 border-b flex flex-wrap items-center justify-between gap-2"
        style={{ backgroundColor: theme.surfaceSubtle, borderColor: theme.borderColor }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <TechIcon tech={tech} size={22} />
          <span className="text-xs font-bold truncate" style={{ color: theme.textPrimary }}>
            {tech.name} Editor
          </span>
          {activeLine && (
            <span
              className="text-[11px] font-mono px-1.5 py-0.5 rounded"
              style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
            >
              Line {activeLine}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <Tooltip title="Load Example">
            <Button size="small" icon={<FolderOpen size={13} />} onClick={onOpenExamples} />
          </Tooltip>
          <Tooltip title="Format Code">
            <Button size="small" icon={<Wand2 size={13} />} onClick={handleFormat} />
          </Tooltip>
          <Tooltip title="Reset Code">
            <Button size="small" icon={<RotateCcw size={13} />} onClick={() => dispatch(resetWorkspace())} />
          </Tooltip>

          <span className="w-px h-4 mx-0.5 bg-slate-300 dark:bg-slate-700" aria-hidden="true" />

          <Tooltip title="Copy Code">
            <Button size="small" icon={<Copy size={13} />} onClick={handleCopy} />
          </Tooltip>
          <Tooltip title="Save Snippet">
            <Button size="small" icon={<BookmarkPlus size={13} />} onClick={handleSave} />
          </Tooltip>
          <Tooltip title="Download File">
            <Button size="small" icon={<Download size={13} />} onClick={handleDownload} />
          </Tooltip>

          <span className="w-px h-4 mx-0.5 bg-slate-300 dark:bg-slate-700" aria-hidden="true" />

          {tech.id === 'javascript' && (
            <Tooltip title="Verify in isolated server Node Worker sandbox">
              <Button
                size="small"
                loading={sandboxRunning}
                icon={<ShieldCheck size={13} />}
                onClick={handleSandboxVerify}
              >
                <span className="hidden xl:inline text-[11px]">Sandbox</span>
              </Button>
            </Tooltip>
          )}
          <Tooltip title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Editor'}>
            <Button
              size="small"
              icon={isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              onClick={() => dispatch(setFullscreenTarget('editor'))}
            />
          </Tooltip>
        </div>
      </div>

      {/* Monaco Editor */}
      <div className="flex-1 min-h-0">
        <Editor
          height="100%"
          language={tech.monacoLanguage || 'javascript'}
          value={code}
          theme={isDarkMode ? 'vs-dark' : 'vs'}
          onChange={(val) => dispatch(setCode(val ?? ''))}
          onMount={(editor, monaco) => {
            editorRef.current = editor;
            monacoRef.current = monaco;
          }}
          options={{
            fontSize: settings.editorFontSize,
            fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
            minimap: { enabled: false },
            lineNumbers: 'on',
            glyphMargin: true,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            wordWrap: 'on',
            padding: { top: 10, bottom: 10 },
          }}
        />
      </div>
    </div>
  );
}
