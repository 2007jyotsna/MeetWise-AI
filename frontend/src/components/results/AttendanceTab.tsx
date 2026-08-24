import { motion } from 'framer-motion';
import { RiUserFollowLine, RiDownloadLine } from 'react-icons/ri';
import type { AttendanceRecord } from '../../types';
import Badge from '../ui/Badge';
import ProgressBar from '../ui/ProgressBar';
import { getInitials, getAvatarColor, formatSpeakingTime } from '../../utils/helpers';

interface Props { records: AttendanceRecord[] }

export default function AttendanceTab({ records }: Props) {
  const present = records.filter(r => r.status === 'present').length;
  const late = records.filter(r => r.status === 'late').length;
  const absent = records.filter(r => r.status === 'absent').length;

  const handleDownload = () => {
    const header = 'Name,Status,Join Time,Leave Time,Speaking Time,Participation %\n';
    const rows = records.map(r =>
      `${r.participantName},${r.status},${r.joinTime},${r.leaveTime},${formatSpeakingTime(r.speakingTime)},${r.participationPercent}%`
    ).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'attendance.csv'; a.click();
  };

  return (
    <div className="space-y-5">
      {/* Summary Row */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Present', value: present, color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/20' },
          { label: 'Late', value: late, color: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/20' },
          { label: 'Absent', value: absent, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
        ].map(s => (
          <div key={s.label} className={`${s.bg} border rounded-2xl p-4 text-center`}>
            <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-gray-400 text-xs mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-dark-card border border-dark-border rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-dark-border">
          <h3 className="text-white font-bold flex items-center gap-2">
            <RiUserFollowLine className="text-indigo-400 text-xl" /> Attendance Report
          </h3>
          <button onClick={handleDownload} className="flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 text-xs font-medium border border-indigo-500/30 rounded-lg px-3 py-1.5 hover:bg-indigo-500/10 transition-all">
            <RiDownloadLine /> Export CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-dark-border">
                {['Participant', 'Status', 'Join Time', 'Leave Time', 'Speaking Time', 'Participation'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-gray-400 text-xs font-semibold uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {records.map((r, i) => (
                <motion.tr
                  key={r.participantId}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className="border-b border-dark-border/50 hover:bg-white/2 transition-colors"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 ${getAvatarColor(r.participantName)}`}>
                        {getInitials(r.participantName)}
                      </div>
                      <span className="text-white text-sm font-medium">{r.participantName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={r.status === 'present' ? 'success' : r.status === 'late' ? 'warning' : 'danger'}>
                      {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-gray-300 text-sm font-mono">{r.joinTime}</td>
                  <td className="px-4 py-3 text-gray-300 text-sm font-mono">{r.leaveTime}</td>
                  <td className="px-4 py-3 text-gray-300 text-sm">{formatSpeakingTime(r.speakingTime)}</td>
                  <td className="px-4 py-3 min-w-[140px]">
                    <div className="flex items-center gap-2">
                      <ProgressBar
                        value={r.participationPercent}
                        size="sm"
                        color={r.participationPercent > 30 ? 'indigo' : r.participationPercent > 10 ? 'purple' : 'red'}
                        animated={false}
                        className="flex-1"
                      />
                      <span className="text-white text-xs font-bold w-8 text-right">{r.participationPercent}%</span>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
