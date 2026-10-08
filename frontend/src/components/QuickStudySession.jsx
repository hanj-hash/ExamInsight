import { useState, useEffect, useRef } from 'react';
import { X, Play, Pause, SkipForward, RotateCcw, Flame, Target, BookOpen } from 'lucide-react';

const FOCUS_TIME = 25 * 60;

function QuickStudySession({ topics, onClose }) {
  const allTopics = topics && topics.length > 0 ? topics : [];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_TIME);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running]);

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');
  const current = allTopics[currentIndex];
  const progress = ((FOCUS_TIME - secondsLeft) / FOCUS_TIME) * 100;

  const handleSkip = () => {
    if (allTopics.length === 0) return;
    const nextIndex = (currentIndex + 1) % allTopics.length;
    setCurrentIndex(nextIndex);
    setSecondsLeft(FOCUS_TIME);
    setRunning(false);
  };

  const handleResetTimer = () => {
    setSecondsLeft(FOCUS_TIME);
    setRunning(false);
  };

  const priorityIcon = current?.priority_label === 'High'
    ? <Flame className="w-4 h-4 text-rose-400" />
    : current?.priority_label === 'Medium'
    ? <Target className="w-4 h-4 text-amber-400" />
    : <BookOpen className="w-4 h-4 text-blue-400" />;

  if (!current) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
         style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(12px)' }}>
      <div
        className="w-full max-w-sm rounded-3xl p-7 relative overflow-hidden"
        style={{
          background: 'linear-gradient(160deg, #111827 0%, #0a0f1e 100%)',
          border: '1px solid rgba(255,255,255,0.1)',
          boxShadow: '0 32px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.05)',
        }}
      >
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl">
          <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full blur-3xl opacity-20"
               style={{ background: 'radial-gradient(circle, #e11d48 0%, transparent 70%)' }} />
        </div>

        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-xl transition-all text-slate-500 hover:text-white"
          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}
        >
          <X className="w-4 h-4" />
        </button>

        {/* Title */}
        <div className="text-center mb-6">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">⚡ Quick Study Session</p>
          <p className="text-xs text-slate-600">Pomodoro · {allTopics.length} topics</p>
        </div>

        {/* Timer */}
        <div className="relative flex items-center justify-center mb-4">
          <svg className="w-40 h-40 -rotate-90" viewBox="0 0 160 160">
            <circle cx="80" cy="80" r="68" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
            <circle
              cx="80" cy="80" r="68"
              fill="none"
              stroke="url(#timerGrad)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 68}`}
              strokeDashoffset={`${2 * Math.PI * 68 * (1 - progress / 100)}`}
              style={{ transition: 'stroke-dashoffset 1s linear' }}
            />
            <defs>
              <linearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#e11d48" />
                <stop offset="100%" stopColor="#7c3aed" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute text-center">
            <p className="text-4xl font-black text-white tabular-nums tracking-tight">{minutes}:{seconds}</p>
            <p className="text-xs text-slate-500 mt-0.5">remaining</p>
          </div>
        </div>

        {/* Topic info */}
        <div className="rounded-2xl px-4 py-3 mb-5 text-center"
             style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
          <p className="text-xs text-slate-500 mb-1.5 flex items-center justify-center gap-1">
            {priorityIcon}
            Topic {currentIndex + 1} of {allTopics.length}
          </p>
          <p className="font-bold text-white text-base leading-snug">{current.topic_name}</p>
          <p className="text-xs text-slate-500 mt-1">
            <span style={{ color: current.priority_label === 'High' ? '#fb7185' : current.priority_label === 'Medium' ? '#fbbf24' : '#60a5fa' }}>
              {current.priority_label}
            </span>
            {' '}priority · {current.total_questions} questions
          </p>
        </div>

        {/* Controls */}
        <div className="flex gap-2 mb-3">
          <button
            onClick={() => setRunning(r => !r)}
            className="flex-1 py-3 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all"
            style={{
              background: running ? 'linear-gradient(135deg, #d97706, #b45309)' : 'linear-gradient(135deg, #e11d48, #be123c)',
              boxShadow: running ? '0 4px 20px rgba(217,119,6,0.3)' : '0 4px 20px rgba(225,29,72,0.3)',
            }}
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pause' : secondsLeft === FOCUS_TIME ? 'Start' : 'Resume'}
          </button>

          <button
            onClick={handleSkip}
            className="flex-1 py-3 rounded-xl font-semibold text-sm text-slate-300 flex items-center justify-center gap-2 transition-all hover:text-white"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.09)' }}
          >
            <SkipForward className="w-4 h-4" />
            Next Topic
          </button>
        </div>

        {secondsLeft !== FOCUS_TIME && (
          <div className="text-center">
            <button
              onClick={handleResetTimer}
              className="text-xs text-slate-500 hover:text-slate-300 inline-flex items-center gap-1 transition"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Timer
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default QuickStudySession;