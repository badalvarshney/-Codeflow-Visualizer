import React from 'react';
import { ListOrdered, GitMerge, Table2, Filter, CheckSquare } from 'lucide-react';
import PanelCard from './PanelCard.jsx';
import ConsolePanel from '../ConsolePanel.jsx';

export default function SqlVisualizer({ step, theme, error }) {
  const sql = step?.sqlData || {
    activeStage: 'Ready',
    stages: ['FROM', 'JOIN', 'WHERE', 'SELECT', 'ORDER BY', 'LIMIT'],
    queryPlan: [],
    tables: [],
    joinsAndFilters: null,
    resultSet: null,
  };
  const cardSurface = theme.isDark ? '#141922' : '#FFFFFF';
  const subtleBorder = theme.isDark ? '#2B3340' : '#E5E7EB';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
      {/* 1. Query Execution Steps */}
      <PanelCard
        title="Query Execution Steps"
        subtitle="Logical SQL Order"
        badge={sql.activeStage}
        icon={<ListOrdered size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-1.5">
          {sql.stages.map((st, idx) => {
            const active = sql.activeStage === st;
            return (
              <div
                key={st}
                className="px-2.5 py-1.5 rounded-lg border text-xs font-mono flex justify-between"
                style={{
                  backgroundColor: active ? theme.actionBlue : cardSurface,
                  borderColor: active ? theme.actionBlue : subtleBorder,
                  color: active ? '#FFFFFF' : theme.textPrimary,
                }}
              >
                <span>{idx + 1}. {st}</span>
                {active && <span className="text-[10px]">RUNNING</span>}
              </div>
            );
          })}
        </div>
      </PanelCard>

      {/* 2. Query Plan */}
      <PanelCard
        title="Query Plan"
        subtitle="Planner Execution Tree"
        badge={sql.queryPlan.length}
        icon={<GitMerge size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-1.5 text-xs font-mono">
          {sql.queryPlan.length === 0 ? (
            <div className="italic py-6 text-center" style={{ color: theme.textSecondary }}>
              Step through a query to see the Query Plan
            </div>
          ) : (
            sql.queryPlan.map((node, i) => (
              <div key={i} className="p-2 rounded border" style={{ backgroundColor: cardSurface, borderColor: subtleBorder }}>
                <div className="font-bold" style={{ color: theme.actionBlue }}>{node.op}</div>
                <div className="text-[11px]" style={{ color: theme.textPrimary }}>{node.target}</div>
                <div className="text-[10px]" style={{ color: theme.textSecondary }}>{node.detail}</div>
              </div>
            ))
          )}
        </div>
      </PanelCard>

      {/* 3. Joins & Filtering */}
      <PanelCard
        title="Joins & Filtering"
        subtitle="Row Matching Predicate"
        icon={<Filter size={15} />}
        theme={theme}
        tinted
      >
        {!sql.joinsAndFilters ? (
          <div className="text-xs italic py-6 text-center" style={{ color: theme.textSecondary }}>
            No active JOIN or WHERE filter on this step
          </div>
        ) : (
          <div className="p-2.5 rounded-lg border text-xs font-mono space-y-1" style={{ backgroundColor: cardSurface, borderColor: subtleBorder, color: theme.textPrimary }}>
            <div className="font-bold" style={{ color: theme.actionBlue }}>Stage: {sql.joinsAndFilters.stage}</div>
            {Object.entries(sql.joinsAndFilters)
              .filter(([k]) => k !== 'stage')
              .map(([k, v]) => (
                <div key={k}>
                  <span style={{ color: theme.textSecondary }}>{k}:</span> {Array.isArray(v) ? v.join(', ') : String(v)}
                </div>
              ))}
          </div>
        )}
      </PanelCard>

      {/* 4. Table Visualization */}
      <PanelCard
        title="Table Visualization"
        subtitle="In-Memory Relational Tables"
        badge={sql.tables.length}
        icon={<Table2 size={15} />}
        theme={theme}
        tinted={false}
        className="md:col-span-2"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {sql.tables.length === 0 ? (
            <div className="text-xs italic py-4" style={{ color: theme.textSecondary }}>No tables created yet</div>
          ) : (
            sql.tables.map((t) => (
              <div key={t.name} className="rounded-lg border overflow-hidden" style={{ borderColor: t.highlighted ? theme.actionBlue : subtleBorder }}>
                <div className="px-2.5 py-1.5 text-xs font-mono font-bold flex justify-between" style={{ backgroundColor: theme.surfaceSubtle, color: theme.textPrimary }}>
                  <span>{t.name}</span>
                  <span>{t.rows.length} row(s)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px] font-mono border-collapse">
                    <thead>
                      <tr style={{ backgroundColor: theme.surfaceBg, color: theme.textSecondary }}>
                        {t.columns.map((c) => (
                          <th key={c} className="px-2 py-1 border-b" style={{ borderColor: subtleBorder }}>{c}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {t.rows.map((r, rIdx) => {
                        const isMatched = t.matchedRowIndices && t.matchedRowIndices.includes(rIdx);
                        return (
                          <tr
                            key={rIdx}
                            style={{
                              backgroundColor: isMatched ? theme.activePanelBg : 'transparent',
                              color: theme.textPrimary,
                            }}
                          >
                            {t.columns.map((c) => (
                              <td key={c} className="px-2 py-1 border-b" style={{ borderColor: subtleBorder }}>
                                {String(r[c] ?? '')}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </div>
      </PanelCard>

      {/* 5. Result Set */}
      <PanelCard
        title="Result Set"
        subtitle="Final Query Output"
        badge={sql.resultSet ? sql.resultSet.rows.length : 0}
        icon={<CheckSquare size={15} />}
        theme={theme}
        tinted
      >
        {!sql.resultSet ? (
          <div className="text-xs italic py-6 text-center" style={{ color: theme.textSecondary }}>
            Result set appears after SELECT projection
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border" style={{ backgroundColor: cardSurface, borderColor: subtleBorder }}>
            <table className="w-full text-left text-[11px] font-mono border-collapse">
              <thead>
                <tr style={{ backgroundColor: theme.surfaceSubtle, color: theme.textPrimary }}>
                  {sql.resultSet.columns.map((c) => (
                    <th key={c} className="px-2 py-1.5 border-b" style={{ borderColor: subtleBorder }}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sql.resultSet.rows.map((r, i) => (
                  <tr key={i} style={{ color: theme.textPrimary }}>
                    {sql.resultSet.columns.map((c) => (
                      <td key={c} className="px-2 py-1 border-b" style={{ borderColor: subtleBorder }}>
                        {String(r[c] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PanelCard>

      <div className="md:col-span-2 xl:col-span-3">
        <ConsolePanel logs={step?.console || []} theme={theme} error={error} runtimeLabel="SQL Engine Log" />
      </div>
    </div>
  );
}
