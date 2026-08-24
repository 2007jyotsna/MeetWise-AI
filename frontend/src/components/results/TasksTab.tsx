import { useState } from 'react';
import { motion } from 'framer-motion';
import { RiTaskLine, RiDownloadLine } from 'react-icons/ri';
import type { ActionItem } from '../../types';
import Badge from '../ui/Badge';
import { getInitials, getAvatarColor } from '../../utils/helpers';

interface Props { tasks: ActionItem[] }

const PRIORITY_MAP = {
  high: { variant: 'danger' as const, dot: 'bg-red-400' },
  medium: { variant: 'warning' as const, dot: 'bg-yellow-400' },
  low: { variant: 'success' as const, dot: 'bg-green-400' },
};

const STATUS_MAP = {
  pending: { variant: 'default' as const },
  'in-progress': { variant: 'info' as const },
  completed: { variant: 'success' as const },
};

type FilterType = 'all' | 'pending' | 'in-progress' | 'completed';

export default function TasksTab({ tasks }: Props) {
  const [filter, setFilter] = useState<FilterType>('all');

  const filtered = filter === 'all' ? tasks : tasks.filter(t => t.status === filter);

  const counts = {
    all: tasks.length,
    pending: tasks.filter(t => t.status === 'pending').length,
    'in-progress': tasks.filter(t => t.status === 'in-progress').length,
    completed: tasks.filter(t => t.status === 'completed').length,
  };

  const handleDownload = () => {
    const header = 'Task,Owner,Deadline,Priority,Status\n';
    const rows = tasks.map(t => `"${t.task}",${t.owner},${t.deadline},${t.priority},${t.status}`).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'tasks.csv'; a.click();
  };

  return (
    <div className="space-y-5">
      {/* Filter Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2 bg-dark-card border border-dark-border rounded-xl p-1">
          {(['all', 'pending', 'in-progress', 'completed'] as FilterType[]).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filter === f
                  ? 'bg-indigo-500 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)} ({counts[f]})
            </button>
          ))}
        </div>
        <button onClick={handleDownload} className="flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 text-xs font-medium border border-indigo-500/30 rounded-lg px-3 py-1.5 hover:bg-indigo-500/10 transition-all">
          <RiDownloadLine /> Export
        </button>
      </div>

      {/* Task List */}
      <div className="bg-dark-card border border-dark-border rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-dark-border flex items-center gap-2">
          <RiTaskLine className="text-purple-400 text-xl" />
          <h3 className="text-white font-bold">Action Items</h3>
          <Badge variant="purple">{filtered.length}</Badge>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">No tasks in this category</div>
        ) : (
          <div className="divide-y divide-dark-border/50">
            {filtered.map((task, i) => {
              const priorityKey = (task.priority?.toLowerCase() || 'medium') as keyof typeof PRIORITY_MAP;
              const p = PRIORITY_MAP[priorityKey] || PRIORITY_MAP.medium;
              const statusKey = (task.status?.toLowerCase() || 'pending') as keyof typeof STATUS_MAP;
              const s = STATUS_MAP[statusKey] || STATUS_MAP.pending;
              return (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-start gap-4 p-4 hover:bg-white/2 transition-colors"
                >
                  <div className={`w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0 ${p.dot}`} />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${task.status === 'completed' ? 'line-through text-gray-500' : 'text-white'}`}>
                      {task.task}
                    </p>
                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-bold ${getAvatarColor(task.owner)}`}>
                          {getInitials(task.owner)}
                        </div>
                        <span className="text-gray-400 text-xs">{task.owner}</span>
                      </div>
                      <span className="text-gray-500 text-xs">Due {task.deadline}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge variant={p.variant}>{task.priority}</Badge>
                    <Badge variant={s.variant}>{task.status}</Badge>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
