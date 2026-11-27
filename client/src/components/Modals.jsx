import React, { useState } from 'react';
import { Modal, Tabs, Switch, Slider, Button, Input, message } from 'antd';
import { Copy, Play, History, Bookmark, Keyboard, Share2 } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import {
  updateSettings,
  loadExample,
  setActiveView,
} from '../store/visualizerSlice.js';
import { TECH_MAP } from '../registry/technologies.js';
import { BUTTON_COLOR_PRESETS } from '../themes/themeConfig.js';

export function SettingsModal({ open, onClose, theme }) {
  const dispatch = useDispatch();
  const { settings, executionHistory, savedSnippets } = useSelector((s) => s.visualizer);

  const items = [
    {
      key: 'prefs',
      label: 'Preferences',
      children: (
        <div className="space-y-4 py-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-sm" style={{ color: theme.textPrimary }}>
                Show Memory Hex Addresses
              </div>
              <div className="text-xs" style={{ color: theme.textSecondary }}>
                Display 0x1004 style heap references next to objects and arrays.
              </div>
            </div>
            <Switch
              checked={settings.showHexAddresses}
              onChange={(v) => dispatch(updateSettings({ showHexAddresses: v }))}
            />
          </div>

          <div>
            <div className="font-semibold text-sm mb-2" style={{ color: theme.textPrimary }}>
              Primary Button Accent Color
            </div>
            <div className="flex flex-wrap gap-2">
              {BUTTON_COLOR_PRESETS.map((preset) => {
                const active = (settings.buttonColorPreset || 'tech') === preset.id;
                const dotColor = preset.color || theme.accentStrong;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => dispatch(updateSettings({ buttonColorPreset: preset.id }))}
                    className="px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer flex items-center gap-2 transition-all"
                    style={{
                      backgroundColor: active ? theme.activePanelBg : theme.surfaceSubtle,
                      borderColor: active ? theme.actionBlue : theme.borderColor,
                      color: theme.textPrimary,
                    }}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                      style={{ backgroundColor: dotColor }}
                    />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="font-semibold text-sm mb-1" style={{ color: theme.textPrimary }}>
              Editor Font Size ({settings.editorFontSize}px)
            </div>
            <Slider
              min={11}
              max={18}
              step={0.5}
              value={settings.editorFontSize}
              onChange={(v) => dispatch(updateSettings({ editorFontSize: v }))}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'history',
      label: (
        <span className="flex items-center gap-1.5">
          <History size={13} /> History ({executionHistory.length})
        </span>
      ),
      children: (
        <div className="space-y-2 max-h-[300px] overflow-y-auto">
          {executionHistory.map((h) => (
            <div
              key={h.id}
              className="p-2.5 rounded-lg border flex items-center justify-between gap-2"
              style={{ borderColor: theme.borderColor }}
            >
              <div className="min-w-0">
                <div className="text-xs font-bold truncate" style={{ color: theme.textPrimary }}>
                  {h.title}
                </div>
                <div className="text-[11px]" style={{ color: theme.textSecondary }}>
                  {TECH_MAP[h.techId]?.name} • {h.timestamp}
                </div>
              </div>
              <Button
                size="small"
                icon={<Play size={12} />}
                onClick={() => {
                  dispatch(loadExample({ techId: h.techId, code: h.code }));
                  dispatch(setActiveView('workspace'));
                  onClose();
                }}
              >
                Restore
              </Button>
            </div>
          ))}
        </div>
      ),
    },
    {
      key: 'saved',
      label: (
        <span className="flex items-center gap-1.5">
          <Bookmark size={13} /> Saved ({savedSnippets.length})
        </span>
      ),
      children: (
        <div className="space-y-2 max-h-[300px] overflow-y-auto">
          {savedSnippets.length === 0 ? (
            <div className="text-xs italic py-4 text-center" style={{ color: theme.textSecondary }}>
              No saved snippets yet. Click the bookmark icon in the editor toolbar to save one.
            </div>
          ) : (
            savedSnippets.map((s) => (
              <div
                key={s.id}
                className="p-2.5 rounded-lg border flex items-center justify-between gap-2"
                style={{ borderColor: theme.borderColor }}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate" style={{ color: theme.textPrimary }}>
                    {s.title}
                  </div>
                  <div className="text-[11px]" style={{ color: theme.textSecondary }}>
                    {TECH_MAP[s.techId]?.name} • {s.savedAt}
                  </div>
                </div>
                <Button
                  size="small"
                  onClick={() => {
                    dispatch(loadExample({ techId: s.techId, code: s.code }));
                    onClose();
                  }}
                >
                  Open
                </Button>
              </div>
            ))
          )}
        </div>
      ),
    },
    {
      key: 'shortcuts',
      label: (
        <span className="flex items-center gap-1.5">
          <Keyboard size={13} /> Shortcuts
        </span>
      ),
      children: (
        <div className="space-y-2 text-xs font-mono py-1" style={{ color: theme.textPrimary }}>
          <div className="flex justify-between py-1 border-b" style={{ borderColor: theme.borderColor }}>
            <span>Run &amp; Trace Code</span>
            <kbd className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700">Ctrl / Cmd + Enter</kbd>
          </div>
          <div className="flex justify-between py-1 border-b" style={{ borderColor: theme.borderColor }}>
            <span>Next Execution Step</span>
            <kbd className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700">Right Arrow (→)</kbd>
          </div>
          <div className="flex justify-between py-1 border-b" style={{ borderColor: theme.borderColor }}>
            <span>Previous Execution Step</span>
            <kbd className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700">Left Arrow (←)</kbd>
          </div>
          <div className="flex justify-between py-1">
            <span>Auto Play / Pause</span>
            <kbd className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700">Space</kbd>
          </div>
        </div>
      ),
    },
  ];

  return (
    <Modal title="Workspace Settings & History" open={open} onCancel={onClose} footer={null} width={560}>
      <Tabs items={items} />
    </Modal>
  );
}

export function ShareModal({ open, onClose }) {
  const { techId, code } = useSelector((s) => s.visualizer);
  const [title, setTitle] = useState('');
  const [shareUrl, setShareUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const generateLink = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/snippets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ techId, code, title: title || `${techId} snippet` }),
      });
      if (res.ok) {
        const data = await res.json();
        const url = `${window.location.origin}/?snippet=${data.snippet.id}`;
        setShareUrl(url);
        setLoading(false);
        return;
      }
    } catch {
      // Fallback to portable URL hash if backend isn't running
    }
    const payload = btoa(unescape(encodeURIComponent(JSON.stringify({ techId, code }))));
    setShareUrl(`${window.location.origin}/#share=${payload}`);
    setLoading(false);
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      message.success('Share link copied to clipboard!');
    } catch {
      message.info('Select and copy the URL manually.');
    }
  };

  return (
    <Modal
      title={
        <span className="flex items-center gap-2">
          <Share2 size={16} /> Share Code Snippet
        </span>
      }
      open={open}
      onCancel={() => {
        setShareUrl('');
        onClose();
      }}
      footer={null}
    >
      <div className="space-y-3 py-1">
        <Input
          placeholder="Optional snippet title (e.g., Closure Counter)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <Button type="primary" loading={loading} onClick={generateLink} block>
          Create Shareable Link
        </Button>

        {shareUrl && (
          <div className="flex gap-2 pt-2">
            <Input value={shareUrl} readOnly />
            <Button icon={<Copy size={14} />} onClick={handleCopy}>
              Copy
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}
