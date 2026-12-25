import { useEffect, useState } from 'react';
import { Check, Maximize2, Minimize2, Pause, Play, Plus, X } from 'lucide-react';

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.18);
      gain.gain.setValueAtTime(0.0001, now + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.06, now + i * 0.18 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.18 + 0.7);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.18);
      osc.stop(now + i * 0.18 + 0.75);
    });
  } catch {
    // Ignore Web Audio restrictions
  }
}

function formatSeconds(totalSec) {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getAdaptiveMinutes(energy) {
  if (energy <= 2) return 5;
  if (energy === 3) return 15;
  return 25;
}

export default function FocusSessionPanel({ task, initialMinutes, onCompleteTask, onClose }) {
  const [totalSeconds, setTotalSeconds] = useState(initialMinutes * 60);
  const [secondsLeft, setSecondsLeft] = useState(initialMinutes * 60);
  const [running, setRunning] = useState(true);
  const [finished, setFinished] = useState(false);
  const [zenMode, setZenMode] = useState(false);

  useEffect(() => {
    const secs = initialMinutes * 60;
    setTotalSeconds(secs);
    setSecondsLeft(secs);
    setRunning(true);
    setFinished(false);
  }, [task.id, initialMinutes]);

  useEffect(() => {
    if (!running || finished) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setFinished(true);
          playGentleChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, finished]);

  // Live countdown in browser tab title
  useEffect(() => {
    const baseTitle = 'Anchor — Life Planner & Empathetic Wins Companion';
    if (finished) {
      document.title = `Done · ${task.title} — Anchor`;
    } else if (running) {
      document.title = `${formatSeconds(secondsLeft)} · ${task.title} — Anchor`;
    } else {
      document.title = `Paused · ${task.title} — Anchor`;
    }
    return () => {
      document.title = baseTitle;
    };
  }, [secondsLeft, running, finished, task.title]);

  // Escape exits Zen Mode cleanly without canceling the focus block
  useEffect(() => {
    if (!zenMode) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') setZenMode(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [zenMode]);

  const progress = totalSeconds > 0 ? (totalSeconds - secondsLeft) / totalSeconds : 1;
  const radius = zenMode ? 54 : 15;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progress);

  const handleExtendFive = () => {
    setTotalSeconds((prev) => prev + 300);
    setSecondsLeft((prev) => prev + 300);
    setFinished(false);
    setRunning(true);
  };

  if (zenMode) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Zen focus mode for ${task.title}`}
        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050507]/95 px-6 text-center backdrop-blur-md"
      >
        <button
          type="button"
          onClick={() => setZenMode(false)}
          aria-label="Exit Zen mode"
          title="Exit full screen"
          className="absolute right-5 top-5 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/[0.06] text-[#a1a1aa] transition-colors hover:bg-white/[0.12] hover:text-[#f4f4f5]"
        >
          <Minimize2 className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="w-full max-w-md space-y-6">
          <div className="relative mx-auto flex h-36 w-36 items-center justify-center">
            <svg className="h-36 w-36 -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="4"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={finished ? '#34d399' : '#fbbf24'}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-[stroke-dashoffset] duration-500"
              />
            </svg>
            <span className="font-mono-num absolute text-2xl font-semibold text-[#f4f4f5]">
              {finished ? '00:00' : formatSeconds(secondsLeft)}
            </span>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-amber-200/90">
              {finished ? 'Session complete' : running ? 'One step at a time' : 'Paused'}
            </p>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#f4f4f5]">
              {task.title}
            </h2>
            {task.smallestStep && (
              <p className="text-sm leading-relaxed text-[#a1a1aa]">
                {task.smallestStep}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {!finished ? (
              <button
                type="button"
                onClick={() => setRunning((prev) => !prev)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white/[0.08] px-5 py-2 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.14]"
              >
                {running ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Resume</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleExtendFive}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white/[0.08] px-5 py-2 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.14]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>5 more min</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onCompleteTask(task);
                onClose();
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-emerald-400/20 px-5 py-2 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-400/30"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Mark Done</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center rounded-full px-4 py-2 text-xs font-medium text-[#71717a] transition-colors hover:text-[#f4f4f5]"
            >
              End
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label={`Focus timer for ${task.title}`}
      className="mb-3 rounded-xl border border-amber-400/25 bg-[#09090b] p-3.5 space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center">
            <svg className="h-9 w-9 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
              <circle
                cx="18"
                cy="18"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="2.5"
              />
              <circle
                cx="18"
                cy="18"
                r={radius}
                fill="none"
                stroke={finished ? '#34d399' : '#fbbf24'}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-[stroke-dashoffset] duration-500"
              />
            </svg>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono-num text-base font-semibold text-[#f4f4f5]">
                {finished ? '00:00' : formatSeconds(secondsLeft)}
              </span>
              <span className="text-xs text-amber-200/90">
                {finished ? 'Session complete' : running ? 'Focusing' : 'Paused'}
              </span>
            </div>
            <p className="truncate text-xs font-medium text-[#d4d4d8]">{task.title}</p>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setZenMode(true)}
            aria-label="Expand to Zen focus mode"
            title="Zen mode"
            className="flex min-h-[32px] min-w-[32px] items-center justify-center rounded-full text-[#71717a] hover:bg-white/[0.06] hover:text-[#f4f4f5]"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="End focus timer"
            title="Close"
            className="flex min-h-[32px] min-w-[32px] items-center justify-center rounded-full text-[#71717a] hover:bg-white/[0.06] hover:text-[#f4f4f5]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {task.smallestStep && (
        <p className="text-xs leading-relaxed text-[#a1a1aa]">
          <span className="text-[#71717a]">Step: </span>
          {task.smallestStep}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {!finished ? (
          <button
            type="button"
            onClick={() => setRunning((prev) => !prev)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-white/[0.08] px-3.5 py-1 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.14]"
          >
            {running ? (
              <>
                <Pause className="h-3 w-3" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3" aria-hidden="true" />
                <span>Resume</span>
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleExtendFive}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-white/[0.08] px-3.5 py-1 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.14]"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            <span>5 min</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            onCompleteTask(task);
            onClose();
          }}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-emerald-400/20 px-3.5 py-1 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-400/30"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Mark Done</span>
        </button>
      </div>
    </div>
  );
}
