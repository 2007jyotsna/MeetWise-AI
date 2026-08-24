import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Meeting, ChatMessage, Topic, ActionItem } from '../types';

// ─── Live session data tracked in real-time ───────────────────────────────────
export interface LiveParticipant {
  id: string;
  name: string;
  role: 'host' | 'participant';
  isMuted: boolean;
  isCameraOn: boolean;
  speakingSeconds: number;   // incremented each second they are "speaking"
  joinedAt: number;          // Date.now()
  isHandRaised?: boolean;
}

export interface LiveTranscriptLine {
  id: string;
  speakerName: string;
  originalText: string;
  originalLanguage: string;
  translatedText: string;
  translatedLanguage: string;
  timestamp: number; // seconds from meeting start
  recordedAt: string; // HH:MM:SS
}

export interface CompletedSessionData {
  meetingId: string;
  title: string;
  description: string;
  date: string;
  startTime: string;
  durationSeconds: number;
  recordingBlobUrl: string | null;
  recordingMimeType: string;
  chatMessages: ChatMessage[];
  liveParticipants: LiveParticipant[];
  transcript: LiveTranscriptLine[];
  topics: Topic[];
  actionItems: ActionItem[];
}

export interface JoinRequest {
  id: string;
  name: string;
  code: string;
  requestedAt: number;
  status: 'pending' | 'admitted' | 'denied';
}

interface MeetingState {
  // Persisted meeting list
  meetings: Meeting[];
  isLoading: boolean;
  error: string | null;

  // Live recording state
  activeMeeting: Meeting | null;
  isMeetingStartedByHost: boolean;
  pendingRequests: JoinRequest[];
  isRecording: boolean;
  recordingStartedAt: number | null; // Date.now() when rec started
  recordingSeconds: number;          // live counter
  meetingStartedAt: number | null;   // Date.now() when meeting opened
  meetingSeconds: number;            // live counter

  // Live participants (real-time state)
  liveParticipants: LiveParticipant[];

  // Live chat (real-time)
  liveChat: ChatMessage[];

  // Live transcript (real-time lines)
  liveTranscript: LiveTranscriptLine[];

  // Completed session data (passed to processing/results)
  completedSession: CompletedSessionData | null;

  // Recorded blob stored as URL
  recordingBlobUrl: string | null;
  recordingMimeType: string;
}

interface MeetingActions {
  // List management
  loadMeetings: () => Promise<void>;
  createMeeting: (data: Partial<Meeting>) => Promise<Meeting>;
  addCompletedMeeting: (m: Meeting) => void;
  getMeetingById: (id: string) => Meeting | undefined;
  getMeetingByCode: (code: string) => Meeting | undefined;
  clearError: () => void;
  clearAllMeetings: () => void;
  loadDemoMeetings: () => void;

  // Lobby & Host admission
  requestToJoin: (code: string, name: string) => string;
  admitParticipant: (requestId: string) => void;
  denyParticipant: (requestId: string) => void;
  startMeetingAsHost: () => void;

  // Meeting session lifecycle
  openMeeting: (meeting: Meeting, myName: string, role?: 'host' | 'participant') => void;
  closeMeeting: () => void;

  // Recording
  startRecording: () => void;
  stopRecording: () => void;
  tickRecording: () => void;
  tickMeeting: () => void;
  setRecordingBlob: (url: string, mime: string) => void;

  // Live participants
  addParticipant: (p: LiveParticipant) => void;
  removeParticipant: (id: string) => void;
  toggleMute: (id: string) => void;
  toggleCamera: (id: string) => void;
  toggleHandRaise: (id: string) => void;
  tickSpeaking: (speakingIds: string[]) => void;

  // Chat
  sendChatMessage: (msg: Omit<ChatMessage, 'id'>) => void;

  // Transcript
  addTranscriptLine: (line: Omit<LiveTranscriptLine, 'id'>) => void;

  // Finalize session → build CompletedSessionData
  finalizeSession: (topics: Topic[], actionItems: ActionItem[]) => CompletedSessionData | null;
}

// Mock data generation functions removed.

export const useMeetingStore = create<MeetingState & MeetingActions>()(
  persist(
    (set, get) => ({
      meetings: [],
      isLoading: false,
      error: null,

      activeMeeting: null,
      isMeetingStartedByHost: false,
      pendingRequests: [],
      isRecording: false,
      recordingStartedAt: null,
      recordingSeconds: 0,
      meetingStartedAt: null,
      meetingSeconds: 0,

      liveParticipants: [],
      liveChat: [],
      liveTranscript: [],
      completedSession: null,
      recordingBlobUrl: null,
      recordingMimeType: 'video/webm',

      // ── List management ──────────────────────────────────────────────────────
      loadMeetings: async () => {
        set({ isLoading: true });
        await new Promise(r => setTimeout(r, 200));
        set({ isLoading: false });
      },

      clearAllMeetings: () => {
        set({ meetings: [], completedSession: null, recordingBlobUrl: null, pendingRequests: [], isMeetingStartedByHost: false });
        // Also clear persisted user-scoped meetings key
        // We don't have direct access to userId here; the caller should call saveUserMeetings after
        // The per-user key will be overwritten by the next saveUserMeetings call with []
      },

      loadDemoMeetings: () => {
        // No-op: demo meetings removed; each user starts with their own fresh history
      },


      createMeeting: async (data) => {
        set({ isLoading: true });
        await new Promise(r => setTimeout(r, 600));
        const meetingCode = data.meetingCode || 'meet-' + Math.random().toString(36).substring(2, 10);
        const newMeeting: Meeting = {
          id: 'meet-' + Date.now(),
          title: data.title || 'New Meeting',
          description: data.description || '',
          date: data.date || new Date().toISOString().split('T')[0],
          time: data.time || '09:00',
          duration: 0,
          hostId: 'user-1',
          hostName: data.hostName || 'You',
          meetingCode,
          participants: [],
          status: 'scheduled',
          createdAt: new Date().toISOString(),
          ...data,
        };
        set(state => ({ meetings: [newMeeting, ...state.meetings], activeMeeting: newMeeting, isLoading: false }));
        // Persist immediately to user's storage
        try {
          const { useAuthStore } = await import('./authStore');
          const userId = useAuthStore.getState().user?.id;
          if (userId) {
            const allMeetings = get().meetings;
            localStorage.setItem(`meetwise-meetings-${userId}`, JSON.stringify(allMeetings));
          }
        } catch {}
        return newMeeting;
      },

      addCompletedMeeting: (m) => {
        set(state => ({
          meetings: [m, ...state.meetings.filter(x => x.id !== m.id)],
        }));
        // Persist immediately
        import('./authStore').then(({ useAuthStore }) => {
          const userId = useAuthStore.getState().user?.id;
          if (userId) {
            const meetings = useMeetingStore.getState().meetings;
            localStorage.setItem(`meetwise-meetings-${userId}`, JSON.stringify(meetings));
          }
        }).catch(() => {});
      },

      getMeetingById: (id) => get().meetings.find(m => m.id === id),
      getMeetingByCode: (code) => get().meetings.find(m => m.meetingCode === code),

      clearError: () => set({ error: null }),

      // ── Lobby & Host Admission Actions ─────────────────────────────────────────
      requestToJoin: (code, name) => {
        const id = 'req-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);
        const newReq: JoinRequest = {
          id,
          name,
          code,
          requestedAt: Date.now(),
          status: 'pending',
        };
        set(s => ({
          pendingRequests: [...s.pendingRequests.filter(r => !(r.name === name && r.code === code)), newReq]
        }));
        return id;
      },

      admitParticipant: (requestId) => {
        const req = get().pendingRequests.find(r => r.id === requestId);
        if (!req) return;

        const newParticipant: LiveParticipant = {
          id: 'guest-' + req.id,
          name: req.name,
          role: 'participant',
          isMuted: false,
          isCameraOn: true,
          speakingSeconds: 0,
          joinedAt: Date.now(),
        };

        set(s => ({
          pendingRequests: s.pendingRequests.map(r => r.id === requestId ? { ...r, status: 'admitted' as const } : r),
          liveParticipants: [...s.liveParticipants.filter(p => p.name !== req.name), newParticipant],
          liveChat: [
            ...s.liveChat,
            {
              id: 'sys-admit-' + Date.now(),
              senderId: 'system',
              senderName: 'System',
              message: `${req.name} joined the meeting`,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              type: 'system',
            }
          ]
        }));
      },

      denyParticipant: (requestId) => {
        set(s => ({
          pendingRequests: s.pendingRequests.map(r => r.id === requestId ? { ...r, status: 'denied' as const } : r),
        }));
      },

      startMeetingAsHost: () => {
        set({ isMeetingStartedByHost: true });
      },

      // ── Session lifecycle ─────────────────────────────────────────────────────
      openMeeting: (meeting, myName, role = 'host') => {
        const isHost = role === 'host';
        const myParticipant: LiveParticipant = {
          id: isHost ? 'me' : 'guest-' + Date.now(),
          name: myName,
          role: isHost ? 'host' : 'participant',
          isMuted: false,
          isCameraOn: true,
          speakingSeconds: 0,
          joinedAt: Date.now(),
          isHandRaised: false,
        };

        // Note: Default fake participants removed as requested by user.
        set(s => {
          const alreadyExists = s.liveParticipants.some(p => p.name === myName);
          const updatedParticipants = alreadyExists
            ? s.liveParticipants
            : [...s.liveParticipants, myParticipant];

          return {
            activeMeeting: meeting,
            isMeetingStartedByHost: isHost ? true : s.isMeetingStartedByHost,
            meetingStartedAt: s.meetingStartedAt || Date.now(),
            meetingSeconds: s.meetingSeconds || 0,
            isRecording: s.isRecording,
            recordingStartedAt: s.recordingStartedAt,
            recordingSeconds: s.recordingSeconds,
            liveParticipants: updatedParticipants,
            liveChat: s.liveChat.length > 0 ? s.liveChat : [{
              id: 'sys-open',
              senderId: 'system',
              senderName: 'System',
              message: `${meeting.title} started`,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              type: 'system',
            }],
            liveTranscript: s.liveTranscript,
            recordingBlobUrl: s.recordingBlobUrl,
          };
        });
      },

      closeMeeting: () => {
        set({
          activeMeeting: null,
          isRecording: false,
          recordingStartedAt: null,
          recordingSeconds: 0,
          meetingStartedAt: null,
          meetingSeconds: 0,
        });
      },

      // ── Recording ────────────────────────────────────────────────────────────
      startRecording: () => {
        set({ isRecording: true, recordingStartedAt: Date.now(), recordingSeconds: 0 });
      },

      stopRecording: () => {
        set({ isRecording: false });
      },

      tickRecording: () => {
        set(s => ({ recordingSeconds: s.isRecording ? s.recordingSeconds + 1 : s.recordingSeconds }));
      },

      tickMeeting: () => {
        set(s => ({ meetingSeconds: s.meetingSeconds + 1 }));
      },

      setRecordingBlob: (url, mime) => {
        set({ recordingBlobUrl: url, recordingMimeType: mime });
      },

      // ── Participants ──────────────────────────────────────────────────────────
      addParticipant: (p) => {
        set(s => ({ liveParticipants: [...s.liveParticipants.filter(x => x.id !== p.id), p] }));
      },

      removeParticipant: (id) => {
        set(s => ({ liveParticipants: s.liveParticipants.filter(p => p.id !== id) }));
      },

      toggleMute: (id) => {
        set(s => ({
          liveParticipants: s.liveParticipants.map(p => p.id === id ? { ...p, isMuted: !p.isMuted } : p),
        }));
      },

      toggleCamera: (id) => {
        set(s => ({
          liveParticipants: s.liveParticipants.map(p => p.id === id ? { ...p, isCameraOn: !p.isCameraOn } : p),
        }));
      },

      toggleHandRaise: (id) => {
        set(s => ({
          liveParticipants: s.liveParticipants.map(p => p.id === id ? { ...p, isHandRaised: !p.isHandRaised } : p),
        }));
      },

      // Every tick: increment speakingSeconds for participants who are "speaking"
      tickSpeaking: (speakingIds) => {
        set(s => ({
          liveParticipants: s.liveParticipants.map(p =>
            speakingIds.includes(p.id) && !p.isMuted
              ? { ...p, speakingSeconds: p.speakingSeconds + 1 }
              : p
          ),
        }));
      },

      // ── Chat ──────────────────────────────────────────────────────────────────
      sendChatMessage: (msg) => {
        const full: ChatMessage = { ...msg, id: 'chat-' + Date.now() };
        set(s => ({ liveChat: [...s.liveChat, full] }));
      },

      // ── Transcript ───────────────────────────────────────────────────────────
      addTranscriptLine: (line) => {
        const full: LiveTranscriptLine = { ...line, id: 'tr-' + Date.now() };
        set(s => ({ liveTranscript: [...s.liveTranscript, full] }));
      },

      // ── Finalize ─────────────────────────────────────────────────────────────
      finalizeSession: (_topicsOverride, _actionItemsOverride) => {
        const s = get();
        if (!s.activeMeeting) return null;

        const durationSec = s.meetingSeconds;
        
        // Finalize will now just return the current session state.
        // The API call to submit recording and run AI will be handled in the component.

        const session: CompletedSessionData = {
          meetingId: s.activeMeeting.id,
          title: s.activeMeeting.title,
          description: s.activeMeeting.description,
          date: s.activeMeeting.date,
          startTime: s.activeMeeting.time,
          durationSeconds: durationSec,
          recordingBlobUrl: s.recordingBlobUrl,
          recordingMimeType: s.recordingMimeType,
          chatMessages: s.liveChat,
          liveParticipants: s.liveParticipants,
          transcript: s.liveTranscript,
          topics: [],
          actionItems: [],
        };

        set({ completedSession: session });
        return session;
      },
    }),
    {
      name: 'meetwise-store',
      partialize: (state) => ({
        meetings: state.meetings,
        completedSession: state.completedSession,
        recordingBlobUrl: state.recordingBlobUrl,
        recordingMimeType: state.recordingMimeType,
      }),
    }
  )
);

// ── Per-user meeting isolation ─────────────────────────────────────────────────
// When called after login, load this user's meeting history from their own key.
export function loadUserMeetings(userId: string) {
  try {
    const key = `meetwise-meetings-${userId}`;
    const saved = localStorage.getItem(key);
    if (saved) {
      const meetings = JSON.parse(saved);
      useMeetingStore.setState({ meetings });
    } else {
      // First time this user — start with empty meetings list
      useMeetingStore.setState({ meetings: [] });
    }
  } catch {
    useMeetingStore.setState({ meetings: [] });
  }
}

export function saveUserMeetings(userId: string) {
  try {
    const key = `meetwise-meetings-${userId}`;
    const meetings = useMeetingStore.getState().meetings;
    localStorage.setItem(key, JSON.stringify(meetings));
  } catch {}
}
