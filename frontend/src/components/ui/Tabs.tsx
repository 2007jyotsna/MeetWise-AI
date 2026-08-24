import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/helpers';

interface Tab {
  id: string;
  label: string;
  icon?: React.ReactNode;
  content: React.ReactNode;
}

interface TabsProps {
  tabs: Tab[];
  defaultTab?: string;
  variant?: 'default' | 'pills' | 'underline';
  className?: string;
  onChange?: (tabId: string) => void;
}

export const Tabs: React.FC<TabsProps> = ({
  tabs,
  defaultTab,
  variant = 'default',
  className,
  onChange,
}) => {
  const [activeTab, setActiveTab] = useState(defaultTab || tabs[0]?.id);

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    onChange?.(tabId);
  };

  const tabVariants = {
    default: {
      container: 'flex gap-1 bg-[#0f0f1a] p-1 rounded-xl border border-[#2a2a4a]',
      tab: (isActive: boolean) =>
        cn(
          'relative flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200',
          isActive ? 'text-white' : 'text-gray-400 hover:text-gray-200'
        ),
      indicator: 'absolute inset-0 bg-indigo-600 rounded-lg',
    },
    pills: {
      container: 'flex gap-2',
      tab: (isActive: boolean) =>
        cn(
          'flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-all duration-200',
          isActive
            ? 'bg-indigo-600 text-white'
            : 'bg-[#1a1a2e] text-gray-400 hover:text-gray-200 border border-[#2a2a4a]'
        ),
      indicator: null,
    },
    underline: {
      container: 'flex gap-6 border-b border-[#2a2a4a]',
      tab: (isActive: boolean) =>
        cn(
          'flex items-center gap-2 pb-3 text-sm font-medium border-b-2 -mb-px transition-all duration-200',
          isActive
            ? 'border-indigo-500 text-indigo-400'
            : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-600'
        ),
      indicator: null,
    },
  };

  const v = tabVariants[variant];
  const activeContent = tabs.find((t) => t.id === activeTab)?.content;

  return (
    <div className={cn('w-full', className)}>
      <div className={v.container}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={v.tab(isActive)}
            >
              {variant === 'default' && isActive && v.indicator && (
                <motion.span
                  layoutId="tab-indicator"
                  className={v.indicator}
                  transition={{ type: 'spring', duration: 0.3 }}
                />
              )}
              {tab.icon && (
                <span className="relative z-10 flex-shrink-0">{tab.icon}</span>
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-4">{activeContent}</div>
    </div>
  );
};

export default Tabs;
