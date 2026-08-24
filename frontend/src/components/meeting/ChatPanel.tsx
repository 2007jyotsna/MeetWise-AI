import React, { useState, useRef, useEffect } from 'react';
import { RiSendPlaneLine, RiEmotionLine } from 'react-icons/ri';
import type { ChatMessage } from '../../types';
import { getInitials, getAvatarColor } from '../../utils/helpers';
import { mockChatMessages } from '../../data/mockData';

export const ChatPanel: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>(mockChatMessages);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;
    const newMsg: ChatMessage = {
      id: Date.now().toString(),
      senderId: 'user-1',
      senderName: 'You',
      message: input.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'text',
    };
    setMessages((prev) => [...prev, newMsg]);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-[#2a2a4a]">
        <h3 className="font-semibold text-white">Chat</h3>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map((msg) => (
          <div key={msg.id}>
            {msg.type === 'system' ? (
              <div className="text-center">
                <span className="text-xs text-gray-500 bg-white/5 px-3 py-1 rounded-full">
                  {msg.message}
                </span>
              </div>
            ) : (
              <div
                className={`flex gap-2 ${msg.senderId === 'user-1' ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`w-7 h-7 rounded-full ${getAvatarColor(msg.senderName)} flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0 mt-0.5`}
                >
                  {getInitials(msg.senderName)}
                </div>
                <div
                  className={`max-w-[75%] ${msg.senderId === 'user-1' ? 'items-end' : 'items-start'} flex flex-col gap-0.5`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-gray-400">{msg.senderName}</span>
                    <span className="text-[10px] text-gray-600">{msg.timestamp}</span>
                  </div>
                  <div
                    className={`rounded-xl px-3 py-2 text-sm ${
                      msg.senderId === 'user-1'
                        ? 'bg-indigo-600 text-white rounded-tr-sm'
                        : 'bg-[#252540] text-gray-200 rounded-tl-sm'
                    }`}
                  >
                    {msg.message}
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-3 border-t border-[#2a2a4a]">
        <div className="flex items-center gap-2 bg-[#0f0f1a] border border-[#2a2a4a] rounded-xl px-3 py-2">
          <button className="text-gray-500 hover:text-gray-300 transition-colors flex-shrink-0">
            <RiEmotionLine className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="flex-1 bg-transparent text-sm text-white placeholder-gray-500 outline-none"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim()}
            className="flex-shrink-0 p-1.5 rounded-lg bg-indigo-600 text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-indigo-700 transition-colors"
          >
            <RiSendPlaneLine className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatPanel;
