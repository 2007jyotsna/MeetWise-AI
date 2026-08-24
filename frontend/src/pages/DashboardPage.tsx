import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RiVideoAddLine, RiUploadCloud2Line, RiCalendarLine, RiTimeLine,
  RiUserLine, RiBrainLine, RiArrowRightLine, RiPlayCircleLine,
  RiDownloadLine, RiDeleteBinLine, RiCloseLine, RiUserAddLine, RiTeamLine,
  RiRefreshLine,
} from 'react-icons/ri';
import { useAuthStore } from '../store/authStore';
import { useMeetingStore, saveUserMeetings, loadUserMeetings } from '../store/meetingStore';
import { formatDate, formatMinutes, getRelativeTime, getInitials, getAvatarColor } from '../utils/helpers';
import Badge from '../components/ui/Badge';

interface DynamicMember {
  name: string;
  email: string;
  role: string;
  meetingCount: number;
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { meetings, loadMeetings, isLoading, clearAllMeetings } = useMeetingStore();
  const navigate = useNavigate();
  const [showTeamModal, setShowTeamModal] = useState(false);

  // Real backend stats
  const [backendMeetings, setBackendMeetings] = useState<any[]>([]);
  const [backendLoading, setBackendLoading]   = useState(false);

  const [customMembers, setCustomMembers] = useState<DynamicMember[]>(() => {
    try {
      const key = user?.id ? `meetwise_team_${user.id}` : 'meetwise_custom_team_members';
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('Team Member');

  // Fetch real meetings from backend + sync to local store
  const fetchBackendMeetings = useCallback(async () => {
    setBackendLoading(true);
    try {
      const res  = await fetch('http://localhost:8000/api/meetings');
      const data = await res.json();
      setBackendMeetings(Array.isArray(data) ? data : []);
    } catch {
      setBackendMeetings([]);
    } finally {
      setBackendLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMeetings();
    fetchBackendMeetings();
  }, []);

  // Keep per-user storage in sync whenever meetings list changes
  useEffect(() => {
    if (user?.id) saveUserMeetings(user.id);
  }, [meetings, user?.id]);

  const handleClearMeetings = () => {
    clearAllMeetings();
    if (user?.id) saveUserMeetings(user.id);
  };

  const handleRefresh = () => {
    if (user?.id) loadUserMeetings(user.id);
    fetchBackendMeetings();
  };

  // Combine local + backend meetings (deduplicated by id)
  const allMeetingsMap = new Map<string, any>();
  meetings.forEach(m => allMeetingsMap.set(m.id, m));
  backendMeetings.forEach(m => {
    if (!allMeetingsMap.has(m.id)) {
      // Add backend-only meeting to local store silently
      allMeetingsMap.set(m.id, {
        id:          m.id,
        title:       m.title,
        description: m.description || '',
        date:        m.date,
        time:        m.time || '00:00',
        duration:    m.duration || 0,
        hostId:      'user-1',
        hostName:    m.host_name || user?.name || 'You',
        participants: [],
        status:      m.status || 'completed',
        createdAt:   m.created_at ? new Date(parseFloat(m.created_at) * 1000).toISOString()
                                  : new Date().toISOString(),
      });
    }
  });
  const combinedMeetings = Array.from(allMeetingsMap.values())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const recentMeetings = combinedMeetings.slice(0, 5);

  // Real stats from combined data
  const totalMeetings = combinedMeetings.length;
  // Duration stored in seconds for live meetings, minutes for uploaded — normalise to hours
  const totalHours = combinedMeetings.reduce((sum, m) => {
    const dur = m.duration || 0;
    // If duration > 300 it's likely in seconds (live meeting), else minutes
    return sum + (dur > 300 ? dur / 3600 : dur / 60);
  }, 0);
  // Count backend meetings with a completed analysis as AI summaries
  const aiSummaries = backendMeetings.length; // every backend meeting has been analyzed

  // ── Dynamic Team Members from real meetings ──────────────────────────────
  const memberMap = new Map<string, DynamicMember>();

  // Logged-in user always first
  if (user?.name) {
    memberMap.set(user.name, {
      name: user.name,
      email: user.email,
      role: user.role === 'host' ? 'Host / Workspace Owner' : user.role || 'Member',
      meetingCount: totalMeetings,
    });
  }

  // Extract from combined meetings (backend + local)
  combinedMeetings.forEach(m => {
    const hostName = m.hostName || m.host_name;
    if (hostName && hostName !== user?.name && !memberMap.has(hostName)) {
      memberMap.set(hostName, {
        name: hostName,
        email: `${hostName.toLowerCase().replace(/\s+/g, '.')}@team.com`,
        role: 'Host',
        meetingCount: 1,
      });
    } else if (hostName && memberMap.has(hostName) && hostName !== user?.name) {
      memberMap.get(hostName)!.meetingCount += 1;
    }
    (m.participants || []).forEach((p: any) => {
      if (p?.name && !memberMap.has(p.name)) {
        memberMap.set(p.name, {
          name: p.name,
          email: p.email || `${p.name.toLowerCase().replace(/\s+/g, '.')}@team.com`,
          role: p.role || 'Participant',
          meetingCount: 1,
        });
      } else if (p?.name && memberMap.has(p.name)) {
        memberMap.get(p.name)!.meetingCount += 1;
      }
    });
  });

  // Custom manually-added members
  customMembers.forEach(cm => {
    if (!memberMap.has(cm.name)) memberMap.set(cm.name, cm);
  });

  const dynamicTeamMembers = Array.from(memberMap.values());
  const teamMembersCount = dynamicTeamMembers.length;

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    const added: DynamicMember = {
      name: newMemberName.trim(),
      email: `${newMemberName.trim().toLowerCase().replace(/\s+/g, '.')}@team.com`,
      role: newMemberRole.trim() || 'Team Member',
      meetingCount: 0,
    };
    const updated = [...customMembers, added];
    setCustomMembers(updated);
    const key = user?.id ? `meetwise_team_${user.id}` : 'meetwise_custom_team_members';
    localStorage.setItem(key, JSON.stringify(updated));
    setNewMemberName('');
  };

  const stats = [
    {
      label: 'Total Meetings',
      value: totalMeetings,
      icon: RiCalendarLine,
      badgeBg: 'bg-indigo-500/20 border-indigo-500/40 text-indigo-400',
      shadow: 'shadow-indigo-500/10',
    },
    {
      label: 'Hours Recorded',
      value: `${totalHours.toFixed(1)}h`,
      icon: RiTimeLine,
      badgeBg: 'bg-purple-500/20 border-purple-500/40 text-purple-400',
      shadow: 'shadow-purple-500/10',
    },
    {
      label: 'AI Summaries',
      value: aiSummaries,
      icon: RiBrainLine,
      badgeBg: 'bg-blue-500/20 border-blue-500/40 text-blue-400',
      shadow: 'shadow-blue-500/10',
    },
    {
      label: 'Team Members',
      value: teamMembersCount,
      icon: RiUserLine,
      badgeBg: 'bg-teal-500/20 border-teal-500/40 text-teal-400',
      shadow: 'shadow-teal-500/10',
      isInteractive: true,
    },
  ];

  const statusBadge = (status: string) => {
    const map: Record<string, { variant: 'success' | 'info' | 'warning' | 'default'; label: string }> = {
      completed: { variant: 'success', label: 'Completed' },
      processing: { variant: 'info', label: 'Processing' },
      live: { variant: 'warning', label: 'Live' },
      scheduled: { variant: 'default', label: 'Scheduled' },
    };
    const b = map[status] || map.scheduled;
    return <Badge variant={b.variant}>{b.label}</Badge>;
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-3xl font-bold text-white">
          Welcome back, <span className="gradient-text">{user?.name.split(' ')[0] || 'User'}</span> 👋
        </h1>
        <p className="text-gray-400 mt-1">Here's what's happening with your meetings today.</p>
      </motion.div>

      {/* Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          onClick={() => navigate('/create-meeting')}
          className="group relative bg-gradient-to-br from-indigo-500/20 to-indigo-600/10 border border-indigo-500/30 rounded-2xl p-6 cursor-pointer hover:border-indigo-500/60 hover:shadow-lg hover:shadow-indigo-500/10 transition-all duration-300 overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center mb-4">
              <RiVideoAddLine className="text-indigo-400 text-2xl" />
            </div>
            <h2 className="text-white font-bold text-xl mb-1">Start New Meeting</h2>
            <p className="text-gray-400 text-sm">Host a meeting with AI recording and real-time analysis</p>
            <div className="flex items-center gap-1 text-indigo-400 text-sm font-semibold mt-4 group-hover:gap-2 transition-all">
              Create Meeting <RiArrowRightLine />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.15 }}
          onClick={() => navigate('/upload')}
          className="group relative bg-gradient-to-br from-purple-500/20 to-purple-600/10 border border-purple-500/30 rounded-2xl p-6 cursor-pointer hover:border-purple-500/60 hover:shadow-lg hover:shadow-purple-500/10 transition-all duration-300 overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center mb-4">
              <RiUploadCloud2Line className="text-purple-400 text-2xl" />
            </div>
            <h2 className="text-white font-bold text-xl mb-1">Analyze Existing Meeting</h2>
            <p className="text-gray-400 text-sm">Upload a recording from Zoom, Meet, or Teams for AI analysis</p>
            <div className="flex items-center gap-1 text-purple-400 text-sm font-semibold mt-4 group-hover:gap-2 transition-all">
              Upload Recording <RiArrowRightLine />
            </div>
          </div>
        </motion.div>
      </div>

      {/* ── Stat Cards with Crisp Icons ───────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.05 }}
              onClick={stat.isInteractive ? () => setShowTeamModal(true) : undefined}
              className={`bg-dark-card border border-dark-border rounded-2xl p-5 shadow-lg ${stat.shadow} ${
                stat.isInteractive ? 'cursor-pointer hover:border-teal-500/50 hover:bg-teal-500/5 transition-all' : ''
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-11 h-11 rounded-xl border ${stat.badgeBg} flex items-center justify-center shrink-0`}>
                  <Icon className="text-2xl" />
                </div>
                {stat.isInteractive && (
                  <span className="text-[10px] uppercase font-bold tracking-wider text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded-full">
                    View Team
                  </span>
                )}
              </div>
              <p className="text-2xl font-bold text-white">{stat.value}</p>
              <p className="text-gray-400 text-xs mt-0.5">{stat.label}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Recent Meetings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-dark-card border border-dark-border rounded-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between p-6 border-b border-dark-border flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <h2 className="text-white font-bold text-lg">Recent Meetings</h2>
            {(isLoading || backendLoading) && (
              <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              className="text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-colors"
              title="Refresh meetings"
            >
              <RiRefreshLine className={`text-lg ${backendLoading ? 'animate-spin' : ''}`} />
            </button>
            {combinedMeetings.length > 0 && (
              <button onClick={handleClearMeetings} className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 border border-red-500/20 px-3 py-1.5 rounded-lg transition-colors">
                <RiDeleteBinLine /> Clear Local
              </button>
            )}
            <button onClick={() => navigate('/history')} className="text-indigo-400 hover:text-indigo-300 text-sm font-medium flex items-center gap-1 transition-colors">
              View All <RiArrowRightLine />
            </button>
          </div>
        </div>

        {isLoading && combinedMeetings.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <div className="animate-spin w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full mx-auto mb-3" />
            Loading meetings...
          </div>
        ) : recentMeetings.length === 0 ? (
          <div className="p-10 text-center">
            <RiCalendarLine className="text-4xl text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400 text-sm font-medium mb-1">No meetings yet</p>
            <p className="text-gray-600 text-xs">Start a meeting or upload a recording to get started</p>
          </div>
        ) : (
          <div className="divide-y divide-dark-border">
            {recentMeetings.map((meeting) => (
              <div
                key={meeting.id}
                className="flex items-center justify-between p-4 hover:bg-white/2 cursor-pointer transition-colors group"
                onClick={() => navigate(`/results/${meeting.id}`)}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center flex-shrink-0">
                    <RiPlayCircleLine className="text-indigo-400 text-lg" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-white font-medium text-sm truncate group-hover:text-indigo-300 transition-colors">{meeting.title}</p>
                    <p className="text-gray-400 text-xs mt-0.5">
                      {formatDate(meeting.date)} · {formatMinutes(
                        meeting.duration > 300 ? Math.round(meeting.duration / 60) : meeting.duration
                      )} · {(meeting.participants || []).length} participants
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                  {meeting.recordingUrl && (
                    <a
                      href={meeting.recordingUrl}
                      download={`${meeting.title}.webm`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs text-green-400 hover:text-green-300 border border-green-500/30 bg-green-500/10 px-2.5 py-1 rounded-lg flex items-center gap-1 font-medium transition-colors"
                      title="Download Video Recording"
                    >
                      <RiDownloadLine /> Download Video
                    </a>
                  )}
                  {statusBadge(meeting.status)}
                  <span className="text-gray-500 text-xs hidden sm:block">{getRelativeTime(meeting.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {/* ── Dynamic Team Members Modal ─────────────────────────────────────── */}
      <AnimatePresence>
        {showTeamModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-[#0D0E15] border border-teal-500/30 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-dark-border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-teal-400 text-xl">
                    <RiTeamLine />
                  </div>
                  <div>
                    <h3 className="text-white font-bold text-lg">Dynamic Team Members ({teamMembersCount})</h3>
                    <p className="text-gray-400 text-xs">Live list extracted automatically from meetings and workspace users</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowTeamModal(false)}
                  className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white flex items-center justify-center transition-colors"
                >
                  <RiCloseLine className="text-xl" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 max-h-[60vh] overflow-y-auto space-y-4">
                {/* Add Member Form */}
                <form onSubmit={handleAddMember} className="bg-dark-card border border-dark-border rounded-xl p-4 flex gap-3 flex-wrap">
                  <input
                    type="text"
                    placeholder="New Team Member Name"
                    value={newMemberName}
                    onChange={e => setNewMemberName(e.target.value)}
                    className="flex-1 min-w-[180px] bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-teal-500"
                  />
                  <input
                    type="text"
                    placeholder="Role (e.g. AI Researcher)"
                    value={newMemberRole}
                    onChange={e => setNewMemberRole(e.target.value)}
                    className="w-40 bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-teal-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-teal-500 hover:bg-teal-600 text-black font-semibold text-sm rounded-lg flex items-center gap-1 transition-colors shrink-0"
                  >
                    <RiUserAddLine /> Add
                  </button>
                </form>

                {/* Team Members List */}
                <div className="divide-y divide-dark-border bg-dark-card border border-dark-border rounded-xl overflow-hidden">
                  {dynamicTeamMembers.map((member) => (
                    <div key={member.name} className="flex items-center justify-between p-4 hover:bg-white/2 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm ${getAvatarColor(member.name)}`}>
                          {getInitials(member.name)}
                        </div>
                        <div>
                          <p className="text-white font-semibold text-sm flex items-center gap-2">
                            {member.name}
                            {member.name === user?.name && (
                              <span className="text-[10px] bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 px-2 py-0.5 rounded-full font-normal">
                                You
                              </span>
                            )}
                          </p>
                          <p className="text-gray-400 text-xs">{member.email}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-medium text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2.5 py-1 rounded-lg inline-block mb-1">
                          {member.role}
                        </span>
                        <p className="text-gray-500 text-[11px]">{member.meetingCount} meetings attended</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-dark-border bg-white/2 text-right">
                <button
                  onClick={() => setShowTeamModal(false)}
                  className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-medium transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
