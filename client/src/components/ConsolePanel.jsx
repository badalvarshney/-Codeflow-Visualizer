import React from 'react';
import { Button, message } from 'antd';
import { Terminal, Trash2, Copy, AlertTriangle, XCircle, Info } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { clearConsole } from '../store/visualizerSlice.js';
import PanelCard from './visualizers/PanelCard.jsx';

export default function ConsolePanel({ logs = [], theme, runtimeLabel = 'Runtime Console', error = null }) {
  const dispatch = useDispatch();
  const clearedAtStep = useSelector((s) => s.visualizer.consoleClearedAtStep);

  const visibleLogs = logs.filter((entry) => (entry.step ?? 0) > clearedAtStep);

  const handleCopy = async () => {
    const text = visibleLogs.map((l) => `[${l.level}] ${l.text}`).join('\n');
    try {
      await navigator.clipboard.writeText(text || '');
      message.success('Console output copied');
    } catch {
      message.info('Nothing to copy');
    }
  };

  return (
    <PanelCard
      title="Console Output"
      subtitle={runtimeLabel}
      badge={visibleLogs.length}
      icon={<Terminal size={15} />}
      theme={theme}
      tinted={false}
      headerRight={
        <div className="flex items-center gap-1">
          <Button size="small" type="text" icon={<Copy size={13} />} onClick={handleCopy} title="Copy console output" />
          <Button
            size="small"
            type="text"
            icon={<Trash2 size={13} />}
            onClick={() => dispatch(clearConsole())}
            title="Clear console"
          />
        </div>
      }
    >
      <div
        className="rounded-lg p-2.5 font-mono text-xs min-h-[110px] max-h-[190px] overflow-y-auto space-y-1.5"
        style={{
          backgroundColor: theme.isDark ? '#0B0F15' : '#1E2430',
          color: '#E5E7EB',
        }}
      >
        {error && (
          <div className="flex items-start gap-2 text-red-400 bg-red-950/50 border border-red-800/50 rounded px-2 py-1.5">
            <XCircle size={14} className="shrink-0 mt-0.5" />
            <span>
              <strong>{error.name}:</strong> {error.message}
              {error.line ? ` (line ${error.line})` : ''}
            </span>
          </div>
        )}

        {visibleLogs.length === 0 && !error ? (
          <div className="text-slate-400 italic py-2">
            No console output yet at this execution step.
          </div>
        ) : (
          visibleLogs.map((item, idx) => {
            const isWarn = item.level === 'warn';
            const isErr = item.level === 'error';
            const isInfo = item.level === 'info';
            return (
              <div
                key={`${item.step}-${idx}`}
                className={`flex items-start gap-2 px-2 py-1 rounded ${
                  isErr
                    ? 'bg-red-950/40 text-red-300'
                    : isWarn
                    ? 'bg-amber-950/40 text-amber-300'
                    : isInfo
                    ? 'text-sky-300'
                    : 'text-emerald-300'
                }`}
              >
                <span className="text-slate-500 select-none shrink-0">&gt;</span>
                {isWarn && <AlertTriangle size={13} className="shrink-0 mt-0.5" />}
                {isErr && <XCircle size={13} className="shrink-0 mt-0.5" />}
                {isInfo && <Info size={13} className="shrink-0 mt-0.5" />}
                <span className="whitespace-pre-wrap break-all">{item.text}</span>
              </div>
            );
          })
        )}
      </div>
    </PanelCard>
  );
}
