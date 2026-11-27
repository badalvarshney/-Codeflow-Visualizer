import React from 'react';
import { Code2, GitBranch, Sliders, Eye, Layers } from 'lucide-react';
import PanelCard from './PanelCard.jsx';
import ConsolePanel from '../ConsolePanel.jsx';

function DomTreeNode({ node, theme, depth = 0 }) {
  if (!node) return null;
  if (node.tag === '#text') {
    return (
      <div className="ml-4 py-0.5 font-mono text-[11px]" style={{ color: theme.textSecondary }}>
        #text: <span style={{ color: theme.textPrimary }}>"{node.text}"</span>
      </div>
    );
  }

  const attrText = Object.entries(node.attrs || {})
    .map(([k, v]) => `${k}="${v}"`)
    .join(' ');

  return (
    <div className={depth > 0 ? 'ml-3 pl-2 border-l' : ''} style={{ borderColor: theme.activePanelBorder }}>
      <div className="py-0.5 font-mono text-xs flex flex-wrap items-center gap-1.5">
        <span className="font-bold" style={{ color: theme.actionBlue }}>
          &lt;{node.tag}&gt;
        </span>
        {attrText && (
          <span className="text-[10px]" style={{ color: theme.textSecondary }}>
            {attrText}
          </span>
        )}
      </div>
      {node.children?.map((ch) => (
        <DomTreeNode key={ch.id} node={ch} theme={theme} depth={depth + 1} />
      ))}
    </div>
  );
}

const SAMPLE_CSS_PREVIEW_HTML = `
<div class="card" id="main-card">
  <h2 class="title">CodeFlow CSS Preview</h2>
  <p class="subtitle">Edit CSS on the left to watch specificity &amp; live styles update.</p>
  <button class="btn">Action Button</button>
</div>`;

export default function WebVisualizer({ step, theme, error }) {
  const wData = step?.webData || {
    mode: 'html5',
    phase: 'Ready',
    stages: [],
    domTree: null,
    activeNode: null,
    tokens: [],
    rules: [],
    activeRule: null,
    previewHtml: '',
    previewCss: '',
  };

  const cardSurface = theme.isDark ? '#141922' : '#FFFFFF';
  const subtleBorder = theme.isDark ? '#2B3340' : '#E5E7EB';

  const srcDoc =
    wData.mode === 'html5'
      ? `<!doctype html><html><body style="font-family:sans-serif;padding:12px;margin:0;color:#111827;">${wData.previewHtml || ''}</body></html>`
      : `<!doctype html><html><head><style>body{font-family:sans-serif;padding:12px;margin:0;color:#111827;}${wData.previewCss || ''}</style></head><body>${SAMPLE_CSS_PREVIEW_HTML}</body></html>`;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
      {/* 1. Browser Rendering Pipeline */}
      <PanelCard
        title="Browser Rendering Pipeline"
        subtitle={wData.mode === 'html5' ? 'HTML5 Parsing' : 'CSSOM & Cascade'}
        badge={wData.phase}
        icon={<Layers size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-1.5">
          {wData.stages.map((st) => {
            const active = wData.phase === st;
            return (
              <div
                key={st}
                className="px-2.5 py-1.5 rounded-lg border text-xs font-medium flex justify-between"
                style={{
                  backgroundColor: active ? theme.actionBlue : cardSurface,
                  borderColor: active ? theme.actionBlue : subtleBorder,
                  color: active ? '#FFFFFF' : theme.textPrimary,
                }}
              >
                <span>{st}</span>
                {active && <span className="text-[10px] font-mono">ACTIVE</span>}
              </div>
            );
          })}
        </div>
      </PanelCard>

      {/* 2. DOM Tree (HTML5) or Specificity & CSSOM Rules (CSS3) */}
      {wData.mode === 'html5' ? (
        <PanelCard
          title="DOM Tree"
          subtitle="Document Object Model"
          icon={<GitBranch size={15} />}
          theme={theme}
          tinted
        >
          <div className="p-2 rounded-lg border max-h-[230px] overflow-auto" style={{ backgroundColor: cardSurface, borderColor: subtleBorder }}>
            <DomTreeNode node={wData.domTree} theme={theme} />
          </div>
        </PanelCard>
      ) : (
        <PanelCard
          title="CSSOM & Specificity"
          subtitle="(ID, Class/Pseudo, Tag)"
          badge={wData.rules.length}
          icon={<Sliders size={15} />}
          theme={theme}
          tinted
        >
          <div className="space-y-1.5 max-h-[230px] overflow-auto text-xs font-mono">
            {wData.rules.map((r, i) => (
              <div
                key={`${r.selector}-${i}`}
                className="p-2 rounded-lg border"
                style={{
                  backgroundColor: cardSurface,
                  borderColor: wData.activeRule?.selector === r.selector ? theme.actionBlue : subtleBorder,
                }}
              >
                <div className="flex justify-between font-bold">
                  <span style={{ color: theme.actionBlue }}>{r.selector}</span>
                  <span className="px-1.5 py-0.5 rounded text-[10px]" style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}>
                    {r.specificity}
                  </span>
                </div>
                <div className="text-[11px] mt-1" style={{ color: theme.textSecondary }}>
                  {Object.entries(r.declarations).map(([k, v]) => `${k}: ${v}`).join('; ')}
                </div>
              </div>
            ))}
          </div>
        </PanelCard>
      )}

      {/* 3. Active Token / Element / Rule Inspector */}
      <PanelCard
        title={wData.mode === 'html5' ? 'Token & Element Inspector' : 'Cascade Resolution'}
        subtitle="Current Step Detail"
        icon={<Code2 size={15} />}
        theme={theme}
        tinted
      >
        {wData.mode === 'html5' ? (
          <div className="space-y-1.5 text-xs font-mono">
            {wData.activeNode ? (
              <div className="p-2 rounded border" style={{ backgroundColor: cardSurface, borderColor: subtleBorder, color: theme.textPrimary }}>
                <div className="font-bold" style={{ color: theme.actionBlue }}>Node: &lt;{wData.activeNode.tag}&gt;</div>
                {wData.activeNode.text && <div>Text: "{wData.activeNode.text}"</div>}
                <div>Attributes: {JSON.stringify(wData.activeNode.attrs || {})}</div>
              </div>
            ) : (
              <div className="italic py-4 text-center" style={{ color: theme.textSecondary }}>Step through HTML tags to inspect elements</div>
            )}
          </div>
        ) : (
          <div className="space-y-1.5 text-xs font-mono">
            {wData.activeRule ? (
              <div className="p-2 rounded border space-y-1" style={{ backgroundColor: cardSurface, borderColor: subtleBorder, color: theme.textPrimary }}>
                <div className="font-bold" style={{ color: theme.actionBlue }}>{wData.activeRule.selector}</div>
                <div>Specificity: {wData.activeRule.specificity} (score {wData.activeRule.score})</div>
                {Object.entries(wData.activeRule.declarations || {}).map(([k, v]) => (
                  <div key={k}>• {k}: <strong>{v}</strong></div>
                ))}
              </div>
            ) : (
              <div className="italic py-4 text-center" style={{ color: theme.textSecondary }}>Step through CSS rules to inspect cascade</div>
            )}
          </div>
        )}
      </PanelCard>

      {/* 4. Sandboxed Live Rendered Output */}
      <PanelCard
        title="Live Sandboxed Preview"
        subtitle="Zero-Script Isolated Frame"
        icon={<Eye size={15} />}
        theme={theme}
        tinted={false}
        className="md:col-span-2 xl:col-span-3"
      >
        <iframe
          title="Web Preview"
          sandbox=""
          srcDoc={srcDoc}
          className="w-full h-[180px] rounded-lg border bg-white"
          style={{ borderColor: subtleBorder }}
        />
      </PanelCard>

      <div className="md:col-span-2 xl:col-span-3">
        <ConsolePanel logs={step?.console || []} theme={theme} error={error} runtimeLabel="Browser Parser Console" />
      </div>
    </div>
  );
}
