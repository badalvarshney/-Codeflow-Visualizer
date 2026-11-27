import React, { useState } from 'react';
import { Button, Tag } from 'antd';
import { Play, BookOpen, ArrowLeft } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { loadExample, setActiveView } from '../store/visualizerSlice.js';
import { LEARNING_CONCEPTS } from '../data/learningConcepts.js';
import { CODE_EXAMPLES } from '../data/examples.js';
import { TECH_MAP } from '../registry/technologies.js';
import TechIcon from './TechIcon.jsx';

export default function LearningModeView({ theme }) {
  const dispatch = useDispatch();
  const [selectedId, setSelectedId] = useState(LEARNING_CONCEPTS[0].id);

  const concept = LEARNING_CONCEPTS.find((c) => c.id === selectedId) || LEARNING_CONCEPTS[0];
  const tech = TECH_MAP[concept.techId];
  const example = CODE_EXAMPLES.find((e) => e.id === concept.exampleId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Sidebar: Concept List */}
      <div
        className="lg:col-span-4 rounded-xl border p-3 space-y-2 h-fit"
        style={{ backgroundColor: theme.surfaceBg, borderColor: theme.borderColor }}
      >
        <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: theme.borderColor }}>
          <div className="flex items-center gap-2">
            <BookOpen size={16} style={{ color: theme.actionBlue }} />
            <h2 className="m-0 text-sm font-bold" style={{ color: theme.textPrimary }}>
              Learning Mode Curriculum
            </h2>
          </div>
          <Button size="small" icon={<ArrowLeft size={12} />} onClick={() => dispatch(setActiveView('workspace'))}>
            Workspace
          </Button>
        </div>

        <div className="space-y-1.5">
          {LEARNING_CONCEPTS.map((c) => {
            const active = c.id === concept.id;
            const cTech = TECH_MAP[c.techId];
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className="w-full text-left p-2.5 rounded-lg border cursor-pointer flex items-center justify-between gap-2 transition-colors"
                style={{
                  backgroundColor: active ? theme.activePanelBg : theme.surfaceSubtle,
                  borderColor: active ? theme.actionBlue : theme.borderColor,
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <TechIcon tech={cTech} size={24} />
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate" style={{ color: theme.textPrimary }}>
                      {c.title}
                    </div>
                    <div className="text-[11px]" style={{ color: theme.textSecondary }}>
                      {cTech?.name} • {c.level}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Content: Deep Explanation */}
      <div
        className="lg:col-span-8 rounded-xl border p-4 sm:p-6 space-y-4"
        style={{ backgroundColor: theme.surfaceBg, borderColor: theme.borderColor }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: theme.borderColor }}>
          <div className="flex items-center gap-3">
            <TechIcon tech={tech} size={38} />
            <div>
              <h1 className="m-0 text-lg sm:text-xl font-extrabold" style={{ color: theme.textPrimary }}>
                {concept.title}
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <Tag color="blue" className="m-0">{tech?.name}</Tag>
                <Tag color="green" className="m-0">{concept.level}</Tag>
              </div>
            </div>
          </div>

          {example && (
            <Button
              type="primary"
              size="middle"
              icon={<Play size={14} />}
              onClick={() => dispatch(loadExample(example))}
            >
              Load &amp; Visualize Example
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl border" style={{ backgroundColor: theme.activePanelBg, borderColor: theme.activePanelBorder }}>
            <h3 className="m-0 mb-1.5 text-xs font-bold uppercase tracking-wide" style={{ color: theme.activeAccentText }}>
              1. What is it?
            </h3>
            <p className="m-0 text-xs sm:text-sm leading-relaxed" style={{ color: theme.textPrimary }}>
              {concept.what}
            </p>
          </div>

          <div className="p-3.5 rounded-xl border" style={{ backgroundColor: theme.surfaceSubtle, borderColor: theme.borderColor }}>
            <h3 className="m-0 mb-1.5 text-xs font-bold uppercase tracking-wide" style={{ color: theme.actionBlue }}>
              2. Why is it used?
            </h3>
            <p className="m-0 text-xs sm:text-sm leading-relaxed" style={{ color: theme.textPrimary }}>
              {concept.why}
            </p>
          </div>

          <div className="p-3.5 rounded-xl border md:col-span-2" style={{ backgroundColor: theme.surfaceSubtle, borderColor: theme.borderColor }}>
            <h3 className="m-0 mb-1.5 text-xs font-bold uppercase tracking-wide" style={{ color: theme.actionBlue }}>
              3. How does it work internally?
            </h3>
            <p className="m-0 text-xs sm:text-sm leading-relaxed" style={{ color: theme.textPrimary }}>
              {concept.howInternally}
            </p>
          </div>

          <div className="p-3.5 rounded-xl border md:col-span-2" style={{ backgroundColor: theme.surfaceSubtle, borderColor: theme.borderColor }}>
            <h3 className="m-0 mb-1.5 text-xs font-bold uppercase tracking-wide" style={{ color: theme.actionBlue }}>
              4. Where is it used in real projects?
            </h3>
            <p className="m-0 text-xs sm:text-sm leading-relaxed" style={{ color: theme.textPrimary }}>
              {concept.realWorld}
            </p>
          </div>
        </div>

        {example && (
          <div className="rounded-xl border overflow-hidden" style={{ borderColor: theme.borderColor }}>
            <div className="px-3.5 py-2 flex items-center justify-between border-b" style={{ backgroundColor: theme.surfaceSubtle, borderColor: theme.borderColor }}>
              <span className="text-xs font-bold" style={{ color: theme.textPrimary }}>
                Practical Example: {example.title}
              </span>
              <Button size="small" type="primary" onClick={() => dispatch(loadExample(example))}>
                Step Through Code
              </Button>
            </div>
            <pre
              className="m-0 p-3.5 text-xs font-mono overflow-x-auto"
              style={{
                backgroundColor: theme.isDark ? '#0B0F15' : '#1E2430',
                color: '#E5E7EB',
              }}
            >
              {example.code}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
