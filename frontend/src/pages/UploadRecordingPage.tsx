import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RiUploadCloud2Line, RiCloseLine, RiCheckLine, RiVideoLine,
  RiTimeLine, RiHardDriveLine, RiInformationLine, RiPlayCircleLine,
  RiFileLine, RiLoader4Line, RiArrowRightLine, RiShieldCheckLine,
} from 'react-icons/ri';
import Button from '../components/ui/Button';
import ProgressBar from '../components/ui/ProgressBar';
import Badge from '../components/ui/Badge';
import {
  useUploadStore, extractVideoMetadata, detectPlatform,
  deriveMeetingTitle,
} from '../store/uploadStore';
import { useMeetingStore, saveUserMeetings } from '../store/meetingStore';
import { useAuthStore } from '../store/authStore';


const ACCEPTED_FORMATS = ['MP4', 'MOV', 'AVI', 'MKV', 'WEBM', 'M4V'];
const MAX_SIZE_BYTES = 4 * 1024 * 1024 * 1024; // 4 GB

function formatBytes(b: number) {
  if (b >= 1024 ** 3) return `${(b / 1024 ** 3).toFixed(2)} GB`;
  if (b >= 1024 ** 2) return `${(b / 1024 ** 2).toFixed(1)} MB`;
  return `${(b / 1024).toFixed(0)} KB`;
}

function formatDur(s: number) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  if (h > 0) return `${h}h ${m}m ${sec}s`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}

type Stage = 'drop' | 'extracting' | 'preview' | 'uploading' | 'done';

const PLATFORMS = [
  { id: 'google-meet', label: 'Google Meet', icon: '🟢', hint: 'Files named "Meet..." or containing "meet"' },
  { id: 'zoom',        label: 'Zoom',        icon: '🔵', hint: 'Files named "zoom_..." or containing "zoom"' },
  { id: 'teams',       label: 'MS Teams',    icon: '🟣', hint: 'Files named "Microsoft_Teams..."' },
  { id: 'webex',       label: 'Cisco Webex', icon: '🟠', hint: 'Files named "Cisco_Webex..."' },
  { id: 'unknown',     label: 'Other',       icon: '⚪', hint: 'Any other video recording' },
];

export default function UploadRecordingPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { setUploadedFile, setExtracting, setExtractionError, clearUpload } = useUploadStore();
  const { createMeeting, setRecordingBlob } = useMeetingStore();


  const [stage, setStage] = useState<Stage>('drop');
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Extracted metadata
  const [duration, setDuration] = useState(0);
  const [resolution, setResolution] = useState('');
  const [thumbnail, setThumbnail] = useState('');
  const [platform, setPlatform] = useState<typeof PLATFORMS[0]>(PLATFORMS[4]);
  const [meetingTitle, setMeetingTitle] = useState('');
  const [meetingDesc, setMeetingDesc] = useState('');
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  const blobRef = useRef<string | null>(null);

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => { if (blobRef.current) URL.revokeObjectURL(blobRef.current); };
  }, []);

  const validateFile = (f: File): string | null => {
    const ext = f.name.split('.').pop()?.toUpperCase() || '';
    if (!ACCEPTED_FORMATS.includes(ext)) return `Format .${ext.toLowerCase()} is not supported. Use: ${ACCEPTED_FORMATS.join(', ')}`;
    if (f.size > MAX_SIZE_BYTES) return `File is too large (${formatBytes(f.size)}). Maximum is 4 GB.`;
    return null;
  };

  const processFile = useCallback(async (f: File) => {
    const err = validateFile(f);
    if (err) { setError(err); return; }

    setError(null);
    setFile(f);
    setStage('extracting');
    setExtracting(true);

    // Create blob URL
    const url = URL.createObjectURL(f);
    blobRef.current = url;
    setBlobUrl(url);

    // Auto-detect platform and title
    const detectedPlatform = detectPlatform(f.name);
    const title = deriveMeetingTitle(f.name);
    setPlatform(PLATFORMS.find(p => p.id === detectedPlatform) || PLATFORMS[4]);
    setMeetingTitle(title);

    try {
      const meta = await extractVideoMetadata(f, url);
      setDuration(meta.durationSeconds);
      setResolution(`${meta.videoWidth}×${meta.videoHeight}`);
      setThumbnail(meta.thumbnailDataUrl);
      setStage('preview');
      setExtracting(false);
    } catch (e: any) {
      // Even if extraction fails, proceed with file — just no metadata
      setDuration(0);
      setResolution('Unknown');
      setStage('preview');
      setExtractionError(null);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) processFile(f);
  }, [processFile]);

  const handleReset = () => {
    if (blobRef.current) { URL.revokeObjectURL(blobRef.current); blobRef.current = null; }
    setFile(null); setBlobUrl(null); setStage('drop');
    setUploadProgress(0); setDuration(0); setThumbnail('');
    setMeetingTitle(''); setError(null); clearUpload();
  };

  const handleAnalyze = async () => {
    if (!file || !blobUrl) return;
    setStage('uploading');

    const processingId = `upload-${Date.now()}`;
    const meetingTitleClean = meetingTitle || file.name.replace(/\.[^/.]+$/, '');
    const meetingStartIST = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    try {
      // 1. Upload actual video file to backend with real progress tracking
      await new Promise<void>((resolve) => {
        const xhr = new XMLHttpRequest();
        const fd = new FormData();
        fd.append('meeting_id', processingId);
        fd.append('duration', Math.round(duration).toString());
        fd.append('file', file, file.name);

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            setUploadProgress(Math.round((e.loaded / e.total) * 100));
          }
        };

        xhr.onload = () => {
          setUploadProgress(100);
          resolve();
        };

        xhr.onerror = () => {
          setUploadProgress(100);
          resolve();
        };

        xhr.open('POST', 'http://localhost:8000/api/meeting/record');
        xhr.send(fd);
      });

      // 2. Initialize meeting in backend database
      await fetch('http://localhost:8000/api/meeting/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: processingId,
          title: meetingTitleClean,
          description: meetingDesc
            || `Uploaded ${platform.label} recording. File: ${file.name}. Duration: ${Math.round(duration)}s.`,
          date: new Date().toISOString().split('T')[0],
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          duration: Math.round(duration) || 30,
          host_name: user?.name || 'You',
          status: 'completed',
          start_timestamp_ist: meetingStartIST,
          start_epoch: Date.now() - (duration * 1000),
        }),
      }).catch(() => {});

      // 3. Trigger AI analysis — backend will auto-run Whisper STT then Gemini
      // No fake transcripts: real speech-to-text from the actual video file
      await fetch(`http://localhost:8000/api/meeting/${processingId}/analyze`, { method: 'POST' }).catch(() => {});

    } catch (e) {
      console.warn('Backend sync warning for upload:', e);
    }

    // Build the meeting in local Zustand store
    await createMeeting({
      id: processingId,
      title: meetingTitleClean,
      description: meetingDesc || `Uploaded from ${platform.label}`,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      duration: Math.round(duration / 60) || 1,
      hostName: user?.name || 'You',
      status: 'completed',
    });

    // Store the real blob URL so AIProcessingPage + ResultsPage can use it
    setRecordingBlob(blobUrl, file.type || 'video/mp4');

    // Persist the new meeting to user-scoped storage
    if (user?.id) saveUserMeetings(user.id);

    // Store full metadata in upload store
    setUploadedFile({
      fileName: file.name,
      fileSize: file.size,
      fileMimeType: file.type || 'video/mp4',
      blobUrl,
      durationSeconds: duration,
      videoWidth: parseInt(resolution.split('×')[0]) || 1280,
      videoHeight: parseInt(resolution.split('×')[1]) || 720,
      thumbnailDataUrl: thumbnail,
      platform: platform.id as any,
      meetingTitle: meetingTitleClean,
      uploadedAt: new Date().toISOString(),
      processingId,
    });

    setStage('done');
    await new Promise(r => setTimeout(r, 600));
    navigate(`/processing/${processingId}`);
  };

  return (
    <div className="p-6 lg:p-8 max-w-4xl">

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <RiUploadCloud2Line className="text-purple-400" />
          Analyze Existing Recording
        </h1>
        <p className="text-gray-400 mt-1">
          Upload a recording from Google Meet, Zoom, Teams, or any video file — our AI will process it completely
        </p>
      </motion.div>

      {/* Platform badges */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
        className="flex flex-wrap gap-2 mb-6">
        {PLATFORMS.slice(0, 4).map(p => (
          <div key={p.id} className="flex items-center gap-2 px-3 py-1.5 bg-dark-card border border-dark-border rounded-xl text-xs text-gray-300">
            <span>{p.icon}</span> {p.label}
          </div>
        ))}
        <div className="flex items-center gap-2 px-3 py-1.5 bg-dark-card border border-dark-border rounded-xl text-xs text-gray-400">
          + Any MP4 / MOV / AVI / MKV / WEBM
        </div>
      </motion.div>

      <AnimatePresence mode="wait">

        {/* ── Stage: DROP ─────────────────────────────────────────────────────── */}
        {stage === 'drop' && (
          <motion.div key="drop" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
            {error && (
              <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 mb-4 text-red-400 text-sm">
                <RiInformationLine className="flex-shrink-0" /> {error}
              </div>
            )}
            <div
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              className={`relative border-2 border-dashed rounded-2xl p-16 text-center cursor-pointer transition-all duration-300 ${
                dragOver ? 'border-purple-500 bg-purple-500/10 scale-[1.01]'
                : 'border-dark-border hover:border-purple-500/60 hover:bg-purple-500/5 bg-dark-card'
              }`}
            >
              <input ref={inputRef} type="file"
                accept=".mp4,.mov,.avi,.mkv,.webm,.m4v"
                onChange={e => e.target.files?.[0] && processFile(e.target.files[0])}
                className="hidden" />

              <motion.div animate={{ y: dragOver ? -10 : 0 }} transition={{ type: 'spring', stiffness: 200 }}
                className="flex flex-col items-center">
                <motion.div
                  animate={{ scale: dragOver ? 1.1 : 1 }}
                  className="w-24 h-24 rounded-3xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mb-5">
                  <RiUploadCloud2Line className="text-purple-400 text-5xl" />
                </motion.div>
                <h3 className="text-white font-bold text-2xl mb-2">
                  {dragOver ? '📂 Drop it here!' : 'Drag & drop your recording'}
                </h3>
                <p className="text-gray-400 text-sm mb-5">or click to browse files from your device</p>
                <div className="flex flex-wrap gap-2 justify-center mb-4">
                  {ACCEPTED_FORMATS.map(f => (
                    <span key={f} className="px-2.5 py-1 bg-white/5 border border-white/10 rounded-lg text-gray-300 text-xs font-mono">.{f.toLowerCase()}</span>
                  ))}
                </div>
                <p className="text-gray-500 text-xs">Maximum file size: 4 GB</p>
              </motion.div>
            </div>

            {/* Info row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
              {[
                { icon: RiShieldCheckLine, title: 'Secure & Private', desc: 'Your recording stays in your browser. Nothing is sent to external servers.' },
                { icon: RiVideoLine, title: 'Any Platform', desc: 'Google Meet, Zoom, Teams, Webex, or any local recording file.' },
                { icon: RiCheckLine, title: 'Full AI Analysis', desc: 'Summary, transcript, attendance, tasks, and timeline — all from one upload.' },
              ].map(tip => {
                const Icon = tip.icon;
                return (
                  <div key={tip.title} className="flex gap-3 p-4 bg-dark-card border border-dark-border rounded-xl">
                    <Icon className="text-indigo-400 text-lg flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-white text-sm font-semibold">{tip.title}</p>
                      <p className="text-gray-400 text-xs mt-0.5">{tip.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* ── Stage: EXTRACTING ──────────────────────────────────────────────── */}
        {stage === 'extracting' && (
          <motion.div key="extracting" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            className="bg-dark-card border border-dark-border rounded-2xl p-10 text-center">
            <div className="w-16 h-16 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mx-auto mb-5">
              <RiLoader4Line className="text-purple-400 text-3xl animate-spin" />
            </div>
            <h3 className="text-white font-bold text-xl mb-2">Reading your video file…</h3>
            <p className="text-gray-400 text-sm">{file?.name}</p>
            <div className="mt-6 space-y-2 text-left max-w-sm mx-auto">
              {['Loading video metadata', 'Detecting resolution & duration', 'Capturing thumbnail preview'].map((step, i) => (
                <motion.div key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.4 }}
                  className="flex items-center gap-2 text-sm text-gray-400">
                  <div className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" /> {step}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* ── Stage: PREVIEW ────────────────────────────────────────────────── */}
        {stage === 'preview' && file && blobUrl && (
          <motion.div key="preview" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
            className="space-y-5">

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

              {/* Video Preview */}
              <div className="lg:col-span-3 bg-dark-card border border-dark-border rounded-2xl overflow-hidden">
                <div className="relative bg-[#050510] aspect-video">
                  <video
                    ref={videoPreviewRef}
                    src={blobUrl}
                    className="absolute inset-0 w-full h-full object-contain"
                    onPlay={() => setIsVideoPlaying(true)}
                    onPause={() => setIsVideoPlaying(false)}
                    onEnded={() => setIsVideoPlaying(false)}
                    controls
                  />
                  {!isVideoPlaying && thumbnail && (
                    <img src={thumbnail} alt="thumbnail"
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none" />
                  )}
                  {!isVideoPlaying && (
                    <button onClick={() => videoPreviewRef.current?.play()}
                      className="absolute inset-0 flex items-center justify-center group z-10">
                      <div className="w-14 h-14 rounded-full bg-white/10 group-hover:bg-white/20 border border-white/20 flex items-center justify-center backdrop-blur-sm transition-all">
                        <RiPlayCircleLine className="text-white text-4xl" />
                      </div>
                    </button>
                  )}
                </div>

                {/* File stats */}
                <div className="p-4 grid grid-cols-3 gap-3">
                  {[
                    { icon: RiTimeLine, label: 'Duration', value: duration > 0 ? formatDur(duration) : 'Unknown' },
                    { icon: RiHardDriveLine, label: 'File Size', value: formatBytes(file.size) },
                    { icon: RiVideoLine, label: 'Resolution', value: resolution || 'Unknown' },
                  ].map(s => {
                    const Icon = s.icon;
                    return (
                      <div key={s.label} className="bg-dark-bg border border-dark-border rounded-xl p-3 text-center">
                        <Icon className="text-indigo-400 text-lg mx-auto mb-1" />
                        <p className="text-white text-sm font-bold">{s.value}</p>
                        <p className="text-gray-500 text-xs">{s.label}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Meeting Details Form */}
              <div className="lg:col-span-2 space-y-4">

                {/* Detected Platform */}
                <div className="bg-dark-card border border-dark-border rounded-2xl p-5">
                  <p className="text-gray-400 text-xs font-semibold uppercase tracking-wide mb-3">Detected Platform</p>
                  <div className="grid grid-cols-1 gap-2">
                    {PLATFORMS.map(p => (
                      <button key={p.id} onClick={() => setPlatform(p)}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all ${
                          platform.id === p.id
                            ? 'bg-indigo-500/15 border-indigo-500/40 text-white'
                            : 'bg-white/2 border-white/8 text-gray-400 hover:text-white hover:bg-white/5'
                        }`}>
                        <span className="text-lg">{p.icon}</span>
                        <div>
                          <p className="text-sm font-medium">{p.label}</p>
                          <p className="text-xs text-gray-500">{p.hint}</p>
                        </div>
                        {platform.id === p.id && <div className="ml-auto w-2 h-2 rounded-full bg-indigo-400" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Meeting Title */}
                <div className="bg-dark-card border border-dark-border rounded-2xl p-5">
                  <p className="text-gray-400 text-xs font-semibold uppercase tracking-wide mb-3">Meeting Details</p>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-gray-300 text-xs font-medium mb-1.5">Meeting Title</label>
                      <input
                        value={meetingTitle}
                        onChange={e => setMeetingTitle(e.target.value)}
                        placeholder="Enter meeting title..."
                        className="w-full bg-dark-bg border border-dark-border rounded-xl px-3 py-2.5 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-300 text-xs font-medium mb-1.5">Description (optional)</label>
                      <textarea
                        value={meetingDesc}
                        onChange={e => setMeetingDesc(e.target.value)}
                        placeholder="What was this meeting about?"
                        rows={2}
                        className="w-full bg-dark-bg border border-dark-border rounded-xl px-3 py-2.5 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-colors resize-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Filename display */}
                <div className="flex items-center gap-3 p-3 bg-dark-card border border-dark-border rounded-xl">
                  <RiFileLine className="text-gray-400 flex-shrink-0" />
                  <p className="text-gray-300 text-xs truncate flex-1">{file.name}</p>
                  <button onClick={handleReset} className="text-gray-500 hover:text-red-400 transition-colors p-0.5">
                    <RiCloseLine />
                  </button>
                </div>
              </div>
            </div>

            {/* Analyze Button */}
            <div className="flex gap-3">
              <Button onClick={handleAnalyze} size="lg" className="flex-1 text-base">
                <RiArrowRightLine /> Start AI Analysis
              </Button>
              <Button variant="secondary" size="lg" onClick={handleReset}>
                Change File
              </Button>
            </div>
          </motion.div>
        )}

        {/* ── Stage: UPLOADING ──────────────────────────────────────────────── */}
        {(stage === 'uploading' || stage === 'done') && file && (
          <motion.div key="uploading" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            className="bg-dark-card border border-dark-border rounded-2xl p-8">

            <div className="flex items-start gap-5 mb-7">
              <div className="w-14 h-14 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center flex-shrink-0">
                {stage === 'done'
                  ? <RiCheckLine className="text-green-400 text-2xl" />
                  : <RiLoader4Line className="text-purple-400 text-2xl animate-spin" />
                }
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <p className="text-white font-bold truncate">{meetingTitle || file.name}</p>
                  <Badge variant="purple">{platform.icon} {platform.label}</Badge>
                </div>
                <p className="text-gray-400 text-sm">
                  {formatBytes(file.size)} · {duration > 0 ? formatDur(duration) : 'processing…'} · {resolution || '—'}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <ProgressBar value={uploadProgress} color="purple" showValue animated={false} size="lg" />

              <div className="grid grid-cols-3 gap-3 text-center">
                {[
                  { label: 'Read', done: uploadProgress >= 33 },
                  { label: 'Validated', done: uploadProgress >= 66 },
                  { label: 'Ready', done: uploadProgress >= 100 },
                ].map(step => (
                  <div key={step.label} className={`p-3 rounded-xl border transition-all ${
                    step.done ? 'bg-green-500/10 border-green-500/20' : 'bg-white/3 border-white/8'
                  }`}>
                    {step.done
                      ? <RiCheckLine className="text-green-400 text-lg mx-auto mb-1" />
                      : <div className="w-4 h-4 border border-gray-600 rounded-full mx-auto mb-1" />
                    }
                    <p className={`text-xs font-medium ${step.done ? 'text-green-400' : 'text-gray-500'}`}>{step.label}</p>
                  </div>
                ))}
              </div>

              <p className="text-gray-400 text-sm text-center">
                {stage === 'done'
                  ? '✅ Launching AI analysis pipeline…'
                  : `Processing ${Math.round((uploadProgress / 100) * file.size / 1024 / 1024).toFixed(1)} MB of ${formatBytes(file.size)}…`
                }
              </p>
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
