import React, { useState } from 'react';
import {
  Mail,
  Lock,
  User,
  X,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase/config';
import { AppUser } from '../types';
import { saveStoredUserSession, DEFAULT_PROFILE } from '../utils/storage';
import { saveUserProfileCloud } from '../firebase/firestoreService';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: AppUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
}) => {
  const [authMethod, setAuthMethod] = useState<'email' | 'google'>('email');
  const [emailMode, setEmailMode] = useState<'login' | 'signup'>('login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  if (!isOpen) return null;

  const getFirebaseErrorMessage = (err: any): string => {
    const code = err?.code || '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
        return 'Incorrect email or password. Please verify your credentials and try again.';
      case 'auth/user-not-found':
        return 'No account found with this email. Switch to "Sign Up" to create an account.';
      case 'auth/email-already-in-use':
        return 'An account already exists with this email. Switch to "Log In" above.';
      case 'auth/weak-password':
        return 'Password is too weak. Please enter at least 6 characters.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please try again later or reset your password.';
      case 'auth/network-request-failed':
        return 'Network connection issue. Please check your internet connection.';
      case 'auth/operation-not-allowed':
        return 'This sign-in method is not enabled in your Firebase Console. Please enable Email/Password or Google under Authentication > Sign-in method.';
      case 'auth/popup-closed-by-user':
        return 'Google sign-in was cancelled.';
      default:
        return err?.message || 'Authentication failed. Please try again.';
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    setIsLoading(true);

    try {
      if (emailMode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        const fbUser = cred.user;
        const displayName = name.trim() || cleanEmail.split('@')[0];

        if (name.trim()) {
          try {
            await updateProfile(fbUser, { displayName: name.trim() });
          } catch (_) {}
        }

        const appUser: AppUser = {
          uid: fbUser.uid,
          email: fbUser.email,
          displayName: displayName,
          photoURL: fbUser.photoURL,
        };

        await saveUserProfileCloud(fbUser.uid, {
          ...DEFAULT_PROFILE,
          uid: fbUser.uid,
          email: cleanEmail,
          name: displayName,
          updatedAt: new Date().toISOString(),
        } as any).catch(console.warn);

        saveStoredUserSession(appUser);
        onAuthSuccess(appUser);
        onClose();
      } else {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        const fbUser = cred.user;

        const appUser: AppUser = {
          uid: fbUser.uid,
          email: fbUser.email,
          displayName: fbUser.displayName || cleanEmail.split('@')[0],
          photoURL: fbUser.photoURL,
        };

        saveStoredUserSession(appUser);
        onAuthSuccess(appUser);
        onClose();
      }
    } catch (err: any) {
      console.error('Email authentication error in modal:', err);
      setErrorMessage(getFirebaseErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMessage('Please enter your email above to receive a password reset link.');
      return;
    }
    setIsLoading(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setSuccessMessage(`Password reset link sent to ${cleanEmail}. Check your inbox!`);
    } catch (err: any) {
      setErrorMessage(getFirebaseErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    setSuccessMessage('');
    setIsLoading(true);

    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        const user = result.user;
        const appUser: AppUser = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || user.email?.split('@')[0] || 'User',
          photoURL: user.photoURL,
        };

        await saveUserProfileCloud(user.uid, {
          ...DEFAULT_PROFILE,
          uid: user.uid,
          email: user.email,
          name: appUser.displayName,
          photoURL: user.photoURL,
          updatedAt: new Date().toISOString(),
        } as any).catch(console.warn);

        saveStoredUserSession(appUser);
        onAuthSuccess(appUser);
        onClose();
      }
    } catch (err: any) {
      console.error('Google Sign-in error in modal:', err);
      setErrorMessage(getFirebaseErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0f0f14] text-slate-100 shadow-2xl">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-32 w-64 bg-gradient-to-b from-[#e05d38]/20 to-transparent blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="relative border-b border-white/[0.06] p-6 pb-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#e05d38] via-[#d4af37] to-[#6e9975] p-[1.5px] shadow-lg shadow-[#e05d38]/10">
                <div className="flex h-full w-full items-center justify-center rounded-[14px] bg-[#0a0a0d] font-black text-white text-base">
                  S
                </div>
              </div>
              <div>
                <h3 className="text-base font-black tracking-tight text-white">
                  Swasthya<span className="text-[#e05d38]">Fit</span> Cloud Account
                </h3>
                <p className="text-[11px] text-zinc-400">
                  Firebase Authentication (Google + Email/Password)
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="rounded-full p-2 text-zinc-400 hover:bg-white/[0.05] hover:text-white transition"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-xl bg-white/[0.03] border border-white/[0.06] p-2.5 text-xs text-zinc-300">
            <ShieldCheck className="h-4 w-4 text-[#6e9975] shrink-0" />
            <span>Persistent cloud sync across all your devices</span>
          </div>
        </div>

        {/* Tab Switcher: Continue with Email vs Google */}
        <div className="grid grid-cols-2 p-3 bg-white/[0.02] border-b border-white/[0.04]">
          <button
            type="button"
            onClick={() => {
              setAuthMethod('email');
              setErrorMessage('');
              setSuccessMessage('');
            }}
            className={`flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-xl transition ${
              authMethod === 'email'
                ? 'bg-[#e05d38] text-white shadow-md shadow-[#e05d38]/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
            <span>Email & Password</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMethod('google');
              setErrorMessage('');
              setSuccessMessage('');
            }}
            className={`flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-xl transition ${
              authMethod === 'google'
                ? 'bg-[#e05d38] text-white shadow-md shadow-[#e05d38]/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2">
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              Google Sign-In
            </span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4">
          {successMessage && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>{successMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-500/10 border border-rose-500/20 p-3 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* METHOD 1: EMAIL & PASSWORD */}
          {authMethod === 'email' && (
            <div>
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/[0.06]">
                <span className="text-xs font-semibold text-zinc-300">
                  {emailMode === 'login' ? 'Sign in with your email' : 'Create your account'}
                </span>

                <div className="inline-flex rounded-xl bg-[#14141c] p-1 border border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => {
                      setEmailMode('login');
                      setErrorMessage('');
                      setSuccessMessage('');
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                      emailMode === 'login' ? 'bg-[#e05d38] text-white shadow' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Log In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailMode('signup');
                      setErrorMessage('');
                      setSuccessMessage('');
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                      emailMode === 'signup' ? 'bg-[#e05d38] text-white shadow' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>
              </div>

              <form onSubmit={handleEmailAuth} className="space-y-4">
                {emailMode === 'signup' && (
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Arjun Sharma"
                        className="w-full rounded-2xl border border-white/[0.1] bg-[#14141b] pl-10 pr-4 py-3 text-sm text-white focus:border-[#e05d38] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-2xl border border-white/[0.1] bg-[#14141b] pl-10 pr-4 py-3 text-sm text-white focus:border-[#e05d38] focus:outline-none"
                      autoFocus
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-zinc-300">
                      Password
                    </label>
                    {emailMode === 'login' && (
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        className="text-xs text-[#e05d38] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={emailMode === 'signup' ? 'Min 6 characters' : '••••••••'}
                      className="w-full rounded-2xl border border-white/[0.1] bg-[#14141b] pl-10 pr-11 py-3 text-sm text-white focus:border-[#e05d38] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#e05d38] to-[#f0714c] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#e05d38]/20 hover:from-[#d05330] hover:to-[#e06340] active:scale-[0.98] transition disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <span>{emailMode === 'login' ? 'Sign In' : 'Create Account'}</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* METHOD 2: GOOGLE SIGN-IN */}
          {authMethod === 'google' && (
            <div className="space-y-4 py-2">
              <p className="text-xs text-zinc-300 text-center leading-relaxed">
                Connect your Google Account to authenticate and automatically sync your data with Firebase Firestore.
              </p>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-3 rounded-2xl border border-white/[0.12] bg-white/[0.05] hover:bg-white/[0.1] py-3.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
