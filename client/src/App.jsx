import React, { useEffect, useState } from 'react';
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
  const { techId, isDarkMode, activeView } = useSelector((s) => s.visualizer);

  const [examplesOpen, setExamplesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState('visualizer');

  const tech = getTechById(techId);
  const appTheme = resolveThemeForTech(tech, isDarkMode);
  const quickExamples = getExamplesForTech(tech.id);

  // Sync Tailwind dark class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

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

        <main className="flex-1 w-full max-w-[1680px] mx-auto px-3 sm:px-5 py-3 sm:py-4">
          {activeView === 'explorer' && <ExplorerView theme={appTheme} />}
          {activeView === 'learn' && <LearningModeView theme={appTheme} />}

          {activeView === 'workspace' && (
            <div className="space-y-3">
              {/* Quick Examples Strip for Current Technology */}
              {quickExamples.length > 0 && (
                <div
                  className="rounded-xl border px-3 py-2 flex items-center gap-2 overflow-x-auto"
                  style={{ backgroundColor: appTheme.surfaceBg, borderColor: appTheme.borderColor }}
                >
                  <span className="text-[11px] font-bold uppercase tracking-wide shrink-0" style={{ color: appTheme.textSecondary }}>
                    Quick Examples:
                  </span>
                  <div className="flex items-center gap-1.5">
                    {quickExamples.slice(0, 7).map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => dispatch(loadExample(ex))}
                        className="px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap transition-colors hover:opacity-90"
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

              {/* Main Desktop Multi-Panel Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
                <div className={`lg:col-span-5 ${mobilePane === 'editor' ? 'block' : 'hidden lg:block'}`}>
                  <CodeEditorPanel
                    tech={tech}
                    theme={appTheme}
                    onOpenExamples={() => setExamplesOpen(true)}
                  />
                </div>

                <div className={`lg:col-span-7 ${mobilePane === 'visualizer' ? 'block' : 'hidden lg:block'}`}>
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
