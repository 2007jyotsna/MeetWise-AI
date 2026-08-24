import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { RiCheckLine, RiBrainLine, RiErrorWarningLine, RiBarChartLine } from 'react-icons/ri';
import { useMeetingStore } from '../store/meetingStore';

// ── Processing steps shown to the user ────────────────────────────────────────
const STEPS = [
  { id: 'upload',      label: 'Uploading recording',         detail: 'Sending audio data to server…' },
  { id: 'transcript',  label: 'Processing transcript',        detail: 'Reading speech-to-text data…' },
  { id: 'summary',     label: 'Generating AI summary',        detail: 'Analysing with Gemini AI…' },
  { id: 'timeline',    label: 'Building meeting timeline',    detail: 'Extracting key moments…' },
  { id: 'actions',     label: 'Extracting action items',      detail: 'Identifying tasks & owners…' },
  { id: 'finalising',  label: 'Finalising results',           detail: 'Preparing your dashboard…' },
];

type StepStatus = 'waiting' | 'active' | 'done';

export default function AIProcessingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { completedSession } = useMeetingStore();
  const targetId = id || completedSession?.meetingId || 'meet-live';

  const [stepStatuses, setStepStatuses] = useState<StepStatus[]>(
    STEPS.map((_, i) => (i === 0 ? 'active' : 'waiting'))
  );
  const [overallStatus, setOverallStatus] = useState<'processing' | 'completed' | 'error'>('processing');
  const [errorMsg, setErrorMsg]           = useState('');
  const intervalRef     = useRef<any>(null);
  const stepAdvanceRef  = useRef<any>(null);
  const currentStepRef  = useRef(0);
  const statusRef       = useRef<'processing' | 'completed' | 'error'>('processing');

  // ── Update step statuses from backend analysis data ───────────────────────
  const updateStepsFromData = (data: any) => {
    // data may be { status, summary, transcripts, timeline, action_items, ... }
    const hasTranscripts = Array.isArray(data.transcripts) && data.transcripts.length > 0;
    const hasSummary     = data.summary && (data.summary.executive_summary || data.summary.key_points);
    const hasTimeline    = Array.isArray(data.timeline) && data.timeline.length > 0;
    const hasActions     = Array.isArray(data.action_items) && data.action_items.length > 0;

    const next: StepStatus[] = STEPS.map(() => 'waiting');
    // Upload step: consider done if we have any transcripts (recording saved + processed)
    next[0] = hasTranscripts ? 'done' : (hasTranscripts || !hasSummary ? 'active' : 'waiting');
    // Transcript
    next[1] = hasTranscripts ? 'done' : (hasTranscripts ? 'active' : (hasSummary || hasTimeline ? 'waiting' : 'active'));
    // Summary
    next[2] = hasSummary ? 'done' : (hasSummary ? 'active' : 'waiting');
    // Timeline
    next[3] = hasTimeline ? 'done' : (hasTimeline ? 'active' : 'waiting');
    // Actions
    next[4] = hasActions ? 'done' : (hasActions ? 'active' : 'waiting');
    // Finalising — if status is completed mark done
    next[5] = data.status === 'completed' ? 'done' : 'waiting';

    // If any later step is done, earlier steps should at least be active/done
    for (let i = 0; i < next.length; i++) {
      if (next.slice(0, i).every(s => s === 'done')) continue;
      if (next[i] === 'done') {
        for (let j = 0; j < i; j++) if (next[j] === 'waiting') next[j] = 'active';
      }
    }
    setStepStatuses(next);
  };

  useEffect(() => {
    // Kick off analysis immediately when page loads
    fetch(`http://localhost:8000/api/meeting/${targetId}/analyze`, { method: 'POST' }).catch(() => {});

    // Poll every 2s for completion and update individual step statuses from real data
    const checkStatus = async () => {
      try {
        const res  = await fetch(`http://localhost:8000/api/meeting/${targetId}/analysis`);
        if (!res.ok) return;
        const data = await res.json();

        // Update UI steps based on backend content
        updateStepsFromData(data);

        if (data.status === 'completed') {
          clearInterval(intervalRef.current);
          clearInterval(stepAdvanceRef.current);
          clearTimeout(timeout);
          clearInterval(retrigger);
          setOverallStatus('completed');
          statusRef.current = 'completed';
          setTimeout(() => navigate(`/results/${targetId}`), 1200);
        }
      } catch (err) {
        // silent — network errors will be retried on next interval
      }
    };

    intervalRef.current = setInterval(checkStatus, 2000);
    checkStatus(); // immediate first check

    // Re-trigger analysis every 25s in case background task died silently
    const retrigger = setInterval(() => {
      if (statusRef.current === 'processing') {
        fetch(`http://localhost:8000/api/meeting/${targetId}/analyze`, { method: 'POST' }).catch(() => {});
      }
    }, 25000);

    // 15-minute hard timeout
    const timeout = setTimeout(() => {
      if (statusRef.current === 'processing') {
        clearInterval(intervalRef.current);
        clearInterval(stepAdvanceRef.current);
        clearInterval(retrigger);
        setOverallStatus('error');
        statusRef.current = 'error';
        setErrorMsg('Processing is taking longer than expected. Please try uploading again or check your internet connection.');
      }
    }, 900000);

    return () => {
      clearInterval(intervalRef.current);
      clearInterval(stepAdvanceRef.current);
      clearInterval(retrigger);
      clearTimeout(timeout);
    };
  }, [targetId]);

  const completedCount = stepStatuses.filter(s => s === 'done').length;
  const progress = Math.round((completedCount / STEPS.length) * 100);

  return (
    <div className="min-h-screen bg-[#05050A] text-white flex items-center justify-center p-6">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/8 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-violet-500/8 rounded-full blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-2xl shadow-indigo-500/30">
            <RiBrainLine className="text-white text-3xl" />
          </div>
        </div>

        <h1 className="text-2xl font-bold text-center mb-1">
          {overallStatus === 'completed' ? 'Analysis Complete!' : overallStatus === 'error' ? 'Processing Failed' : 'Analysing Your Meeting'}
        </h1>
        <p className="text-gray-400 text-sm text-center mb-8">
          {overallStatus === 'processing' ? 'Processing actual meeting data — this takes about 15–30 seconds' :
           overallStatus === 'completed' ? 'Your interactive meeting dashboard is ready' : errorMsg}
        </p>

        {overallStatus === 'error' ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="bg-red-500/10 border border-red-500/20 rounded-2xl p-5 text-center">
            <RiErrorWarningLine className="text-red-400 text-3xl mx-auto mb-2" />
            <p className="text-red-300 text-sm">{errorMsg}</p>
            <button onClick={() => navigate('/dashboard')}
              className="mt-4 px-5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-medium transition-colors">
              Back to Dashboard
            </button>
          </motion.div>
        ) : overallStatus === 'completed' ? (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="text-center">
            <div className="w-20 h-20 rounded-full bg-green-500/20 border border-green-500/40 flex items-center justify-center mx-auto mb-6 shadow-[0_0_40px_rgba(34,197,94,0.25)]">
              <RiCheckLine className="text-green-400 text-4xl" />
            </div>
            <button onClick={() => navigate(`/results/${targetId}`)}
              className="px-8 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 font-semibold text-sm transition-colors shadow-lg shadow-indigo-500/25 flex items-center gap-2 mx-auto">
              View Meeting Dashboard <RiBarChartLine />
            </button>
          </motion.div>
        ) : (
          <>
            {/* Progress bar */}
            <div className="mb-6">
              <div className="flex justify-between text-xs text-gray-400 mb-1.5">
                <span>Processing…</span>
                <span>{progress}%</span>
              </div>
              <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full"
                  initial={{ width: '0%' }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                />
              </div>
            </div>

            {/* Steps list */}
            <div className="bg-white/3 border border-white/8 rounded-2xl overflow-hidden divide-y divide-white/5">
              {STEPS.map((step, i) => {
                const status = stepStatuses[i];
                return (
                  <motion.div key={step.id}
                    initial={{ opacity: 0.4 }}
                    animate={{ opacity: status === 'waiting' ? 0.4 : 1 }}
                    className="flex items-center gap-4 px-4 py-3.5">
                    {/* Status icon */}
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all ${
                      status === 'done'   ? 'bg-green-500/20 border border-green-500/40' :
                      status === 'active' ? 'bg-indigo-500/20 border border-indigo-500/40' :
                                           'bg-white/5 border border-white/10'}`}>
                      {status === 'done' ? (
                        <RiCheckLine className="text-green-400 text-sm" />
                      ) : status === 'active' ? (
                        <svg className="animate-spin w-4 h-4 text-indigo-400" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                        </svg>
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
                      )}
                    </div>
                    {/* Labels */}
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${status === 'waiting' ? 'text-white/30' : 'text-white'}`}>
                        {step.label}
                      </p>
                      {status === 'active' && (
                        <p className="text-indigo-400 text-xs mt-0.5">{step.detail}</p>
                      )}
                    </div>
                    {/* Done badge */}
                    {status === 'done' && (
                      <span className="text-green-400 text-xs font-medium shrink-0">Done</span>
                    )}
                  </motion.div>
                );
              })}
            </div>

            <p className="text-center text-gray-500 text-xs mt-5">
              Do not close this tab — processing in background
            </p>
          </>
        )}
      </div>
    </div>
  );
}
