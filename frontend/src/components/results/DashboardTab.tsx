import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, AreaChart, Area,
} from 'recharts';
import { RiTimeLine, RiGroupLine, RiBarChartLine, RiCheckboxCircleLine } from 'react-icons/ri';
import type { Meeting } from '../../types';
import type { CompletedSessionData } from '../../store/meetingStore';
import { formatMinutes } from '../../utils/helpers';

interface Props {
  meeting: Meeting;
  session: CompletedSessionData | null;
}

const COLORS = ['#6366f1', '#8b5cf6', '#a78bfa', '#c4b5fd', '#4f46e5', '#7c3aed'];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass rounded-xl p-3 border border-white/10 text-xs shadow-xl">
      <p className="text-white font-semibold mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color || p.fill }}>
          {p.name}: {p.value}{['participation', 'speaking'].includes(p.name) ? '%' : ''}
        </p>
      ))}
    </div>
  );
};

export default function DashboardTab({ meeting, session }: Props) {

  // ── Derive stats from real session if available ────────────────────────────
  const stats = useMemo(() => {
    const participants = session?.liveParticipants || [];
    const totalSpeaking = participants.reduce((s, p) => s + p.speakingSeconds, 0);

    const speakingDistribution = participants.length > 0
      ? participants.map((p, i) => ({
          name: p.name,
          value: totalSpeaking > 0 ? Math.round((p.speakingSeconds / totalSpeaking) * 100) : 0,
          color: COLORS[i % COLORS.length],
        })).filter(p => p.value > 0)
      : [
          { name: 'Alice Johnson', value: 38, color: '#6366f1' },
          { name: 'Bob Smith', value: 21, color: '#8b5cf6' },
          { name: 'Carol White', value: 18, color: '#a78bfa' },
          { name: 'David Lee', value: 13, color: '#c4b5fd' },
          { name: 'Others', value: 10, color: '#4f46e5' },
        ];

    const participationData = participants.length > 0
      ? participants.map(p => ({
          name: p.name.split(' ')[0],
          participation: totalSpeaking > 0 ? Math.round((p.speakingSeconds / totalSpeaking) * 100) : 0,
          speaking: Math.round(p.speakingSeconds / 60 * 10) / 10,
        }))
      : [
          { name: 'Alice', participation: 38, speaking: 27 },
          { name: 'Bob', participation: 21, speaking: 15 },
          { name: 'Carol', participation: 18, speaking: 13 },
          { name: 'David', participation: 13, speaking: 9 },
        ];

    // Build activity timeline from session duration
    const durSec = session?.durationSeconds || meeting.duration * 60;
    const segments = Math.min(13, Math.max(5, Math.floor(durSec / 60)));
    const activityData = Array.from({ length: segments }, (_, i) => {
      const timeSec = Math.floor((i / (segments - 1)) * durSec);
      const m = Math.floor(timeSec / 60), s = timeSec % 60;
      // Simulate natural activity curve: rises, peaks in middle, tapers
      const norm = i / (segments - 1);
      const base = 30 + Math.sin(norm * Math.PI) * 55 + (Math.random() * 15 - 7);
      return { time: `${m}:${String(s).padStart(2, '0')}`, activity: Math.max(10, Math.round(base)) };
    });

    return {
      duration: formatMinutes(Math.round(durSec / 60)),
      participants: session ? session.liveParticipants.length : meeting.participants.length,
      productivityScore: meeting.summary?.productivityScore ?? 80,
      tasksCreated: meeting.summary?.actionItems.length ?? 0,
      speakingDistribution,
      participationData,
      activityData,
    };
  }, [meeting, session]);

  const statCards = [
    { label: 'Duration', value: stats.duration, icon: RiTimeLine, color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
    { label: 'Participants', value: stats.participants, icon: RiGroupLine, color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/20' },
    { label: 'Productivity', value: `${stats.productivityScore}%`, icon: RiBarChartLine, color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/20' },
    { label: 'Tasks Created', value: stats.tasksCreated, icon: RiCheckboxCircleLine, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
  ];

  return (
    <div className="space-y-6">

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div key={s.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              className={`${s.bg} border ${s.border} rounded-2xl p-5`}>
              <Icon className={`${s.color} text-2xl mb-2`} />
              <p className="text-2xl font-bold text-white">{s.value}</p>
              <p className="text-gray-400 text-xs mt-0.5">{s.label}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Pie: Speaking Distribution */}
        <motion.div initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}
          className="bg-dark-card border border-dark-border rounded-2xl p-6">
          <h3 className="text-white font-bold mb-4">Speaking Distribution</h3>
          {stats.speakingDistribution.length > 0 ? (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="50%" height={180}>
                <PieChart>
                  <Pie data={stats.speakingDistribution} dataKey="value" innerRadius={50} outerRadius={80} paddingAngle={3}>
                    {stats.speakingDistribution.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-2">
                {stats.speakingDistribution.map(item => (
                  <div key={item.name} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: item.color }} />
                      <span className="text-gray-300 text-xs truncate">{item.name.split(' ')[0]}</span>
                    </div>
                    <span className="text-white text-xs font-semibold flex-shrink-0">{item.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-gray-500 text-sm text-center py-8">No speaking data recorded</p>
          )}
        </motion.div>

        {/* Bar: Participation */}
        <motion.div initial={{ opacity: 0, x: 15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 }}
          className="bg-dark-card border border-dark-border rounded-2xl p-6">
          <h3 className="text-white font-bold mb-4">Participation by Member</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={stats.participationData} barSize={14} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(99,102,241,0.08)' }} />
              <Bar dataKey="participation" name="participation" fill="#6366f1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="speaking" name="speaking" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Area: Meeting Activity */}
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
        className="bg-dark-card border border-dark-border rounded-2xl p-6">
        <h3 className="text-white font-bold mb-4">Meeting Activity Over Time</h3>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={stats.activityData}>
            <defs>
              <linearGradient id="actGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
            <XAxis dataKey="time" tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(99,102,241,0.3)', strokeWidth: 1 }} />
            <Area type="monotone" dataKey="activity" name="activity" stroke="#6366f1" strokeWidth={2.5} fill="url(#actGrad)" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </motion.div>
    </div>
  );
}
