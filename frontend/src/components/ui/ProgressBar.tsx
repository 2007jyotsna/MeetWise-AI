import { motion } from 'framer-motion';
import { cn } from '../../utils/helpers';

interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  showValue?: boolean;
  color?: 'indigo' | 'purple' | 'green' | 'blue' | 'red';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  animated?: boolean;
}

export default function ProgressBar({
  value,
  max = 100,
  label,
  showValue = false,
  color = 'indigo',
  size = 'md',
  className,
  animated = true,
}: ProgressBarProps) {
  const percent = Math.min(100, Math.max(0, (value / max) * 100));

  const colors = {
    indigo: 'from-indigo-500 to-indigo-400',
    purple: 'from-purple-500 to-purple-400',
    green: 'from-green-500 to-green-400',
    blue: 'from-blue-500 to-blue-400',
    red: 'from-red-500 to-red-400',
  };

  const sizes = {
    sm: 'h-1.5',
    md: 'h-2.5',
    lg: 'h-4',
  };

  return (
    <div className={cn('w-full', className)}>
      {(label || showValue) && (
        <div className="flex justify-between items-center mb-1.5">
          {label && <span className="text-sm text-gray-400">{label}</span>}
          {showValue && <span className="text-sm font-medium text-white">{Math.round(percent)}%</span>}
        </div>
      )}
      <div className={cn('w-full bg-dark-border rounded-full overflow-hidden', sizes[size])}>
        {animated ? (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percent}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className={cn('h-full rounded-full bg-gradient-to-r', colors[color])}
          />
        ) : (
          <div
            style={{ width: `${percent}%` }}
            className={cn('h-full rounded-full bg-gradient-to-r', colors[color])}
          />
        )}
      </div>
    </div>
  );
}
