import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Loader2, X } from 'lucide-react';
import { signInWithEmail, signInWithGoogle, signUpWithEmail } from '../lib/firebase';

export type AuthMode = 'login' | 'signup';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: AuthMode;
  onClose: () => void;
  onSuccess: (message: string) => void;
  onContinueGuest: () => void;
}

function extractAuthCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string') {
    return (err as { code: string }).code;
  }
  return '';
}

function formatAuthError(err: unknown): string {
  const code = extractAuthCode(err);
  const raw = err instanceof Error ? err.message : String(err);
  const combined = `${code} ${raw}`;

  if (
    combined.includes('auth/operation-not-allowed') ||
    combined.includes('PASSWORD_LOGIN_DISABLED') ||
    combined.includes('auth/admin-restricted-operation')
  ) {
    return 'Email/Password sign-in is not enabled for this Firebase project yet. Use "Continue with Google" above, or enable Email/Password in Firebase Console → Authentication → Sign-in method.';
  }
  if (combined.includes('auth/unauthorized-domain')) {
    return 'This website domain is not authorized in Firebase Auth yet. Add this domain under Firebase Console → Authentication → Settings → Authorized domains, or continue as guest.';
  }
  if (
    combined.includes('requests-from-referer') ||
    combined.includes('API_KEY_HTTP_REFERRER_BLOCKED') ||
    combined.includes('auth/api-key-not-valid')
  ) {
    return 'This site URL is blocked by the Firebase API key referrer settings. Add this domain to allowed referrers in Google Cloud Console.';
  }
  if (combined.includes('auth/email-already-in-use')) {
    return 'That email already has an account. Try logging in instead.';
  }
  if (combined.includes('auth/invalid-credential') || combined.includes('auth/wrong-password')) {
    return 'Incorrect email or password. Please try again.';
  }
  if (combined.includes('auth/user-not-found')) {
    return 'No account found for that email. Sign up to create one.';
  }
  if (combined.includes('auth/weak-password')) {
    return 'Choose a password with at least 6 characters.';
  }
  if (combined.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (combined.includes('auth/user-disabled')) {
    return 'This account has been disabled.';
  }
  if (combined.includes('auth/too-many-requests')) {
    return 'Too many failed attempts. Wait a minute and try again, or use "Continue with Google" above.';
  }
  if (combined.includes('auth/network-request-failed')) {
    return 'Network error contacting the sign-in server. Check your connection or ad blocker and try again.';
  }
  if (combined.includes('auth/popup-blocked')) {
    return 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.';
  }
  if (combined.includes('auth/cancelled-popup-request')) {
    return 'A sign-in window is already open. Finish or close it and try again.';
  }
  if (combined.includes('auth/popup-closed-by-user')) {
    return 'Sign-in window was closed before finishing.';
  }
  return code
    ? `Could not complete authentication (${code}). Please try again.`
    : 'Could not complete authentication. Please try again.';
}

export function AuthModal({
  isOpen,
  initialMode,
  onClose,
  onSuccess,
  onContinueGuest,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(null);
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
  };

  const handleGoogle = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
      onSuccess('Signed in with Google. Progress synced!');
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'signup') {
      if (!name.trim()) {
        setError('Please enter your display name.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const { verificationSent } = await signUpWithEmail(name.trim(), trimmedEmail, password);
        onSuccess(
          verificationSent
            ? `Welcome, ${name.trim()}! Check your email to verify for cloud sync.`
            : `Welcome, ${name.trim()}! Your account is ready. Verify your email later to enable cloud sync.`,
        );
      } else {
        await signInWithEmail(trimmedEmail, password);
        onSuccess('Welcome back! Progress synced.');
      }
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 shadow-2xl space-y-5 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute top-4 right-4 min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-1 pr-8">
          <h2
            id="auth-modal-title"
            className="font-display text-2xl font-bold text-slate-900 dark:text-white"
          >
            {mode === 'signup' ? 'Create your account' : 'Log in to StoryCode'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Sync progress across all 8 language tracks and appear on the leaderboard.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              mode === 'signup'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Sign up
          </button>
        </div>

        {/* Google Sign-In */}
        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="min-h-[46px] w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-900 dark:text-white transition-colors disabled:opacity-60 cursor-pointer"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.4c-.2 1.2-1.4 3.6-5.4 3.6-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.8 0 3 .8 3.7 1.4l2.5-2.4C16.6 3.2 14.5 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          <span>or with email</span>
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          {mode === 'signup' && (
            <div className="space-y-1">
              <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Display name
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full min-h-[44px] pl-3.5 pr-11 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'signup' && (
            <div className="space-y-1">
              <label htmlFor="auth-confirm" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Confirm password
              </label>
              <input
                id="auth-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="p-3 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="min-h-[46px] w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{mode === 'signup' ? 'Create Account' : 'Log in'}</span>
          </button>
        </form>

        <div className="text-center pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onContinueGuest();
            }}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
          >
            Continue exploring as guest
          </button>
        </div>
      </div>
    </div>
  );
}
