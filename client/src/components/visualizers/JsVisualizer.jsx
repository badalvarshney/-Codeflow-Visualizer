import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Layers,
  Cpu,
  Database,
  Variable,
  RefreshCw,
  Globe,
  Zap,
  Clock,
  Box,
} from 'lucide-react';
import { useSelector } from 'react-redux';
import PanelCard from './PanelCard.jsx';
import ConsolePanel from '../ConsolePanel.jsx';

export default function JsVisualizer({ step, theme, error }) {
  const showHex = useSelector((s) => s.visualizer.settings.showHexAddresses);

  const callStack = step?.callStack || [];
  const variables = step?.variables || [];
  const memoryHeap = step?.memoryHeap || [];
  const contexts = step?.executionContexts || { global: { phase: 'Ready', variables: {} }, activeFunctions: [] };
  const webApis = step?.webApis || [];
  const microtasks = step?.microtaskQueue || [];
  const macrotasks = step?.taskQueue || [];
  const eventLoop = step?.eventLoop || { phase: 'Idle', tick: 0, description: 'Waiting to run.' };
  const consoleLogs = step?.console || [];

  const cardSurface = theme.isDark ? '#141922' : '#FFFFFF';
  const subtleBorder = theme.isDark ? '#2B3340' : '#E5E7EB';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
      {/* 1. Call Stack */}
      <PanelCard
        title="Call Stack"
        subtitle="LIFO Execution Frames"
        badge={callStack.length}
        icon={<Layers size={15} />}
        theme={theme}
        tinted
      >
        <div className="flex flex-col-reverse gap-2 min-h-[140px] justify-start">
          <AnimatePresence initial={false}>
            {callStack.length === 0 ? (
              <div className="text-xs italic py-6 text-center" style={{ color: theme.textSecondary }}>
                Call Stack is empty
              </div>
            ) : (
              callStack.map((frame, idx) => {
                const isTop = idx === callStack.length - 1;
                return (
                  <motion.div
                    key={frame.id}
                    initial={{ opacity: 0, y: -10, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.96 }}
                    transition={{ duration: 0.18 }}
                    className="px-3 py-2 rounded-lg border font-mono text-xs flex items-center justify-between gap-2"
                    style={{
                      backgroundColor: isTop ? theme.actionBlue : cardSurface,
                      borderColor: isTop ? theme.actionBlue : subtleBorder,
                      color: isTop ? '#FFFFFF' : theme.textPrimary,
                    }}
                  >
                    <span className="font-semibold truncate">{frame.name}</span>
                    <span className="text-[10px] opacity-80 shrink-0">L{frame.line}</span>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>
      </PanelCard>

      {/* 2. Variables Inspector */}
      <PanelCard
        title="Variables Inspector"
        subtitle="Active Scope Bindings"
        badge={variables.length}
        icon={<Variable size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-1.5 max-h-[210px] overflow-y-auto">
          {variables.length === 0 ? (
            <div className="text-xs italic py-6 text-center" style={{ color: theme.textSecondary }}>
              No variables declared yet
            </div>
          ) : (
            variables.map((v, idx) => (
              <div
                key={`${v.scope}-${v.name}-${idx}`}
                className="px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-xs font-mono"
                style={{ backgroundColor: cardSurface, borderColor: subtleBorder }}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="px-1.5 py-0.5 rounded text-[10px] font-semibold"
                    style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
                  >
                    {v.kind}
                  </span>
                  <span className="font-semibold truncate" style={{ color: theme.textPrimary }}>
                    {v.name}
                  </span>
                  <span className="text-[10px]" style={{ color: theme.textSecondary }}>
                    ({v.scope})
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 max-w-[50%]">
                  <span className="truncate font-medium" style={{ color: theme.actionBlue }}>
                    {v.value}
                  </span>
                  {showHex && v.heapRef && (
                    <span className="text-[10px] px-1 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                      →{v.heapRef}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </PanelCard>

      {/* 3. Memory Heap */}
      <PanelCard
        title="Memory Heap"
        subtitle="Objects, Arrays, Closures & Promises"
        badge={memoryHeap.length}
        icon={<Database size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-2 max-h-[210px] overflow-y-auto">
          {memoryHeap.length === 0 ? (
            <div className="text-xs italic py-6 text-center" style={{ color: theme.textSecondary }}>
              No heap allocations yet
            </div>
          ) : (
            memoryHeap.map((item) => (
              <div
                key={item.address}
                className="p-2 rounded-lg border text-xs font-mono"
                style={{ backgroundColor: cardSurface, borderColor: subtleBorder }}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-bold text-[11px]" style={{ color: theme.activeAccentText }}>
                    {item.kind}
                  </span>
                  {showHex && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {item.address}
                    </span>
                  )}
                </div>
                <div className="text-[11px] truncate" style={{ color: theme.textPrimary }}>
                  {item.preview}
                </div>
              </div>
            ))
          )}
        </div>
      </PanelCard>

      {/* 4. Global & Function Execution Contexts */}
      <PanelCard
        title="Execution Contexts"
        subtitle="Global + Active Function Contexts"
        badge={1 + contexts.activeFunctions.length}
        icon={<Box size={15} />}
        theme={theme}
        tinted={false}
      >
        <div className="space-y-2 max-h-[190px] overflow-y-auto text-xs">
          <div
            className="p-2.5 rounded-lg border"
            style={{ backgroundColor: theme.surfaceSubtle, borderColor: subtleBorder }}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold" style={{ color: theme.textPrimary }}>
                Global Execution Context
              </span>
              <span
                className="text-[10px] px-1.5 py-0.5 rounded font-medium"
                style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
              >
                {contexts.global.phase}
              </span>
            </div>
            <div className="font-mono text-[11px] space-y-0.5" style={{ color: theme.textSecondary }}>
              {Object.entries(contexts.global.variables || {}).length === 0 ? (
                <span>No global bindings</span>
              ) : (
                Object.entries(contexts.global.variables)
                  .slice(0, 6)
                  .map(([k, v]) => (
                    <div key={k} className="truncate">
                      <span className="font-semibold" style={{ color: theme.textPrimary }}>{k}:</span> {v}
                    </div>
                  ))
              )}
            </div>
          </div>

          {contexts.activeFunctions.map((fn) => (
            <div
              key={fn.id}
              className="p-2.5 rounded-lg border"
              style={{ backgroundColor: theme.activePanelBg, borderColor: theme.activePanelBorder }}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold font-mono" style={{ color: theme.textPrimary }}>
                  FEC: {fn.name}
                </span>
                <span className="text-[10px]" style={{ color: theme.textSecondary }}>
                  L{fn.line}
                </span>
              </div>
              <div className="font-mono text-[11px]" style={{ color: theme.textSecondary }}>
                {Object.entries(fn.locals || {}).length === 0
                  ? 'No local variables'
                  : Object.entries(fn.locals).map(([k, v]) => (
                      <div key={k} className="truncate">
                        {k}: {v}
                      </div>
                    ))}
              </div>
            </div>
          ))}
        </div>
      </PanelCard>

      {/* 5. Event Loop & Web APIs */}
      <PanelCard
        title="Event Loop & Web APIs"
        subtitle={`Tick #${eventLoop.tick}`}
        badge={eventLoop.phase}
        icon={<RefreshCw size={15} className={eventLoop.phase !== 'Idle' ? 'animate-spin' : ''} />}
        theme={theme}
        tinted
      >
        <div className="space-y-2.5 text-xs">
          <div
            className="p-2.5 rounded-lg border flex items-start gap-2.5"
            style={{ backgroundColor: cardSurface, borderColor: subtleBorder }}
          >
            <Cpu size={16} className="shrink-0 mt-0.5" style={{ color: theme.actionBlue }} />
            <div>
              <div className="font-bold" style={{ color: theme.textPrimary }}>
                {eventLoop.phase}
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: theme.textSecondary }}>
                {eventLoop.description}
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase mb-1" style={{ color: theme.textSecondary }}>
              <Globe size={12} /> Web APIs ({webApis.length})
            </div>
            {webApis.length === 0 ? (
              <div className="text-[11px] italic px-2 py-1.5 rounded border border-dashed" style={{ borderColor: subtleBorder, color: theme.textSecondary }}>
                No active timers or Web API tasks
              </div>
            ) : (
              <div className="space-y-1">
                {webApis.map((w) => (
                  <div
                    key={w.id}
                    className="px-2.5 py-1.5 rounded border font-mono text-[11px] flex justify-between"
                    style={{ backgroundColor: cardSurface, borderColor: subtleBorder, color: theme.textPrimary }}
                  >
                    <span>{w.label}</span>
                    <span className="text-blue-600 dark:text-blue-400">{w.api}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </PanelCard>

      {/* 6. Microtask Queue & Task Queue */}
      <PanelCard
        title="Queues (Microtask & Task)"
        subtitle="Microtasks drain before Macrotasks"
        badge={`${microtasks.length}μ / ${macrotasks.length}T`}
        icon={<Zap size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-2.5 text-xs">
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold uppercase mb-1" style={{ color: theme.textPrimary }}>
              <span className="flex items-center gap-1"><Zap size={12} /> Microtask Queue (Priority)</span>
              <span>{microtasks.length}</span>
            </div>
            <div className="space-y-1 min-h-[42px]">
              {microtasks.length === 0 ? (
                <div className="text-[11px] italic px-2 py-1.5 rounded border border-dashed" style={{ borderColor: subtleBorder, color: theme.textSecondary }}>
                  Empty
                </div>
              ) : (
                microtasks.map((m) => (
                  <div
                    key={m.id}
                    className="px-2.5 py-1.5 rounded border font-mono text-[11px] flex justify-between"
                    style={{ backgroundColor: cardSurface, borderColor: theme.actionBlue, color: theme.textPrimary }}
                  >
                    <span className="truncate">{m.label}</span>
                    <span className="text-[10px] text-blue-600 dark:text-blue-400">{m.source}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] font-bold uppercase mb-1" style={{ color: theme.textPrimary }}>
              <span className="flex items-center gap-1"><Clock size={12} /> Task (Macrotask) Queue</span>
              <span>{macrotasks.length}</span>
            </div>
            <div className="space-y-1 min-h-[42px]">
              {macrotasks.length === 0 ? (
                <div className="text-[11px] italic px-2 py-1.5 rounded border border-dashed" style={{ borderColor: subtleBorder, color: theme.textSecondary }}>
                  Empty
                </div>
              ) : (
                macrotasks.map((t) => (
                  <div
                    key={t.id}
                    className="px-2.5 py-1.5 rounded border font-mono text-[11px] flex justify-between"
                    style={{ backgroundColor: cardSurface, borderColor: subtleBorder, color: theme.textPrimary }}
                  >
                    <span className="truncate">{t.label}</span>
                    <span className="text-[10px]" style={{ color: theme.textSecondary }}>{t.delay}ms</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </PanelCard>

      {/* 7. Console Output (full width across bottom) */}
      <div className="md:col-span-2 xl:col-span-3">
        <ConsolePanel logs={consoleLogs} theme={theme} error={error} runtimeLabel="JavaScript Engine Console" />
      </div>
    </div>
  );
}
