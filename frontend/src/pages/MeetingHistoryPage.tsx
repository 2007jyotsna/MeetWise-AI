import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  RiHistoryLine, RiSearchLine, RiCalendarLine, RiTimeLine,
  RiGroupLine, RiPlayCircleLine, RiArrowRightLine, RiGridLine, RiListCheck,
  RiDownloadLine, RiDeleteBinLine, RiVideoAddLine, RiUploadCloud2Line,
  RiRefreshLine,
} from 'react-icons/ri';
import { useMeetingStore, saveUserMeetings } from '../store/meetingStore';
import { useAuthStore } from '../store/authStore';
import { formatDate, formatMinutes, getRelativeTime } from '../utils/helpers';
import Badge from '../components/ui/Badge';

type ViewMode = 'grid' | 'list';

export default function MeetingHistoryPage() {
  const { meetings, loadMeetings, isLoading, clearAllMeetings } = useMeetingStore();
  const { user } = useAuthStore();

  const [search,   setSearch]   = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [backendMeetings, setBackendMeetings] = useState<any[]>([]);
  const [syncing,  setSyncing]  = useState(false);
  const navigate = useNavigate();

  const fetchBackend = useCallback(async () => {
    setSyncing(true);
    try {
      const res  = await fetch('http://localhost:8000/api/meetings');
      const data = await res.json();
      setBackendMeetings(Array.isArray(data) ? data : []);
    } catch {
      setBackendMeetings([]);
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    loadMeetings();
    fetchBackend();
  }, []);

  const handleClearAll = () => {
    clearAllMeetings();
    if (user?.id) saveUserMeetings(user.id);
  };

  // Merge local + backend meetings
  const allMap = new Map<string, any>();
  meetings.forEach(m => allMap.set(m.id, m));
  backendMeetings.forEach(m => {
    if (!allMap.has(m.id)) {
      allMap.set(m.id, {
        id:           m.id,
        title:        m.title,
        description:  m.description || '',
        date:         m.date,
        time:         m.time || '00:00',
        duration:     m.duration || 0,
        hostId:       'user-1',
        hostName:     m.host_name || user?.name || 'You',
        participants: [],
        status:       m.status || 'completed',
        createdAt:    m.created_at
                        ? new Date(parseFloat(m.created_at) * 1000).toISOString()
                        : new Date().toISOString(),
      });
    }
  });
  const allMeetings = Array.from(allMap.values())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const filtered = allMeetings.filter(m =>
    m.title.toLowerCase().includes(search.toLowerCase()) ||
    (m.hostName || m.host_name || '').toLowerCase().includes(search.toLowerCase())
  );

  const statusVariant = (s: string) => {
    const map: Record<string, 'success' | 'info' | 'warning' | 'default'> = {
      completed: 'success', processing: 'info', live: 'warning', scheduled: 'default',
    };
    return map[s] || 'default';
  };

  return (
    <div className="p-6 lg:p-8 max-w-6xl">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <RiHistoryLine className="text-indigo-400" /> Meeting History
        </h1>
        <p className="text-gray-400 mt-1">All your past meetings with AI insights</p>
      </motion.div>

      {/* Search + Controls */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex items-center gap-3 mb-6 flex-wrap"
      >
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search meetings..."
            className="w-full bg-dark-card border border-dark-border rounded-xl pl-10 pr-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>
        <div className="flex items-center gap-1 bg-dark-card border border-dark-border rounded-xl p-1">
          <button
            onClick={() => setViewMode('list')}
            className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-indigo-500/20 text-indigo-400' : 'text-gray-400 hover:text-white'}`}
          >
            <RiListCheck className="text-lg" />
          </button>
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-indigo-500/20 text-indigo-400' : 'text-gray-400 hover:text-white'}`}
          >
            <RiGridLine className="text-lg" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchBackend}
            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all"
            title="Refresh from server"
          >
            <RiRefreshLine className={`text-lg ${syncing ? 'animate-spin' : ''}`} />
          </button>
          {allMeetings.length > 0 && (
            <button onClick={handleClearAll} className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 border border-red-500/20 px-3 py-1.5 rounded-lg transition-colors">
              <RiDeleteBinLine /> Clear Local
            </button>
          )}
          <span className="text-gray-400 text-sm">{filtered.length} meeting{filtered.length !== 1 ? 's' : ''}</span>
        </div>
      </motion.div>

      {(isLoading && allMeetings.length === 0) ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400 bg-dark-card border border-dark-border rounded-2xl p-8">
          <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto mb-4 text-indigo-400 text-2xl">
            <RiHistoryLine />
          </div>
          <h3 className="text-white font-bold text-lg mb-1">No Meeting Records Found</h3>
          <p className="text-gray-400 text-sm max-w-md mx-auto mb-6">
            Record a live meeting or upload your recorded Google Meet / Zoom video to build your meeting history.
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <button onClick={() => navigate('/create-meeting')} className="btn-gradient text-white px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2">
              <RiVideoAddLine /> Create Live Meeting
            </button>
            <button onClick={() => navigate('/upload')} className="bg-white/10 hover:bg-white/20 text-white border border-white/10 px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2">
              <RiUploadCloud2Line /> Upload Google Meet Recording
            </button>
          </div>
        </div>
      ) : viewMode === 'list' ? (
        /* List View */
        <div className="bg-dark-card border border-dark-border rounded-2xl overflow-hidden">
          <div className="hidden sm:grid grid-cols-[1fr,auto,auto,auto,auto] gap-4 px-5 py-3 border-b border-dark-border">
            {['Meeting', 'Date', 'Duration', 'Participants', 'Actions'].map(h => (
              <span key={h} className="text-gray-400 text-xs font-semibold uppercase tracking-wide">{h}</span>
            ))}
          </div>
          <div className="divide-y divide-dark-border/50">
            {filtered.map((meeting, i) => (
              <motion.div
                key={meeting.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="flex flex-col sm:grid sm:grid-cols-[1fr,auto,auto,auto,auto] gap-3 sm:gap-4 px-5 py-4 hover:bg-white/2 transition-colors group items-center"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center flex-shrink-0">
                    <RiPlayCircleLine className="text-indigo-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-white font-semibold text-sm truncate group-hover:text-indigo-300 transition-colors">{meeting.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Badge variant={statusVariant(meeting.status)}>{meeting.status}</Badge>
                      <span className="text-gray-500 text-xs">{getRelativeTime(meeting.createdAt)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-gray-300 text-sm">
                  <RiCalendarLine className="text-gray-500 text-sm" />
                  {formatDate(meeting.date)}
                </div>
                <div className="flex items-center gap-1 text-gray-300 text-sm">
                  <RiTimeLine className="text-gray-500 text-sm" />
                  {formatMinutes(meeting.duration > 300 ? Math.round(meeting.duration / 60) : meeting.duration)}
                </div>
                <div className="flex items-center gap-1 text-gray-300 text-sm">
                  <RiGroupLine className="text-gray-500 text-sm" />
                  {(meeting.participants || []).length}
                </div>
                <div className="flex items-center gap-3">
                  {meeting.recordingUrl && (
                    <a
                      href={meeting.recordingUrl}
                      download={`${meeting.title}.webm`}
                      className="text-xs text-green-400 hover:text-green-300 border border-green-500/30 bg-green-500/10 px-2.5 py-1 rounded-lg flex items-center gap-1 font-medium transition-colors"
                      title="Download Video"
                    >
                      <RiDownloadLine /> Download
                    </a>
                  )}
                  <button
                    onClick={() => navigate(`/results/${meeting.id}`)}
                    className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 text-sm font-medium transition-colors"
                  >
                    View <RiArrowRightLine />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      ) : (
        /* Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((meeting, i) => (
            <motion.div
              key={meeting.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              className="bg-dark-card border border-dark-border rounded-2xl p-5 hover:border-indigo-500/40 card-hover group"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                  <RiPlayCircleLine className="text-indigo-400 text-lg" />
                </div>
                <Badge variant={statusVariant(meeting.status)}>{meeting.status}</Badge>
              </div>
              <h3 className="text-white font-bold text-base mb-1 group-hover:text-indigo-300 transition-colors">{meeting.title}</h3>
              <p className="text-gray-400 text-xs mb-4 line-clamp-2">{meeting.description || 'Meeting recording and AI insights'}</p>
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="text-center p-2 bg-white/3 rounded-lg">
                  <p className="text-white text-sm font-bold">
                    {formatMinutes(meeting.duration > 300 ? Math.round(meeting.duration / 60) : meeting.duration)}
                  </p>
                  <p className="text-gray-500 text-xs">Duration</p>
                </div>
                <div className="text-center p-2 bg-white/3 rounded-lg">
                  <p className="text-white text-sm font-bold">{(meeting.participants || []).length}</p>
                  <p className="text-gray-500 text-xs">People</p>
                </div>
                <div className="text-center p-2 bg-white/3 rounded-lg">
                  <p className="text-white text-sm font-bold">{meeting.summary ? '✓' : '—'}</p>
                  <p className="text-gray-500 text-xs">AI Summary</p>
                </div>
              </div>
              <p className="text-gray-500 text-xs mb-3">{formatDate(meeting.date)}</p>
              <div className="flex items-center gap-2">
                {meeting.recordingUrl && (
                  <a
                    href={meeting.recordingUrl}
                    download={`${meeting.title}.webm`}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 hover:bg-green-500/20 text-xs font-semibold transition-all"
                  >
                    <RiDownloadLine /> Download Video
                  </a>
                )}
                <button
                  onClick={() => navigate(`/results/${meeting.id}`)}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20 text-xs font-semibold transition-all"
                >
                  View Details <RiArrowRightLine />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

    </div>
  );
}
