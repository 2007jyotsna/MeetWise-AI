export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'host' | 'participant' | 'admin';
  preferredLanguage: string;
  createdAt: string;
  notificationSettings: NotificationSettings;
}

export interface NotificationSettings {
  emailNotifications: boolean;
  meetingReminders: boolean;
  summaryReady: boolean;
  weeklyDigest: boolean;
}

export interface Meeting {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  duration: number; // in minutes
  meetingCode?: string; // used for join links
  hostId: string;
  hostName: string;
  participants: Participant[];
  status: 'scheduled' | 'live' | 'processing' | 'completed';
  recordingUrl?: string;
  summary?: MeetingSummary;
  transcriptUrl?: string;
  createdAt: string;
}

export interface Participant {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'host' | 'participant';
  status: 'present' | 'absent' | 'late';
  joinTime?: string;
  leaveTime?: string;
  speakingTime: number; // in seconds
  participationPercent: number;
  isMuted: boolean;
  isCameraOn: boolean;
}

export interface MeetingSummary {
  executiveSummary: string;
  keyDecisions: string[];
  actionItems: ActionItem[];
  topics: Topic[];
  productivityScore: number;
  sentiment: 'positive' | 'neutral' | 'negative';
}

export interface ActionItem {
  id: string;
  task: string;
  owner: string;
  deadline: string;
  priority: 'high' | 'medium' | 'low';
  status: 'pending' | 'in-progress' | 'completed';
}

export interface Topic {
  id: string;
  title: string;
  startTime: number; // in seconds
  endTime: number;
  timestamp: string;
  speakers: string[];
  description: string;
}

export interface TranscriptSegment {
  id: string;
  speakerId: string;
  speakerName: string;
  text: string;
  startTime: number;
  endTime: number;
  language: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  message: string;
  timestamp: string;
  type: 'text' | 'file' | 'system';
}

export interface AttendanceRecord {
  participantId: string;
  participantName: string;
  status: 'present' | 'absent' | 'late';
  joinTime: string;
  leaveTime: string;
  speakingTime: number;
  participationPercent: number;
}

export interface DashboardStats {
  totalMeetings: number;
  hoursRecorded: number;
  aiSummaries: number;
  totalParticipants: number;
  topicsDiscussed: number;
  decisionsCount: number;
  productivityScore: number;
  speakingDistribution: SpeakingData[];
  participationData: ParticipationData[];
  activityData: ActivityData[];
}

export interface SpeakingData {
  name: string;
  value: number;
  color: string;
}

export interface ParticipationData {
  name: string;
  participation: number;
  speaking: number;
}

export interface ActivityData {
  time: string;
  activity: number;
}

export interface ProcessingStep {
  id: number;
  label: string;
  status: 'pending' | 'processing' | 'completed';
}

export interface UploadProgress {
  fileName: string;
  progress: number;
  status: 'uploading' | 'processing' | 'completed' | 'error';
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface MeetingState {
  meetings: Meeting[];
  activeMeeting: Meeting | null;
  isLoading: boolean;
  error: string | null;
}

export interface UIState {
  sidebarOpen: boolean;
  chatPanelOpen: boolean;
  participantsPanelOpen: boolean;
  darkMode: boolean;
  notifications: Notification[];
}

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  timestamp: string;
}

export type Language = 'English' | 'Tamil' | 'Hindi' | 'Telugu' | 'Malayalam' | 'Kannada';

export interface Translation {
  language: Language;
  content: string;
}
