import React from 'react';
import { Button } from 'antd';
import { GitBranch, Sliders, Cpu, Layers, Eye, RefreshCw, Play } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { runTrace } from '../../store/visualizerSlice.js';
import PanelCard from './PanelCard.jsx';
import ConsolePanel from '../ConsolePanel.jsx';

function VdomNode({ node, prevNode, theme, depth = 0 }) {
  if (!node || typeof node !== 'object') {
    const changed = prevNode !== undefined && prevNode !== node;
    return (
      <div
        className={`ml-4 px-2 py-0.5 rounded font-mono text-[11px] inline-block ${
          changed ? 'bg-amber-200 dark:bg-amber-900/60 font-bold' : ''
        }`}
        style={{ color: theme.textPrimary }}
      >
        "{String(node)}" {changed && <span className="text-[10px] text-amber-700 dark:text-amber-300">(updated)</span>}
      </div>
    );
  }

  return (
    <div className="ml-3 pl-2 border-l" style={{ borderColor: theme.activePanelBorder }}>
      <div className="flex items-center gap-1.5 py-0.5 font-mono text-xs">
        <span className="font-bold" style={{ color: theme.actionBlue }}>
          &lt;{node.tag}&gt;
        </span>
        {node.props && Object.keys(node.props).length > 0 && (
          <span className="text-[10px]" style={{ color: theme.textSecondary }}>
            {JSON.stringify(node.props)}
          </span>
        )}
      </div>
      {Array.isArray(node.children) &&
        node.children.map((ch, idx) => (
          <VdomNode
            key={idx}
            node={ch}
            prevNode={prevNode?.children?.[idx]}
            theme={theme}
            depth={depth + 1}
          />
        ))}
    </div>
  );
}

export default function ReactVisualizer({ step, theme, error }) {
  const dispatch = useDispatch();
  const rData = step?.reactData || {
    lifecyclePhase: 'Ready',
    componentTree: [],
    propsInspector: [],
    stateInspector: [],
    hooks: [],
    virtualDom: null,
    prevVirtualDom: null,
    triggers: [],
  };

  const cardSurface = theme.isDark ? '#141922' : '#FFFFFF';
  const subtleBorder = theme.isDark ? '#2B3340' : '#E5E7EB';
  const lifecycleStages = ['Render Phase', 'Hooks Initialization', 'Virtual DOM Diff', 'Committed / Mounted', 'State Update Queued', 'Re-rendering', 'Committed Re-render'];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
      {/* 1. Component Lifecycle & Re-render Flow */}
      <PanelCard
        title="Component Lifecycle & Render Flow"
        subtitle="Current Phase"
        badge={rData.lifecyclePhase}
        icon={<RefreshCw size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-1.5">
          {lifecycleStages.map((stage) => {
            const active = rData.lifecyclePhase === stage;
            return (
              <div
                key={stage}
                className="px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-between"
                style={{
                  backgroundColor: active ? theme.actionBlue : cardSurface,
                  borderColor: active ? theme.actionBlue : subtleBorder,
                  color: active ? '#FFFFFF' : theme.textSecondary,
                }}
              >
                <span>{stage}</span>
                {active && <span className="text-[10px] font-mono">ACTIVE</span>}
              </div>
            );
          })}
        </div>
        {rData.triggers?.length > 0 && (
          <div className="mt-3 pt-2 border-t" style={{ borderColor: subtleBorder }}>
            <div className="text-[11px] font-semibold mb-1.5" style={{ color: theme.textSecondary }}>
              Simulate Interactive Event:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {rData.triggers.map((t) => (
                <Button
                  key={t.index}
                  size="small"
                  type="primary"
                  icon={<Play size={12} />}
                  onClick={() => dispatch(runTrace({ triggerIndex: t.index }))}
                >
                  {t.label}
                </Button>
              ))}
            </div>
          </div>
        )}
      </PanelCard>

      {/* 2. Component Tree */}
      <PanelCard
        title="Component Tree"
        subtitle="Mounted Fiber Hierarchy"
        badge={rData.componentTree.length}
        icon={<GitBranch size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-2">
          {rData.componentTree.length === 0 ? (
            <div className="text-xs italic py-6 text-center" style={{ color: theme.textSecondary }}>
              No components rendered yet
            </div>
          ) : (
            rData.componentTree.map((comp, idx) => (
              <div
                key={`${comp.name}-${idx}`}
                className="p-2.5 rounded-lg border font-mono text-xs"
                style={{
                  marginLeft: idx * 14,
                  backgroundColor: cardSurface,
                  borderColor: theme.activePanelBorder,
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold" style={{ color: theme.actionBlue }}>
                    &lt;{comp.name} /&gt;
                  </span>
                  <span
                    className="text-[10px] px-1.5 py-0.5 rounded"
                    style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
                  >
                    {comp.status} (x{comp.renderCount})
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </PanelCard>

      {/* 3. Hooks & State Inspector */}
      <PanelCard
        title="Hooks & State Inspector"
        subtitle="Fiber Hook Slots"
        badge={rData.hooks.length}
        icon={<Cpu size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-1.5 max-h-[220px] overflow-y-auto">
          {rData.hooks.length === 0 ? (
            <div className="text-xs italic py-6 text-center" style={{ color: theme.textSecondary }}>
              No hooks called yet
            </div>
          ) : (
            rData.hooks.map((h, i) => (
              <div
                key={i}
                className="px-2.5 py-1.5 rounded-lg border text-xs font-mono flex items-center justify-between gap-2"
                style={{ backgroundColor: cardSurface, borderColor: subtleBorder }}
              >
                <div className="truncate">
                  <span
                    className="px-1.5 py-0.5 rounded text-[10px] mr-1.5 font-semibold"
                    style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
                  >
                    {h.hook}
                  </span>
                  <span style={{ color: theme.textPrimary }}>{h.name}</span>
                </div>
                <span className="font-semibold truncate max-w-[45%]" style={{ color: theme.actionBlue }}>
                  {JSON.stringify(h.value)}
                </span>
              </div>
            ))
          )}
        </div>
      </PanelCard>

      {/* 4. Props & State Summary */}
      <PanelCard
        title="Props & State Inspector"
        subtitle="Component Inputs & Reactive State"
        icon={<Sliders size={15} />}
        theme={theme}
        tinted={false}
      >
        <div className="space-y-2 text-xs font-mono">
          <div>
            <div className="text-[11px] font-bold uppercase mb-1" style={{ color: theme.textSecondary }}>
              State Values
            </div>
            {rData.stateInspector.length === 0 ? (
              <div className="text-[11px] italic" style={{ color: theme.textSecondary }}>No state hooks</div>
            ) : (
              rData.stateInspector.map((s, idx) => (
                <div key={idx} className="px-2 py-1 rounded border mb-1 flex justify-between" style={{ borderColor: subtleBorder }}>
                  <span style={{ color: theme.textPrimary }}>{s.component}.{s.name}</span>
                  <span className="font-bold" style={{ color: theme.actionBlue }}>{JSON.stringify(s.value)}</span>
                </div>
              ))
            )}
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase mb-1" style={{ color: theme.textSecondary }}>
              Props Passed
            </div>
            {rData.propsInspector.length === 0 ? (
              <div className="text-[11px] italic" style={{ color: theme.textSecondary }}>Root component (no props)</div>
            ) : (
              rData.propsInspector.map((p, idx) => (
                <div key={idx} className="px-2 py-1 rounded border mb-1" style={{ borderColor: subtleBorder, color: theme.textPrimary }}>
                  &lt;{p.component} /&gt;: {JSON.stringify(p.props)}
                </div>
              ))
            )}
          </div>
        </div>
      </PanelCard>

      {/* 5. Virtual DOM & Diff */}
      <PanelCard
        title="Virtual DOM & Diffing"
        subtitle="Lightweight JS Element Tree"
        icon={<Eye size={15} />}
        theme={theme}
        tinted
        className="xl:col-span-2"
      >
        {!rData.virtualDom ? (
          <div className="text-xs italic py-6 text-center" style={{ color: theme.textSecondary }}>
            Step forward to the Return / Virtual DOM step to inspect rendered elements
          </div>
        ) : (
          <div className="p-2 rounded-lg border" style={{ backgroundColor: cardSurface, borderColor: subtleBorder }}>
            <VdomNode node={rData.virtualDom} prevNode={rData.prevVirtualDom} theme={theme} />
          </div>
        )}
      </PanelCard>

      <div className="md:col-span-2 xl:col-span-3">
        <ConsolePanel logs={step?.console || []} theme={theme} error={error} runtimeLabel="React Render Console" />
      </div>
    </div>
  );
}
