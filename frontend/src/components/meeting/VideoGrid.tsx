import React from 'react';
import { RiMicOffLine, RiCameraOffLine, RiShieldUserLine } from 'react-icons/ri';
import type { Participant } from '../../types';
import { getInitials, getAvatarColor } from '../../utils/helpers';

interface VideoGridProps {
  participants: Participant[];
  activeSpeakerId?: string;
}

export const VideoGrid: React.FC<VideoGridProps> = ({ participants, activeSpeakerId }) => {
  const getGridClass = (count: number) => {
    if (count === 1) return 'grid-cols-1';
    if (count === 2) return 'grid-cols-2';
    if (count <= 4) return 'grid-cols-2';
    if (count <= 6) return 'grid-cols-3';
    return 'grid-cols-4';
  };

  return (
    <div
      className={`grid gap-3 h-full ${getGridClass(participants.length)}`}
      style={{ gridAutoRows: participants.length <= 4 ? '1fr' : 'minmax(120px, 1fr)' }}
    >
      {participants.map((participant) => (
        <div
          key={participant.id}
          className={`relative rounded-xl overflow-hidden bg-[#1a1a2e] border-2 transition-all duration-300 ${
            participant.id === activeSpeakerId
              ? 'border-indigo-500 shadow-lg shadow-indigo-500/20'
              : 'border-[#2a2a4a]'
          }`}
        >
          {/* Video placeholder */}
          <div className="w-full h-full min-h-[120px] flex items-center justify-center bg-gradient-to-br from-[#1a1a2e] to-[#252540]">
            {participant.isCameraOn ? (
              <div className="w-full h-full flex items-center justify-center">
                <div
                  className={`w-16 h-16 rounded-full ${getAvatarColor(participant.name)} flex items-center justify-center text-white text-xl font-bold`}
                >
                  {getInitials(participant.name)}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div
                  className={`w-14 h-14 rounded-full ${getAvatarColor(participant.name)} flex items-center justify-center text-white text-lg font-bold opacity-70`}
                >
                  {getInitials(participant.name)}
                </div>
                <div className="p-1 bg-[#0f0f1a] rounded">
                  <RiCameraOffLine className="w-4 h-4 text-gray-500" />
                </div>
              </div>
            )}
          </div>

          {/* Name bar */}
          <div className="absolute bottom-0 left-0 right-0 px-2 py-1.5 bg-gradient-to-t from-black/60 to-transparent flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {participant.role === 'host' && (
                <RiShieldUserLine className="w-3.5 h-3.5 text-yellow-400" />
              )}
              <span className="text-xs font-medium text-white truncate max-w-[100px]">
                {participant.name}
              </span>
            </div>
            <div className="flex items-center gap-1">
              {participant.isMuted && (
                <div className="p-0.5 bg-red-500/80 rounded">
                  <RiMicOffLine className="w-3 h-3 text-white" />
                </div>
              )}
            </div>
          </div>

          {/* Speaking indicator */}
          {participant.id === activeSpeakerId && !participant.isMuted && (
            <div className="absolute top-2 right-2">
              <div className="flex items-end gap-0.5 h-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="w-1 bg-indigo-400 rounded-sm"
                    style={{
                      height: `${30 + i * 25}%`,
                      animation: `pulse ${0.5 + i * 0.1}s ease-in-out infinite alternate`,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default VideoGrid;
