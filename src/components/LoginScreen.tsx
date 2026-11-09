import React, { useState } from 'react';
import {
  Mail,
  Lock,
  User,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Flame,
  Eye,
  EyeOff,
  KeyRound,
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

interface LoginScreenProps {
  onAuthSuccess: (user: AppUser) => void;
  onContinueAsGuest?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onAuthSuccess, onContinueAsGuest }) => {
  // Main method: 'email' or 'google'
  const [authMethod, setAuthMethod] = useState<'email' | 'google'>('email');

  // Email mode: 'login' or 'signup'
  const [emailMode, setEmailMode] = useState<'login' | 'signup'>('login');

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Status & Error
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isResetSent, setIsResetSent] = useState(false);

  // Map Firebase error codes to friendly messages
  const getFirebaseErrorMessage = (err: any): string => {
    const code = err?.code || '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
        return 'Incorrect email or password. Please verify your credentials and try again.';
      case 'auth/user-not-found':
        return 'No account found with this email. Switch to "Sign Up" to create a new account.';
      case 'auth/email-already-in-use':
        return 'An account already exists with this email address. Switch to "Log In" above.';
      case 'auth/weak-password':
        return 'Password is too weak. Please enter at least 6 characters.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/too-many-requests':
        return 'Access temporarily blocked due to repeated failed attempts. Please reset your password or try again later.';
      case 'auth/network-request-failed':
        return 'Network connection issue. Please check your internet connection.';
      case 'auth/operation-not-allowed':
        return 'This sign-in method is not enabled in your Firebase Console. Please enable Email/Password or Google in Firebase Console > Authentication > Sign-in method, or tap "Explore as Guest" below to start immediately.';
      case 'auth/popup-closed-by-user':
        return 'Google sign-in was cancelled.';
      case 'auth/popup-blocked':
        return 'Sign-in popup was blocked by your browser. Please allow popups for this site.';
      default:
        return err?.message || 'Authentication failed. Please try again.';
    }
  };

  // Handle Email Form Submission (Login or Sign Up)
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
        // Create new account with Email + Password
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        const fbUser = cred.user;

        // Optionally update display name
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

        // Create user document in Firestore under this UID with complete default fitness targets
        await saveUserProfileCloud(fbUser.uid, {
          ...DEFAULT_PROFILE,
          uid: fbUser.uid,
          email: cleanEmail,
          name: displayName,
          updatedAt: new Date().toISOString(),
        } as any).catch((err) => console.warn('Firestore profile sync note:', err));

        saveStoredUserSession(appUser);
        onAuthSuccess(appUser);
      } else {
        // Log in existing account with Email + Password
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
      }
    } catch (err: any) {
      console.error('Email authentication error:', err);
      setErrorMessage(getFirebaseErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Forgot Password Reset Email
  const handleForgotPassword = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMessage('Please enter your email address in the field above to receive a password reset link.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setIsResetSent(true);
      setSuccessMessage(`Password reset link sent to ${cleanEmail}. Check your inbox!`);
    } catch (err: any) {
      setErrorMessage(getFirebaseErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Google Sign-In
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

        // Create or update user document in Firestore under this UID with complete targets
        await saveUserProfileCloud(user.uid, {
          ...DEFAULT_PROFILE,
          uid: user.uid,
          email: user.email,
          name: appUser.displayName,
          photoURL: user.photoURL,
          updatedAt: new Date().toISOString(),
        } as any).catch((err) => console.warn('Firestore user doc sync note:', err));

        saveStoredUserSession(appUser);
        onAuthSuccess(appUser);
      }
    } catch (err: any) {
      console.error('Google Sign-in error:', err);
      setErrorMessage(getFirebaseErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0c10] text-[#f4f4f6] flex flex-col justify-between selection:bg-[#e05d38] selection:text-white relative overflow-hidden">
      {/* Background Ambient Glows */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#e05d38]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 -right-32 w-96 h-96 bg-[#6e9975]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 left-1/4 w-96 h-96 bg-[#d4af37]/5 rounded-full blur-3xl pointer-events-none" />

      {/* Main Content Container */}
      <div className="w-full max-w-lg mx-auto px-4 py-8 sm:py-12 flex-1 flex flex-col justify-center relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-gradient-to-br from-[#e05d38] to-[#993b1d] shadow-lg shadow-[#e05d38]/20 mb-4 border border-[#e05d38]/40">
            <Flame className="w-8 h-8 text-white" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1b1b24] border border-[#2a2a38] text-[11px] font-medium tracking-wide text-[#e05d38] mb-3">
            <Sparkles className="w-3 h-3 text-[#d4af37]" />
            <span>FITNESS & BODY ARCHITECTURE</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#f4f4f6]">
            Swasthya<span className="text-[#e05d38]">Fit</span>
          </h1>
          <p className="mt-2 text-sm text-[#8c8c9e] max-w-sm mx-auto leading-relaxed">
            Precision Indian calorie tracking, weekly transformation photo comparisons, and cloud-synced body composition.
          </p>

          {/* Quick Pillars */}
          <div className="mt-5 grid grid-cols-3 gap-2 max-w-md mx-auto text-left">
            <div className="p-2.5 rounded-xl bg-[#13131a] border border-[#242432]">
              <span className="text-xs font-semibold text-[#f4f4f6] block">🍛 Indian Focus</span>
              <span className="text-[10px] text-[#8c8c9e]">Roti, Dal, Katori, g</span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#13131a] border border-[#242432]">
              <span className="text-xs font-semibold text-[#f4f4f6] block">📸 Visual Split</span>
              <span className="text-[10px] text-[#8c8c9e]">Before ↔ Current</span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#13131a] border border-[#242432]">
              <span className="text-xs font-semibold text-[#f4f4f6] block">☁️ Cloud Sync</span>
              <span className="text-[10px] text-[#8c8c9e]">Firebase Firestore</span>
            </div>
          </div>
        </div>

        {/* Login Card */}
        <div className="bg-[#13131a] rounded-3xl border border-[#242432] p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
          {/* Main Option Switcher: Google vs Email */}
          <div className="flex p-1 bg-[#1a1a24] rounded-2xl mb-6 border border-[#272736]">
            <button
              type="button"
              onClick={() => {
                setAuthMethod('email');
                setErrorMessage('');
                setSuccessMessage('');
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                authMethod === 'email'
                  ? 'bg-[#e05d38] text-white shadow-md shadow-[#e05d38]/25'
                  : 'text-[#8c8c9e] hover:text-[#f4f4f6]'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Continue with Email</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMethod('google');
                setErrorMessage('');
                setSuccessMessage('');
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                authMethod === 'google'
                  ? 'bg-[#e05d38] text-white shadow-md shadow-[#e05d38]/25'
                  : 'text-[#8c8c9e] hover:text-[#f4f4f6]'
              }`}
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>

          {/* Success Banner */}
          {successMessage && (
            <div className="mb-5 p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 flex items-start gap-2.5 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
              <div className="flex-1 leading-relaxed">{successMessage}</div>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-950/40 border border-red-500/30 flex items-start gap-2.5 text-xs text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
              <div className="flex-1 leading-relaxed">{errorMessage}</div>
            </div>
          )}

          {/* OPTION 1: EMAIL + PASSWORD AUTH */}
          {authMethod === 'email' && (
            <div>
              {/* Sub-mode Toggle: Login vs Sign Up */}
              <div className="flex items-center justify-between border-b border-[#242432] pb-3 mb-5">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {emailMode === 'login' ? 'Welcome Back' : 'Create an Account'}
                  </h3>
                  <p className="text-xs text-[#8c8c9e]">
                    {emailMode === 'login'
                      ? 'Sign in to access your nutrition & fitness cloud sync'
                      : 'Set up your cloud profile with email and password'}
                  </p>
                </div>

                <div className="inline-flex rounded-xl bg-[#1b1b24] p-1 border border-[#282836]">
                  <button
                    type="button"
                    onClick={() => {
                      setEmailMode('login');
                      setErrorMessage('');
                      setSuccessMessage('');
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                      emailMode === 'login'
                        ? 'bg-[#e05d38] text-white shadow'
                        : 'text-[#8c8c9e] hover:text-white'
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
                      emailMode === 'signup'
                        ? 'bg-[#e05d38] text-white shadow'
                        : 'text-[#8c8c9e] hover:text-white'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>
              </div>

              {/* Email Form */}
              <form onSubmit={handleEmailAuth} className="space-y-4">
                {/* Name Field (Sign Up Only) */}
                {emailMode === 'signup' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#8c8c9e] uppercase tracking-wider mb-1.5">
                      Your Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8c8c9e]" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Arjun Sharma"
                        className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#1c1c27] border border-[#2f2f40] focus:border-[#e05d38] focus:ring-1 focus:ring-[#e05d38] text-sm text-white placeholder-[#5a5a6e] outline-none transition"
                      />
                    </div>
                  </div>
                )}

                {/* Email Field */}
                <div>
                  <label className="block text-xs font-semibold text-[#8c8c9e] uppercase tracking-wider mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8c8c9e]" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#1c1c27] border border-[#2f2f40] focus:border-[#e05d38] focus:ring-1 focus:ring-[#e05d38] text-sm text-white placeholder-[#5a5a6e] outline-none transition"
                      autoFocus
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-[#8c8c9e] uppercase tracking-wider">
                      Password
                    </label>
                    {emailMode === 'login' && (
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        className="text-xs text-[#e05d38] hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8c8c9e]" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={emailMode === 'signup' ? 'Min 6 characters' : '••••••••'}
                      className="w-full h-11 pl-10 pr-11 rounded-xl bg-[#1c1c27] border border-[#2f2f40] focus:border-[#e05d38] focus:ring-1 focus:ring-[#e05d38] text-sm text-white placeholder-[#5a5a6e] outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8c8c9e] hover:text-white"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-12 rounded-xl bg-gradient-to-r from-[#e05d38] to-[#c74d29] hover:from-[#e86742] hover:to-[#d0532d] text-white font-semibold text-sm shadow-lg shadow-[#e05d38]/20 flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-50 cursor-pointer pt-0.5"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>{emailMode === 'login' ? 'Signing In...' : 'Creating Account...'}</span>
                    </>
                  ) : (
                    <>
                      <span>{emailMode === 'login' ? 'Log In to SwasthyaFit' : 'Create Free Account'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                {/* Switch between Log In & Sign Up */}
                <div className="text-center pt-2">
                  {emailMode === 'login' ? (
                    <p className="text-xs text-[#8c8c9e]">
                      Don&apos;t have an account?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setEmailMode('signup');
                          setErrorMessage('');
                          setSuccessMessage('');
                        }}
                        className="text-[#e05d38] hover:underline font-semibold cursor-pointer"
                      >
                        Create an Account
                      </button>
                    </p>
                  ) : (
                    <p className="text-xs text-[#8c8c9e]">
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setEmailMode('login');
                          setErrorMessage('');
                          setSuccessMessage('');
                        }}
                        className="text-[#e05d38] hover:underline font-semibold cursor-pointer"
                      >
                        Log In here
                      </button>
                    </p>
                  )}
                </div>
              </form>
            </div>
          )}

          {/* OPTION 2: GOOGLE SIGN-IN */}
          {authMethod === 'google' && (
            <div className="space-y-4 py-2">
              <p className="text-xs text-[#8c8c9e] text-center leading-relaxed">
                Connect your Google Account for fast, one-click sign in. Your meals, weight trends, and weekly photos will be permanently synced to Firebase Firestore.
              </p>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className="w-full h-12 rounded-xl bg-[#1f1f2c] hover:bg-[#282838] border border-[#333346] text-white font-semibold text-sm flex items-center justify-center gap-3 transition-all active:scale-[0.99] disabled:opacity-50 cursor-pointer shadow-lg"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-[#e05d38]" />
                    <span>Connecting Google Account...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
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
                  </>
                )}
              </button>
            </div>
          )}

          {/* Guest Mode fallback */}
          {onContinueAsGuest && (
            <div className="mt-5 pt-4 border-t border-[#20202c] text-center">
              <button
                type="button"
                onClick={onContinueAsGuest}
                className="text-xs text-[#8c8c9e] hover:text-[#f4f4f6] underline cursor-pointer transition"
              >
                Skip for now & explore as Guest (local storage)
              </button>
            </div>
          )}
        </div>

        {/* Security & Firestore Cloud Storage Note */}
        <div className="mt-6 text-center flex items-center justify-center gap-2 text-xs text-[#6e6e82]">
          <ShieldCheck className="w-4 h-4 text-[#6e9975]" />
          <span>Real Firebase Authentication (Google + Email) & Cloud Storage</span>
        </div>
      </div>
    </div>
  );
};
