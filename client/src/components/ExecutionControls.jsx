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
  ArrowRight,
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
import { NARRATOR_LABELS } from '../i18n/explanations.js';

export default function ExecutionControls({ theme }) {
  const dispatch = useDispatch();
  const {
    steps,
    currentStepIndex,
    isPlaying,
    playbackSpeedMs,
    isSupportedEngine,
    explanationLang,
  } = useSelector((s) => s.visualizer);

  const currentStep = steps[currentStepIndex] || null;
  const totalSteps = steps.length;
  const labels = NARRATOR_LABELS[explanationLang] || NARRATOR_LABELS.en;
  const flow = currentStep?.flow || null;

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
      className="rounded-xl border p-3 space-y-2"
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

      {/* Step-by-Step Narrative: Where (From -> To), What, How & Why */}
      <div
        className="rounded-lg border px-3 py-2 space-y-1.5 text-xs"
        style={{
          backgroundColor: theme.activePanelBg,
          borderColor: theme.activePanelBorder,
          color: theme.textPrimary,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <Lightbulb size={15} className="shrink-0 mt-0.5" style={{ color: theme.activeAccentText }} />
            <div className="text-xs sm:text-[13px] leading-snug">
              <strong className="mr-1.5">
                {currentStep ? `[Step ${currentStepIndex + 1}]` : '[Ready]'}
              </strong>
              <span>{flow?.what || currentStep?.explanation || 'Press "Run & Trace" or "Next Step" to begin.'}</span>
            </div>
          </div>

          {flow && (
            <div
              className="flex flex-wrap items-center gap-1.5 px-2 py-0.5 rounded-md border font-mono text-[11px] shrink-0"
              style={{
                backgroundColor: theme.isDark ? '#141922' : '#FFFFFF',
                borderColor: theme.borderColor,
              }}
            >
              <span className="font-bold" style={{ color: theme.activeAccentText }}>
                {labels.path}:
              </span>
              <span style={{ color: theme.textSecondary }}>{flow.from}</span>
              <ArrowRight size={11} style={{ color: theme.actionBlue }} />
              <span className="font-semibold" style={{ color: theme.actionBlue }}>
                {flow.to}
              </span>
            </div>
          )}
        </div>

        {flow && (flow.how || flow.why) && (
          <div
            className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1.5 border-t text-[11.5px]"
            style={{ borderColor: `${theme.activePanelBorder}66`, color: theme.textSecondary }}
          >
            <div>
              <strong style={{ color: theme.textPrimary }}>{labels.how}: </strong>
              <span>{flow.how}</span>
            </div>
            <div>
              <strong style={{ color: theme.textPrimary }}>{labels.why}: </strong>
              <span>{flow.why}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
