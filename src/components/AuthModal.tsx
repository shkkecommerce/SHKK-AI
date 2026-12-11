import React, { useState } from 'react';
import { X } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { UserAccount } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: UserAccount) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }

    const displayName =
      mode === 'signup' && name.trim()
        ? name.trim()
        : normalizedEmail.split('@')[0];

    onSuccess({
      email: normalizedEmail,
      name: displayName,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-[#141211] rounded-2xl border border-white/15 shadow-2xl w-full max-w-md p-6 sm:p-7 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login modal"
          className="absolute top-5 right-5 p-1.5 rounded-lg text-[#8C857E] hover:text-[#F5F3F0] hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <BrandMark />

        <h2
          id="auth-modal-title"
          className="mt-5 text-[20px] font-bold text-[#F5F3F0]"
        >
          {mode === 'login' ? 'Sign in to shkk ai' : 'Create your account'}
        </h2>
        <p className="mt-1 text-[13px] text-[#A8A19A]">
          {mode === 'login'
            ? 'Access your saved cover letters, summaries, and PDF downloads.'
            : 'Keep every tailored application organized privately.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'signup' && (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-[12.5px] font-medium text-[#D6D0C9] mb-1.5"
              >
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Patel"
                className="w-full rounded-lg border border-white/12 bg-[#0C0B0A] px-3.5 py-2.5 text-[13.5px] text-[#F5F3F0] placeholder:text-[#6E6862] focus:outline-none focus:border-[#E2A06B]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-[12.5px] font-medium text-[#D6D0C9] mb-1.5"
            >
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-white/12 bg-[#0C0B0A] px-3.5 py-2.5 text-[13.5px] text-[#F5F3F0] placeholder:text-[#6E6862] focus:outline-none focus:border-[#E2A06B]"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-[12.5px] font-medium text-[#D6D0C9] mb-1.5"
            >
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-white/12 bg-[#0C0B0A] px-3.5 py-2.5 text-[13.5px] text-[#F5F3F0] placeholder:text-[#6E6862] focus:outline-none focus:border-[#E2A06B]"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2 text-[12.5px] text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full bg-[#F5F3F0] hover:bg-white text-[#0A0807] text-[13.5px] font-semibold py-2.5 px-4 rounded-lg transition-colors cursor-pointer"
          >
            {mode === 'login' ? 'Continue' : 'Create Account'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-white/10 text-center text-[12.5px] text-[#A8A19A]">
          {mode === 'login' ? (
            <>
              New to shkk ai?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className="font-semibold text-[#F5F3F0] hover:underline cursor-pointer"
              >
                Create an account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className="font-semibold text-[#F5F3F0] hover:underline cursor-pointer"
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
