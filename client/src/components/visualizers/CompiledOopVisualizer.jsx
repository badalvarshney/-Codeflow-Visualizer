import React from 'react';
import { Layers, Database, Variable, Box, Cpu } from 'lucide-react';
import PanelCard from './PanelCard.jsx';
import ConsolePanel from '../ConsolePanel.jsx';

export default function CompiledOopVisualizer({ step, theme, error, tech }) {
  const cData = step?.compiledData || {
    runtime: `${tech.name} Runtime`,
    stackFrames: [],
    heapObjects: [],
    objectsCreated: 0,
  };
  const variables = step?.variables || [];
  const cardSurface = theme.isDark ? '#141922' : '#FFFFFF';
  const subtleBorder = theme.isDark ? '#2B3340' : '#E5E7EB';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
      {/* 1. Execution Flow & Stack Memory */}
      <PanelCard
        title="Stack Memory"
        subtitle={cData.runtime}
        badge={cData.stackFrames.length}
        icon={<Layers size={15} />}
        theme={theme}
        tinted
      >
        <div className="flex flex-col-reverse gap-2">
          {cData.stackFrames.map((f, idx) => (
            <div
              key={`${f.name}-${idx}`}
              className="p-2.5 rounded-lg border text-xs font-mono"
              style={{ backgroundColor: cardSurface, borderColor: theme.actionBlue }}
            >
              <div className="font-bold mb-1" style={{ color: theme.actionBlue }}>{f.name}</div>
              <div className="text-[11px] space-y-0.5" style={{ color: theme.textPrimary }}>
                {f.locals.length === 0 ? 'No stack variables' : f.locals.map((l) => (
                  <div key={l.name} className="flex justify-between">
                    <span>{l.type} {l.name}</span>
                    <span className="font-semibold">{String(l.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </PanelCard>

      {/* 2. Heap Memory & Object Creation */}
      <PanelCard
        title="Heap Memory & Objects"
        subtitle="Dynamic Allocations (new)"
        badge={cData.objectsCreated}
        icon={<Database size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-2">
          {cData.heapObjects.length === 0 ? (
            <div className="text-xs italic py-6 text-center" style={{ color: theme.textSecondary }}>
              No heap objects allocated yet
            </div>
          ) : (
            cData.heapObjects.map((obj) => (
              <div key={obj.address} className="p-2.5 rounded-lg border text-xs font-mono" style={{ backgroundColor: cardSurface, borderColor: subtleBorder }}>
                <div className="flex justify-between font-bold mb-1">
                  <span style={{ color: theme.activeAccentText }}>{obj.type}</span>
                  <span style={{ color: theme.textSecondary }}>{obj.address}</span>
                </div>
                <div style={{ color: theme.textPrimary }}>{JSON.stringify(obj.fields)}</div>
              </div>
            ))
          )}
        </div>
      </PanelCard>

      {/* 3. Typed Variables Inspector */}
      <PanelCard
        title="Variables & Types"
        subtitle="Static Type Bindings"
        badge={variables.length}
        icon={<Variable size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-1.5">
          {variables.length === 0 ? (
            <div className="text-xs italic py-6 text-center" style={{ color: theme.textSecondary }}>
              No variables declared yet
            </div>
          ) : (
            variables.map((v, i) => (
              <div key={i} className="px-2.5 py-1.5 rounded border text-xs font-mono flex justify-between" style={{ backgroundColor: cardSurface, borderColor: subtleBorder }}>
                <span style={{ color: theme.textPrimary }}>
                  <span className="text-[10px] mr-1 px-1 rounded" style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}>{v.type}</span>
                  {v.name}
                </span>
                <span className="font-bold" style={{ color: theme.actionBlue }}>{v.value}</span>
              </div>
            ))
          )}
        </div>
      </PanelCard>

      {/* 4. Execution Flow Summary */}
      <PanelCard
        title="Execution Flow & Loops"
        subtitle="Current Instruction"
        icon={<Cpu size={15} />}
        theme={theme}
        tinted={false}
        className="md:col-span-2 xl:col-span-3"
      >
        <div className="flex items-center gap-3 text-xs font-mono" style={{ color: theme.textPrimary }}>
          <Box size={14} style={{ color: theme.actionBlue }} />
          <span>Line {step?.line || 1}:</span>
          <strong>{step?.label || 'Ready'}</strong>
        </div>
      </PanelCard>

      <div className="md:col-span-2 xl:col-span-3">
        <ConsolePanel logs={step?.console || []} theme={theme} error={error} runtimeLabel={`${tech.name} stdout`} />
      </div>
    </div>
  );
}
