import { useState } from 'react';
import { motion } from 'framer-motion';
import { RiPlayCircleLine, RiTimeLine, RiMicLine } from 'react-icons/ri';
import type { Topic } from '../../types';

interface Props {
  topics: Topic[];
  transcript?: any[];
  onSeek?: (time: number) => void;
  currentTime?: number;
}

const TOPIC_COLORS = [
  'border-l-indigo-500 bg-indigo-500/5',
  'border-l-purple-500 bg-purple-500/5',
  'border-l-blue-500 bg-blue-500/5',
  'border-l-teal-500 bg-teal-500/5',
  'border-l-green-500 bg-green-500/5',
];

const ICON_COLORS = ['text-indigo-400', 'text-purple-400', 'text-blue-400', 'text-teal-400', 'text-green-400'];

export default function TimelineReplay({ topics, transcript = [], onSeek, currentTime = 0 }: Props) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const handleClick = (topic: Topic) => {
    setActiveId(topic.id);
    onSeek?.(topic.startTime);
  };

  const totalDuration = topics[topics.length - 1]?.endTime || 1;

  return (
    <div className="space-y-4">
      {/* Visual Timeline Bar */}
      <div className="bg-dark-card border border-dark-border rounded-2xl p-5">
        <h3 className="text-white font-bold mb-4 flex items-center gap-2">
          <RiTimeLine className="text-indigo-400 text-xl" /> Visual Timeline
        </h3>
        <div className="relative h-10 rounded-xl overflow-hidden flex">
          {topics.map((topic, i) => {
            const width = ((topic.endTime - topic.startTime) / totalDuration) * 100;
            const bgColors = [
              'bg-indigo-500', 'bg-purple-500', 'bg-blue-500', 'bg-teal-500', 'bg-green-500',
            ];
            return (
              <button
                key={topic.id}
                onClick={() => handleClick(topic)}
                title={topic.title}
                className={`h-full transition-all hover:brightness-125 hover:z-10 relative ${bgColors[i % bgColors.length]}`}
                style={{ width: `${width}%`, opacity: activeId === topic.id ? 1 : 0.7 }}
              >
                {width > 8 && (
                  <span className="absolute inset-0 flex items-center justify-center text-white text-xs font-semibold px-1 truncate">
                    {topic.title.split(' ')[0]}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {/* Time markers */}
        <div className="flex justify-between mt-2">
          {topics.map((t) => (
            <span key={t.id} className="text-gray-500 text-xs font-mono">{t.timestamp}</span>
          ))}
          <span className="text-gray-500 text-xs font-mono">{topics[topics.length - 1] ? Math.floor(topics[topics.length - 1].endTime / 60) + ':' + String(topics[topics.length - 1].endTime % 60).padStart(2, '0') : ''}</span>
        </div>
      </div>

      {/* Topic List */}
      <div className="bg-dark-card border border-dark-border rounded-2xl p-5">
        <h3 className="text-white font-bold mb-4 flex items-center gap-2">
          <RiPlayCircleLine className="text-purple-400 text-xl" /> Topics — Click to Jump
        </h3>
        <div className="space-y-2">
          {topics.map((topic, i) => {
            const isPlayingThis = currentTime >= topic.startTime && currentTime <= topic.endTime;
            const isActive = activeId === topic.id || isPlayingThis;
            const durationSec = topic.endTime - topic.startTime;
            const durationMin = Math.floor(durationSec / 60);

            const durationSecRem = durationSec % 60;
            return (
              <motion.button
                key={topic.id}
                onClick={() => handleClick(topic)}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
                className={`w-full flex items-center gap-4 p-4 rounded-xl border-l-4 text-left transition-all duration-200 ${
                  isActive
                    ? TOPIC_COLORS[i % TOPIC_COLORS.length] + ' ring-1 ring-indigo-500/30'
                    : 'bg-white/3 border-l-white/10 hover:bg-white/5 hover:border-l-indigo-500/50'
                }`}
              >
                <div className={`flex-shrink-0 ${ICON_COLORS[i % ICON_COLORS.length]}`}>
                  {isActive
                    ? <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 1 }}>
                        <RiPlayCircleLine className="text-2xl" />
                      </motion.div>
                    : <RiPlayCircleLine className="text-2xl" />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`font-semibold text-sm ${isActive ? 'text-white' : 'text-gray-200'}`}>{topic.title}</p>
                  <p className="text-gray-400 text-xs mt-0.5 truncate">{topic.description}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <RiMicLine className="text-gray-500 text-xs" />
                    <span className="text-gray-500 text-xs">{topic.speakers.join(', ')}</span>
                  </div>
                </div>
                <div className="flex-shrink-0 text-right">
                  <p className="text-indigo-400 font-mono font-bold text-sm">{topic.timestamp}</p>
                  <p className="text-gray-500 text-xs mt-0.5">{durationMin}m {durationSecRem}s</p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Transcript Log */}
      {transcript.length > 0 && (
        <div className="bg-dark-card border border-dark-border rounded-2xl p-5">
          <h3 className="text-white font-bold mb-4 flex items-center gap-2">
            <RiMicLine className="text-blue-400 text-xl" /> Transcript Log
          </h3>
          <div className="max-h-96 overflow-y-auto space-y-3 pr-2">
            {transcript.map((line) => {
              const isActive = currentTime >= line.timestamp && currentTime <= (line.timestamp + 5);
              return (
                <div key={line.id} className={`p-3 rounded-xl border transition-all ${isActive ? 'bg-indigo-500/10 border-indigo-500/30' : 'bg-white/5 border-white/5 hover:border-white/10'}`}>
                  <div className="flex justify-between items-center mb-1">
                    <span className={`text-xs font-semibold ${isActive ? 'text-indigo-400' : 'text-gray-400'}`}>{line.speakerName}</span>
                    <span className="text-gray-500 text-[10px] font-mono cursor-pointer hover:text-indigo-400" onClick={() => onSeek?.(line.timestamp)}>
                      {Math.floor(line.timestamp / 60)}:{String(Math.floor(line.timestamp % 60)).padStart(2, '0')}
                    </span>
                  </div>
                  <p className={`text-sm leading-relaxed ${isActive ? 'text-white' : 'text-gray-300'}`}>{line.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
