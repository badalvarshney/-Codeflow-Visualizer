import React, { useMemo, useState } from 'react';
import { Drawer, Input, Select, Tag, Button } from 'antd';
import { Play, Search } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { loadExample } from '../store/visualizerSlice.js';
import { CODE_EXAMPLES } from '../data/examples.js';
import { TECH_MAP } from '../registry/technologies.js';
import TechIcon from './TechIcon.jsx';

export default function ExamplesDrawer({ open, onClose, theme }) {
  const dispatch = useDispatch();
  const currentTechId = useSelector((s) => s.visualizer.techId);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('All');
  const [techFilter, setTechFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CODE_EXAMPLES.filter((ex) => {
      const diffOk = difficulty === 'All' || ex.difficulty === difficulty;
      const techOk =
        techFilter === 'all' ||
        (techFilter === 'current' ? ex.techId === currentTechId : ex.techId === techFilter);
      const qOk =
        !q ||
        ex.title.toLowerCase().includes(q) ||
        ex.description.toLowerCase().includes(q) ||
        ex.category.toLowerCase().includes(q);
      return diffOk && techOk && qOk;
    });
  }, [search, difficulty, techFilter, currentTechId]);

  const diffColor = {
    Beginner: 'green',
    Intermediate: 'blue',
    Advanced: 'orange',
  };

  return (
    <Drawer
      title="Interactive Code Examples Library"
      placement="right"
      width={500}
      open={open}
      onClose={onClose}
    >
      <div className="space-y-3">
        <Input
          allowClear
          prefix={<Search size={14} />}
          placeholder="Search closures, event loop, useState, joins..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="flex flex-wrap gap-2">
          <Select
            value={techFilter}
            onChange={setTechFilter}
            className="w-[170px]"
            options={[
              { value: 'all', label: 'All Technologies' },
              { value: 'current', label: `Current (${TECH_MAP[currentTechId]?.name || currentTechId})` },
              { value: 'javascript', label: 'JavaScript' },
              { value: 'react', label: 'React.js' },
              { value: 'python', label: 'Python' },
              { value: 'nodejs', label: 'Node.js' },
              { value: 'php', label: 'PHP' },
              { value: 'sql', label: 'SQL' },
              { value: 'html5', label: 'HTML5' },
              { value: 'css3', label: 'CSS3' },
              { value: 'java', label: 'Java' },
              { value: 'cpp', label: 'C++' },
              { value: 'c', label: 'C' },
            ]}
          />
          <Select
            value={difficulty}
            onChange={setDifficulty}
            className="w-[150px]"
            options={[
              { value: 'All', label: 'All Levels' },
              { value: 'Beginner', label: 'Beginner' },
              { value: 'Intermediate', label: 'Intermediate' },
              { value: 'Advanced', label: 'Advanced' },
            ]}
          />
        </div>

        <div className="space-y-2.5 pt-1">
          {filtered.map((ex) => {
            const t = TECH_MAP[ex.techId];
            return (
              <div
                key={ex.id}
                className="rounded-xl border p-3 space-y-2"
                style={{
                  backgroundColor: theme.surfaceBg,
                  borderColor: theme.borderColor,
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <TechIcon tech={t} size={24} />
                    <div className="min-w-0">
                      <div className="font-bold text-sm truncate" style={{ color: theme.textPrimary }}>
                        {ex.title}
                      </div>
                      <div className="text-[11px]" style={{ color: theme.textSecondary }}>
                        {t?.name} • {ex.category}
                      </div>
                    </div>
                  </div>
                  <Tag color={diffColor[ex.difficulty] || 'default'} className="m-0 text-[10px]">
                    {ex.difficulty}
                  </Tag>
                </div>

                <p className="m-0 text-xs" style={{ color: theme.textSecondary }}>
                  {ex.description}
                </p>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] italic truncate max-w-[68%]" style={{ color: theme.textSecondary }}>
                    {ex.explanation}
                  </span>
                  <Button
                    type="primary"
                    size="small"
                    icon={<Play size={12} />}
                    onClick={() => {
                      dispatch(loadExample(ex));
                      onClose();
                    }}
                  >
                    Run &amp; Visualize
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Drawer>
  );
}
