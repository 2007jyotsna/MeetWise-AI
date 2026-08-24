import React from 'react';
import {
  RiMicOffLine,
  RiMicLine,
  RiCameraOffLine,
  RiCameraLine,
  RiShieldUserLine,
} from 'react-icons/ri';
import type { Participant } from '../../types';
import { getInitials, getAvatarColor } from '../../utils/helpers';
import { Badge } from '../ui/Badge';

interface ParticipantListProps {
  participants: Participant[];
  currentUserId?: string;
}

export const ParticipantList: React.FC<ParticipantListProps> = ({
  participants,
  currentUserId,
}) => {
  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-[#2a2a4a]">
        <h3 className="font-semibold text-white">
          Participants{' '}
          <span className="text-sm text-gray-400 font-normal">({participants.length})</span>
        </h3>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {participants.map((participant) => (
          <div
            key={participant.id}
            className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-white/5 transition-colors"
          >
            <div className="relative flex-shrink-0">
              <div
                className={`w-9 h-9 rounded-full ${getAvatarColor(participant.name)} flex items-center justify-center text-white text-xs font-bold`}
              >
                {getInitials(participant.name)}
              </div>
              {participant.isCameraOn && (
                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-[#1a1a2e]" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-medium text-white truncate">
                  {participant.name}
                </span>
                {participant.id === currentUserId && (
                  <span className="text-[10px] text-indigo-400">(You)</span>
                )}
                {participant.role === 'host' && (
                  <RiShieldUserLine className="w-3 h-3 text-yellow-400 flex-shrink-0" />
                )}
              </div>
              <p className="text-xs text-gray-400 capitalize">{participant.role}</p>
            </div>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {participant.isMuted ? (
                <Badge variant="danger" size="sm">
                  <RiMicOffLine className="w-3 h-3" />
                </Badge>
              ) : (
                <span className="p-1 rounded text-green-400">
                  <RiMicLine className="w-3.5 h-3.5" />
                </span>
              )}
              {!participant.isCameraOn && (
                <span className="p-1 rounded text-gray-500">
                  <RiCameraOffLine className="w-3.5 h-3.5" />
                </span>
              )}
              {participant.isCameraOn && (
                <span className="p-1 rounded text-green-400">
                  <RiCameraLine className="w-3.5 h-3.5" />
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ParticipantList;
