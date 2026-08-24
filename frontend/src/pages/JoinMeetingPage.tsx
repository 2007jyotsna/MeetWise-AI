import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { RiUserAddLine, RiVideoAddLine, RiErrorWarningLine, RiKey2Line } from 'react-icons/ri';
import { useMeetingStore } from '../store/meetingStore';
import { useAuthStore } from '../store/authStore';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

export default function JoinMeetingPage() {
  const { code: routeCode } = useParams<{ code?: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  
  const [meetingCode, setMeetingCode] = useState(routeCode || '');
  const [name, setName] = useState(user?.name || sessionStorage.getItem('guestName') || '');
  const [error, setError] = useState('');
  const { getMeetingByCode, getMeetingById } = useMeetingStore();

  const handleProceedToLobby = (e: React.FormEvent) => {
    e.preventDefault();
    const codeToUse = meetingCode.trim();

    if (!codeToUse) {
      setError('Please enter a meeting code or link');
      return;
    }

    if (!name.trim()) {
      setError('Please enter your name');
      return;
    }

    const meeting = getMeetingByCode(codeToUse) || getMeetingById(codeToUse);
    sessionStorage.setItem('guestName', name);

    if (meeting) {
      navigate(`/lobby/${meeting.meetingCode || meeting.id}`);
    } else {
      // If code not found, still navigate to lobby with code so host/guest can initialize
      navigate(`/lobby/${codeToUse}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#121218] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-[#1c1c24] border border-white/10 rounded-3xl p-8 max-w-md w-full shadow-2xl"
      >
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30">
            <RiVideoAddLine className="text-3xl text-indigo-400" />
          </div>
        </div>
        
        <h1 className="text-2xl font-bold text-white text-center mb-2">Join Meeting</h1>
        <p className="text-gray-400 text-center mb-8 text-sm">
          Enter your name and meeting code to enter the pre-join lobby.
        </p>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-6 flex items-start gap-3">
            <RiErrorWarningLine className="text-red-400 text-xl flex-shrink-0" />
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}

        <form onSubmit={handleProceedToLobby} className="space-y-5">
          {!routeCode && (
            <Input
              label="Meeting Code or ID"
              placeholder="e.g. meet-abc12345"
              value={meetingCode}
              onChange={(e) => { setMeetingCode(e.target.value); setError(''); }}
              leftIcon={<RiKey2Line />}
            />
          )}

          <Input
            label="Your Display Name"
            placeholder="e.g. Vidya M"
            value={name}
            onChange={(e) => { setName(e.target.value); setError(''); }}
            leftIcon={<RiUserAddLine />}
          />

          <Button type="submit" size="lg" className="w-full rounded-full bg-blue-600 hover:bg-blue-700 py-3.5">
            Continue to Pre-Join Screen
          </Button>
        </form>
      </motion.div>
    </div>
  );
}
