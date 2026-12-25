import { useEffect, useState } from 'react';
import { X, LogIn, UserPlus } from 'lucide-react';

export default function AuthModal({ isOpen, onClose, onLogin, onRegister }) {
  const [mode, setMode] = useState('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    setError('');
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter your email and password.');
      return;
    }
    if (mode === 'register' && password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await onLogin({ email: cleanEmail, password });
      } else {
        await onRegister({
          displayName: displayName.trim() || cleanEmail.split('@')[0],
          email: cleanEmail,
          password,
        });
      }
      setPassword('');
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to sign in right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/[0.1] bg-[#111114] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/15 sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 id="auth-modal-title" className="font-display text-lg font-semibold text-[#f4f4f5]">
              {mode === 'login' ? 'Sign in to Anchor' : 'Create your Anchor account'}
            </h2>
            <p className="text-xs text-[#a1a1aa]">
              Sync wins, tasks, check-ins, and shared partner plans directly through Anchor&apos;s own backend—no third-party popups.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in dialog"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[#71717a] hover:bg-white/[0.06] hover:text-[#f4f4f5]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mode switch */}
        <div className="mt-5 grid grid-cols-2 gap-1 rounded-full bg-[#09090b] p-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`min-h-[38px] rounded-full text-xs font-semibold transition-colors ${
              mode === 'login' ? 'bg-[#f4f4f5] text-[#050507]' : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`min-h-[38px] rounded-full text-xs font-semibold transition-colors ${
              mode === 'register' ? 'bg-[#f4f4f5] text-[#050507]' : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'register' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-name" className="block text-xs font-medium text-[#a1a1aa]">
                Your name
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g., Alex"
                maxLength={40}
                className="w-full rounded-full border border-white/[0.1] bg-[#09090b] px-4 py-2.5 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#a1a1aa]">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-full border border-white/[0.1] bg-[#09090b] px-4 py-2.5 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="block text-xs font-medium text-[#a1a1aa]">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={mode === 'register' ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
              className="w-full rounded-full border border-white/[0.1] bg-[#09090b] px-4 py-2.5 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400/90 via-orange-400/90 to-amber-300/90 px-5 py-2.5 text-xs font-semibold text-[#050507] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {mode === 'login' ? (
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
