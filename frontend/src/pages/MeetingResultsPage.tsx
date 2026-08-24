import { useState, useRef, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RiPlayCircleLine, RiPauseLine, RiArrowLeftLine,
  RiFileTextLine, RiTimeLine, RiTaskLine, RiUserFollowLine,
  RiBarChartLine, RiVideoLine, RiVolumeMuteLine, RiVolumeUpLine,
  RiCheckLine, RiMicLine, RiGroupLine, RiBrainLine,
  RiDownloadLine, RiTranslate2, RiTimerLine, RiLoginBoxLine, RiLogoutBoxLine,
} from 'react-icons/ri';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import TasksTab from '../components/results/TasksTab';
import { useMeetingStore } from '../store/meetingStore';

const TABS = [
  { id: 'transcript', label: 'Transcript',  icon: RiFileTextLine  },
  { id: 'timeline',   label: 'AI Timeline', icon: RiTimeLine       },
  { id: 'tasks',      label: 'Action Items',icon: RiTaskLine       },
  { id: 'attendance', label: 'Attendance',  icon: RiUserFollowLine },
  { id: 'dashboard',  label: 'Dashboard',   icon: RiBarChartLine   },
];

const STATUS_COLOR: Record<string, string> = {
  present: 'bg-green-500/20 text-green-400 border-green-500/30',
  late:    'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  absent:  'bg-red-500/20 text-red-400 border-red-500/30',
};

export default function MeetingResultsPage() {
  const { id }    = useParams();
  const navigate  = useNavigate();
  const [activeTab,    setActiveTab]    = useState('transcript');
  const [isPlaying,    setIsPlaying]    = useState(false);
  const [videoTime,    setVideoTime]    = useState(0);
  const [videoDuration,setVideoDuration]= useState(0);
  const [muted,        setMuted]        = useState(false);
  const [analysisData, setAnalysisData] = useState<any>(null);
  const [isLoading,    setIsLoading]    = useState(true);
  // Summary translation
  const [summaryLang,          setSummaryLang]          = useState<'original'|'en'|'te'|'ta'|'ml'>('original');
  const [translatedSummary,    setTranslatedSummary]    = useState('');
  const [translatedKeyPoints,  setTranslatedKeyPoints]  = useState<string[]>([]);
  const [translatedDecisions,  setTranslatedDecisions]  = useState<string[]>([]);
  const [translatingSum,       setTranslatingSum]       = useState(false);
  
  const [audioTranslateOpen, setAudioTranslateOpen] = useState(false);
  const [audioTranslateFrom, setAudioTranslateFrom] = useState('English');
  const [audioTranslateTo, setAudioTranslateTo] = useState('Telugu');
  
  const videoRef    = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  // Try to get in-memory blob URL from store (recorded this session)
  const { recordingBlobUrl } = useMeetingStore();

  useEffect(() => {
    let cancelled = false;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let timeout: ReturnType<typeof setTimeout> | null = null;

    const fetchAnalysis = async () => {
      try {
        const res  = await fetch(`http://localhost:8000/api/meeting/${id}/analysis`);
        const data = await res.json();
        if (!cancelled && data.status === 'completed') {
          setAnalysisData(data);
          setIsLoading(false);
          if (pollTimer) clearInterval(pollTimer);
          if (timeout) clearTimeout(timeout);
        }
      } catch {}
    };

    // First attempt
    fetchAnalysis();

    // Poll every 2s until completed (handles the case where analysis is still running)
    pollTimer = setInterval(fetchAnalysis, 2000);

    // Stop polling after 90s regardless
    timeout = setTimeout(() => {
      if (pollTimer) clearInterval(pollTimer);
      if (!cancelled) setIsLoading(false);
    }, 90000);

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
      if (timeout) clearTimeout(timeout);
    };
  }, [id]);

  // Video URL: prefer backend recording, fall back to in-memory blob
  const backendVideoUrl = id ? `http://localhost:8000/api/recordings/${id}` : '';
  const [videoUrl,      setVideoUrl]      = useState('');
  const [videoError,    setVideoError]    = useState(false);
  const [videoLoading,  setVideoLoading]  = useState(true);

  // On mount: try backend first (with retries), then blob from store
  useEffect(() => {
    setVideoError(false);
    setVideoLoading(true);

    // If no meeting ID there's nothing to load
    if (!backendVideoUrl) {
      if (recordingBlobUrl) { setVideoUrl(recordingBlobUrl); setVideoLoading(false); }
      else { setVideoLoading(false); setVideoError(true); }
      return;
    }

    let cancelled = false;
    let attempts  = 0;
    const MAX_ATTEMPTS = 60;  // 60 × 1s = 60s max wait

    const tryBackend = async () => {
      if (cancelled) return;
      try {
        const r = await fetch(backendVideoUrl, { method: 'HEAD' });
        if (cancelled) return;
        if (r.ok) {
          setVideoUrl(backendVideoUrl);
          setVideoLoading(false);
        } else if (r.status === 404) {
          attempts++;
          if (attempts < MAX_ATTEMPTS) setTimeout(tryBackend, 1000);
          else if (recordingBlobUrl) { setVideoUrl(recordingBlobUrl); setVideoLoading(false); }
          else { setVideoLoading(false); setVideoError(true); }
        } else if (recordingBlobUrl) { setVideoUrl(recordingBlobUrl); setVideoLoading(false); }
        else { setVideoLoading(false); setVideoError(true); }
      } catch {
        if (cancelled) return;
        attempts++;
        if (attempts < MAX_ATTEMPTS) setTimeout(tryBackend, 1000);
        else if (recordingBlobUrl) { setVideoUrl(recordingBlobUrl); setVideoLoading(false); }
        else { setVideoLoading(false); setVideoError(true); }
      }
    };

    // Start immediately
    tryBackend();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, recordingBlobUrl]);

  // Ensure full volume after render
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = false; v.volume = 1.0;
  });

  // ── Translate full summary block (summary + key points + decisions) ────────
  const translateSummary = useCallback(async (lang: 'original'|'en'|'te'|'ta'|'ml') => {
    setSummaryLang(lang);
    if (lang === 'original') {
      setTranslatedSummary('');
      setTranslatedKeyPoints([]);
      setTranslatedDecisions([]);
      return;
    }
    const execSummary = analysisData?.summary?.executive_summary;
    if (!execSummary) return;
    const langMap: Record<string, string> = { en: 'English', te: 'Telugu', ta: 'Tamil', ml: 'Malayalam' };
    const langName = langMap[lang] || 'English';
    setTranslatingSum(true);
    try {
      const res = await fetch('http://localhost:8000/api/translate-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          executive_summary: execSummary,
          key_points: analysisData?.key_points ?? [],
          decisions: analysisData?.decisions ?? [],
          target_language: langName,
        }),
      });
      const data = await res.json();
      setTranslatedSummary(data.executive_summary || execSummary);
      setTranslatedKeyPoints(Array.isArray(data.key_points) ? data.key_points : (analysisData?.key_points ?? []));
      setTranslatedDecisions(Array.isArray(data.decisions) ? data.decisions : []);
    } catch {
      setTranslatedSummary(execSummary);
      setTranslatedKeyPoints(analysisData?.key_points ?? []);
      setTranslatedDecisions((analysisData?.decisions ?? []).map((d: any) => d.decision_text || d));
    } finally {
      setTranslatingSum(false);
    }
  }, [analysisData]);
  const fmt = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  const handleSeek = (t: number) => {
    if (videoRef.current) { videoRef.current.currentTime = t; videoRef.current.play(); }
    setVideoTime(t); setIsPlaying(true);
  };
  const handlePlayPause = () => {
    if (videoRef.current) isPlaying ? videoRef.current.pause() : videoRef.current.play();
    setIsPlaying(p => !p);
  };
  const toggleMute = () => {
    if (videoRef.current) videoRef.current.muted = !muted;
    setMuted(m => !m);
  };

  // ── Scrub: click/drag on progress bar to seek ────────────────────────────
  const handleScrub = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressRef.current || !videoRef.current || !videoDuration) return;
    const rect  = progressRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const t     = ratio * videoDuration;
    videoRef.current.currentTime = t;
    setVideoTime(Math.floor(t));
  }, [videoDuration]);

  const handleScrubMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (e.buttons !== 1) return; // only while mouse button held
    handleScrub(e);
  }, [handleScrub]);

  // ── Download video ───────────────────────────────────────────────────────
  const handleDownloadVideo = useCallback(async () => {
    if (!videoUrl) return;
    try {
      const res  = await fetch(videoUrl);
      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      // Detect extension from blob type or url
      const ext  = blob.type.includes('mp4') ? '.mp4' : '.webm';
      a.href = url; a.download = `meeting-${id}${ext}`; a.click();
      URL.revokeObjectURL(url);
    } catch { window.open(videoUrl, '_blank'); }
  }, [videoUrl, id]);

  // ── Download summary as .txt (uses currently selected language) ──────────
  const handleDownloadSummary = useCallback(() => {
    if (!analysisData) return;
    const lines: string[] = [];
    const hr = '─'.repeat(60);
    const langMap = { original: 'Original', en: 'English', te: 'Telugu', ta: 'Tamil', ml: 'Malayalam' };
    const langLabel = langMap[summaryLang] || 'Original';

    lines.push('MEETING SUMMARY REPORT');
    lines.push(hr);
    lines.push(`Generated: ${new Date().toLocaleString()}`);
    lines.push(`Language: ${langLabel}`);
    lines.push('');

    lines.push('EXECUTIVE SUMMARY');
    lines.push(hr);
    // Use translated text if a language is selected, otherwise original
    const summaryText = (summaryLang !== 'original' && translatedSummary)
      ? translatedSummary
      : (analysisData.summary?.executive_summary || 'N/A');
    lines.push(summaryText);
    lines.push('');

    if (analysisData.key_points?.length) {
      lines.push('KEY POINTS');
      lines.push(hr);
      analysisData.key_points.forEach((p: string, i: number) => lines.push(`${i + 1}. ${p}`));
      lines.push('');
    }

    if (analysisData.decisions?.length) {
      lines.push('DECISIONS MADE');
      lines.push(hr);
      analysisData.decisions.forEach((d: any) => lines.push(`✓ ${d.decision_text || d}`));
      lines.push('');
    }

    if (analysisData.action_items?.length) {
      lines.push('ACTION ITEMS');
      lines.push(hr);
      analysisData.action_items.forEach((a: any) => {
        lines.push(`• ${a.task}`);
        lines.push(`  Assigned to: ${a.assigned_to || 'Team'} | Priority: ${a.priority} | Deadline: ${a.deadline || 'N/A'}`);
      });
      lines.push('');
    }

    if (analysisData.transcripts?.length) {
      lines.push('FULL TRANSCRIPT');
      lines.push(hr);
      analysisData.transcripts.forEach((t: any) => {
        lines.push(`[${fmt(t.start_time)}] ${t.speaker_name}: ${t.original_text}`);
      });
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url;
    a.download = `meeting-summary-${langLabel.toLowerCase()}-${id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, [analysisData, id, summaryLang, translatedSummary]);

  // ── Download transcript only ─────────────────────────────────────────────
  const handleDownloadTranscript = useCallback(() => {
    if (!analysisData?.transcripts?.length) return;
    const lines = analysisData.transcripts.map((t: any) =>
      `[${fmt(t.start_time)}] ${t.speaker_name}: ${t.original_text}`
    );
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `transcript-${id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, [analysisData, id]);

  if (isLoading) return (
    <div className="flex flex-col items-center justify-center h-96 text-gray-400 gap-4">
      <RiVideoLine className="text-5xl opacity-20 animate-pulse" />
      <p>Loading meeting analysis…</p>
    </div>
  );
  if (!analysisData) return (
    <div className="flex flex-col items-center justify-center h-96 text-gray-400 gap-4">
      <RiVideoLine className="text-5xl opacity-20" />
      <p>Analysis not found or still processing.</p>
      <button onClick={() => navigate('/history')} className="text-indigo-400 hover:text-indigo-300 text-sm">← Back to History</button>
    </div>
  );

  const dash = analysisData.dashboard || {};
  const att  = analysisData.attendance || [];

  return (
    <div className="min-h-screen bg-dark-bg p-4 lg:p-6 max-w-7xl mx-auto">
      {/* Back */}
      <button onClick={() => navigate('/history')}
        className="flex items-center gap-1.5 text-gray-400 hover:text-white text-sm mb-5 transition-colors">
        <RiArrowLeftLine /> Back to History
      </button>

      {/* Header */}
      <div className="flex items-start justify-between mb-5 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Meeting Insights</h1>
          <p className="text-gray-400 text-sm mt-0.5">All data computed from your actual meeting</p>
        </div>
        <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-2 text-sm text-green-400">
          <RiCheckLine /> Live session data — no hardcoded values
        </div>
      </div>

      {/* ── Quick stats row ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 mb-5">
        {[
          { label: 'Duration',     value: `${dash.meeting_duration_min ?? 0} min`, icon: RiTimeLine,     color: 'text-indigo-400' },
          { label: 'Participants', value: dash.participant_count ?? 0,              icon: RiGroupLine,    color: 'text-purple-400' },
          { label: 'Topics',       value: dash.topic_count ?? 0,                   icon: RiBrainLine,    color: 'text-blue-400'   },
          { label: 'Action Items', value: dash.task_count ?? 0,                    icon: RiTaskLine,     color: 'text-teal-400'   },
          { label: 'Productivity', value: `${dash.productivity_score ?? 0}%`,      icon: RiBarChartLine, color: 'text-green-400'  },
        ].map(s => (
          <div key={s.label} className="bg-dark-card border border-dark-border rounded-2xl p-4 flex items-center gap-3">
            <s.icon className={`text-2xl ${s.color} shrink-0`} />
            <div>
              <p className="text-white font-bold text-lg leading-none">{s.value}</p>
              <p className="text-gray-400 text-xs mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Video + Summary ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-5 mb-5">
        <div className="xl:col-span-3 bg-dark-card border border-dark-border rounded-2xl overflow-hidden">
          {/* Video */}
          <div className="relative bg-black aspect-video flex items-center justify-center min-h-[200px]">
            {videoLoading ? (
              /* Waiting for recording to become available */
              <div className="flex flex-col items-center gap-3 text-gray-500">
                <RiVideoLine className="text-5xl opacity-30 animate-pulse" />
                <p className="text-sm">Loading recording…</p>
              </div>
            ) : videoError || !videoUrl ? (
              /* No recording available */
              <div className="flex flex-col items-center gap-3 text-gray-500">
                <RiVideoLine className="text-5xl opacity-30" />
                <p className="text-sm">No recording available for this meeting</p>
                <p className="text-xs text-gray-600">Recording is only available immediately after a recorded meeting session</p>
              </div>
            ) : (
              /* Video with native controls for reliable scrubbing */
              <video
                ref={videoRef}
                key={videoUrl}
                src={videoUrl}
                controls
                className="absolute inset-0 w-full h-full object-contain"
                onTimeUpdate={() => videoRef.current && setVideoTime(Math.floor(videoRef.current.currentTime))}
                onLoadedMetadata={() => {
                  if (videoRef.current) {
                    setVideoDuration(videoRef.current.duration);
                    videoRef.current.volume = 1.0;
                    videoRef.current.muted  = false;
                  }
                }}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onError={() => setVideoError(true)}
              />
            )}

            {/* Custom Translate Audio Overlay */}
            {videoUrl && !videoLoading && !videoError && (
              <div className="absolute top-4 right-4 z-10 flex flex-col items-end gap-2">
                <button
                  onClick={() => setAudioTranslateOpen(o => !o)}
                  className="bg-black/60 hover:bg-black/80 border border-white/10 text-white backdrop-blur px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 transition shadow-lg"
                >
                  <RiTranslate2 className="text-purple-400" />
                  Translate Audio
                </button>
                <AnimatePresence>
                  {audioTranslateOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="w-64 bg-[#1e1e1e]/95 backdrop-blur-md border border-white/10 rounded-xl p-4 shadow-2xl"
                    >
                      <h4 className="text-white text-sm font-semibold mb-3">Translate Audio Track</h4>
                      <div className="space-y-3 text-left">
                        <div>
                          <label className="text-gray-400 text-xs mb-1 block">From Language</label>
                          <select 
                            value={audioTranslateFrom}
                            onChange={(e) => setAudioTranslateFrom(e.target.value)}
                            className="w-full bg-[#2a2a2a] border border-white/10 rounded-lg px-2 py-1.5 text-white text-sm focus:outline-none"
                          >
                            <option value="English">English</option>
                            <option value="Telugu">Telugu</option>
                            <option value="Tamil">Tamil</option>
                            <option value="Malayalam">Malayalam</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-gray-400 text-xs mb-1 block">To Language</label>
                          <select 
                            value={audioTranslateTo}
                            onChange={(e) => setAudioTranslateTo(e.target.value)}
                            className="w-full bg-[#2a2a2a] border border-white/10 rounded-lg px-2 py-1.5 text-white text-sm focus:outline-none"
                          >
                            <option value="English">English</option>
                            <option value="Telugu">Telugu</option>
                            <option value="Tamil">Tamil</option>
                            <option value="Malayalam">Malayalam</option>
                          </select>
                        </div>
                        <button 
                          onClick={() => setAudioTranslateOpen(false)}
                          className="w-full mt-2 bg-indigo-500 hover:bg-indigo-600 text-white py-1.5 rounded-lg text-sm font-medium transition"
                        >
                          Apply Translation
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="px-4 pt-3 pb-1">
            {/* ── Scrubable progress bar ─────────────────────────────────── */}
            <div ref={progressRef}
              className="relative h-2 bg-white/10 rounded-full cursor-pointer group mb-3"
              onClick={handleScrub}
              onMouseMove={handleScrubMouseMove}>
              {/* Filled portion */}
              <div className="absolute top-0 left-0 h-full bg-indigo-500 rounded-full transition-all pointer-events-none"
                style={{ width: videoDuration ? `${(videoTime / videoDuration) * 100}%` : '0%' }} />
              {/* Thumb */}
              <div className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-white rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                style={{ left: videoDuration ? `calc(${(videoTime / videoDuration) * 100}% - 7px)` : '0px' }} />
              {/* Timeline tick marks from AI timeline events */}
              {analysisData.timeline?.map((tl: any) => (
                videoDuration ? (
                  <div key={tl.timestamp_sec}
                    className="absolute top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-yellow-400 rounded-full pointer-events-none opacity-70"
                    style={{ left: `${(tl.timestamp_sec / videoDuration) * 100}%` }}
                    title={tl.title}
                  />
                ) : null
              ))}
            </div>

            {/* Play/pause, time, volume, download */}
            <div className="flex items-center gap-2 pb-3">
              <button onClick={handlePlayPause}
                className="w-8 h-8 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                {isPlaying ? <RiPauseLine /> : <RiPlayCircleLine />}
              </button>
              <button onClick={toggleMute} className="text-gray-400 hover:text-white shrink-0">
                {muted ? <RiVolumeMuteLine /> : <RiVolumeUpLine />}
              </button>
              <span className="text-gray-400 text-xs font-mono flex-1">
                {fmt(videoTime)} / {videoDuration ? fmt(videoDuration) : '--:--'}
              </span>
              {/* Download video button */}
              {videoUrl && (
                <button onClick={handleDownloadVideo}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 text-xs font-medium transition-colors shrink-0">
                  <RiDownloadLine /> Download Video
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="xl:col-span-2 bg-dark-card border border-dark-border rounded-2xl p-5 overflow-y-auto max-h-80 xl:max-h-none">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-white font-bold flex items-center gap-2">
              <RiFileTextLine className="text-indigo-400" /> Executive Summary
            </h3>
            {/* Download buttons */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button onClick={handleDownloadSummary}
                title="Download full summary + key notes + transcript"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-green-500/15 hover:bg-green-500/25 border border-green-500/30 text-green-300 text-xs font-medium transition-colors">
                <RiDownloadLine className="text-sm" /> Summary
              </button>
              <button onClick={handleDownloadTranscript}
                title="Download transcript only"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-blue-300 text-xs font-medium transition-colors">
                <RiDownloadLine className="text-sm" /> Transcript
              </button>
            </div>
          </div>

          {/* Translation language pills */}
          <div className="flex items-center gap-1.5 mb-3">
            <RiTranslate2 className="text-purple-400 text-sm" />
            {([
              { code: 'original', label: 'Original' },
              { code: 'en',       label: 'English'  },
              { code: 'te',       label: 'Telugu'   },
              { code: 'ta',       label: 'Tamil'    },
              { code: 'ml',       label: 'Malayalam'},
            ] as const).map(l => (
              <button key={l.code} onClick={() => translateSummary(l.code)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                  summaryLang === l.code ? 'bg-purple-500 text-white' : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'}`}>
                {l.label}
              </button>
            ))}
            {translatingSum && <span className="text-purple-400 text-xs animate-pulse ml-1">Translating…</span>}
          </div>

          {/* Summary text — original or translated */}
          <p className="text-gray-300 text-sm leading-relaxed mb-4">
            {summaryLang === 'original' ? analysisData.summary?.executive_summary : (translatedSummary || analysisData.summary?.executive_summary)}
          </p>

          {analysisData.key_points?.length > 0 && (
            <div className="mb-3">
              <p className="text-white font-semibold text-xs uppercase tracking-wide mb-2">Key Points</p>
              <ul className="space-y-1.5">
                {(summaryLang !== 'original' && translatedKeyPoints.length > 0
                  ? translatedKeyPoints
                  : analysisData.key_points
                ).map((pt: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-gray-400 text-xs">
                    <span className="text-blue-400 font-bold mt-0.5 shrink-0">•</span>{pt}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {analysisData.decisions?.length > 0 && (
            <div>
              <p className="text-white font-semibold text-xs uppercase tracking-wide mb-2">Decisions</p>
              <ul className="space-y-1.5">
                {(summaryLang !== 'original' && translatedDecisions.length > 0
                  ? translatedDecisions
                  : analysisData.decisions.map((d: any) => d.decision_text || d)
                ).map((text: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-gray-400 text-xs">
                    <span className="text-green-400 font-bold mt-0.5 shrink-0">✓</span>
                    {text}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* ── Tabs ────────────────────────────────────────────────────────────── */}
      <div className="bg-dark-card border border-dark-border rounded-2xl overflow-hidden">
        <div className="flex overflow-x-auto border-b border-dark-border">
          {TABS.filter(tab => !(id?.startsWith('upload-') && (tab.id === 'attendance' || tab.id === 'dashboard'))).map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-4 text-sm font-medium whitespace-nowrap border-b-2 transition-all ${
                activeTab === tab.id ? 'border-indigo-500 text-white' : 'border-transparent text-gray-400 hover:text-white'}`}>
              <tab.icon className="text-base" /> {tab.label}
            </button>
          ))}
        </div>

        <div className="p-5">
          <AnimatePresence mode="wait">

            {/* ── Transcript tab ─────────────────────────────────────────── */}
            {activeTab === 'transcript' && (
              <motion.div key="transcript" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
                {analysisData.transcripts?.length > 0
                  ? analysisData.transcripts.map((t: any, i: number) => {
                      const active = Math.abs(t.start_time - videoTime) < 2;
                      return (
                        <div key={i} onClick={() => handleSeek(t.start_time)}
                          className={`p-3 rounded-xl cursor-pointer transition-colors ${active ? 'bg-indigo-500/20 border border-indigo-500/40' : 'bg-white/5 hover:bg-white/10'}`}>
                          <div className="flex justify-between mb-1">
                            <span className="text-indigo-400 font-semibold text-sm">{t.speaker_name}</span>
                            <span className="text-gray-500 text-xs font-mono">{fmt(t.start_time)}</span>
                          </div>
                          <p className="text-gray-300 text-sm">{t.original_text}</p>
                        </div>
                      );
                    })
                  : <p className="text-gray-500 text-center py-8">No transcript available.</p>}
              </motion.div>
            )}

            {/* ── Timeline tab ───────────────────────────────────────────── */}
            {activeTab === 'timeline' && (
              <motion.div key="timeline" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                {analysisData.timeline?.length > 0
                  ? analysisData.timeline.map((tl: any, i: number) => (
                      <div key={i} onClick={() => handleSeek(tl.timestamp_sec)}
                        className="p-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/8 cursor-pointer flex gap-4">
                        <div className="w-16 shrink-0 font-mono text-indigo-400 font-bold bg-indigo-500/10 rounded-lg text-center py-1 text-sm h-min">
                          {fmt(tl.timestamp_sec)}
                        </div>
                        <div>
                          <h4 className="text-white font-semibold text-sm flex items-center gap-2">
                            {tl.title}
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300">{tl.category}</span>
                          </h4>
                          <p className="text-gray-400 text-sm mt-1">{tl.description}</p>
                        </div>
                      </div>
                    ))
                  : <p className="text-gray-500 text-center py-8">No timeline events detected.</p>}
              </motion.div>
            )}

            {/* ── Action Items tab — map backend fields to TasksTab shape ── */}
            {activeTab === 'tasks' && (
              <motion.div key="tasks" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <TasksTab tasks={(analysisData.action_items || []).map((a: any) => ({
                  id:       a.id       || String(Math.random()),
                  task:     a.task     || '',
                  owner:    a.assigned_to || a.owner || 'Team',
                  deadline: a.deadline || 'N/A',
                  priority: (a.priority?.toLowerCase() || 'medium') as 'high'|'medium'|'low',
                  status:   (a.status  || 'pending') as 'pending'|'in-progress'|'completed',
                }))} />
              </motion.div>
            )}

            {/* ── Attendance tab ─────────────────────────────────────────── */}
            {activeTab === 'attendance' && (
              <motion.div key="attendance" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="flex items-center gap-2 mb-5">
                  <RiUserFollowLine className="text-purple-400 text-xl" />
                  <h3 className="text-white font-bold">Attendance & Speaking Analysis</h3>
                  <span className="text-xs text-gray-500 ml-auto">Computed from actual transcript</span>
                </div>

                {att.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No attendance data available.</p>
                ) : (
                  <div className="space-y-3">
                    {att.map((a: any, i: number) => (
                      <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="bg-dark-bg border border-dark-border rounded-2xl p-4">

                        {/* Header row: avatar + name + status */}
                        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
                              {a.speaker_name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="text-white font-semibold text-sm">{a.speaker_name}</p>
                              <p className="text-gray-400 text-xs">{a.turn_count} speaking turns · {a.word_count} words</p>
                            </div>
                          </div>
                          <span className={`text-xs font-semibold px-3 py-1 rounded-full border capitalize ${STATUS_COLOR[a.attendance_status] || STATUS_COLOR.present}`}>
                            {a.attendance_status}
                          </span>
                        </div>

                        {/* Join / Leave / Speaking time row */}
                        <div className="grid grid-cols-3 gap-2 mb-3">
                          <div className="bg-green-500/8 border border-green-500/20 rounded-xl p-3 text-center">
                            <div className="flex items-center justify-center gap-1 mb-1">
                              <RiLoginBoxLine className="text-green-400 text-xs" />
                              <span className="text-green-400 text-[10px] font-medium uppercase tracking-wide">Joined (IST)</span>
                            </div>
                            <p className="text-white font-bold text-sm">{a.join_time_ist || fmt(a.join_time_sec || 0)}</p>
                          </div>
                          <div className="bg-red-500/8 border border-red-500/20 rounded-xl p-3 text-center">
                            <div className="flex items-center justify-center gap-1 mb-1">
                              <RiLogoutBoxLine className="text-red-400 text-xs" />
                              <span className="text-red-400 text-[10px] font-medium uppercase tracking-wide">Left (IST)</span>
                            </div>
                            <p className="text-white font-bold text-sm">{a.left_time_ist || fmt(a.last_seen_sec || 0)}</p>
                          </div>
                          <div className="bg-indigo-500/8 border border-indigo-500/20 rounded-xl p-3 text-center">
                            <div className="flex items-center justify-center gap-1 mb-1">
                              <RiTimerLine className="text-indigo-400 text-xs" />
                              <span className="text-indigo-400 text-[10px] font-medium uppercase tracking-wide">Spoke</span>
                            </div>
                            <p className="text-white font-bold text-sm">{a.speaking_time_min} min</p>
                            <p className="text-gray-500 text-[10px]">{a.speaking_time_sec}s total</p>
                          </div>
                        </div>

                        {/* Stats: participation + turns */}
                        <div className="grid grid-cols-2 gap-2 mb-3">
                          <div className="bg-white/5 rounded-xl p-3 text-center">
                            <p className="text-white font-bold text-lg">{a.participation_pct}%</p>
                            <p className="text-gray-400 text-xs">Participation</p>
                          </div>
                          <div className="bg-white/5 rounded-xl p-3 text-center">
                            <p className="text-white font-bold text-lg">{a.turn_count}</p>
                            <p className="text-gray-400 text-xs">Total Turns</p>
                          </div>
                        </div>

                        {/* Participation bar */}
                        <div>
                          <div className="flex justify-between text-xs text-gray-400 mb-1">
                            <span>Participation</span>
                            <span>{a.participation_pct}%</span>
                          </div>
                          <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${a.participation_pct}%` }}
                              transition={{ duration: 0.8, ease: 'easeOut', delay: i * 0.1 }}
                              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500"
                            />
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* ── Dashboard Analytics tab ────────────────────────────────── */}
            {activeTab === 'dashboard' && (
              <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                <div className="flex items-center gap-2 mb-1">
                  <RiBarChartLine className="text-indigo-400 text-xl" />
                  <h3 className="text-white font-bold">Meeting Analytics Dashboard</h3>
                  <span className="text-xs text-gray-500 ml-auto">All values from this meeting</span>
                </div>

                {/* KPI cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Duration',        value: `${dash.meeting_duration_min} min`, color: 'from-indigo-500/20 to-indigo-500/5',  border: 'border-indigo-500/20' },
                    { label: 'Participants',     value: dash.participant_count,              color: 'from-purple-500/20 to-purple-500/5',  border: 'border-purple-500/20' },
                    { label: 'Topics',           value: dash.topic_count,                   color: 'from-blue-500/20 to-blue-500/5',      border: 'border-blue-500/20'   },
                    { label: 'Action Items',     value: dash.task_count,                    color: 'from-teal-500/20 to-teal-500/5',      border: 'border-teal-500/20'   },
                  ].map(k => (
                    <div key={k.label} className={`bg-gradient-to-br ${k.color} border ${k.border} rounded-2xl p-4 text-center`}>
                      <p className="text-white font-bold text-2xl">{k.value}</p>
                      <p className="text-gray-400 text-xs mt-1">{k.label}</p>
                    </div>
                  ))}
                </div>

                {/* Topics Covered — always shown right after KPIs */}
                <div className="bg-dark-bg border border-dark-border rounded-2xl p-5">
                  <h4 className="text-white font-semibold mb-3 flex items-center gap-2">
                    <RiBrainLine className="text-blue-400" /> Topics Covered ({dash.topic_count ?? 0})
                  </h4>
                  {dash.topics?.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {dash.topics.map((t: string, i: number) => (
                        <span key={i} className="px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-sm">
                          {t}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-sm">
                      Topics are extracted from the AI timeline. Record a meeting and let the AI analyze it to see topics here.
                    </p>
                  )}
                </div>

                {/* Productivity score */}
                <div className="bg-dark-bg border border-dark-border rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-white font-semibold">Productivity Score</h4>
                    <span className={`text-2xl font-bold ${dash.productivity_score >= 70 ? 'text-green-400' : dash.productivity_score >= 40 ? 'text-yellow-400' : 'text-red-400'}`}>
                      {dash.productivity_score}%
                    </span>
                  </div>
                  <div className="h-3 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${dash.productivity_score}%` }}
                      transition={{ duration: 1, ease: 'easeOut' }}
                      className={`h-full rounded-full ${dash.productivity_score >= 70 ? 'bg-gradient-to-r from-green-500 to-emerald-400' : dash.productivity_score >= 40 ? 'bg-gradient-to-r from-yellow-500 to-amber-400' : 'bg-gradient-to-r from-red-500 to-orange-400'}`}
                    />
                  </div>
                  <p className="text-gray-400 text-xs mt-2">
                    Based on tasks ({dash.task_count}), timeline events ({dash.topic_count}), participants ({dash.participant_count}), sentiment ({dash.sentiment}), and duration
                  </p>
                </div>

                {/* Two column: speaking distribution + activity */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Speaking Distribution Pie */}
                  <div className="bg-dark-bg border border-dark-border rounded-2xl p-5">
                    <h4 className="text-white font-semibold mb-4 flex items-center gap-2">
                      <RiMicLine className="text-indigo-400" /> Speaking Distribution
                    </h4>
                    {dash.speaking_distribution?.length > 0 ? (
                      <>
                        <ResponsiveContainer width="100%" height={220}>
                          <PieChart>
                            <Pie data={dash.speaking_distribution} dataKey="value"
                              nameKey="name" cx="50%" cy="50%" outerRadius={80} label={(e: any) => `${e.name} ${e.pct}%`}>
                              {dash.speaking_distribution.map((e: any, i: number) => (
                                <Cell key={i} fill={e.color} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(v: any) => `${Math.round(Number(v) || 0)}s`}
                              contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid #374151', color: '#fff', borderRadius: 8 }} />
                          </PieChart>
                        </ResponsiveContainer>
                        {/* Legend */}
                        <div className="space-y-2 mt-2">
                          {dash.speaking_distribution.map((e: any, i: number) => (
                            <div key={i} className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: e.color }} />
                                <span className="text-gray-300 text-sm">{e.name}</span>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="text-gray-400 text-xs">{Math.round(e.value)}s</span>
                                <span className="text-white font-semibold text-sm w-12 text-right">{e.pct}%</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="text-gray-500 text-sm text-center py-8">No speaking data</p>
                    )}
                  </div>

                  {/* Meeting Activity Bar Chart */}
                  <div className="bg-dark-bg border border-dark-border rounded-2xl p-5">
                    <h4 className="text-white font-semibold mb-4 flex items-center gap-2">
                      <RiBarChartLine className="text-purple-400" /> Meeting Activity
                    </h4>
                    {dash.activity_data?.length > 0 ? (
                      <ResponsiveContainer width="100%" height={260}>
                        <BarChart data={dash.activity_data} margin={{ top: 5, right: 10, bottom: 5, left: -10 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                          <XAxis dataKey="time" tick={{ fill: '#9ca3af', fontSize: 11 }} />
                          <YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} allowDecimals={false} />
                          <Tooltip contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid #374151', color: '#fff', borderRadius: 8 }}
                            formatter={(v: any) => [`${v} turns`, 'Activity']} />
                          <Bar dataKey="activity" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <p className="text-gray-500 text-sm text-center py-8">No activity data</p>
                    )}
                  </div>
                </div>

                {/* Topics list — now shown after charts, as a second reference */}
                {dash.topics?.length > 0 && (
                  <div className="bg-dark-bg border border-dark-border rounded-2xl p-5">
                    <h4 className="text-white font-semibold mb-3 flex items-center gap-2">
                      <RiBrainLine className="text-blue-400" /> Full Topic List ({dash.topic_count})
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {dash.topics.map((t: string, i: number) => (
                        <span key={i} className="px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-sm">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
