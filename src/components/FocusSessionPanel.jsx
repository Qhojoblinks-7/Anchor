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

  useEffect(() => {
    if (!zenMode) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') setZenMode(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [zenMode]);

  const progress = totalSeconds > 0 ? (totalSeconds - secondsLeft) / totalSeconds : 1;
  const radius = zenMode ? 54 : 14;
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
        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#09090b] px-6 text-center"
      >
        <button
          type="button"
          onClick={() => setZenMode(false)}
          aria-label="Exit Zen mode"
          title="Exit full screen"
          className="absolute right-5 top-5 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#71717a] transition-colors hover:bg-white/[0.05] hover:text-[#f4f4f5]"
        >
          <Minimize2 className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="w-full max-w-md space-y-7">
          <div className="relative mx-auto flex h-36 w-36 items-center justify-center">
            <svg className="h-36 w-36 -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="2.5"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={finished ? '#fde68a' : '#f4f4f5'}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-[stroke-dashoffset] duration-500"
              />
            </svg>
            <span className="font-mono-num absolute text-2xl font-medium text-[#f4f4f5]">
              {finished ? '00:00' : formatSeconds(secondsLeft)}
            </span>
          </div>

          <div className="space-y-2">
            <p className="text-xs text-[#71717a]">
              {finished ? 'Session complete' : running ? 'Focusing' : 'Paused'}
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
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-white/[0.12] px-5 py-2 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.06]"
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
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-white/[0.12] px-5 py-2 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.06]"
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
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#f4f4f5] px-5 py-2 text-xs font-semibold text-[#09090b] transition-colors hover:bg-white"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mark Done</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[42px] items-center rounded-lg px-4 py-2 text-xs font-medium text-[#71717a] transition-colors hover:text-[#f4f4f5]"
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
      className="border-y border-white/[0.09] bg-white/[0.02] px-3 py-3.5 space-y-3 rounded-lg"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center">
            <svg className="h-8 w-8 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
              <circle
                cx="18"
                cy="18"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="2"
              />
              <circle
                cx="18"
                cy="18"
                r={radius}
                fill="none"
                stroke={finished ? '#fde68a' : '#f4f4f5'}
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-[stroke-dashoffset] duration-500"
              />
            </svg>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono-num text-sm font-semibold text-[#f4f4f5]">
                {finished ? '00:00' : formatSeconds(secondsLeft)}
              </span>
              <span className="text-xs text-[#71717a]">
                {finished ? 'Complete' : running ? 'Focusing' : 'Paused'}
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
            className="flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg text-[#71717a] hover:bg-white/[0.05] hover:text-[#f4f4f5]"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="End focus timer"
            title="Close"
            className="flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg text-[#71717a] hover:bg-white/[0.05] hover:text-[#f4f4f5]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {task.smallestStep && (
        <p className="text-xs leading-relaxed text-[#a1a1aa]">
          {task.smallestStep}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {!finished ? (
          <button
            type="button"
            onClick={() => setRunning((prev) => !prev)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/[0.1] px-3 py-1 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.06]"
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
            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-white/[0.1] px-3 py-1 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.06]"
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
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#f4f4f5] px-3 py-1 text-xs font-semibold text-[#09090b] transition-colors hover:bg-white"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Mark Done</span>
        </button>
      </div>
    </div>
  );
}
