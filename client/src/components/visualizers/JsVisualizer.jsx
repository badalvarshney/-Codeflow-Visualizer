import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Layers,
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

function EventLoopDiagram({ phase, hasMicro, hasMacro, hasStack, theme }) {
  const isMicro = phase.includes('Microtask');
  const isMacro = phase.includes('Macrotask') || phase.includes('Task Queue');
  const isStack = hasStack && !isMicro && !isMacro;
  const activeColor = theme.actionBlue;
  const idleStroke = theme.isDark ? '#334155' : '#CBD5E1';

  return (
    <svg
      viewBox="0 0 280 86"
      className="w-full h-[78px] select-none"
      role="img"
      aria-label={`Event Loop status: ${phase}`}
    >
      {/* Stack Box */}
      <rect
        x="6"
        y="16"
        width="68"
        height="52"
        rx="8"
        fill={theme.isDark ? '#141922' : '#FFFFFF'}
        stroke={isStack ? activeColor : idleStroke}
        strokeWidth={isStack ? 2.2 : 1.3}
      />
      <text x="40" y="38" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={theme.textPrimary}>
        Call Stack
      </text>
      <text x="40" y="54" textAnchor="middle" fontSize="8.5" fill={isStack ? activeColor : theme.textSecondary}>
        {hasStack ? 'Running' : 'Empty'}
      </text>

      {/* Center Event Loop Ring */}
      <circle
        cx="138"
        cy="42"
        r="24"
        fill={theme.isDark ? '#141922' : '#FFFFFF'}
        stroke={phase !== 'Idle' ? activeColor : idleStroke}
        strokeWidth="2.2"
        strokeDasharray={phase !== 'Idle' ? '10 4' : 'none'}
      />
      <text x="138" y="39" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={theme.textPrimary}>
        Event
      </text>
      <text x="138" y="50" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={theme.textPrimary}>
        Loop
      </text>

      {/* Arrow from Queues -> Event Loop -> Stack */}
      <path d="M 112 42 L 78 42" stroke={isMicro || isMacro ? activeColor : idleStroke} strokeWidth="2" />
      <polygon points="75,42 82,38 82,46" fill={isMicro || isMacro ? activeColor : idleStroke} />

      <path d="M 196 27 L 164 34" stroke={isMicro || hasMicro ? activeColor : idleStroke} strokeWidth="1.8" />
      <path d="M 196 57 L 164 50" stroke={isMacro || hasMacro ? theme.accentStrong : idleStroke} strokeWidth="1.8" />

      {/* Microtask Box */}
      <rect
        x="196"
        y="8"
        width="78"
        height="28"
        rx="7"
        fill={theme.isDark ? '#141922' : '#FFFFFF'}
        stroke={isMicro || hasMicro ? activeColor : idleStroke}
        strokeWidth={isMicro ? 2.2 : 1.3}
      />
      <text x="235" y="25" textAnchor="middle" fontSize="9" fontWeight="700" fill={isMicro ? activeColor : theme.textPrimary}>
        Microtasks
      </text>

      {/* Task Queue Box */}
      <rect
        x="196"
        y="46"
        width="78"
        height="28"
        rx="7"
        fill={theme.isDark ? '#141922' : '#FFFFFF'}
        stroke={isMacro || hasMacro ? theme.accentStrong : idleStroke}
        strokeWidth={isMacro ? 2.2 : 1.3}
      />
      <text x="235" y="63" textAnchor="middle" fontSize="9" fontWeight="700" fill={isMacro ? theme.accentStrong : theme.textPrimary}>
        Task Queue
      </text>
    </svg>
  );
}

export default function JsVisualizer({ step, theme, error }) {
  const showHex = useSelector((s) => s.visualizer.settings.showHexAddresses);
  const [hoveredHeapId, setHoveredHeapId] = useState(null);

  const callStack = step?.callStack || [];
  const variables = step?.variables || [];
  const memoryHeap = step?.memoryHeap || [];
  const contexts = step?.executionContexts || { global: { phase: 'Ready', variables: {} }, activeFunctions: [] };
  const webApis = step?.webApis || [];
  const microtasks = step?.microtaskQueue || [];
  const macrotasks = step?.taskQueue || [];
  const eventLoop = step?.eventLoop || { phase: 'Idle', tick: 0, description: 'Waiting to run.' };
  const consoleLogs = step?.console || [];

  const stepLabel = step?.label || '';
  const cardSurface = theme.isDark ? '#141922' : '#FFFFFF';
  const subtleBorder = theme.isDark ? '#2B3340' : '#E2E8F0';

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
        isActive={stepLabel.includes('Call ') || stepLabel.includes('Return ')}
      >
        <div className="flex flex-col-reverse gap-1.5 min-h-[140px] justify-start">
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
                    initial={{ opacity: 0, y: -8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="px-2.5 py-2 rounded-lg border font-mono text-xs flex items-center justify-between gap-2"
                    style={{
                      backgroundColor: isTop ? theme.actionBlue : cardSurface,
                      borderColor: isTop ? theme.actionBlue : subtleBorder,
                      color: isTop ? '#FFFFFF' : theme.textPrimary,
                    }}
                  >
                    <span className="font-semibold truncate">{frame.name}</span>
                    <span className="text-[10px] opacity-85 shrink-0">L{frame.line}</span>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>
      </PanelCard>

      {/* 2. Variables Inspector (Hover links to Memory Heap!) */}
      <PanelCard
        title="Variables Inspector"
        subtitle="Hover ref to highlight Heap"
        badge={variables.length}
        icon={<Variable size={15} />}
        theme={theme}
        tinted
        isActive={stepLabel.includes('let ') || stepLabel.includes('const ') || stepLabel.includes('var ') || stepLabel.includes('Assign ')}
      >
        <div className="space-y-1.5 max-h-[210px] overflow-y-auto">
          {variables.length === 0 ? (
            <div className="text-xs italic py-6 text-center" style={{ color: theme.textSecondary }}>
              No variables declared yet
            </div>
          ) : (
            variables.map((v, idx) => {
              const linked = v.heapRef && hoveredHeapId === v.heapRef;
              return (
                <div
                  key={`${v.scope}-${v.name}-${idx}`}
                  onMouseEnter={() => v.heapRef && setHoveredHeapId(v.heapRef)}
                  onMouseLeave={() => setHoveredHeapId(null)}
                  className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-xs font-mono transition-colors ${
                    v.heapRef ? 'cursor-pointer' : ''
                  }`}
                  style={{
                    backgroundColor: cardSurface,
                    borderColor: linked ? theme.actionBlue : subtleBorder,
                    boxShadow: linked ? `0 0 0 2px ${theme.actionBlue}33` : 'none',
                  }}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0"
                      style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
                    >
                      {v.kind}
                    </span>
                    <span className="font-semibold shrink-0" style={{ color: theme.textPrimary }}>
                      {v.name}
                    </span>
                    {v.scope !== 'Global' && (
                      <span className="text-[10px] truncate" style={{ color: theme.textSecondary }}>
                        ({v.scope})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 max-w-[55%]">
                    <span className="truncate font-medium" style={{ color: theme.actionBlue }}>
                      {v.value}
                    </span>
                    {showHex && v.heapRef && (
                      <span
                        className="text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0"
                        style={{
                          backgroundColor: linked ? theme.actionBlue : theme.surfaceSubtle,
                          color: linked ? '#FFFFFF' : theme.textSecondary,
                        }}
                      >
                        →{v.heapRef}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </PanelCard>

      {/* 3. Memory Heap */}
      <PanelCard
        title="Memory Heap"
        subtitle="Objects, Arrays, Closures"
        badge={memoryHeap.length}
        icon={<Database size={15} />}
        theme={theme}
        tinted
        isActive={hoveredHeapId !== null || stepLabel.includes('Mutate ')}
      >
        <div className="space-y-2 max-h-[210px] overflow-y-auto">
          {memoryHeap.length === 0 ? (
            <div className="text-xs italic py-6 text-center" style={{ color: theme.textSecondary }}>
              No heap allocations yet
            </div>
          ) : (
            memoryHeap.map((item) => {
              const isHighlighted = hoveredHeapId === item.address;
              return (
                <div
                  key={item.address}
                  onMouseEnter={() => setHoveredHeapId(item.address)}
                  onMouseLeave={() => setHoveredHeapId(null)}
                  className="p-2 rounded-lg border text-xs font-mono transition-all cursor-pointer"
                  style={{
                    backgroundColor: cardSurface,
                    borderColor: isHighlighted ? theme.actionBlue : subtleBorder,
                    boxShadow: isHighlighted ? `0 0 0 2px ${theme.actionBlue}33` : 'none',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-[11px]" style={{ color: theme.activeAccentText }}>
                      {item.kind}
                    </span>
                    {showHex && (
                      <span
                        className="text-[10px] px-1.5 py-0.5 rounded font-semibold"
                        style={{
                          backgroundColor: isHighlighted ? theme.actionBlue : theme.surfaceSubtle,
                          color: isHighlighted ? '#FFFFFF' : theme.textSecondary,
                        }}
                      >
                        {item.address}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: theme.textPrimary }}>
                    {item.preview}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </PanelCard>

      {/* 4. Global & Function Execution Contexts */}
      <PanelCard
        title="Execution Contexts"
        subtitle="Global & Function Scopes"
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
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-bold" style={{ color: theme.textPrimary }}>
                Global Context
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
        subtitle={`Tick #${eventLoop.tick} • ${eventLoop.phase}`}
        icon={<RefreshCw size={15} className={eventLoop.phase !== 'Idle' ? 'animate-spin' : ''} />}
        theme={theme}
        tinted
        isActive={stepLabel.includes('Event Loop') || stepLabel.includes('Web API')}
      >
        <div className="space-y-2 text-xs">
          <EventLoopDiagram
            phase={eventLoop.phase}
            hasMicro={microtasks.length > 0}
            hasMacro={macrotasks.length > 0}
            hasStack={callStack.length > 0}
            theme={theme}
          />

          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold mb-1" style={{ color: theme.textSecondary }}>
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

      {/* 6. Microtask & Task Queues */}
      <PanelCard
        title="Microtask & Task Queues"
        subtitle="Microtasks drain first"
        badge={`${microtasks.length}μ / ${macrotasks.length}T`}
        icon={<Zap size={15} />}
        theme={theme}
        tinted
        isActive={microtasks.length > 0 || macrotasks.length > 0}
      >
        <div className="space-y-2.5 text-xs">
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold mb-1" style={{ color: theme.textPrimary }}>
              <span className="flex items-center gap-1"><Zap size={12} /> Microtask Queue (Priority)</span>
              <span>{microtasks.length}</span>
            </div>
            <div className="space-y-1 min-h-[38px]">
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
            <div className="flex items-center justify-between text-[11px] font-bold mb-1" style={{ color: theme.textPrimary }}>
              <span className="flex items-center gap-1"><Clock size={12} /> Task (Macrotask) Queue</span>
              <span>{macrotasks.length}</span>
            </div>
            <div className="space-y-1 min-h-[38px]">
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

      {/* 7. Console Output */}
      <div className="md:col-span-2 xl:col-span-3">
        <ConsolePanel logs={consoleLogs} theme={theme} error={error} runtimeLabel="JavaScript Engine Console" />
      </div>
    </div>
  );
}
