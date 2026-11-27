import React, { useEffect, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import { Button, Modal, Tag, Tooltip, message } from 'antd';
import {
  Copy,
  RotateCcw,
  Download,
  BookmarkPlus,
  Maximize2,
  Minimize2,
  Wand2,
  FolderOpen,
  Upload,
  FileCheck2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import {
  setCode,
  resetWorkspace,
  saveSnippet,
  setFullscreenTarget,
  loadExample,
} from '../store/visualizerSlice.js';
import { analyzeCodeFile, detectTechFromFile } from '../utils/fileChecker.js';
import TechIcon from './TechIcon.jsx';

const EXT_MAP = {
  javascript: 'js',
  python: 'py',
  java: 'java',
  c: 'c',
  cpp: 'cpp',
  php: 'php',
  sql: 'sql',
  react: 'jsx',
  nodejs: 'js',
  html5: 'html',
  css3: 'css',
  mysql: 'sql',
  postgresql: 'sql',
  sqlite: 'sql',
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
    explanationLang,
  } = useSelector((s) => s.visualizer);

  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const decorationsRef = useRef([]);
  const fileInputRef = useRef(null);

  const [fileReport, setFileReport] = useState(null);
  const [loadedFileName, setLoadedFileName] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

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
    a.download = loadedFileName || `codeflow-${tech.id}.${ext}`;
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
    dispatch(saveSnippet(loadedFileName || `${tech.name} (${new Date().toLocaleTimeString()})`));
    message.success('Saved snippet to local library');
  };

  const processImportedFile = (file) => {
    if (!file) return;
    if (file.size > 250_000) {
      message.error('File is larger than 250 KB. Please upload a smaller source file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      const detectedTechId = detectTechFromFile(file.name, content, tech.id);
      setLoadedFileName(file.name);
      dispatch(loadExample({ techId: detectedTechId, code: content }));
      const report = analyzeCodeFile({
        filename: file.name,
        code: content,
        techId: detectedTechId,
        explanationLang,
      });
      setFileReport(report);
      if (report.status === 'pass') {
        message.success(`Loaded "${file.name}" (${report.stepsGenerated} steps traced)`);
      } else {
        message.warning(`Loaded "${file.name}" — check report for details`);
      }
    };
    reader.readAsText(file);
  };

  const handleCheckCurrentCode = () => {
    const report = analyzeCodeFile({
      filename: loadedFileName || `current.${EXT_MAP[tech.id] || 'txt'}`,
      code,
      techId: tech.id,
      explanationLang,
    });
    setFileReport(report);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer?.files?.[0];
        processImportedFile(file);
      }}
      className={`rounded-xl border flex flex-col overflow-hidden relative ${
        isFullscreen ? 'fixed inset-3 z-50 shadow-2xl' : 'h-[470px] lg:h-[680px]'
      }`}
      style={{
        backgroundColor: theme.surfaceBg,
        borderColor: isDragging ? theme.actionBlue : theme.borderColor,
        '--cf-line-bg': theme.highlightLineBg,
        '--cf-line-border': theme.highlightLineBorder,
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".js,.jsx,.mjs,.cjs,.py,.php,.sql,.java,.c,.cpp,.cc,.html,.htm,.css,.txt"
        className="hidden"
        onChange={(e) => {
          processImportedFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {isDragging && (
        <div className="absolute inset-0 z-20 bg-slate-900/60 backdrop-blur-[1px] flex items-center justify-center pointer-events-none">
          <div className="px-4 py-3 rounded-xl bg-white dark:bg-slate-800 text-sm font-bold shadow-lg">
            Drop your code file here to load &amp; check it
          </div>
        </div>
      )}

      {/* Editor Toolbar */}
      <div
        className="px-3 py-2 border-b flex flex-wrap items-center justify-between gap-2"
        style={{ backgroundColor: theme.surfaceSubtle, borderColor: theme.borderColor }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <TechIcon tech={tech} size={22} />
          <span className="text-xs font-bold truncate" style={{ color: theme.textPrimary }}>
            {loadedFileName ? loadedFileName : `${tech.name} Editor`}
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
          <Tooltip title="Upload Full File (or Drag & Drop)">
            <Button
              size="small"
              icon={<Upload size={13} />}
              onClick={() => fileInputRef.current?.click()}
            >
              <span className="hidden xl:inline text-[11px]">Upload</span>
            </Button>
          </Tooltip>
          <Tooltip title="Check & Analyze Full File">
            <Button
              size="small"
              icon={<FileCheck2 size={13} />}
              onClick={handleCheckCurrentCode}
            >
              <span className="hidden xl:inline text-[11px]">Check</span>
            </Button>
          </Tooltip>

          <span className="w-px h-4 mx-0.5 bg-slate-300 dark:bg-slate-700" aria-hidden="true" />

          <Tooltip title="Load Example">
            <Button size="small" icon={<FolderOpen size={13} />} onClick={onOpenExamples} />
          </Tooltip>
          <Tooltip title="Format Code">
            <Button size="small" icon={<Wand2 size={13} />} onClick={handleFormat} />
          </Tooltip>
          <Tooltip title="Reset Code">
            <Button
              size="small"
              icon={<RotateCcw size={13} />}
              onClick={() => {
                setLoadedFileName(null);
                dispatch(resetWorkspace());
              }}
            />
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

      {/* File Check & Analysis Modal */}
      <Modal
        title={
          <span className="flex items-center gap-2">
            <FileCheck2 size={16} /> File Check &amp; Execution Analysis
          </span>
        }
        open={Boolean(fileReport)}
        onCancel={() => setFileReport(null)}
        footer={[
          <Button key="close" type="primary" onClick={() => setFileReport(null)}>
            Close
          </Button>,
        ]}
        width={560}
      >
        {fileReport && (
          <div className="space-y-3 py-1 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg border" style={{ borderColor: theme.borderColor, backgroundColor: theme.surfaceSubtle }}>
              <div className="flex items-center gap-2">
                {fileReport.status === 'pass' ? (
                  <CheckCircle2 size={18} className="text-emerald-600" />
                ) : (
                  <AlertCircle size={18} className="text-red-500" />
                )}
                <div>
                  <div className="font-bold text-sm" style={{ color: theme.textPrimary }}>
                    {fileReport.filename}
                  </div>
                  <div style={{ color: theme.textSecondary }}>
                    {fileReport.techName} • {fileReport.lineCount} lines • {fileReport.stepsGenerated} steps traced
                  </div>
                </div>
              </div>
              <Tag color={fileReport.status === 'pass' ? 'green' : 'red'}>
                {fileReport.status === 'pass' ? 'VALID & TRACED' : 'ERROR DETECTED'}
              </Tag>
            </div>

            {fileReport.error && (
              <div className="p-2.5 rounded-lg border border-red-400 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 font-mono">
                <strong>{fileReport.error.name}</strong> (Line {fileReport.error.line || 1}): {fileReport.error.message}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="p-2 rounded border" style={{ borderColor: theme.borderColor }}>
                <div className="font-bold mb-1" style={{ color: theme.textSecondary }}>Imports / Requires</div>
                {fileReport.imports.length === 0 ? (
                  <span className="italic" style={{ color: theme.textSecondary }}>None</span>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {fileReport.imports.map((imp) => (
                      <Tag key={imp} className="m-0 text-[10px]">{imp}</Tag>
                    ))}
                  </div>
                )}
              </div>
              <div className="p-2 rounded border" style={{ borderColor: theme.borderColor }}>
                <div className="font-bold mb-1" style={{ color: theme.textSecondary }}>Functions</div>
                {fileReport.functions.length === 0 ? (
                  <span className="italic" style={{ color: theme.textSecondary }}>None</span>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {fileReport.functions.map((fn) => (
                      <Tag key={fn} color="blue" className="m-0 text-[10px]">{fn}()</Tag>
                    ))}
                  </div>
                )}
              </div>
              <div className="p-2 rounded border" style={{ borderColor: theme.borderColor }}>
                <div className="font-bold mb-1" style={{ color: theme.textSecondary }}>Classes</div>
                {fileReport.classes.length === 0 ? (
                  <span className="italic" style={{ color: theme.textSecondary }}>None</span>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {fileReport.classes.map((cls) => (
                      <Tag key={cls} color="purple" className="m-0 text-[10px]">{cls}</Tag>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {fileReport.consoleOutput.length > 0 && (
              <div>
                <div className="font-bold mb-1" style={{ color: theme.textSecondary }}>
                  Traced Output / Notes:
                </div>
                <div className="p-2 rounded-lg font-mono text-[11px] bg-slate-900 text-emerald-300 max-h-[120px] overflow-y-auto space-y-0.5">
                  {fileReport.consoleOutput.map((c, idx) => (
                    <div key={idx}>[{c.level}] {c.text}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
