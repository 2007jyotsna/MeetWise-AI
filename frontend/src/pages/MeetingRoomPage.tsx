import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RiMicLine, RiMicOffLine, RiCameraLine, RiCameraOffLine,
  RiComputerLine, RiChat3Line, RiGroupLine,
  RiPhoneLine, RiCloseLine, RiSendPlane2Line,
  RiUserAddLine, RiCheckLine, RiShareLine,
  RiClosedCaptioningLine, RiEmotionLine, RiMoreLine,
  RiSettings3Line, RiTranslate2,
} from 'react-icons/ri';
import { useMeetingStore } from '../store/meetingStore';
import { useAuthStore } from '../store/authStore';
import { formatDuration, getInitials, getAvatarColor, copyToClipboard } from '../utils/helpers';

declare global {
  interface Window { SpeechRecognition: any; webkitSpeechRecognition: any; }
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const SPEAKING_CYCLE_MS = 3000;

type Lang = 'en-US' | 'ta-IN' | 'te-IN' | 'ml-IN';
const LANGS: { code: Lang; label: string }[] = [
  { code: 'en-US', label: 'English' },
  { code: 'ta-IN', label: 'Tamil' },
  { code: 'te-IN', label: 'Telugu' },
  { code: 'ml-IN', label: 'Malayalam' },
];

export default function MeetingRoomPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const store = useMeetingStore();

  // ── UI state ──────────────────────────────────────────────────────────────
  const [chatOpen,         setChatOpen]         = useState(false);
  const [participantsOpen, setParticipantsOpen] = useState(false);
  const [transcriptOpen,   setTranscriptOpen]   = useState(false);
  const [captionOpen,      setCaptionOpen]       = useState(false);
  const [captionLang,      setCaptionLang]       = useState<Lang>('en-US');
  const [captionLines,     setCaptionLines]      = useState<{ speaker: string; text: string }[]>([]);
  const [interimCaption,   setInterimCaption]    = useState('');
  const [langMenuOpen,     setLangMenuOpen]      = useState(false);
  const [emojiPickerOpen,  setEmojiPickerOpen]   = useState(false);
  const [floatingEmojis,   setFloatingEmojis]    = useState<{ id: number; emoji: string }[]>([]);
  const [screenSharing,    setScreenSharing]     = useState(false);
  const [copiedLink,       setCopiedLink]        = useState(false);
  const [chatInput,        setChatInput]         = useState('');
  const [activeSpeakerIds, setActiveSpeakerIds]  = useState<string[]>([]);
  // Current time display in top-left (Google Meet style)
  const [clockStr,         setClockStr]          = useState('');
  // Raise hand — Google Meet style toggle
  const [handRaised,       setHandRaised]        = useState(false);
  const [handRaisedAt,     setHandRaisedAt]      = useState<number | null>(null);
  // More options menu
  const [moreMenuOpen,     setMoreMenuOpen]      = useState(false);
  // Settings menu
  const [settingsOpen,     setSettingsOpen]      = useState(false);
  // Recording quality
  const [recordingQuality, setRecordingQuality]  = useState<'hd' | 'sd'>('hd');
  // Noise cancellation toggle (visual)
  const [noiseCancellation,setNoiseCancellation] = useState(true);
  // Background blur (visual)
  const [bgBlur,           setBgBlur]            = useState(false);

  // ── Refs ──────────────────────────────────────────────────────────────────
  const mediaRecorderRef  = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordedBlobRef   = useRef<Blob | null>(null);   // holds actual Blob after stop
  const recordedMimeRef   = useRef<string>('video/webm');
  const localStreamRef    = useRef<MediaStream | null>(null);
  const localVideoRef     = useRef<HTMLVideoElement>(null);
  const chatEndRef        = useRef<HTMLDivElement>(null);
  const transcriptEndRef  = useRef<HTMLDivElement>(null);
  const audioCtxRef       = useRef<AudioContext | null>(null);
  const analyserRef       = useRef<AnalyserNode | null>(null);
  const volIntervalRef    = useRef<number | null>(null);
  const masterTickRef     = useRef<ReturnType<typeof setInterval> | null>(null);
  const speakCycleRef     = useRef<ReturnType<typeof setInterval> | null>(null);
  const clockRef          = useRef<ReturnType<typeof setInterval> | null>(null);

  const {
    activeMeeting, recordingSeconds, isRecording,
    liveParticipants, liveChat, toggleMute, toggleCamera,
    sendChatMessage, openMeeting, getMeetingById,
    startRecording, stopRecording, tickMeeting, tickRecording,
    tickSpeaking, finalizeSession, setRecordingBlob,
    pendingRequests, admitParticipant, denyParticipant,
  } = store;

  const me           = liveParticipants.find(p => p.id === 'me');
  const activePending = pendingRequests.filter(r => r.status === 'pending');

  // ── Clock ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    const tick = () => setClockStr(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    tick();
    clockRef.current = setInterval(tick, 10000);
    return () => { if (clockRef.current) clearInterval(clockRef.current); };
  }, []);

  // ── Open meeting on mount ─────────────────────────────────────────────────
  useEffect(() => {
    const meeting = getMeetingById(id || '') || {
      id: id || 'meet-live', title: 'Live Meeting', description: '',
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      duration: 0, hostId: 'user-1', hostName: user?.name || 'You',
      participants: [], status: 'live' as const, createdAt: new Date().toISOString(),
    };
    openMeeting(meeting, user?.name || 'You');
    masterTickRef.current = setInterval(() => { tickMeeting(); tickRecording(); }, 1000);
    return () => {
      if (masterTickRef.current)  clearInterval(masterTickRef.current);
      if (speakCycleRef.current)  clearInterval(speakCycleRef.current);
      if (localStreamRef.current) localStreamRef.current.getTracks().forEach(t => t.stop());
    };
  }, []);

  // ── Speaking simulation ───────────────────────────────────────────────────
  useEffect(() => {
    if (!liveParticipants.length) return;
    speakCycleRef.current = setInterval(() => {
      const unmuted = liveParticipants.filter(p => !p.isMuted && p.id !== 'me');
      let speaking: string[] = [...activeSpeakerIds.filter(i => i === 'me')];
      if (unmuted.length) {
        const count = Math.min(Math.ceil(Math.random() * 2), unmuted.length);
        speaking = [...speaking, ...[...unmuted].sort(() => Math.random() - .5).slice(0, count).map(p => p.id)];
      }
      setActiveSpeakerIds(speaking as any);
      tickSpeaking(speaking);
    }, SPEAKING_CYCLE_MS);
    return () => { if (speakCycleRef.current) clearInterval(speakCycleRef.current); };
  }, [liveParticipants.length, activeSpeakerIds]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [liveChat]);
  useEffect(() => { transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [store.liveTranscript]);

  // ── Speech Recognition — single instance, user-selected language ────────
  // Uses ONE SR instance at a time (browsers block multiple simultaneous ones).
  // Default: English. User switches via the language dropdown top-left.
  const srRef = useRef<any>(null);

  // Translation state
  const [translationOpen, setTranslationOpen] = useState(false);
  const [translateTo,     setTranslateTo]     = useState<Lang>('en-US');
  const [translatedLines, setTranslatedLines] = useState<{ speaker: string; original: string; translated: string }[]>([]);

  // ── Translate via Gemini backend ─────────────────────────────────────────
  const translateText = useCallback(async (text: string, targetLang: Lang): Promise<string> => {
    if (!text.trim()) return text;
    const langMap: Record<Lang, string> = { 'en-US': 'English', 'te-IN': 'Telugu', 'ta-IN': 'Tamil', 'ml-IN': 'Malayalam' };
    const langName = langMap[targetLang] || 'English';
    try {
      const res  = await fetch('http://localhost:8000/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, target_language: langName }),
      });
      const data = await res.json();
      return data.translated || text;
    } catch { return text; }
  }, []);

  // ── Start/restart SR when caption toggled or language changed ────────────
  useEffect(() => {
    // Stop any existing instance cleanly
    if (srRef.current) {
      srRef.current.onend    = null;
      srRef.current.onerror  = null;
      srRef.current.onresult = null;
      try { srRef.current.stop(); } catch {}
      srRef.current = null;
    }
    setInterimCaption('');

    if (!captionOpen || !SR) return;

    const rec = new SR();
    rec.continuous     = true;
    rec.interimResults = true;
    rec.lang           = captionLang; // Listen in the user-selected language

    rec.onresult = async (e: any) => {
      // 1. Microphone check: do not transcribe if muted
      const isMuted = useMeetingStore.getState().liveParticipants.find(p => p.id === 'me')?.isMuted;
      if (isMuted) return;

      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const transcript = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          const text    = transcript.trim();
          if (!text) continue;
          const ts      = useMeetingStore.getState().meetingSeconds;
          const speaker = user?.name || 'You';

          // 2. Dynamic Live Translation for captions
          // If the user spoke in a non-English language, translate it to English for everyone
          let finalTranslatedText = text;
          if (captionLang !== 'en-US') {
            finalTranslatedText = await translateText(text, 'en-US');
          }
          const finalCaption = finalTranslatedText;

          // Save to transcript store
          useMeetingStore.getState().addTranscriptLine({
            speakerName:        speaker,
            originalText:       text,
            originalLanguage:   captionLang,
            translatedText:     finalTranslatedText,
            translatedLanguage: 'en-US',
            timestamp:          ts,
            recordedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          });

          // Show caption
          setCaptionLines(prev => [...prev.slice(-2), { speaker, text: finalCaption }]);
          setInterimCaption('');

          // Live translation if panel open
          if (translationOpen) {
            const translated = await translateText(text, translateTo);
            setTranslatedLines(prev => [...prev.slice(-4), { speaker, original: text, translated }]);
          }
        } else {
          interim += transcript;
        }
      }
      if (interim) setInterimCaption(interim);
    };

    rec.onerror = (e: any) => {
      if (e.error === 'not-allowed') {
        setCaptionLines([{ speaker: 'System', text: '⚠️ Microphone access denied. Please allow mic permission in your browser and try again.' }]);
        return;
      }
      if (e.error === 'language-not-supported') {
        const langLabel = LANGS.find(l => l.code === captionLang)?.label || captionLang;
        setCaptionLines([{ speaker: 'System', text: `⚠️ ${langLabel} transcription is not supported in this browser. Please use Google Chrome and ensure you have an active internet connection.` }]);
        return;
      }
      if (e.error === 'service-not-allowed' || e.error === 'network') {
        setCaptionLines([{ speaker: 'System', text: '⚠️ Speech service unavailable. Check your internet connection and try again.' }]);
        setTimeout(() => { try { if (srRef.current === rec) rec.start(); } catch {} }, 2000);
        return;
      }
      if (e.error !== 'aborted') {
        // Auto-restart on no-speech or other errors
        setTimeout(() => { try { if (srRef.current === rec) rec.start(); } catch {} }, e.error === 'no-speech' ? 300 : 800);
      }
    };

    rec.onend = () => {
      // Keep alive while captions are open
      if (captionOpen && srRef.current === rec) {
        try { rec.start(); } catch {}
      }
    };

    srRef.current = rec;
    try { rec.start(); } catch (err) {
      console.error('SR start failed:', err);
    }

    return () => {
      if (srRef.current) {
        srRef.current.onend   = null;
        srRef.current.onerror = null;
        try { srRef.current.stop(); } catch {}
        srRef.current = null;
      }
      setInterimCaption('');
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [captionOpen, captionLang]);

  // Reset translation lines when target language changes
  useEffect(() => { setTranslatedLines([]); }, [translateTo]);

  const startLocalStream = useCallback(async () => {
    const joinMode = sessionStorage.getItem('joinMode');
    sessionStorage.removeItem('joinMode'); // Clear it so subsequent calls act normally
    
    if (joinMode === 'companion') {
      const s = useMeetingStore.getState();
      const p = s.liveParticipants.find(x => x.id === 'me');
      if (p && !p.isMuted) s.toggleMute('me');
      if (p && p.isCameraOn) s.toggleCamera('me');
      return;
    }

    try {
      let stream: MediaStream;
      if (joinMode === 'present') {
        const s = useMeetingStore.getState();
        const p = s.liveParticipants.find(x => x.id === 'me');
        if (p && !p.isMuted) s.toggleMute('me');
        
        stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        setScreenSharing(true);
        stream.getVideoTracks()[0].onended = () => { setScreenSharing(false); startLocalStream(); };
      } else {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 48000 },
        });
      }

      localStreamRef.current = stream;
      if (localVideoRef.current) { localVideoRef.current.srcObject = stream; localVideoRef.current.play().catch(() => {}); }
      
      if (joinMode !== 'present') {
        audioCtxRef.current  = new (window.AudioContext || (window as any).webkitAudioContext)();
        analyserRef.current  = audioCtxRef.current.createAnalyser();
        audioCtxRef.current.createMediaStreamSource(stream).connect(analyserRef.current);
        analyserRef.current.fftSize = 256;
        const buf = new Uint8Array(analyserRef.current.frequencyBinCount);
        volIntervalRef.current = window.setInterval(() => {
          if (!analyserRef.current || useMeetingStore.getState().liveParticipants.find(p => p.id === 'me')?.isMuted)
            return setActiveSpeakerIds(p => p.filter(i => i !== 'me'));
          analyserRef.current.getByteFrequencyData(buf);
          const avg = buf.reduce((a, b) => a + b, 0) / buf.length;
          setActiveSpeakerIds(p => avg > 20 ? (p.includes('me') ? p : [...p, 'me']) : p.filter(i => i !== 'me'));
        }, 200);
      }
    } catch (err: any) {
      // Permission denied — silently fail, video/audio won't work
    }
  }, []);

  useEffect(() => {
    startLocalStream();
    return () => {
      if (volIntervalRef.current) clearInterval(volIntervalRef.current);
      audioCtxRef.current?.close();
    };
  }, []);

  useEffect(() => {
    if (localVideoRef.current && localStreamRef.current && localVideoRef.current.srcObject !== localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
      localVideoRef.current.play().catch(() => {});
    }
  });

  // ── Recording — with full volume audio ───────────────────────────────────
  const handleStartRecording = useCallback(async () => {
    let stream = localStreamRef.current;

    // If currently screen-sharing, we must combine the screen video with a mic audio track
    // so that the recording always contains audio.
    if (screenSharing || !stream?.getAudioTracks().length) {
      try {
        const micStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 48000 },
          video: false,
        });
        if (stream) {
          // Merge mic audio into existing stream
          micStream.getAudioTracks().forEach(t => stream!.addTrack(t));
        } else {
          stream = micStream;
          localStreamRef.current = stream;
        }
      } catch {
        // Mic not available — record video only
      }
    }

    if (!stream) { startRecording(); return; }

    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ? 'video/webm;codecs=vp9,opus'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus') ? 'video/webm;codecs=vp8,opus'
      : MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : '';
    const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    recordedChunksRef.current = [];
    mr.ondataavailable = e => { if (e.data.size > 0) recordedChunksRef.current.push(e.data); };
    mr.start(1000); mediaRecorderRef.current = mr; startRecording();
  }, [startRecording, screenSharing]);


  const handleStopRecording = useCallback(() => new Promise<void>(resolve => {
    const mr = mediaRecorderRef.current;
    if (mr && mr.state !== 'inactive') {
      mr.onstop = () => {
        const mime = mr.mimeType || 'video/webm';
        const blob = new Blob(recordedChunksRef.current, { type: mime });
        recordedBlobRef.current = blob;          // keep actual Blob in ref
        recordedMimeRef.current = mime;
        setRecordingBlob(URL.createObjectURL(blob), mime);
        resolve();
      };
      mr.stop();
    } else resolve();
    stopRecording();
  }), [stopRecording, setRecordingBlob]);

  // ── End meeting → upload recording properly then navigate ───────────────
  const handleEndMeeting = useCallback(async () => {
    if (isRecording) await handleStopRecording();
    const session = finalizeSession([], []);
    const meetId  = session?.meetingId || activeMeeting?.id || 'meet-live';
    const s       = useMeetingStore.getState();

    const meetingStartIST = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
    const startEpoch      = Date.now() - (s.meetingSeconds * 1000);

    try {
      // Step 1: Init meeting
      await fetch('http://localhost:8000/api/meeting/init', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id:                  meetId,
          title:               s.activeMeeting?.title || 'Live Meeting',
          description:         s.activeMeeting?.description || '',
          date:                s.activeMeeting?.date || new Date().toISOString().split('T')[0],
          time:                s.activeMeeting?.time || '00:00',
          duration:            s.meetingSeconds,
          host_name:           user?.name || 'You',
          status:              'completed',
          start_timestamp_ist: meetingStartIST,
          start_epoch:         startEpoch,
        }),
      });

      // Step 2: Upload transcripts
      const transcripts = s.liveTranscript.map(t => ({
        meeting_id:         meetId,
        speaker_name:       t.speakerName,
        original_text:      t.originalText,
        original_language:  t.originalLanguage  || 'en-US',
        translated_text:    t.translatedText    || t.originalText,
        translated_language: t.translatedLanguage || 'en-US',
        start_time:         t.timestamp,
      }));
      if (transcripts.length > 0) {
        await fetch('http://localhost:8000/api/meeting/transcript', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify(transcripts),
        });
      }

      // Step 3: Upload recording video using the in-memory Blob directly
      // (avoids any blob URL invalidation issues after navigation)
      const recordingBlob = recordedBlobRef.current;
      if (recordingBlob && recordingBlob.size > 0) {
        const fd = new FormData();
        fd.append('meeting_id', meetId);
        fd.append('duration',   s.meetingSeconds.toString());
        fd.append('file',       recordingBlob, `${meetId}.webm`);
        await fetch('http://localhost:8000/api/meeting/record', {
          method: 'POST',
          body:   fd,
        });
      }

    } catch (err) {
      console.error('Backend sync error:', err);
    }

    // Step 4: Navigate to processing page
    navigate(`/processing/${meetId}`);

    // Step 5: Trigger AI analysis after navigation (fire-and-forget)
    fetch(`http://localhost:8000/api/meeting/${meetId}/analyze`, { method: 'POST' }).catch(() => {});

    // Step 6: Persist the completed meeting to user-scoped storage
    try {
      const { saveUserMeetings } = await import('../store/meetingStore');
      if (user?.id) saveUserMeetings(user.id);
    } catch {}

  }, [isRecording, handleStopRecording, finalizeSession, activeMeeting, navigate, user]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleToggleMic    = () => { toggleMute('me');    localStreamRef.current?.getAudioTracks().forEach(t => { t.enabled = !t.enabled; }); };
  const handleToggleCamera = () => { toggleCamera('me'); localStreamRef.current?.getVideoTracks().forEach(t => { t.enabled = !t.enabled; }); };

  const handleSendChat = () => {
    if (!chatInput.trim()) return;
    sendChatMessage({ senderId: 'me', senderName: user?.name || 'You', message: chatInput.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), type: 'text' });
    setChatInput('');
  };

  const handleCopyShareLink = async () => {
    await copyToClipboard(`${window.location.origin}/join/${activeMeeting?.meetingCode || id || 'meet-xyz'}`);
    setCopiedLink(true); setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSendEmoji = (emoji: string) => {
    setEmojiPickerOpen(false);
    const fe = { id: Date.now(), emoji };
    setFloatingEmojis(p => [...p, fe]);
    setTimeout(() => setFloatingEmojis(p => p.filter(e => e.id !== fe.id)), 3000);
    sendChatMessage({ senderId: 'me', senderName: user?.name || 'You', message: emoji,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), type: 'text' });
  };

  const handleToggleScreenShare = async () => {
    if (screenSharing) { setScreenSharing(false); startLocalStream(); return; }
    try {
      const ss    = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = ss.getVideoTracks()[0];
      track.onended = () => { setScreenSharing(false); startLocalStream(); };
      if (localStreamRef.current) {
        localStreamRef.current.getVideoTracks().forEach(t => { localStreamRef.current!.removeTrack(t); t.stop(); });
        localStreamRef.current.addTrack(track);
      }
      if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current;
      setScreenSharing(true);
    } catch {}
  };

  // ── Shared side-panel closer ──────────────────────────────────────────────
  const closeAllPanels  = () => { setChatOpen(false); setParticipantsOpen(false); setTranscriptOpen(false); };
  const toggleChat      = () => { const next = !chatOpen; closeAllPanels(); setChatOpen(next); };
  const togglePeople    = () => { const next = !participantsOpen; closeAllPanels(); setParticipantsOpen(next); };
  const toggleTranscript= () => { const next = !transcriptOpen; closeAllPanels(); setTranscriptOpen(next); };

  // ── Raise Hand — Google Meet style ────────────────────────────────────────
  const handleRaiseHand = () => {
    store.toggleHandRaise('me');
    const next = !(me?.isHandRaised);
    setHandRaised(next);
    setHandRaisedAt(next ? Date.now() : null);
    if (next) {
      // Auto-lower after 60 seconds (like Google Meet)
      setTimeout(() => { 
        if (useMeetingStore.getState().liveParticipants.find(p => p.id === 'me')?.isHandRaised) {
          useMeetingStore.getState().toggleHandRaise('me');
        }
        setHandRaised(false); setHandRaisedAt(null); 
      }, 60000);
    }
  };

  const meetingCode = activeMeeting?.meetingCode || id || '—';

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <div className="h-screen bg-[#0f0f0f] flex flex-col overflow-hidden select-none relative font-sans">

      {/* ── Floating emoji reactions ──────────────────────────────────────── */}
      <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden">
        <AnimatePresence>
          {floatingEmojis.map(f => (
            <motion.div key={f.id} className="absolute bottom-24 left-1/2 text-4xl"
              initial={{ opacity: 1, y: 0, scale: 0.5 }} animate={{ opacity: 0, y: -220, scale: 2 }}
              exit={{ opacity: 0 }} transition={{ duration: 2.2, ease: 'easeOut' }}>
              {f.emoji}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* ── Lobby admission banner ────────────────────────────────────────── */}
      <AnimatePresence>
        {activePending.length > 0 && (
          <motion.div initial={{ opacity: 0, y: -24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }}
            className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-[#1e1e1e] border border-white/10 rounded-2xl p-4 shadow-2xl flex items-center gap-4 max-w-sm w-full mx-4">
            <div className="w-9 h-9 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0"><RiUserAddLine /></div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">{activePending[0].name} wants to join</p>
              <p className="text-gray-400 text-xs">Waiting in lobby</p>
            </div>
            <button onClick={() => admitParticipant(activePending[0].id)} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium">Admit</button>
            <button onClick={() => denyParticipant(activePending[0].id)} className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-gray-300 text-xs">Deny</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Top bar — Google Meet style ───────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 py-3 bg-[#0f0f0f] shrink-0 z-20">
        {/* Left: clock + meeting code */}
        <div className="flex items-center gap-3">
          <span className="text-white text-sm font-medium">{clockStr}</span>
          <span className="text-white/20 text-sm">|</span>
          <span className="text-white/70 text-sm font-mono tracking-wide">{meetingCode}</span>
          <button onClick={handleCopyShareLink}
            className="w-6 h-6 flex items-center justify-center text-white/50 hover:text-white transition-colors rounded-full hover:bg-white/10"
            title="Copy link">
            {copiedLink ? <RiCheckLine className="text-green-400 text-sm" /> : <RiShareLine className="text-sm" />}
          </button>
        </div>

        {/* Right: participant count avatar + record indicator */}
        <div className="flex items-center gap-3">
          {isRecording && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="flex items-center gap-1.5 bg-red-500/15 border border-red-500/30 rounded-full px-3 py-1">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-red-400 text-xs font-mono">{formatDuration(recordingSeconds)}</span>
            </motion.div>
          )}
          <div className="flex items-center gap-1.5 bg-white/5 rounded-full px-3 py-1.5">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold ${getAvatarColor(user?.name || 'You')}`}>
              {getInitials(user?.name || 'You')}
            </div>
            <span className="text-white/70 text-xs">{liveParticipants.length}</span>
          </div>
        </div>
      </div>

      {/* ── Main content area ─────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden relative">

        {/* Video tiles */}
        <div className="flex-1 flex flex-col overflow-hidden relative p-4">

          {/* Language dropdown — top-left like Google Meet */}
          <div className="absolute top-5 left-5 z-30">
            <div className="relative">
              <button onClick={() => setLangMenuOpen(o => !o)}
                className="flex items-center gap-2 bg-[#1e1e1e]/90 backdrop-blur border border-white/10 rounded-full px-3 py-1.5 text-white/80 text-sm hover:bg-white/10 transition-colors">
                <svg className="w-4 h-4 text-white/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 010 20M2 12h20"/>
                </svg>
                <span>{LANGS.find(l => l.code === captionLang)?.label ?? 'English'}</span>
                <svg className="w-3 h-3 text-white/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 9l6 6 6-6"/></svg>
              </button>
              <AnimatePresence>
                {langMenuOpen && (
                  <motion.div initial={{ opacity: 0, y: -6, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.95 }} transition={{ duration: 0.12 }}
                    className="absolute top-full mt-1.5 left-0 bg-[#2a2a2a] border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50 min-w-[130px]">
                    {LANGS.map(l => (
                      <button key={l.code} onClick={() => { setCaptionLang(l.code); setLangMenuOpen(false); }}
                        className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${captionLang === l.code ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/5'}`}>
                        {l.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Video grid */}
          <div className={`grid gap-3 h-full ${
            liveParticipants.length <= 1 ? 'grid-cols-1' :
            liveParticipants.length <= 2 ? 'grid-cols-2' :
            liveParticipants.length <= 4 ? 'grid-cols-2' : 'grid-cols-3'}`}>
            {liveParticipants.map((p, i) => {
              const isSpeaking = activeSpeakerIds.includes(p.id) && !p.isMuted;
              const isMe = p.id === 'me';
              return (
                <div key={p.id} className={`relative rounded-2xl overflow-hidden flex items-center justify-center bg-[#1a1a1a] transition-all duration-300 ${
                  isSpeaking ? 'ring-2 ring-white/60' : ''}`}>
                  {/* Real video */}
                  {isMe && <video ref={localVideoRef} autoPlay playsInline muted
                    className={`absolute inset-0 w-full h-full object-cover ${!p.isCameraOn ? 'opacity-0' : ''}`} />}
                  {/* Gradient bg */}
                  <div className={`absolute inset-0 ${['bg-[#1e2235]','bg-[#1e2a2a]','bg-[#251e2a]','bg-[#1e2520]'][i%4]} ${isMe && p.isCameraOn && localStreamRef.current ? 'opacity-0' : 'opacity-100'} transition-opacity`} />
                  {/* Avatar */}
                  {(!p.isCameraOn || !localStreamRef.current || !isMe) && (
                    <motion.div animate={isSpeaking ? { scale: [1, 1.07, 1] } : { scale: 1 }}
                      transition={{ repeat: isSpeaking ? Infinity : 0, duration: 0.9 }}
                      className={`relative z-10 w-16 h-16 rounded-full flex items-center justify-center text-white text-xl font-bold shadow-xl ${getAvatarColor(p.name)}`}>
                      {getInitials(p.name)}
                    </motion.div>
                  )}
                  {/* Mute badge top-right */}
                  {p.isMuted && (
                    <div className="absolute top-2.5 right-2.5 z-20 w-7 h-7 rounded-full bg-red-600/80 flex items-center justify-center">
                      <RiMicOffLine className="text-white text-xs" />
                    </div>
                  )}
                  {/* Hand raised top-left */}
                  {p.isHandRaised && (
                    <div className="absolute top-2.5 left-2.5 z-20 w-7 h-7 rounded-full bg-yellow-500/90 flex items-center justify-center shadow-lg">
                      <span className="text-black text-[10px] font-bold">✋</span>
                    </div>
                  )}
                  {/* Name bottom-left */}
                  <div className="absolute bottom-0 left-0 right-0 px-3 py-2 bg-gradient-to-t from-black/60 to-transparent z-20">
                    <p className="text-white text-xs font-medium drop-shadow">
                      {isMe ? `${p.name} (You)` : p.name}
                    </p>
                  </div>
                  {/* Speaking ring */}
                  {isSpeaking && <div className="absolute inset-0 rounded-2xl border-2 border-white/50 pointer-events-none animate-pulse" />}
                </div>
              );
            })}
          </div>

          {/* ── Live captions — bottom-left, shows actual speech in detected lang ── */}
          <AnimatePresence>
            {captionOpen && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="absolute bottom-6 left-6 z-30 max-w-2xl pointer-events-none">
                <div className="space-y-1">
                  {captionLines.map((line, i) => (
                    <div key={i} className="inline-flex items-start gap-2 bg-black/80 backdrop-blur-md rounded-lg px-4 py-2 max-w-full">
                      <span className="text-indigo-300 font-semibold text-sm shrink-0">{line.speaker}:</span>
                      <span className="text-white text-sm leading-snug">{line.text}</span>
                    </div>
                  ))}
                  {interimCaption && (
                    <div className="inline-flex items-start gap-2 bg-black/70 backdrop-blur-md rounded-lg px-4 py-2 max-w-full">
                      <span className="text-indigo-300 font-semibold text-sm shrink-0">{user?.name || 'You'}:</span>
                      <span className="text-white/50 text-sm italic leading-snug">{interimCaption}</span>
                    </div>
                  )}
                  {captionLines.length === 0 && !interimCaption && (
                    <div className="bg-black/60 backdrop-blur rounded-lg px-4 py-2">
                      <span className="text-white/30 text-sm italic">Speak in English, Tamil or Telugu — captions appear here…</span>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Live Translation panel — bottom-right ─────────────────────── */}
          <AnimatePresence>
            {translationOpen && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="absolute bottom-6 right-6 z-30 w-80 pointer-events-auto">
                <div className="bg-black/85 backdrop-blur-md border border-purple-500/30 rounded-2xl overflow-hidden shadow-2xl">
                  {/* Header with target language selector */}
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10">
                    <span className="text-purple-300 text-xs font-semibold uppercase tracking-wide">Live Translation</span>
                    <div className="flex gap-1">
                      {LANGS.map(l => (
                        <button key={l.code} onClick={() => setTranslateTo(l.code)}
                          className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                            translateTo === l.code ? 'bg-purple-500 text-white' : 'text-white/50 hover:text-white hover:bg-white/10'}`}>
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {/* Translated lines */}
                  <div className="p-3 max-h-48 overflow-y-auto space-y-2">
                    {translatedLines.length === 0 ? (
                      <p className="text-white/30 text-xs italic text-center py-3">Speak to see translation in {LANGS.find(l => l.code === translateTo)?.label}…</p>
                    ) : (
                      translatedLines.map((line, i) => (
                        <div key={i} className="space-y-0.5">
                          <p className="text-white/40 text-[10px]">{line.speaker}: <span className="italic">{line.original}</span></p>
                          <p className="text-purple-200 text-sm font-medium leading-snug">{line.translated}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Side panels ──────────────────────────────────────────────────── */}
        <AnimatePresence>
          {(chatOpen || participantsOpen || transcriptOpen) && (
            <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: 320, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }} transition={{ duration: 0.18 }}
              className="bg-[#1a1a1a] border-l border-white/8 flex flex-col shrink-0 overflow-hidden">

              {/* Panel header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/8">
                <span className="text-white text-sm font-semibold">
                  {chatOpen ? `Chat (${liveChat.filter(m => m.type === 'text').length})` : participantsOpen ? `People (${liveParticipants.length})` : 'Transcript'}
                </span>
                <button onClick={closeAllPanels} className="w-7 h-7 rounded-full hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white">
                  <RiCloseLine />
                </button>
              </div>

              {/* Chat */}
              {chatOpen && (
                <>
                  <div className="flex-1 overflow-y-auto p-3 space-y-3">
                    {liveChat.map(msg => (
                      <div key={msg.id} className={msg.type === 'system' ? 'text-center' : ''}>
                        {msg.type === 'system'
                          ? <span className="text-white/30 text-xs">{msg.message}</span>
                          : <div className={`flex gap-2 ${msg.senderId === 'me' ? 'flex-row-reverse' : ''}`}>
                              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 ${getAvatarColor(msg.senderName)}`}>{getInitials(msg.senderName)}</div>
                              <div className={`flex flex-col gap-0.5 max-w-[200px] ${msg.senderId === 'me' ? 'items-end' : ''}`}>
                                <span className="text-white/40 text-xs">{msg.senderId === 'me' ? 'You' : msg.senderName}</span>
                                <div className={`px-3 py-2 rounded-2xl text-sm ${msg.senderId === 'me' ? 'bg-white/10 text-white' : 'bg-white/5 text-white/80'}`}>{msg.message}</div>
                              </div>
                            </div>}
                      </div>
                    ))}
                    <div ref={chatEndRef} />
                  </div>
                  <div className="p-3 border-t border-white/8">
                    <div className="flex gap-2">
                      <input value={chatInput} onChange={e => setChatInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleSendChat()}
                        placeholder="Send a message…"
                        className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2 text-white text-sm placeholder-white/30 focus:outline-none focus:border-white/30" />
                      <button onClick={handleSendChat} className="w-9 h-9 rounded-full bg-blue-600 hover:bg-blue-700 flex items-center justify-center shrink-0">
                        <RiSendPlane2Line className="text-white text-sm" />
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* Participants */}
              {participantsOpen && (
                <div className="flex-1 overflow-y-auto p-3 space-y-2">
                  {activePending.length > 0 && (
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 space-y-2 mb-3">
                      <p className="text-blue-400 text-xs font-medium">Waiting ({activePending.length})</p>
                      {activePending.map(req => (
                        <div key={req.id} className="flex items-center justify-between gap-2">
                          <span className="text-white text-xs truncate">{req.name}</span>
                          <div className="flex gap-1">
                            <button onClick={() => admitParticipant(req.id)} className="px-2 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs">Admit</button>
                            <button onClick={() => denyParticipant(req.id)} className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-white/60 text-xs">Deny</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {liveParticipants.map(p => (
                    <div key={p.id} className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-white/5">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${getAvatarColor(p.name)}`}>{getInitials(p.name)}</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-xs truncate">{p.id === 'me' ? `${p.name} (You)` : p.name}</p>
                        <p className="text-white/40 text-[10px]">{p.role}</p>
                      </div>
                      <div className="flex gap-1 text-sm">
                        {p.isMuted ? <RiMicOffLine className="text-red-400" /> : <RiMicLine className="text-green-400" />}
                        {p.isCameraOn ? <RiCameraLine className="text-green-400" /> : <RiCameraOffLine className="text-red-400" />}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Transcript */}
              {transcriptOpen && (
                <div className="flex-1 overflow-y-auto p-3 space-y-2">
                  {store.liveTranscript.length === 0
                    ? <p className="text-white/30 text-xs text-center mt-6">Turn on Captions (CC) to see live transcript</p>
                    : store.liveTranscript.map(line => (
                        <div key={line.id} className="bg-white/5 rounded-xl p-3">
                          <div className="flex justify-between mb-1">
                            <span className="text-blue-400 text-xs font-medium">{line.speakerName}</span>
                            <span className="text-white/30 text-[10px]">{line.recordedAt}</span>
                          </div>
                          <p className="text-white/70 text-xs leading-relaxed">{line.originalText}</p>
                        </div>
                      ))}
                  <div ref={transcriptEndRef} />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          BOTTOM TOOLBAR — Google Meet style
          Left:   mic (with chevron) · camera (with chevron)
          Center: present · emoji · raise hand · more · end call
          Right:  CC · transcript · settings
          ════════════════════════════════════════════════════════════════════ */}
      <div className="bg-[#0f0f0f] shrink-0 px-4 py-3 flex items-center z-50 relative">

        {/* ── LEFT: mic + camera with chevrons ─────────────────────────────── */}
        <div className="flex items-center gap-2">
          {/* Mic group */}
          <div className="flex items-center">
            <button onClick={handleToggleMic} title={me?.isMuted ? 'Unmute' : 'Mute'}
              className={`w-12 h-12 rounded-l-full flex items-center justify-center text-xl transition-all ${
                me?.isMuted ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-[#2d2d2d] hover:bg-[#3a3a3a] text-white'}`}>
              {me?.isMuted ? <RiMicOffLine /> : <RiMicLine />}
            </button>
            <button className="w-6 h-12 rounded-r-full bg-[#2d2d2d] hover:bg-[#3a3a3a] flex items-center justify-center border-l border-white/10 text-white/40 hover:text-white text-xs">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-3 h-3"><path d="M6 9l6 6 6-6"/></svg>
            </button>
          </div>

          {/* Camera group */}
          <div className="flex items-center">
            <button onClick={handleToggleCamera} title={me?.isCameraOn ? 'Stop video' : 'Start video'}
              className={`w-12 h-12 rounded-l-full flex items-center justify-center text-xl transition-all ${
                !me?.isCameraOn ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-[#2d2d2d] hover:bg-[#3a3a3a] text-white'}`}>
              {me?.isCameraOn ? <RiCameraLine /> : <RiCameraOffLine />}
            </button>
            <button className="w-6 h-12 rounded-r-full bg-[#2d2d2d] hover:bg-[#3a3a3a] flex items-center justify-center border-l border-white/10 text-white/40 hover:text-white text-xs">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-3 h-3"><path d="M6 9l6 6 6-6"/></svg>
            </button>
          </div>
        </div>

        {/* ── CENTER: present · emoji · raise hand · more · record · end ──── */}
        <div className="flex-1 flex items-center justify-center gap-2">
          {/* Present / screen share */}
          <button onClick={handleToggleScreenShare} title="Present now"
            className={`w-12 h-12 rounded-full flex items-center justify-center text-xl transition-all ${
              screenSharing ? 'bg-green-600/20 border border-green-500/40 text-green-400' : 'bg-[#2d2d2d] hover:bg-[#3a3a3a] text-white'}`}>
            <RiComputerLine />
          </button>

          {/* Emoji reactions */}
          <div className="relative">
            <button onClick={() => setEmojiPickerOpen(o => !o)} title="React"
              className={`w-12 h-12 rounded-full flex items-center justify-center text-xl transition-all ${
                emojiPickerOpen ? 'bg-yellow-500/20 border border-yellow-500/40 text-yellow-400' : 'bg-[#2d2d2d] hover:bg-[#3a3a3a] text-white'}`}>
              <RiEmotionLine />
            </button>
            <AnimatePresence>
              {emojiPickerOpen && (
                <motion.div initial={{ opacity: 0, y: 8, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.92 }} transition={{ duration: 0.12 }}
                  className="absolute bottom-[110%] left-1/2 -translate-x-1/2 bg-[#2a2a2a] border border-white/10 rounded-2xl p-2 shadow-2xl flex gap-1.5 mb-1">
                  {['👍','❤️','👏','😂','🎉','😮','🙌','🤔'].map(e => (
                    <button key={e} onClick={() => handleSendEmoji(e)}
                      className="w-10 h-10 text-2xl flex items-center justify-center hover:bg-white/10 rounded-xl">{e}</button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Raise hand — Google Meet style toggle */}
          <div className="relative">
            <button
              onClick={handleRaiseHand}
              title={handRaised ? 'Lower hand' : 'Raise hand'}
              className={`w-12 h-12 rounded-full flex items-center justify-center text-xl transition-all ${
                handRaised
                  ? 'bg-yellow-500/25 border border-yellow-400/60 text-yellow-300'
                  : 'bg-[#2d2d2d] hover:bg-[#3a3a3a] text-white'
              }`}>
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M9 11V6a1 1 0 012 0v5h1V4a1 1 0 012 0v7h1V7a1 1 0 012 0v8a6 6 0 01-6 6H9a4 4 0 01-4-4v-5a1 1 0 012 0v3h2V6a1 1 0 012 0z"/></svg>
            </button>
            {/* Hand raised indicator badge */}
            {handRaised && (
              <motion.span
                initial={{ scale: 0 }} animate={{ scale: 1 }}
                className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full flex items-center justify-center"
              >
                <span className="text-black text-[8px] font-bold">✋</span>
              </motion.span>
            )}
          </div>

          {/* Floating hand-raised toast notification */}
          <AnimatePresence>
            {handRaised && (
              <motion.div
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
                className="absolute bottom-[110%] left-1/2 -translate-x-1/2 mb-2 bg-yellow-500/20 border border-yellow-400/40 text-yellow-200 text-xs font-medium px-3 py-1.5 rounded-full whitespace-nowrap pointer-events-none"
              >
                ✋ Your hand is raised
              </motion.div>
            )}
          </AnimatePresence>

          {/* More options — with dropdown */}
          <div className="relative">
            <button
              onClick={() => { setMoreMenuOpen(o => !o); setSettingsOpen(false); }}
              title="More options"
              className={`w-12 h-12 rounded-full flex items-center justify-center text-xl transition-all ${
                moreMenuOpen ? 'bg-white/15 text-white' : 'bg-[#2d2d2d] hover:bg-[#3a3a3a] text-white'
              }`}>
              <RiMoreLine />
            </button>
            <AnimatePresence>
              {moreMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }} transition={{ duration: 0.12 }}
                  className="absolute bottom-[110%] left-1/2 -translate-x-1/2 mb-2 bg-[#2a2a2a] border border-white/10 rounded-2xl shadow-2xl overflow-hidden min-w-[200px] z-50"
                >
                  {[
                    { label: recordingQuality === 'hd' ? '📹 Switch to SD Quality' : '📹 Switch to HD Quality', action: () => { setRecordingQuality(q => q === 'hd' ? 'sd' : 'hd'); setMoreMenuOpen(false); } },
                    { label: noiseCancellation ? '🎙️ Turn off noise cancellation' : '🎙️ Turn on noise cancellation', action: () => { setNoiseCancellation(n => !n); setMoreMenuOpen(false); } },
                    { label: '🔗 Copy meeting link', action: () => { handleCopyShareLink(); setMoreMenuOpen(false); } },
                    { label: '💬 Add a caption', action: () => { setCaptionOpen(o => !o); setMoreMenuOpen(false); } },
                    { label: '📊 View transcript', action: () => { toggleTranscript(); setMoreMenuOpen(false); } },
                  ].map((item, i) => (
                    <button key={i} onClick={item.action}
                      className="w-full text-left px-4 py-3 text-sm text-white/80 hover:bg-white/8 transition-colors border-b border-white/5 last:border-0">
                      {item.label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Record toggle */}
          <button onClick={isRecording ? handleStopRecording : handleStartRecording}
            title={isRecording ? 'Stop recording' : 'Start recording'}
            className={`w-12 h-12 rounded-full flex items-center justify-center text-xl transition-all ${
              isRecording ? 'bg-red-600/20 border border-red-500/40 text-red-400 hover:bg-red-600/30' : 'bg-[#2d2d2d] hover:bg-[#3a3a3a] text-white'}`}>
            <span className={`w-3.5 h-3.5 rounded-full ${isRecording ? 'bg-red-500' : 'bg-white/60'}`} />
          </button>

          {/* End call */}
          <button onClick={handleEndMeeting} title="End call"
            className="w-14 h-12 rounded-full bg-red-600 hover:bg-red-700 flex items-center justify-center text-white text-xl transition-all shadow-lg shadow-red-600/30">
            <RiPhoneLine className="rotate-[135deg]" />
          </button>
        </div>

        {/* ── RIGHT: CC · Translate · transcript · chat · people · settings ── */}
        <div className="flex items-center gap-1.5">
          {/* Closed captions — detects English, Tamil & Telugu automatically */}
          <button onClick={() => {
            if (!SR) {
              alert('Live transcription is not supported in this browser. Please use Google Chrome or Edge.');
              return;
            }
            setCaptionOpen(o => !o);
          }} title="Captions (CC)"
            className={`w-10 h-10 rounded-full flex items-center justify-center text-lg transition-all ${
              captionOpen ? 'bg-white/15 text-white' : 'text-white/60 hover:bg-white/8 hover:text-white'}`}>
            <RiClosedCaptioningLine />
          </button>

          {/* Live Translation — translates speech to chosen language */}
          <button onClick={() => { setTranslationOpen(o => !o); if (!captionOpen) setCaptionOpen(true); }}
            title="Live Translation"
            className={`w-10 h-10 rounded-full flex items-center justify-center text-lg transition-all ${
              translationOpen ? 'bg-purple-500/25 border border-purple-500/40 text-purple-300' : 'text-white/60 hover:bg-white/8 hover:text-white'}`}>
            <RiTranslate2 />
          </button>

          {/* Transcript side panel */}
          <button onClick={toggleTranscript} title="Live Transcript"
            className={`w-10 h-10 rounded-full flex items-center justify-center text-lg transition-all ${
              transcriptOpen ? 'bg-white/15 text-white' : 'text-white/60 hover:bg-white/8 hover:text-white'}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-5 h-5">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
            </svg>
          </button>

          {/* Chat */}
          <button onClick={toggleChat} title="Chat" className="relative">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg transition-all ${
              chatOpen ? 'bg-white/15 text-white' : 'text-white/60 hover:bg-white/8 hover:text-white'}`}>
              <RiChat3Line />
            </div>
            {!chatOpen && liveChat.filter(m => m.type === 'text').length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-blue-500 text-white text-[9px] flex items-center justify-center font-bold">
                {liveChat.filter(m => m.type === 'text').length}
              </span>
            )}
          </button>

          {/* People */}
          <button onClick={togglePeople} title="People"
            className={`w-10 h-10 rounded-full flex items-center justify-center text-lg transition-all ${
              participantsOpen ? 'bg-white/15 text-white' : 'text-white/60 hover:bg-white/8 hover:text-white'}`}>
            <RiGroupLine />
          </button>

          {/* Settings — with dropdown */}
          <div className="relative">
            <button
              onClick={() => { setSettingsOpen(o => !o); setMoreMenuOpen(false); }}
              title="Settings"
              className={`w-10 h-10 rounded-full flex items-center justify-center text-lg transition-all ${
                settingsOpen ? 'bg-white/15 text-white' : 'text-white/60 hover:bg-white/8 hover:text-white'
              }`}>
              <RiSettings3Line />
            </button>
            <AnimatePresence>
              {settingsOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }} transition={{ duration: 0.12 }}
                  className="absolute bottom-[115%] right-0 mb-2 bg-[#2a2a2a] border border-white/10 rounded-2xl shadow-2xl overflow-hidden min-w-[240px] z-50"
                >
                  <div className="px-4 py-3 border-b border-white/8">
                    <p className="text-white text-sm font-semibold">Settings</p>
                  </div>
                  {/* Noise Cancellation */}
                  <div className="px-4 py-3 flex items-center justify-between border-b border-white/5">
                    <div>
                      <p className="text-white/80 text-sm">Noise cancellation</p>
                      <p className="text-white/40 text-xs">Reduce background noise</p>
                    </div>
                    <button
                      onClick={() => setNoiseCancellation(n => !n)}
                      className={`w-11 h-6 rounded-full transition-colors relative ${
                        noiseCancellation ? 'bg-blue-500' : 'bg-white/20'
                      }`}>
                      <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                        noiseCancellation ? 'translate-x-5' : 'translate-x-0.5'
                      }`} />
                    </button>
                  </div>
                  {/* Background blur */}
                  <div className="px-4 py-3 flex items-center justify-between border-b border-white/5">
                    <div>
                      <p className="text-white/80 text-sm">Background blur</p>
                      <p className="text-white/40 text-xs">Blur your background</p>
                    </div>
                    <button
                      onClick={() => setBgBlur(b => !b)}
                      className={`w-11 h-6 rounded-full transition-colors relative ${
                        bgBlur ? 'bg-blue-500' : 'bg-white/20'
                      }`}>
                      <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                        bgBlur ? 'translate-x-5' : 'translate-x-0.5'
                      }`} />
                    </button>
                  </div>
                  {/* Recording quality */}
                  <div className="px-4 py-3 flex items-center justify-between">
                    <div>
                      <p className="text-white/80 text-sm">Recording quality</p>
                      <p className="text-white/40 text-xs">Video resolution</p>
                    </div>
                    <div className="flex gap-1">
                      {(['hd', 'sd'] as const).map(q => (
                        <button key={q} onClick={() => setRecordingQuality(q)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors uppercase ${
                            recordingQuality === q ? 'bg-blue-500 text-white' : 'bg-white/10 text-white/50 hover:bg-white/15'
                          }`}>{q}</button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
