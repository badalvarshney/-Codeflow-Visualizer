import { createSlice } from '@reduxjs/toolkit';
import { getTechById } from '../registry/technologies.js';
import { getDefaultCodeForTech, getExamplesForTech, CODE_EXAMPLES } from '../data/examples.js';
import { runVisualizationTrace } from '../engines/adapterRegistry.js';

const initialTech = getTechById('javascript');
const initialCode = getDefaultCodeForTech(initialTech);
const initialTrace = runVisualizationTrace({ techId: 'javascript', code: initialCode, explanationLang: 'en' });

function loadSavedSnippets() {
  try {
    const raw = localStorage.getItem('codeflow_saved_snippets');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

const initialState = {
  techId: 'javascript',
  code: initialCode,
  explanationLang: 'en',
  isDarkMode: false,
  activeView: 'workspace', // 'workspace' | 'explorer' | 'learn'
  fullscreenTarget: null, // null | 'editor' | 'visualizer'
  playbackSpeedMs: 900,
  isPlaying: false,
  currentStepIndex: 0,
  steps: initialTrace.steps || [],
  traceError: initialTrace.error || null,
  isSupportedEngine: initialTrace.supported,
  reactTriggerIndex: 0,
  executionHistory: [
    {
      id: `hist-${Date.now()}`,
      techId: 'javascript',
      title: 'Variables & Heap References',
      stepsCount: initialTrace.steps?.length || 0,
      timestamp: new Date().toLocaleTimeString(),
      code: initialCode,
    },
  ],
  savedSnippets: loadSavedSnippets(),
  consoleClearedAtStep: -1,
  settings: {
    showHexAddresses: true,
    autoRunOnExampleLoad: true,
    editorFontSize: 13.5,
    buttonColorPreset: 'tech',
  },
};

const visualizerSlice = createSlice({
  name: 'visualizer',
  initialState,
  reducers: {
    selectTechnology(state, action) {
      const tech = getTechById(action.payload);
      state.techId = tech.id;
      state.isPlaying = false;
      state.reactTriggerIndex = 0;
      state.consoleClearedAtStep = -1;
      const newCode = getDefaultCodeForTech(tech);
      state.code = newCode;
      const trace = runVisualizationTrace({
        techId: tech.id,
        code: newCode,
        explanationLang: state.explanationLang,
      });
      state.steps = trace.steps || [];
      state.traceError = trace.error || null;
      state.isSupportedEngine = trace.supported;
      state.currentStepIndex = 0;
      state.activeView = 'workspace';
    },
    setCode(state, action) {
      state.code = action.payload;
    },
    runTrace(state, action) {
      const triggerIdx = action.payload?.triggerIndex ?? state.reactTriggerIndex;
      state.reactTriggerIndex = triggerIdx;
      state.consoleClearedAtStep = -1;
      const trace = runVisualizationTrace({
        techId: state.techId,
        code: state.code,
        explanationLang: state.explanationLang,
        triggerIndex: triggerIdx,
      });
      state.steps = trace.steps || [];
      state.traceError = trace.error || null;
      state.isSupportedEngine = trace.supported;
      state.currentStepIndex = 0;
      state.isPlaying = Boolean(action.payload?.autoPlay && state.steps.length > 1);

      if (trace.supported) {
        state.executionHistory = [
          {
            id: `hist-${Date.now()}`,
            techId: state.techId,
            title: `${getTechById(state.techId).name} Run (${trace.steps.length} steps)`,
            stepsCount: trace.steps.length,
            timestamp: new Date().toLocaleTimeString(),
            code: state.code,
          },
          ...state.executionHistory.slice(0, 14),
        ];
      }
    },
    loadExample(state, action) {
      const ex = typeof action.payload === 'string'
        ? CODE_EXAMPLES.find((e) => e.id === action.payload)
        : action.payload;
      if (!ex) return;
      state.techId = ex.techId;
      state.code = ex.code;
      state.isPlaying = false;
      state.reactTriggerIndex = 0;
      state.consoleClearedAtStep = -1;
      state.activeView = 'workspace';
      const trace = runVisualizationTrace({
        techId: ex.techId,
        code: ex.code,
        explanationLang: state.explanationLang,
      });
      state.steps = trace.steps || [];
      state.traceError = trace.error || null;
      state.isSupportedEngine = trace.supported;
      state.currentStepIndex = 0;
    },
    resetWorkspace(state) {
      const tech = getTechById(state.techId);
      const examples = getExamplesForTech(tech.id);
      const defaultCode = examples[0]?.code || getDefaultCodeForTech(tech);
      state.code = defaultCode;
      state.isPlaying = false;
      state.consoleClearedAtStep = -1;
      const trace = runVisualizationTrace({
        techId: tech.id,
        code: defaultCode,
        explanationLang: state.explanationLang,
      });
      state.steps = trace.steps || [];
      state.traceError = trace.error || null;
      state.isSupportedEngine = trace.supported;
      state.currentStepIndex = 0;
    },
    setStepIndex(state, action) {
      const idx = Math.max(0, Math.min(action.payload, Math.max(0, state.steps.length - 1)));
      state.currentStepIndex = idx;
    },
    nextStep(state) {
      if (state.currentStepIndex < state.steps.length - 1) {
        state.currentStepIndex += 1;
      } else {
        state.isPlaying = false;
      }
    },
    prevStep(state) {
      state.isPlaying = false;
      if (state.currentStepIndex > 0) {
        state.currentStepIndex -= 1;
      }
    },
    restartExecution(state) {
      state.isPlaying = false;
      state.currentStepIndex = 0;
      state.consoleClearedAtStep = -1;
    },
    setIsPlaying(state, action) {
      state.isPlaying = action.payload;
    },
    setPlaybackSpeed(state, action) {
      state.playbackSpeedMs = action.payload;
    },
    toggleThemeMode(state) {
      state.isDarkMode = !state.isDarkMode;
    },
    setExplanationLang(state, action) {
      state.explanationLang = action.payload;
      const trace = runVisualizationTrace({
        techId: state.techId,
        code: state.code,
        explanationLang: state.explanationLang,
        triggerIndex: state.reactTriggerIndex,
      });
      state.steps = trace.steps || [];
      state.currentStepIndex = Math.min(state.currentStepIndex, Math.max(0, state.steps.length - 1));
    },
    setActiveView(state, action) {
      state.activeView = action.payload;
    },
    setFullscreenTarget(state, action) {
      state.fullscreenTarget = state.fullscreenTarget === action.payload ? null : action.payload;
    },
    clearConsole(state) {
      const current = state.steps[state.currentStepIndex];
      const maxStep = current?.console?.length ? current.console[current.console.length - 1].step : state.currentStepIndex;
      state.consoleClearedAtStep = maxStep;
    },
    saveSnippet(state, action) {
      const entry = {
        id: `saved-${Date.now()}`,
        techId: state.techId,
        title: action.payload || `${getTechById(state.techId).name} Snippet`,
        code: state.code,
        savedAt: new Date().toLocaleDateString(),
      };
      state.savedSnippets = [entry, ...state.savedSnippets].slice(0, 30);
      try {
        localStorage.setItem('codeflow_saved_snippets', JSON.stringify(state.savedSnippets));
      } catch {
        // Ignore storage quota errors
      }
    },
    updateSettings(state, action) {
      state.settings = { ...state.settings, ...action.payload };
    },
    loadSharedSnippet(state, action) {
      const { techId, code } = action.payload;
      state.techId = techId || 'javascript';
      state.code = code;
      state.activeView = 'workspace';
      const trace = runVisualizationTrace({
        techId: state.techId,
        code,
        explanationLang: state.explanationLang,
      });
      state.steps = trace.steps || [];
      state.traceError = trace.error || null;
      state.isSupportedEngine = trace.supported;
      state.currentStepIndex = 0;
    },
  },
});

export const {
  selectTechnology,
  setCode,
  runTrace,
  loadExample,
  resetWorkspace,
  setStepIndex,
  nextStep,
  prevStep,
  restartExecution,
  setIsPlaying,
  setPlaybackSpeed,
  toggleThemeMode,
  setExplanationLang,
  setActiveView,
  setFullscreenTarget,
  clearConsole,
  saveSnippet,
  updateSettings,
  loadSharedSnippet,
} = visualizerSlice.actions;

export default visualizerSlice.reducer;
