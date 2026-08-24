import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RiVideoAddLine, RiCalendarLine, RiTimeLine, RiFileCopyLine,
  RiCheckLine, RiArrowRightLine, RiUserAddLine, RiShareLine,
} from 'react-icons/ri';
import { useMeetingStore } from '../store/meetingStore';
import { useAuthStore } from '../store/authStore';
import { generateMeetingId, copyToClipboard } from '../utils/helpers';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

interface CreateMeetingForm {
  title: string;
  description: string;
  date: string;
  time: string;
}

export default function CreateMeetingPage() {
  const [meetingId, setMeetingId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const { createMeeting, isLoading } = useMeetingStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const { register, handleSubmit, formState: { errors } } = useForm<CreateMeetingForm>({
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      time: '10:00',
    },
  });

  const onSubmit = async (data: CreateMeetingForm) => {
    const meetingCode = generateMeetingId();
    await createMeeting({ ...data, hostName: user?.name || 'You', meetingCode });
    setMeetingId(meetingCode);
  };


  const handleCopy = async () => {
    if (meetingId) {
      setCopied(true);
      await navigator.clipboard.writeText(meetingId);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyLink = async () => {
    if (meetingId) {
      const fullUrl = `${window.location.origin}/join/${meetingId}`;
      await copyToClipboard(fullUrl);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    }
  };

  const handleJoinMeeting = () => {
    const { activeMeeting } = useMeetingStore.getState();
    const code = activeMeeting?.meetingCode || meetingId || 'meet-live';
    navigate(`/lobby/${code}`);
  };

  return (
    <div className="p-6 lg:p-8 max-w-3xl">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <RiVideoAddLine className="text-indigo-400" />
          Create New Meeting
        </h1>
        <p className="text-gray-400 mt-1">Set up your meeting and get a unique Meeting ID to share with participants</p>
      </motion.div>

      <AnimatePresence mode="wait">
        {!meetingId ? (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-dark-card border border-dark-border rounded-2xl p-8"
          >
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <Input
                label="Meeting Title"
                type="text"
                placeholder="e.g. Q3 Sprint Planning"
                leftIcon={<RiVideoAddLine />}
                error={errors.title?.message}
                {...register('title', { required: 'Meeting title is required', minLength: { value: 3, message: 'Title too short' } })}
              />

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Meeting Description</label>
                <textarea
                  placeholder="What will this meeting cover? (optional)"
                  rows={3}
                  className="w-full bg-dark-bg border border-dark-border rounded-xl px-4 py-3 text-white placeholder-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all duration-200 resize-none"
                  {...register('description')}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Date"
                  type="date"
                  leftIcon={<RiCalendarLine />}
                  error={errors.date?.message}
                  {...register('date', { required: 'Date is required' })}
                />
                <Input
                  label="Time"
                  type="time"
                  leftIcon={<RiTimeLine />}
                  error={errors.time?.message}
                  {...register('time', { required: 'Time is required' })}
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button type="submit" loading={isLoading} size="lg" className="flex-1">
                  Create Meeting <RiArrowRightLine />
                </Button>
                <Button type="button" variant="secondary" size="lg" onClick={() => navigate('/dashboard')}>
                  Cancel
                </Button>
              </div>
            </form>
          </motion.div>
        ) : (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6"
          >
            {/* Success Card */}
            <div className="bg-green-500/10 border border-green-500/30 rounded-2xl p-6 text-center">
              <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
                <RiCheckLine className="text-green-400 text-3xl" />
              </div>
              <h2 className="text-white font-bold text-xl mb-1">Meeting Created!</h2>
              <p className="text-gray-400 text-sm">Your meeting is ready. Share the Meeting ID with participants.</p>
            </div>

            {/* Meeting ID */}
            <div className="bg-dark-card border border-dark-border rounded-2xl p-6">
              <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                <RiShareLine className="text-indigo-400" /> Meeting ID
              </h3>
              <div className="flex items-center gap-3">
                <div className="flex-1 bg-dark-bg border border-dark-border rounded-xl px-4 py-3">
                  <p className="text-indigo-300 font-mono font-bold text-lg tracking-widest">{meetingId}</p>
                </div>
                <button
                  onClick={handleCopy}
                  className={`flex items-center gap-2 px-4 py-3 rounded-xl border font-medium text-sm transition-all ${
                    copied
                      ? 'bg-green-500/20 border-green-500/30 text-green-400'
                      : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/20'
                  }`}
                >
                  {copied ? <><RiCheckLine /> Copied!</> : <><RiFileCopyLine /> Copy</>}
                </button>
              </div>
            </div>

            {/* Invite Info */}
            <div className="bg-dark-card border border-dark-border rounded-2xl p-6">
              <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                <RiUserAddLine className="text-purple-400" /> Invite Participants
              </h3>
              <p className="text-gray-400 text-sm mb-4">
                Share the Meeting ID with your team. Participants can join using this ID from the dashboard.
              </p>
              <div className="bg-dark-bg rounded-xl p-4 border border-dark-border flex items-center justify-between gap-3">
                <p className="text-gray-300 text-sm flex-1 break-all">
                  <span className="text-gray-500">Join link: </span>
                  <span className="text-indigo-400 font-mono text-xs">
                    {window.location.origin}/join/{meetingId}
                  </span>
                </p>
                <button
                  onClick={handleCopyLink}
                  className={`flex-shrink-0 flex items-center justify-center p-2 rounded-lg border transition-all ${
                    linkCopied
                      ? 'bg-green-500/20 border-green-500/30 text-green-400'
                      : 'bg-white/5 border-white/10 text-gray-400 hover:text-white hover:bg-white/10'
                  }`}
                  title="Copy Link"
                >
                  {linkCopied ? <RiCheckLine /> : <RiFileCopyLine />}
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Button onClick={handleJoinMeeting} size="lg" className="flex-1">
                <RiVideoAddLine /> Join Meeting Room
              </Button>
              <Button variant="secondary" size="lg" onClick={() => navigate('/dashboard')}>
                Back to Dashboard
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
