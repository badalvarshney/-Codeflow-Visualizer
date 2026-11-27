import React from 'react';
import { Button, Tag } from 'antd';
import { Maximize2, Minimize2 } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { setFullscreenTarget } from '../../store/visualizerSlice.js';
import JsVisualizer from './JsVisualizer.jsx';
import ReactVisualizer from './ReactVisualizer.jsx';
import PythonVisualizer from './PythonVisualizer.jsx';
import NodeVisualizer from './NodeVisualizer.jsx';
import PhpVisualizer from './PhpVisualizer.jsx';
import SqlVisualizer from './SqlVisualizer.jsx';
import CompiledOopVisualizer from './CompiledOopVisualizer.jsx';
import WebVisualizer from './WebVisualizer.jsx';
import PlannedVisualizer from './PlannedVisualizer.jsx';

export default function VisualizationDashboard({ tech, theme }) {
  const dispatch = useDispatch();
  const { steps, currentStepIndex, traceError, isSupportedEngine, fullscreenTarget } = useSelector(
    (s) => s.visualizer
  );
  const currentStep = steps[currentStepIndex] || null;
  const isFullscreen = fullscreenTarget === 'visualizer';

  const renderAdapter = () => {
    if (!isSupportedEngine || tech.adapterId === 'planned') {
      return <PlannedVisualizer tech={tech} theme={theme} />;
    }
    switch (tech.adapterId) {
      case 'javascript':
        return <JsVisualizer step={currentStep} theme={theme} error={traceError} />;
      case 'react':
        return <ReactVisualizer step={currentStep} theme={theme} error={traceError} />;
      case 'python':
        return <PythonVisualizer step={currentStep} theme={theme} error={traceError} />;
      case 'nodejs':
        return <NodeVisualizer step={currentStep} theme={theme} error={traceError} />;
      case 'php':
        return <PhpVisualizer step={currentStep} theme={theme} error={traceError} />;
      case 'sql':
        return <SqlVisualizer step={currentStep} theme={theme} error={traceError} />;
      case 'compiled-oop':
        return <CompiledOopVisualizer step={currentStep} theme={theme} error={traceError} tech={tech} />;
      case 'html5':
      case 'css3':
        return <WebVisualizer step={currentStep} theme={theme} error={traceError} />;
      default:
        return <PlannedVisualizer tech={tech} theme={theme} />;
    }
  };

  return (
    <div
      className={`rounded-xl border p-3 sm:p-4 flex flex-col gap-3 transition-all ${
        isFullscreen ? 'fixed inset-3 z-50 overflow-auto shadow-2xl' : ''
      }`}
      style={{
        backgroundColor: theme.surfaceBg,
        borderColor: theme.borderColor,
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: theme.borderColor }}>
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: theme.accent }}
          />
          <h2 className="m-0 text-sm font-bold truncate" style={{ color: theme.textPrimary }}>
            {tech.name} Internal Execution Visualizer
          </h2>
          <Tag
            color={isSupportedEngine ? 'green' : 'default'}
            className="m-0 text-[11px]"
          >
            {isSupportedEngine ? 'Live Engine' : 'Planned'}
          </Tag>
        </div>

        <div className="flex items-center gap-2">
          {currentStep && (
            <span
              className="text-xs font-mono px-2 py-0.5 rounded"
              style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
            >
              Line {currentStep.line} • {currentStep.label}
            </span>
          )}
          <Button
            size="small"
            icon={isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            onClick={() => dispatch(setFullscreenTarget('visualizer'))}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen visualization'}
          />
        </div>
      </div>

      {renderAdapter()}
    </div>
  );
}
