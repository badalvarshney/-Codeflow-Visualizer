import React from 'react';
import { Layers, Variable, Link2, Database, Repeat } from 'lucide-react';
import PanelCard from './PanelCard.jsx';
import ConsolePanel from '../ConsolePanel.jsx';

export default function PythonVisualizer({ step, theme, error }) {
  const py = step?.pythonData || { executionFrames: [], objectReferences: [], functionCount: 0 };
  const variables = step?.variables || [];
  const cardSurface = theme.isDark ? '#141922' : '#FFFFFF';
  const subtleBorder = theme.isDark ? '#2B3340' : '#E5E7EB';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
      {/* 1. Execution Frames & Call Stack */}
      <PanelCard
        title="Execution Frames & Call Stack"
        subtitle="CPython Frame Stack"
        badge={py.executionFrames.length}
        icon={<Layers size={15} />}
        theme={theme}
        tinted
      >
        <div className="flex flex-col-reverse gap-2">
          {py.executionFrames.map((f, idx) => {
            const isTop = idx === py.executionFrames.length - 1;
            return (
              <div
                key={`${f.name}-${idx}`}
                className="p-2.5 rounded-lg border text-xs font-mono"
                style={{
                  backgroundColor: isTop ? theme.actionBlue : cardSurface,
                  borderColor: isTop ? theme.actionBlue : subtleBorder,
                  color: isTop ? '#FFFFFF' : theme.textPrimary,
                }}
              >
                <div className="flex justify-between font-bold">
                  <span>{f.name}</span>
                  <span>L{f.line}</span>
                </div>
                <div className="text-[11px] mt-1 opacity-90">
                  {f.variables.length} local name(s)
                </div>
              </div>
            );
          })}
        </div>
      </PanelCard>

      {/* 2. Variables */}
      <PanelCard
        title="Variables & Names"
        subtitle="Bound Names in Active Frames"
        badge={variables.length}
        icon={<Variable size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-1.5 max-h-[210px] overflow-y-auto">
          {variables.length === 0 ? (
            <div className="text-xs italic py-6 text-center" style={{ color: theme.textSecondary }}>
              No variables bound yet
            </div>
          ) : (
            variables.map((v, i) => (
              <div
                key={`${v.scope}-${v.name}-${i}`}
                className="px-2.5 py-1.5 rounded-lg border text-xs font-mono flex items-center justify-between gap-2"
                style={{ backgroundColor: cardSurface, borderColor: subtleBorder }}
              >
                <div className="truncate">
                  <span className="font-bold" style={{ color: theme.textPrimary }}>{v.name}</span>
                  <span className="ml-1.5 text-[10px]" style={{ color: theme.textSecondary }}>({v.type})</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span style={{ color: theme.actionBlue }}>{v.value}</span>
                  {v.heapRef && (
                    <span className="text-[10px] px-1 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200">
                      id:{v.heapRef}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </PanelCard>

      {/* 3. Object References & Memory */}
      <PanelCard
        title="Object References & Memory"
        subtitle="Shared Heap Objects (id)"
        badge={py.objectReferences.length}
        icon={<Link2 size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-2 max-h-[210px] overflow-y-auto">
          {py.objectReferences.length === 0 ? (
            <div className="text-xs italic py-6 text-center" style={{ color: theme.textSecondary }}>
              No mutable heap objects (list/dict) yet
            </div>
          ) : (
            py.objectReferences.map((obj) => (
              <div
                key={obj.address}
                className="p-2.5 rounded-lg border text-xs font-mono"
                style={{ backgroundColor: cardSurface, borderColor: subtleBorder }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold" style={{ color: theme.activeAccentText }}>{obj.kind}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800" style={{ color: theme.textSecondary }}>
                    id: {obj.address}
                  </span>
                </div>
                <div className="mb-1" style={{ color: theme.textPrimary }}>{obj.preview}</div>
                <div className="text-[10px]" style={{ color: theme.actionBlue }}>
                  Referenced by: {obj.referencedBy.join(', ') || 'unreferenced'}
                </div>
              </div>
            ))
          )}
        </div>
      </PanelCard>

      {/* 4. Functions & Loops */}
      <PanelCard
        title="Functions & Loops Status"
        subtitle="Active Control Flow"
        icon={<Repeat size={15} />}
        theme={theme}
        tinted={false}
        className="md:col-span-2 xl:col-span-3"
      >
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="px-3 py-1.5 rounded-lg border font-mono" style={{ borderColor: subtleBorder, color: theme.textPrimary }}>
            <Database size={12} className="inline mr-1" /> Defined Functions: <strong>{py.functionCount}</strong>
          </div>
          <div className="px-3 py-1.5 rounded-lg border font-mono" style={{ borderColor: subtleBorder, color: theme.textPrimary }}>
            Current Operation: <strong>{step?.label || 'Ready'}</strong>
          </div>
        </div>
      </PanelCard>

      <div className="md:col-span-2 xl:col-span-3">
        <ConsolePanel logs={step?.console || []} theme={theme} error={error} runtimeLabel="Python stdout" />
      </div>
    </div>
  );
}
