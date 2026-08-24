import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  RiCalendarLine,
  RiTimeLine,
  RiTeamLine,
  RiArrowRightLine,
  RiCheckboxCircleLine,
  RiLiveLine,
} from 'react-icons/ri';
import type { Meeting } from '../../types';
import { formatDate, formatMinutes } from '../../utils/helpers';
import { Badge } from '../ui/Badge';

interface MeetingCardProps {
  meeting: Meeting;
  index?: number;
}

export const MeetingCard: React.FC<MeetingCardProps> = ({ meeting, index = 0 }) => {
  const statusConfig = {
    completed: { label: 'Completed', variant: 'success' as const, icon: RiCheckboxCircleLine },
    live: { label: 'Live', variant: 'danger' as const, icon: RiLiveLine },
    processing: { label: 'Processing', variant: 'warning' as const, icon: RiTimeLine },
    scheduled: { label: 'Scheduled', variant: 'info' as const, icon: RiCalendarLine },
  };

  const config = statusConfig[meeting.status];
  const StatusIcon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="group bg-[#1a1a2e] border border-[#2a2a4a] rounded-xl p-5 hover:border-indigo-500/40 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/10 transition-all duration-300"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="font-semibold text-white group-hover:text-indigo-300 transition-colors line-clamp-1 flex-1">
          {meeting.title}
        </h3>
        <Badge variant={config.variant} dot>
          <StatusIcon className="w-3 h-3" />
          {config.label}
        </Badge>
      </div>

      {meeting.description && (
        <p className="text-sm text-gray-400 mb-3 line-clamp-2">{meeting.description}</p>
      )}

      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 mb-4">
        <span className="flex items-center gap-1.5">
          <RiCalendarLine className="w-3.5 h-3.5" />
          {formatDate(meeting.date)}
        </span>
        {meeting.time && (
          <span className="flex items-center gap-1.5">
            <RiTimeLine className="w-3.5 h-3.5" />
            {meeting.time}
          </span>
        )}
        {meeting.duration > 0 && (
          <span className="flex items-center gap-1.5">
            <RiTimeLine className="w-3.5 h-3.5" />
            {formatMinutes(meeting.duration)}
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <RiTeamLine className="w-3.5 h-3.5" />
          {meeting.participants.length} participants
        </span>
      </div>

      {meeting.status === 'completed' && (
        <Link
          to={`/results/${meeting.id}`}
          className="flex items-center gap-2 text-sm text-indigo-400 hover:text-indigo-300 font-medium transition-colors group/link"
        >
          View Results
          <RiArrowRightLine className="w-4 h-4 group-hover/link:translate-x-1 transition-transform" />
        </Link>
      )}
      {meeting.status === 'live' && (
        <Link
          to={`/meeting/${meeting.id}`}
          className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300 font-medium transition-colors group/link"
        >
          Join Meeting
          <RiArrowRightLine className="w-4 h-4 group-hover/link:translate-x-1 transition-transform" />
        </Link>
      )}
      {meeting.status === 'processing' && (
        <Link
          to={`/processing/${meeting.id}`}
          className="flex items-center gap-2 text-sm text-yellow-400 hover:text-yellow-300 font-medium transition-colors group/link"
        >
          View Progress
          <RiArrowRightLine className="w-4 h-4 group-hover/link:translate-x-1 transition-transform" />
        </Link>
      )}
      {meeting.status === 'scheduled' && (
        <Link
          to={`/meeting/${meeting.id}`}
          className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 font-medium transition-colors group/link"
        >
          Start Meeting
          <RiArrowRightLine className="w-4 h-4 group-hover/link:translate-x-1 transition-transform" />
        </Link>
      )}
    </motion.div>
  );
};

export default MeetingCard;
