import React from 'react';
import { RefreshCw, Layers, Cpu, HardDrive, ArrowRightLeft, Zap } from 'lucide-react';
import PanelCard from './PanelCard.jsx';
import ConsolePanel from '../ConsolePanel.jsx';

export default function NodeVisualizer({ step, theme, error }) {
  const nData = step?.nodeData || {
    activePhase: 'Bootstrap',
    phases: ['Timers', 'Pending Callbacks', 'Idle / Prepare', 'Poll (I/O)', 'Check (setImmediate)', 'Close Callbacks'],
    libuvPool: [],
    ioOperations: [],
    httpFlow: [],
  };
  const callStack = step?.callStack || [];
  const microtasks = step?.microtaskQueue || [];
  const macrotasks = step?.taskQueue || [];
  const cardSurface = theme.isDark ? '#141922' : '#FFFFFF';
  const subtleBorder = theme.isDark ? '#2B3340' : '#E5E7EB';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
      {/* 1. Node.js Event Loop Phases */}
      <PanelCard
        title="Node.js Event Loop"
        subtitle="6-Phase Libuv Loop"
        badge={nData.activePhase}
        icon={<RefreshCw size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-1.5">
          {nData.phases.map((phase) => {
            const active = nData.activePhase === phase;
            return (
              <div
                key={phase}
                className="px-2.5 py-1.5 rounded-lg border text-xs font-medium flex justify-between items-center"
                style={{
                  backgroundColor: active ? theme.actionBlue : cardSurface,
                  borderColor: active ? theme.actionBlue : subtleBorder,
                  color: active ? '#FFFFFF' : theme.textPrimary,
                }}
              >
                <span>{phase}</span>
                {active && <span className="text-[10px] font-mono">ACTIVE</span>}
              </div>
            );
          })}
        </div>
      </PanelCard>

      {/* 2. V8 Call Stack */}
      <PanelCard
        title="V8 Call Stack"
        subtitle="Single-Threaded JS Execution"
        badge={callStack.length}
        icon={<Layers size={15} />}
        theme={theme}
        tinted
      >
        <div className="flex flex-col-reverse gap-1.5">
          {callStack.length === 0 ? (
            <div className="text-xs italic py-6 text-center" style={{ color: theme.textSecondary }}>
              V8 Call Stack is empty
            </div>
          ) : (
            callStack.map((f, idx) => (
              <div
                key={f.id}
                className="px-2.5 py-1.5 rounded-lg border text-xs font-mono flex justify-between"
                style={{
                  backgroundColor: idx === callStack.length - 1 ? theme.actionBlue : cardSurface,
                  borderColor: subtleBorder,
                  color: idx === callStack.length - 1 ? '#FFFFFF' : theme.textPrimary,
                }}
              >
                <span className="truncate">{f.name}</span>
                <span>L{f.line}</span>
              </div>
            ))
          )}
        </div>
      </PanelCard>

      {/* 3. Libuv Thread Pool */}
      <PanelCard
        title="Libuv Thread Pool"
        subtitle="Background C++ Worker Threads"
        badge={`${nData.libuvPool.filter((w) => w.status === 'busy').length}/4 Busy`}
        icon={<Cpu size={15} />}
        theme={theme}
        tinted
      >
        <div className="grid grid-cols-2 gap-2">
          {nData.libuvPool.map((w) => {
            const busy = w.status === 'busy';
            return (
              <div
                key={w.id}
                className="p-2 rounded-lg border text-xs font-mono"
                style={{
                  backgroundColor: busy ? theme.badgeBg : cardSurface,
                  borderColor: busy ? theme.activePanelBorder : subtleBorder,
                  color: theme.textPrimary,
                }}
              >
                <div className="font-bold flex justify-between">
                  <span>{w.id}</span>
                  <span className="text-[10px] uppercase">{w.status}</span>
                </div>
                <div className="text-[10px] mt-1 truncate" style={{ color: theme.textSecondary }}>
                  {w.task || 'Waiting for I/O'}
                </div>
              </div>
            );
          })}
        </div>
      </PanelCard>

      {/* 4. Timers & I/O Operations */}
      <PanelCard
        title="Timers & I/O Operations"
        subtitle="Async Non-Blocking Tasks"
        badge={nData.ioOperations.length}
        icon={<HardDrive size={15} />}
        theme={theme}
        tinted={false}
      >
        <div className="space-y-1.5 text-xs font-mono">
          {nData.ioOperations.length === 0 ? (
            <div className="italic py-4 text-center" style={{ color: theme.textSecondary }}>
              No file/network I/O registered yet
            </div>
          ) : (
            nData.ioOperations.map((io) => (
              <div key={io.id} className="p-2 rounded border flex justify-between" style={{ borderColor: subtleBorder, color: theme.textPrimary }}>
                <span>{io.op}({io.target})</span>
                <span className="text-[10px]" style={{ color: theme.actionBlue }}>{io.status}</span>
              </div>
            ))
          )}
        </div>
      </PanelCard>

      {/* 5. Callback & Microtask Queues */}
      <PanelCard
        title="Callback & nextTick Queues"
        subtitle="nextTick → Microtasks → Callbacks"
        badge={microtasks.length + macrotasks.length}
        icon={<Zap size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-1.5 text-xs font-mono">
          {microtasks.map((m) => (
            <div key={m.id} className="px-2.5 py-1.5 rounded border flex justify-between" style={{ backgroundColor: cardSurface, borderColor: theme.actionBlue, color: theme.textPrimary }}>
              <span className="truncate">{m.label}</span>
              <span className="text-[10px] text-blue-600 dark:text-blue-400">{m.source}</span>
            </div>
          ))}
          {macrotasks.map((t) => (
            <div key={t.id} className="px-2.5 py-1.5 rounded border flex justify-between" style={{ backgroundColor: cardSurface, borderColor: subtleBorder, color: theme.textPrimary }}>
              <span className="truncate">{t.label}</span>
              <span className="text-[10px]">Callback</span>
            </div>
          ))}
          {microtasks.length === 0 && macrotasks.length === 0 && (
            <div className="italic py-4 text-center" style={{ color: theme.textSecondary }}>
              All queues empty
            </div>
          )}
        </div>
      </PanelCard>

      {/* 6. HTTP Request Flow */}
      <PanelCard
        title="HTTP Request Flow"
        subtitle="Server Pipeline"
        icon={<ArrowRightLeft size={15} />}
        theme={theme}
        tinted={false}
      >
        <div className="space-y-1.5 text-xs">
          {nData.httpFlow.map((ev, i) => (
            <div key={i} className="p-2 rounded border flex justify-between gap-2" style={{ borderColor: subtleBorder }}>
              <span className="font-semibold" style={{ color: theme.textPrimary }}>{ev.stage}</span>
              <span className="font-mono text-[11px] truncate" style={{ color: theme.textSecondary }}>{ev.detail}</span>
            </div>
          ))}
        </div>
      </PanelCard>

      <div className="md:col-span-2 xl:col-span-3">
        <ConsolePanel logs={step?.console || []} theme={theme} error={error} runtimeLabel="Node.js Runtime Console" />
      </div>
    </div>
  );
}
