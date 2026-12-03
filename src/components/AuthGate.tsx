import React, { useState } from 'react';
import { ChmsuSeal } from './ChmsuSeal';
import { signInWithGoogle, signInWithEmail, registerWithEmail } from '../firebase';

interface AuthGateProps {
  authLoading: boolean;
}

export const AuthGate: React.FC<AuthGateProps> = ({ authLoading }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mapAuthError = (err: any) => {
    const code = err?.code || '';
    if (code === 'auth/popup-closed-by-user') {
      return 'The sign-in window was closed before finishing. Please try again.';
    }
    if (code === 'auth/popup-blocked') {
      return 'Your browser blocked the sign-in window. Please allow popups for this site and try again.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Invalid email or password. Please check your credentials and try again.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists. Switch to Sign In instead.';
    }
    if (code === 'auth/weak-password') {
      return 'Password must be at least 6 characters long.';
    }
    if (code === 'auth/invalid-email') {
      return 'Please enter a valid email address.';
    }
    return err?.message || 'Unable to sign in right now. Please try again.';
  };

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setErrorMsg(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter your email and password.');
      return;
    }

    if (mode === 'register') {
      if (!fullName.trim()) {
        setErrorMsg('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
    }

    setSigningIn(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
      } else {
        await registerWithEmail(fullName, email, password);
      }
    } catch (err: any) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <ChmsuSeal size={56} />
          </div>
          <p className="text-[14px] font-medium text-[#374151]">Loading CHMSU Property Portal...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col justify-between p-4 sm:p-6">
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-[440px] bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 space-y-5 shadow-xs">
          <div className="flex flex-col items-center text-center space-y-2.5">
            <ChmsuSeal size={64} />
            <div className="space-y-1">
              <p className="text-[12.5px] font-semibold text-[#006B26]">
                Carlos Hilado Memorial State University
              </p>
              <h1 className="text-[21px] font-bold text-[#111827] tracking-tight leading-snug">
                Asset &amp; IT Resource Portal
              </h1>
              <p className="text-[13px] text-[#4B5563]">
                Talisay Campus · Sign in or register to manage equipment and requests
              </p>
            </div>
          </div>

          {/* Sign In / Register Tabs */}
          <div className="grid grid-cols-2 bg-[#F3F4F6] p-1 rounded-lg text-[13px] font-medium">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`py-1.5 rounded-md transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#111827] shadow-2xs font-semibold' : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`py-1.5 rounded-md transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-white text-[#111827] shadow-2xs font-semibold' : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              Register
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[12.5px] text-[#991B1B]">
              {errorMsg}
            </div>
          )}

          {/* Email & Password Form */}
          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-[12px] font-semibold text-[#374151] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="e.g. Engr. Danielle Santos"
                  disabled={signingIn}
                  className="w-full h-10 px-3 text-[13px] bg-white border border-[#D1D5DB] rounded-md text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#006B26]"
                />
              </div>
            )}

            <div>
              <label className="block text-[12px] font-semibold text-[#374151] mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="name@chmsu.edu.ph"
                disabled={signingIn}
                autoComplete="email"
                className="w-full h-10 px-3 text-[13px] bg-white border border-[#D1D5DB] rounded-md text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#006B26]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#374151] mb-1">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                disabled={signingIn}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className="w-full h-10 px-3 text-[13px] bg-white border border-[#D1D5DB] rounded-md text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#006B26]"
              />
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-[12px] font-semibold text-[#374151] mb-1">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  disabled={signingIn}
                  autoComplete="new-password"
                  className="w-full h-10 px-3 text-[13px] bg-white border border-[#D1D5DB] rounded-md text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#006B26]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={signingIn}
              className="w-full h-10 px-4 bg-[#006B26] hover:bg-[#00551E] disabled:opacity-60 text-white text-[13.5px] font-semibold rounded-md transition-colors cursor-pointer"
            >
              {signingIn
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>

          {/* Divider */}
          <div className="relative flex items-center py-0.5">
            <div className="flex-grow border-t border-[#E5E7EB]" />
            <span className="shrink mx-3 text-[11.5px] font-medium text-[#6B7280] uppercase">or</span>
            <div className="flex-grow border-t border-[#E5E7EB]" />
          </div>

          {/* Continue with Google */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="w-full h-10 px-4 bg-white hover:bg-[#F9FAFB] disabled:opacity-60 text-[#111827] border border-[#D1D5DB] text-[13.5px] font-semibold rounded-md flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.24-.92 2.29-1.96 3v2.49h3.17c1.86-1.71 2.93-4.23 2.93-7.22 0-.44-.04-.86-.23-1.25z"
              />
              <path
                fill="#34A853"
                d="M12.17 22c2.65 0 4.88-.88 6.51-2.38l-3.17-2.49c-.88.59-2 .95-3.34.95-2.57 0-4.75-1.73-5.53-4.06H3.37v2.57C4.99 19.8 8.32 22 12.17 22z"
              />
              <path
                fill="#FBBC05"
                d="M6.64 14.02A5.95 5.95 0 0 1 6.32 12c0-.7.12-1.38.32-2.02V7.41H3.37A9.97 9.97 0 0 0 2.17 12c0 1.61.39 3.13 1.2 4.59l3.27-2.57z"
              />
              <path
                fill="#EA4335"
                d="M12.17 5.92c1.44 0 2.74.5 3.76 1.47l2.82-2.82C17.04 2.99 14.82 2 12.17 2 8.32 2 4.99 4.2 3.37 7.41l3.27 2.57c.78-2.33 2.96-4.06 5.53-4.06z"
              />
            </svg>
            Continue with Google
          </button>

          <p className="text-[11.5px] text-[#6B7280] text-center leading-relaxed pt-2 border-t border-[#F3F4F6]">
            First-time staff accounts start with Department Staff access. Contact the Property &amp; Supply Office or System Administrator for office role assignments.
          </p>
        </div>
      </div>

      <p className="text-[12px] text-[#6B7280] text-center py-4">
        Carlos Hilado Memorial State University · Talisay Campus
      </p>
    </div>
  );
};
