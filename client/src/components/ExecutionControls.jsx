import React, { useEffect } from 'react';
import { Button, Select, Slider } from 'antd';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  FastForward,
  Lightbulb,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import {
  runTrace,
  nextStep,
  prevStep,
  restartExecution,
  setIsPlaying,
  setPlaybackSpeed,
  setStepIndex,
} from '../store/visualizerSlice.js';

export default function ExecutionControls({ theme }) {
  const dispatch = useDispatch();
  const {
    steps,
    currentStepIndex,
    isPlaying,
    playbackSpeedMs,
    isSupportedEngine,
  } = useSelector((s) => s.visualizer);

  const currentStep = steps[currentStepIndex] || null;
  const totalSteps = steps.length;

  // Auto-play timer
  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = setInterval(() => {
      dispatch(nextStep());
    }, playbackSpeedMs);
    return () => clearInterval(timer);
  }, [isPlaying, playbackSpeedMs, dispatch]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      const inEditor = e.target?.closest?.('.monaco-editor') || tag === 'INPUT' || tag === 'TEXTAREA';
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        dispatch(runTrace());
        return;
      }
      if (inEditor) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        dispatch(nextStep());
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        dispatch(prevStep());
      } else if (e.key === ' ') {
        e.preventDefault();
        dispatch(setIsPlaying(!isPlaying));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch, isPlaying]);

  return (
    <div
      className="rounded-xl border p-3 space-y-2.5"
      style={{
        backgroundColor: theme.surfaceBg,
        borderColor: theme.borderColor,
      }}
    >
      {/* Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="primary"
            icon={<Play size={14} />}
            onClick={() => dispatch(runTrace())}
          >
            Run &amp; Trace
          </Button>

          <Button
            type="default"
            disabled={!isSupportedEngine || totalSteps <= 1}
            icon={isPlaying ? <Pause size={14} /> : <FastForward size={14} />}
            onClick={() => dispatch(setIsPlaying(!isPlaying))}
          >
            {isPlaying ? 'Pause' : currentStepIndex > 0 && currentStepIndex < totalSteps - 1 ? 'Resume' : 'Auto Play'}
          </Button>

          <Button
            disabled={!isSupportedEngine || currentStepIndex <= 0}
            icon={<SkipBack size={14} />}
            onClick={() => dispatch(prevStep())}
          >
            Prev
          </Button>

          <Button
            type="primary"
            ghost
            disabled={!isSupportedEngine || currentStepIndex >= totalSteps - 1}
            icon={<SkipForward size={14} />}
            onClick={() => dispatch(nextStep())}
          >
            Next Step
          </Button>

          <Button
            disabled={!isSupportedEngine || totalSteps === 0}
            icon={<RotateCcw size={14} />}
            onClick={() => dispatch(restartExecution())}
          >
            Restart
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium" style={{ color: theme.textSecondary }}>
            Speed:
          </span>
          <Select
            size="small"
            value={playbackSpeedMs}
            onChange={(val) => dispatch(setPlaybackSpeed(val))}
            className="w-[88px]"
            options={[
              { value: 1600, label: '0.5x' },
              { value: 900, label: '1x' },
              { value: 450, label: '2x' },
              { value: 200, label: '4x' },
            ]}
          />
          <span
            className="text-xs font-mono font-semibold px-2 py-1 rounded"
            style={{ backgroundColor: theme.surfaceSubtle, color: theme.textPrimary }}
          >
            Step {totalSteps > 0 ? currentStepIndex + 1 : 0} / {totalSteps}
          </span>
        </div>
      </div>

      {/* Execution Timeline Slider */}
      {isSupportedEngine && totalSteps > 1 && (
        <div className="px-1">
          <Slider
            min={0}
            max={totalSteps - 1}
            value={currentStepIndex}
            onChange={(val) => {
              dispatch(setIsPlaying(false));
              dispatch(setStepIndex(val));
            }}
            tooltip={{ formatter: (val) => `Step ${val + 1}: ${steps[val]?.label || ''}` }}
          />
        </div>
      )}

      {/* Plain-language Step Explanation Banner */}
      <div
        className="rounded-lg border px-3 py-2 flex items-start gap-2.5 text-xs sm:text-sm"
        style={{
          backgroundColor: theme.activePanelBg,
          borderColor: theme.activePanelBorder,
          color: theme.textPrimary,
        }}
      >
        <Lightbulb size={16} className="shrink-0 mt-0.5" style={{ color: theme.activeAccentText }} />
        <div className="min-w-0">
          <span className="font-bold mr-1.5">
            {currentStep ? `[Step ${currentStepIndex + 1}]` : '[Ready]'}
          </span>
          <span>
            {currentStep?.explanation ||
              (isSupportedEngine
                ? 'Press "Run & Trace" or "Next Step" to step through code execution.'
                : 'Select a Live Engine technology or explore planned architecture topics below.')}
          </span>
        </div>
      </div>
    </div>
  );
}
