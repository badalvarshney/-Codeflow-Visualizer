import React from 'react';
import { Server, Variable, Layers, Database, FileText } from 'lucide-react';
import PanelCard from './PanelCard.jsx';
import ConsolePanel from '../ConsolePanel.jsx';

export default function PhpVisualizer({ step, theme, error }) {
  const php = step?.phpData || {
    activeStage: 'HTTP Request',
    stages: ['HTTP Request', 'Zend Engine Parse', 'Opcode Execution', 'Database Query', 'HTTP Response'],
    arraysAndObjects: [],
    databaseInteraction: [],
    responseBody: '',
  };
  const variables = step?.variables || [];
  const cardSurface = theme.isDark ? '#141922' : '#FFFFFF';
  const subtleBorder = theme.isDark ? '#2B3340' : '#E5E7EB';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
      {/* 1. Request Lifecycle */}
      <PanelCard
        title="PHP Request Lifecycle"
        subtitle="PHP-FPM & Zend Engine"
        badge={php.activeStage}
        icon={<Server size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-1.5">
          {php.stages.map((st) => {
            const active = php.activeStage === st;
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

      {/* 2. Variables */}
      <PanelCard
        title="Variables ($scope)"
        subtitle="Request-Isolated Symbol Table"
        badge={variables.length}
        icon={<Variable size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-1.5 max-h-[210px] overflow-y-auto">
          {variables.length === 0 ? (
            <div className="text-xs italic py-6 text-center" style={{ color: theme.textSecondary }}>
              No PHP variables assigned yet
            </div>
          ) : (
            variables.map((v, i) => (
              <div
                key={`${v.name}-${i}`}
                className="px-2.5 py-1.5 rounded-lg border text-xs font-mono flex justify-between gap-2"
                style={{ backgroundColor: cardSurface, borderColor: subtleBorder }}
              >
                <span className="font-bold" style={{ color: theme.textPrimary }}>{v.name}</span>
                <span className="truncate max-w-[60%]" style={{ color: theme.actionBlue }}>{v.value}</span>
              </div>
            ))
          )}
        </div>
      </PanelCard>

      {/* 3. Arrays & Objects */}
      <PanelCard
        title="Arrays & Associative Maps"
        subtitle="Zend HashTable Structures"
        badge={php.arraysAndObjects.length}
        icon={<Layers size={15} />}
        theme={theme}
        tinted
      >
        <div className="space-y-1.5 text-xs font-mono">
          {php.arraysAndObjects.length === 0 ? (
            <div className="italic py-6 text-center" style={{ color: theme.textSecondary }}>
              No arrays allocated yet
            </div>
          ) : (
            php.arraysAndObjects.map((arr, i) => (
              <div key={i} className="p-2 rounded border" style={{ backgroundColor: cardSurface, borderColor: subtleBorder }}>
                <div className="font-bold" style={{ color: theme.activeAccentText }}>{arr.name} ({arr.type})</div>
                <div className="mt-1 break-all" style={{ color: theme.textPrimary }}>{arr.value}</div>
              </div>
            ))
          )}
        </div>
      </PanelCard>

      {/* 4. Database Interaction */}
      <PanelCard
        title="Database Interaction"
        subtitle="PDO / MySQL Queries"
        badge={php.databaseInteraction.length}
        icon={<Database size={15} />}
        theme={theme}
        tinted={false}
      >
        <div className="space-y-1.5 text-xs font-mono">
          {php.databaseInteraction.length === 0 ? (
            <div className="italic py-4 text-center" style={{ color: theme.textSecondary }}>
              No database queries executed yet
            </div>
          ) : (
            php.databaseInteraction.map((q, i) => (
              <div key={i} className="p-2 rounded border" style={{ borderColor: subtleBorder }}>
                <div className="font-bold" style={{ color: theme.actionBlue }}>{q.sql}</div>
                <div className="text-[11px] mt-1" style={{ color: theme.textSecondary }}>
                  Status: {q.status} • {q.rowsReturned} row(s)
                </div>
              </div>
            ))
          )}
        </div>
      </PanelCard>

      {/* 5. Response Generation */}
      <PanelCard
        title="Response Generation"
        subtitle="Output Buffer (HTML/JSON)"
        icon={<FileText size={15} />}
        theme={theme}
        tinted
        className="md:col-span-1 xl:col-span-2"
      >
        <pre
          className="m-0 p-2.5 rounded-lg border font-mono text-xs min-h-[80px] whitespace-pre-wrap"
          style={{ backgroundColor: cardSurface, borderColor: subtleBorder, color: theme.textPrimary }}
        >
          {php.responseBody || '/* Output buffer empty */'}
        </pre>
      </PanelCard>

      <div className="md:col-span-2 xl:col-span-3">
        <ConsolePanel logs={step?.console || []} theme={theme} error={error} runtimeLabel="PHP Output Log" />
      </div>
    </div>
  );
}
