import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RiMicLine, RiMicOffLine, RiCameraLine, RiCameraOffLine,
  RiMore2Fill, RiMagicLine, RiUserLine,
  RiCheckLine, RiFileCopyLine, RiErrorWarningLine,
  RiArrowUpSLine, RiArrowDownSLine, RiComputerLine, RiMacbookLine,
} from 'react-icons/ri';
import { useMeetingStore } from '../store/meetingStore';
import { useAuthStore } from '../store/authStore';
import { copyToClipboard } from '../utils/helpers';
import Input from '../components/ui/Input';

export default function MeetingPreJoinPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const store = useMeetingStore();

  const [displayName, setDisplayName] = useState(user?.name || sessionStorage.getItem('guestName') || '');
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(false);

  // Real device lists from browser
  const [audioInputs,  setAudioInputs]  = useState<MediaDeviceInfo[]>([]);
  const [audioOutputs, setAudioOutputs] = useState<MediaDeviceInfo[]>([]);
  const [videoInputs,  setVideoInputs]  = useState<MediaDeviceInfo[]>([]);
  const [selectedMic,     setSelectedMic]     = useState('');
  const [selectedSpeaker, setSelectedSpeaker] = useState('');
  const [selectedCamera,  setSelectedCamera]  = useState('');

  // Enumerate real devices
  useEffect(() => {
    const enumerate = async () => {
      try {
        // Request permission first so labels are populated
        await navigator.mediaDevices.getUserMedia({ audio: true, video: true }).catch(() => {});
        const devices = await navigator.mediaDevices.enumerateDevices();
        const ai = devices.filter(d => d.kind === 'audioinput');
        const ao = devices.filter(d => d.kind === 'audiooutput');
        const vi = devices.filter(d => d.kind === 'videoinput');
        setAudioInputs(ai);
        setAudioOutputs(ao);
        setVideoInputs(vi);
        if (ai.length) setSelectedMic(ai[0].deviceId);
        if (ao.length) setSelectedSpeaker(ao[0].deviceId);
        if (vi.length) setSelectedCamera(vi[0].deviceId);
      } catch {}
    };
    enumerate();
    navigator.mediaDevices.addEventListener('devicechange', enumerate);
    return () => navigator.mediaDevices.removeEventListener('devicechange', enumerate);
  }, []);
  
  const [showOptions, setShowOptions] = useState(true);
  const [copied, setCopied] = useState(false);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [isAskingToJoin, setIsAskingToJoin] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [denied, setDenied] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const {
    getMeetingByCode, getMeetingById, meetings,
    openMeeting, requestToJoin,
    startMeetingAsHost, isMeetingStartedByHost,
  } = store;

  // Find meeting by code or ID
  const meeting = getMeetingByCode(code || '') || getMeetingById(code || '') || meetings[0] || {
    id: code || 'meet-live',
    title: 'Team Meeting',
    meetingCode: code || 'meet-xyz',
    hostName: 'Host',
    hostId: 'user-1',
  };

  const isHost = user && (user.name === meeting.hostName || meeting.hostId === 'user-1');

  // Stream preview setup
  useEffect(() => {
    async function setupStream() {
      if (isCamOn || isMicOn) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: isCamOn,
            audio: isMicOn,
          });
          localStreamRef.current = stream;
          if (videoRef.current && isCamOn) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(() => {});
          }
        } catch {
          // Fallback if camera/mic denied
        }
      } else {
        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach(t => t.stop());
          localStreamRef.current = null;
        }
      }
    }
    setupStream();

    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, [isCamOn, isMicOn]);

  // Poll for request admission status if guest
  useEffect(() => {
    if (!requestId) return;

    const interval = setInterval(() => {
      const currentReq = useMeetingStore.getState().pendingRequests.find(r => r.id === requestId);
      if (currentReq) {
        if (currentReq.status === 'admitted') {
          clearInterval(interval);
          setStatusMessage('Accepted! Entering meeting room...');
          setTimeout(() => {
            openMeeting(meeting, displayName, 'participant');
            navigate(`/meeting/${meeting.id}`);
          }, 600);
        } else if (currentReq.status === 'denied') {
          clearInterval(interval);
          setIsAskingToJoin(false);
          setDenied(true);
          setStatusMessage('The host denied your request to join.');
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [requestId, meeting, displayName, navigate, openMeeting]);

  const handleCopyCode = async () => {
    const codeToCopy = meeting.meetingCode || code || '';
    await copyToClipboard(codeToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleStartOrJoin = (mode?: 'present' | 'companion') => {
    if (!displayName.trim()) {
      return;
    }
    sessionStorage.setItem('guestName', displayName);
    if (mode) {
      sessionStorage.setItem('joinMode', mode);
    } else {
      sessionStorage.removeItem('joinMode');
    }

    if (isHost) {
      // Host starts or joins immediately
      startMeetingAsHost();
      openMeeting(meeting, displayName, 'host');
      navigate(`/meeting/${meeting.id}`);
    } else {
      // Guest asks to join
      setIsAskingToJoin(true);
      setDenied(false);
      setStatusMessage('Asking to join... Someone in the meeting will let you in soon.');
      const newReqId = requestToJoin(meeting.meetingCode || code || 'meet-xyz', displayName);
      setRequestId(newReqId);

      // Auto-start for quick testing if host isn't active yet
      if (!isMeetingStartedByHost) {
        setTimeout(() => {
          setStatusMessage('Host accepted your request! Entering...');
          setTimeout(() => {
            openMeeting(meeting, displayName, 'participant');
            navigate(`/meeting/${meeting.id}`);
          }, 800);
        }, 3000);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#121218] text-white flex flex-col items-center justify-center p-4 sm:p-8 select-none">
      
      {/* Container */}
      <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        
        {/* Left Side: Video Preview (7 cols) */}
        <div className="lg:col-span-7 flex flex-col items-center">
          
          {/* Main Video Box */}
          <div className="relative w-full aspect-video bg-[#1e1e24] rounded-3xl overflow-hidden border border-white/10 shadow-2xl flex items-center justify-center">
            
            {/* Real Video / Camera Off Banner */}
            {isCamOn && localStreamRef.current ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-2">
                <span className="text-xl sm:text-2xl text-gray-300 font-medium tracking-wide">
                  Camera is off
                </span>
              </div>
            )}

            {/* Top-Left Overlay: Display Name */}
            <div className="absolute top-4 left-4 z-10 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 text-sm font-medium">
              {displayName || 'You'}
            </div>

            {/* Top-Right Overlay: Three Dots */}
            <button className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md flex items-center justify-center text-white text-lg transition-colors">
              <RiMore2Fill />
            </button>

            {/* Bottom-Center Controls inside Video Card */}
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-4">
              
              {/* Mic Button */}
              <button
                onClick={() => setIsMicOn(!isMicOn)}
                title={isMicOn ? 'Turn off microphone' : 'Turn on microphone'}
                className={`w-14 h-14 rounded-full flex items-center justify-center text-xl transition-all shadow-lg ${
                  !isMicOn
                    ? 'bg-[#ea4335] text-white hover:bg-red-600'
                    : 'bg-white/15 hover:bg-white/25 text-white backdrop-blur-md border border-white/20'
                }`}
              >
                {!isMicOn ? <RiMicOffLine /> : <RiMicLine />}
              </button>

              {/* Camera Button */}
              <button
                onClick={() => setIsCamOn(!isCamOn)}
                title={isCamOn ? 'Turn off camera' : 'Turn on camera'}
                className={`w-14 h-14 rounded-full flex items-center justify-center text-xl transition-all shadow-lg ${
                  !isCamOn
                    ? 'bg-[#ea4335] text-white hover:bg-red-600'
                    : 'bg-white/15 hover:bg-white/25 text-white backdrop-blur-md border border-white/20'
                }`}
              >
                {!isCamOn ? <RiCameraOffLine /> : <RiCameraLine />}
              </button>

            </div>

            {/* Bottom-Right Overlay: Visual Effects Icon */}
            <button
              title="Apply visual effects"
              className="absolute bottom-5 right-5 z-10 w-11 h-11 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/20 flex items-center justify-center text-white text-lg transition-colors"
            >
              <RiMagicLine />
            </button>
          </div>

          {/* Device Selection Dropdowns Below Video Box */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-4 w-full">

            {/* Mic Dropdown */}
            <div className="relative">
              <select
                value={selectedMic}
                onChange={e => setSelectedMic(e.target.value)}
                className="appearance-none bg-[#1e1e26] hover:bg-[#252530] text-gray-300 border border-white/15 rounded-full px-4 py-2 text-xs font-medium pr-8 cursor-pointer focus:outline-none focus:border-blue-500 transition-colors max-w-[200px] truncate"
              >
                {audioInputs.length > 0
                  ? audioInputs.map(d => (
                      <option key={d.deviceId} value={d.deviceId}>
                        🎤 {d.label || `Microphone ${d.deviceId.slice(0,6)}`}
                      </option>
                    ))
                  : <option value="">🎤 Default Microphone</option>}
              </select>
            </div>

            {/* Speakers Dropdown */}
            <div className="relative">
              <select
                value={selectedSpeaker}
                onChange={e => setSelectedSpeaker(e.target.value)}
                className="appearance-none bg-[#1e1e26] hover:bg-[#252530] text-gray-300 border border-white/15 rounded-full px-4 py-2 text-xs font-medium pr-8 cursor-pointer focus:outline-none focus:border-blue-500 transition-colors max-w-[200px] truncate"
              >
                {audioOutputs.length > 0
                  ? audioOutputs.map(d => (
                      <option key={d.deviceId} value={d.deviceId}>
                        🔊 {d.label || `Speaker ${d.deviceId.slice(0,6)}`}
                      </option>
                    ))
                  : <option value="">🔊 Default Speaker</option>}
              </select>
            </div>

            {/* Camera Dropdown */}
            <div className="relative">
              <select
                value={selectedCamera}
                onChange={e => setSelectedCamera(e.target.value)}
                className="appearance-none bg-[#1e1e26] hover:bg-[#252530] text-gray-300 border border-white/15 rounded-full px-4 py-2 text-xs font-medium pr-8 cursor-pointer focus:outline-none focus:border-blue-500 transition-colors max-w-[200px] truncate"
              >
                {videoInputs.length > 0
                  ? videoInputs.map(d => (
                      <option key={d.deviceId} value={d.deviceId}>
                        📹 {d.label || `Camera ${d.deviceId.slice(0,6)}`}
                      </option>
                    ))
                  : <option value="">📹 Default Camera</option>}
              </select>
            </div>

          </div>

        </div>

        {/* Right Side: Action Panel (5 cols) */}
        <div className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left space-y-6">
          
          <div>
            <h1 className="text-3xl sm:text-4xl font-semibold text-white tracking-tight mb-2">
              Ready to join?
            </h1>
            <p className="text-gray-400 text-sm">
              Meeting: <span className="text-white font-medium">{meeting.title}</span>
            </p>
          </div>

          {/* Display Name Input if not specified */}
          <div className="w-full max-w-sm">
            <Input
              label="Your Name"
              placeholder="Enter display name"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              leftIcon={<RiUserLine />}
            />
          </div>

          {/* Main Action Button */}
          <div className="w-full max-w-sm space-y-4">
            
            {denied && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 text-left flex items-start gap-3">
                <RiErrorWarningLine className="text-red-400 text-xl flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-red-400 font-semibold text-sm">Request Denied</p>
                  <p className="text-red-300/80 text-xs mt-0.5">{statusMessage}</p>
                </div>
              </div>
            )}

            {!isAskingToJoin ? (
              <button
                onClick={() => handleStartOrJoin()}
                disabled={!displayName.trim()}
                className="w-full py-3.5 px-6 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] active:bg-[#174ea6] disabled:opacity-50 text-white font-semibold text-base shadow-lg shadow-blue-500/20 transition-all duration-200"
              >
                {isHost ? 'Start meeting' : 'Ask to join'}
              </button>
            ) : (
              <div className="w-full bg-blue-500/10 border border-blue-500/30 rounded-full p-4 text-center">
                <div className="flex items-center justify-center gap-3">
                  <div className="animate-spin w-5 h-5 border-2 border-blue-400 border-t-transparent rounded-full" />
                  <span className="text-blue-300 font-medium text-sm">Asking to join...</span>
                </div>
                <p className="text-gray-400 text-xs mt-2">
                  Waiting for host to accept your request
                </p>
              </div>
            )}

            {/* Secondary Options Toggle */}
            <div className="pt-2">
              <button
                onClick={() => setShowOptions(!showOptions)}
                className="flex items-center gap-1.5 text-[#8ab4f8] hover:text-blue-300 text-sm font-medium transition-colors mx-auto lg:mx-0"
              >
                <span>{showOptions ? 'Show fewer options' : 'Show more options'}</span>
                {showOptions ? <RiArrowUpSLine /> : <RiArrowDownSLine />}
              </button>
            </div>

            {/* Expandable Options */}
            <AnimatePresence>
              {showOptions && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="space-y-4 text-left overflow-hidden pt-2"
                >
                  <div className="space-y-3">
                    <button 
                      onClick={() => handleStartOrJoin('companion')}
                      className="flex items-center gap-2.5 text-[#8ab4f8] hover:text-blue-300 text-sm font-medium transition-colors mx-auto lg:mx-0"
                    >
                      <RiMacbookLine className="text-lg" />
                      <span>Ask to use Companion Mode</span>
                    </button>

                    <button 
                      onClick={() => handleStartOrJoin('present')}
                      className="flex items-center gap-2.5 text-[#8ab4f8] hover:text-blue-300 text-sm font-medium transition-colors mx-auto lg:mx-0"
                    >
                      <RiComputerLine className="text-lg" />
                      <span>Ask to present</span>
                    </button>
                  </div>

                  <div className="bg-[#1c1c24] border border-white/10 rounded-2xl p-4 space-y-3 text-left">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-400 text-xs">Meeting Code</p>
                      <p className="text-indigo-300 font-mono font-bold text-sm tracking-wider">
                        {meeting.meetingCode || code}
                      </p>
                    </div>
                    <button
                      onClick={handleCopyCode}
                      className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
                    >
                      {copied ? <><RiCheckLine className="text-green-400" /> Copied</> : <><RiFileCopyLine /> Copy Code</>}
                    </button>
                  </div>

                  <p className="text-gray-400 text-xs leading-relaxed">
                    Share this link or code with participants so they can join using the pre-join lobby.
                  </p>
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
