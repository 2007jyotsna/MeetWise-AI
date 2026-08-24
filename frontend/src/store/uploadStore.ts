import { create } from 'zustand';

export type PlatformSource = 'google-meet' | 'zoom' | 'teams' | 'webex' | 'unknown';

export interface UploadedFileData {
  // File metadata
  fileName: string;
  fileSize: number;         // bytes
  fileMimeType: string;
  blobUrl: string;          // URL.createObjectURL() — real playable URL

  // Extracted from the video element
  durationSeconds: number;
  videoWidth: number;
  videoHeight: number;
  thumbnailDataUrl: string; // captured frame at 10%

  // Detected platform
  platform: PlatformSource;
  meetingTitle: string;     // derived from filename

  // Processing metadata
  uploadedAt: string;       // ISO timestamp
  processingId: string;     // used as route param
}

interface UploadState {
  uploadedFile: UploadedFileData | null;
  isExtracting: boolean;
  extractionError: string | null;
}

interface UploadActions {
  setUploadedFile: (data: UploadedFileData) => void;
  setExtracting: (val: boolean) => void;
  setExtractionError: (err: string | null) => void;
  clearUpload: () => void;
}

export const useUploadStore = create<UploadState & UploadActions>((set) => ({
  uploadedFile: null,
  isExtracting: false,
  extractionError: null,

  setUploadedFile: (data) => set({ uploadedFile: data, isExtracting: false, extractionError: null }),
  setExtracting: (val) => set({ isExtracting: val }),
  setExtractionError: (err) => set({ extractionError: err, isExtracting: false }),
  clearUpload: () => set({ uploadedFile: null, isExtracting: false, extractionError: null }),
}));

// ── Helpers ────────────────────────────────────────────────────────────────────

/** Detect the meeting platform from the file name */
export function detectPlatform(fileName: string): PlatformSource {
  const name = fileName.toLowerCase();
  if (name.includes('meet') || name.includes('google')) return 'google-meet';
  if (name.includes('zoom')) return 'zoom';
  if (name.includes('teams') || name.includes('microsoft')) return 'teams';
  if (name.includes('webex') || name.includes('cisco')) return 'webex';
  return 'unknown';
}

/** Turn a raw filename into a readable meeting title */
export function deriveMeetingTitle(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^.]+$/, '');
  // Remove timestamps like _20250805_143021
  const cleaned = withoutExt
    .replace(/_\d{8}_\d{6}/g, '')
    .replace(/-\d{4}-\d{2}-\d{2}/g, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > 3 ? cleaned : 'Uploaded Meeting';
}

/** Load a File into a video element and extract duration + thumbnail */
export function extractVideoMetadata(
  _file: File,
  blobUrl: string
): Promise<{ durationSeconds: number; videoWidth: number; videoHeight: number; thumbnailDataUrl: string }> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.src = blobUrl;

    video.onloadedmetadata = () => {
      const duration = Math.round(video.duration) || 0;
      // Seek to ~10% for thumbnail
      video.currentTime = Math.min(duration * 0.1, 5);
    };


    video.onseeked = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = Math.min(video.videoWidth || 640, 640);
        canvas.height = Math.round(canvas.width * ((video.videoHeight || 360) / (video.videoWidth || 640)));
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        resolve({
          durationSeconds: Math.round(video.duration) || 0,
          videoWidth: video.videoWidth || 1280,
          videoHeight: video.videoHeight || 720,
          thumbnailDataUrl: canvas.toDataURL('image/jpeg', 0.7),
        });
      } catch {
        resolve({ durationSeconds: Math.round(video.duration) || 0, videoWidth: 1280, videoHeight: 720, thumbnailDataUrl: '' });
      }
      video.src = '';
    };

    video.onerror = () => reject(new Error('Cannot read video metadata. File may be corrupted.'));

    // Timeout fallback after 8s
    setTimeout(() => {
      if (video.duration) {
        resolve({ durationSeconds: Math.round(video.duration), videoWidth: 1280, videoHeight: 720, thumbnailDataUrl: '' });
      } else {
        reject(new Error('Video metadata extraction timed out.'));
      }
    }, 8000);
  });
}

export const PLATFORM_META: Record<PlatformSource, { label: string; color: string; icon: string }> = {
  'google-meet': { label: 'Google Meet', color: 'text-green-400 bg-green-500/10 border-green-500/20', icon: '🟢' },
  'zoom':        { label: 'Zoom',        color: 'text-blue-400 bg-blue-500/10 border-blue-500/20',   icon: '🔵' },
  'teams':       { label: 'Microsoft Teams', color: 'text-purple-400 bg-purple-500/10 border-purple-500/20', icon: '🟣' },
  'webex':       { label: 'Cisco Webex', color: 'text-orange-400 bg-orange-500/10 border-orange-500/20', icon: '🟠' },
  'unknown':     { label: 'Video Recording', color: 'text-gray-400 bg-gray-500/10 border-gray-500/20', icon: '⚪' },
};
