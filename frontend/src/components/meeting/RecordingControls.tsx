import React from 'react';
import { motion } from 'framer-motion';
import { RiRecordCircleLine, RiStopCircleLine } from 'react-icons/ri';
import { formatDuration } from '../../utils/helpers';
import { Button } from '../ui/Button';

interface RecordingControlsProps {
  isRecording: boolean;
  recordingTime: number;
  onStartRecording: () => void;
  onStopRecording: () => void;
  isHost?: boolean;
}

export const RecordingControls: React.FC<RecordingControlsProps> = ({
  isRecording,
  recordingTime,
  onStartRecording,
  onStopRecording,
  isHost = false,
}) => {
  if (!isHost) return null;

  return (
    <div className="flex items-center gap-3">
      {isRecording && (
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-1.5"
        >
          <span className="w-2 h-2 bg-red-500 rounded-full recording-dot" />
          <span className="text-sm font-mono text-red-400 font-medium">
            {formatDuration(recordingTime)}
          </span>
        </motion.div>
      )}

      {isRecording ? (
        <Button
          variant="danger"
          size="sm"
          onClick={onStopRecording}
          leftIcon={<RiStopCircleLine className="w-4 h-4" />}
        >
          Stop Recording
        </Button>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={onStartRecording}
          leftIcon={<RiRecordCircleLine className="w-4 h-4 text-red-400" />}
          className="border-red-500/30 text-red-400 hover:bg-red-500/10"
        >
          Record
        </Button>
      )}
    </div>
  );
};

export default RecordingControls;
