import { motion } from 'framer-motion';
import {
  RiFileTextLine, RiCheckboxCircleLine, RiTaskLine, RiDownloadLine,
} from 'react-icons/ri';
import type { MeetingSummary } from '../../types';
import Badge from '../ui/Badge';


interface Props {
  summary: MeetingSummary;
}

export default function SummaryTab({ summary }: Props) {
  const handleDownload = () => {
    const content = `MEETING SUMMARY\n\n${summary.executiveSummary}\n\nKEY DECISIONS:\n${summary.keyDecisions.map((d, i) => `${i + 1}. ${d}`).join('\n')}\n\nACTION ITEMS:\n${summary.actionItems.map(a => `• ${a.task} (${a.owner}) - ${a.deadline}`).join('\n')}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'meeting-summary.txt'; a.click();
  };

  return (
    <div className="space-y-6">
      {/* Executive Summary */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-dark-card border border-dark-border rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-bold flex items-center gap-2">
            <RiFileTextLine className="text-indigo-400 text-xl" /> Executive Summary
          </h3>
          <button onClick={handleDownload} className="flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 text-xs font-medium border border-indigo-500/30 rounded-lg px-3 py-1.5 hover:bg-indigo-500/10 transition-all">
            <RiDownloadLine /> Download PDF
          </button>
        </div>
        <p className="text-gray-300 text-sm leading-relaxed">{summary.executiveSummary}</p>

        {/* Sentiment & Score */}
        <div className="flex items-center gap-3 mt-4 pt-4 border-t border-dark-border">
          <Badge variant={summary.sentiment === 'positive' ? 'success' : summary.sentiment === 'negative' ? 'danger' : 'default'} size="md">
            {summary.sentiment === 'positive' ? '😊' : summary.sentiment === 'negative' ? '😟' : '😐'} {summary.sentiment.charAt(0).toUpperCase() + summary.sentiment.slice(1)} Sentiment
          </Badge>
          <Badge variant="purple" size="md">⚡ {summary.productivityScore}% Productivity</Badge>
        </div>
      </motion.div>

      {/* Key Decisions */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-dark-card border border-dark-border rounded-2xl p-6">
        <h3 className="text-white font-bold flex items-center gap-2 mb-4">
          <RiCheckboxCircleLine className="text-green-400 text-xl" /> Key Decisions
          <Badge variant="success">{summary.keyDecisions.length}</Badge>
        </h3>
        <div className="space-y-2.5">
          {summary.keyDecisions.map((decision, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.05 * i }}
              className="flex items-start gap-3 p-3 bg-green-500/5 border border-green-500/10 rounded-xl"
            >
              <div className="w-6 h-6 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-green-400 text-xs font-bold">{i + 1}</span>
              </div>
              <p className="text-gray-300 text-sm leading-relaxed">{decision}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Action Items */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-dark-card border border-dark-border rounded-2xl p-6">
        <h3 className="text-white font-bold flex items-center gap-2 mb-4">
          <RiTaskLine className="text-purple-400 text-xl" /> Action Items
          <Badge variant="purple">{summary.actionItems.length}</Badge>
        </h3>
        <div className="space-y-2.5">
          {summary.actionItems.map((item, i) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.05 * i }}
              className="flex items-start gap-3 p-3 bg-white/3 border border-white/5 rounded-xl hover:bg-white/5 transition-colors"
            >
              <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                item.priority === 'high' ? 'bg-red-400' : item.priority === 'medium' ? 'bg-yellow-400' : 'bg-green-400'
              }`} />
              <div className="flex-1 min-w-0">
                <p className="text-gray-200 text-sm font-medium">{item.task}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="text-indigo-400 text-xs">{item.owner}</span>
                  <span className="text-gray-500 text-xs">·</span>
                  <span className="text-gray-400 text-xs">Due {item.deadline}</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <Badge variant={item.priority === 'high' ? 'danger' : item.priority === 'medium' ? 'warning' : 'success'}>
                  {item.priority}
                </Badge>
                <Badge variant={item.status === 'completed' ? 'success' : item.status === 'in-progress' ? 'info' : 'default'}>
                  {item.status}
                </Badge>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
