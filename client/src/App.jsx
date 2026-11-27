import React, { useEffect, useRef, useState } from 'react';
import { ConfigProvider, Segmented, theme as antdTheme, Tag } from 'antd';
import { useDispatch, useSelector } from 'react-redux';
import { getTechById } from './registry/technologies.js';
import { resolveThemeForTech } from './themes/themeConfig.js';
import { getExamplesForTech } from './data/examples.js';
import { loadExample, loadSharedSnippet } from './store/visualizerSlice.js';
import HeaderBar from './components/HeaderBar.jsx';
import CodeEditorPanel from './components/CodeEditorPanel.jsx';
import ExecutionControls from './components/ExecutionControls.jsx';
import VisualizationDashboard from './components/visualizers/VisualizationDashboard.jsx';
import ExplorerView from './components/ExplorerView.jsx';
import LearningModeView from './components/LearningModeView.jsx';
import ExamplesDrawer from './components/ExamplesDrawer.jsx';
import { SettingsModal, ShareModal } from './components/Modals.jsx';

export default function App() {
  const dispatch = useDispatch();
  const { techId, isDarkMode, activeView, settings } = useSelector((s) => s.visualizer);

  const [examplesOpen, setExamplesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState('visualizer');
  const [editorPct, setEditorPct] = useState(42);
  const splitRef = useRef(null);
  const draggingRef = useRef(false);

  const tech = getTechById(techId);
  const appTheme = resolveThemeForTech(tech, isDarkMode, settings.buttonColorPreset);
  const quickExamples = getExamplesForTech(tech.id);

  // Sync Tailwind dark class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  // Draggable split pane handlers on desktop
  useEffect(() => {
    const onMouseMove = (e) => {
      if (!draggingRef.current || !splitRef.current) return;
      const rect = splitRef.current.getBoundingClientRect();
      const next = ((e.clientX - rect.left) / rect.width) * 100;
      setEditorPct(Math.max(30, Math.min(62, Math.round(next * 10) / 10)));
    };
    const onMouseUp = () => {
      draggingRef.current = false;
      document.body.style.cursor = '';
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  // Load shared snippet from ?snippet=... or #share=...
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const snippetId = params.get('snippet');
    if (snippetId) {
      fetch(`/api/snippets/${snippetId}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.ok && data.snippet) {
            dispatch(loadSharedSnippet(data.snippet));
          }
        })
        .catch(() => {});
      return;
    }

    if (window.location.hash.startsWith('#share=')) {
      try {
        const b64 = window.location.hash.slice('#share='.length);
        const parsed = JSON.parse(decodeURIComponent(escape(atob(b64))));
        if (parsed?.code) dispatch(loadSharedSnippet(parsed));
      } catch {
        // Ignore malformed share hash
      }
    }
  }, [dispatch]);

  return (
    <ConfigProvider
      theme={{
        algorithm: isDarkMode ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: appTheme.actionBlue,
          borderRadius: 8,
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        },
      }}
    >
      <div
        className="min-h-screen flex flex-col transition-colors duration-200 overflow-x-hidden"
        style={{ backgroundColor: appTheme.appBg, color: appTheme.textPrimary }}
      >
        <HeaderBar
          tech={tech}
          theme={appTheme}
          onOpenExamples={() => setExamplesOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenShare={() => setShareOpen(true)}
        />

        <main className="flex-1 w-full max-w-[1680px] mx-auto px-3 sm:px-5 py-2.5 sm:py-3">
          {activeView === 'explorer' && <ExplorerView theme={appTheme} />}
          {activeView === 'learn' && <LearningModeView theme={appTheme} />}

          {activeView === 'workspace' && (
            <div className="space-y-2.5">
              {/* Compact Quick Examples Strip */}
              {quickExamples.length > 0 && (
                <div
                  className="rounded-xl border px-3 py-1.5 flex items-center gap-2 overflow-x-auto"
                  style={{ backgroundColor: appTheme.surfaceBg, borderColor: appTheme.borderColor }}
                >
                  <span className="text-[11px] font-bold uppercase tracking-wide shrink-0" style={{ color: appTheme.textSecondary }}>
                    Examples:
                  </span>
                  <div className="flex items-center gap-1.5">
                    {quickExamples.slice(0, 7).map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => dispatch(loadExample(ex))}
                        className="px-2 py-0.5 rounded-md border text-xs font-medium cursor-pointer whitespace-nowrap transition-colors hover:opacity-90"
                        style={{
                          backgroundColor: appTheme.surfaceSubtle,
                          borderColor: appTheme.borderColor,
                          color: appTheme.textPrimary,
                        }}
                      >
                        {ex.title}
                        <Tag className="ml-1.5 mr-0 text-[9px] leading-tight" color="blue">
                          {ex.difficulty}
                        </Tag>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Mobile / Tablet Pane Switcher */}
              <div className="lg:hidden flex justify-center">
                <Segmented
                  block
                  value={mobilePane}
                  onChange={setMobilePane}
                  options={[
                    { label: 'Code Editor', value: 'editor' },
                    { label: 'Visualization Dashboard', value: 'visualizer' },
                  ]}
                  className="w-full"
                />
              </div>

              {/* Execution Controls */}
              <ExecutionControls theme={appTheme} />

              {/* Mobile Layout */}
              <div className="lg:hidden">
                {mobilePane === 'editor' ? (
                  <CodeEditorPanel
                    tech={tech}
                    theme={appTheme}
                    onOpenExamples={() => setExamplesOpen(true)}
                  />
                ) : (
                  <VisualizationDashboard tech={tech} theme={appTheme} />
                )}
              </div>

              {/* Desktop Resizable Split Layout */}
              <div ref={splitRef} className="hidden lg:flex items-start w-full">
                <div style={{ width: `${editorPct}%` }} className="pr-1.5 shrink-0">
                  <CodeEditorPanel
                    tech={tech}
                    theme={appTheme}
                    onOpenExamples={() => setExamplesOpen(true)}
                  />
                </div>

                {/* Draggable Divider */}
                <div
                  role="separator"
                  aria-orientation="vertical"
                  title="Drag to resize panels (double-click to reset)"
                  onMouseDown={() => {
                    draggingRef.current = true;
                    document.body.style.cursor = 'col-resize';
                  }}
                  onDoubleClick={() => setEditorPct(42)}
                  className="w-2 self-stretch cursor-col-resize flex items-center justify-center group select-none"
                >
                  <span
                    className="w-1 h-16 rounded-full transition-colors group-hover:bg-blue-500"
                    style={{ backgroundColor: appTheme.borderColor }}
                  />
                </div>

                <div style={{ width: `calc(${100 - editorPct}% - 8px)` }} className="pl-1.5 min-w-0 flex-1">
                  <VisualizationDashboard tech={tech} theme={appTheme} />
                </div>
              </div>
            </div>
          )}
        </main>

        <ExamplesDrawer open={examplesOpen} onClose={() => setExamplesOpen(false)} theme={appTheme} />
        <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} theme={appTheme} />
        <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} />
      </div>
    </ConfigProvider>
  );
}
