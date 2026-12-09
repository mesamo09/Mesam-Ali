import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import {
  X,
  Lock,
  Mail,
  User,
  Phone,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  KeyRound
} from 'lucide-react';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    setIsAuthModalOpen,
    signIn,
    signUp,
    resetPassword,
    isSupabaseActive
  } = useStore();

  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!isAuthModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsAuthModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthModalOpen, setIsAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setIsLoading(true);

    try {
      if (mode === 'signin') {
        const res = await signIn(email, password);
        if (!res.success) {
          setErrorMsg(res.error || 'Failed to sign in. Please verify your credentials.');
        } else {
          setIsAuthModalOpen(false);
        }
      } else if (mode === 'signup') {
        if (!fullName.trim()) {
          setErrorMsg('Please enter your full name.');
          setIsLoading(false);
          return;
        }
        const res = await signUp(email, password, fullName, phone);
        if (!res.success) {
          setErrorMsg(res.error || 'Registration failed.');
        } else {
          setSuccessMsg(res.message || 'Account created successfully! You are now logged in.');
          setTimeout(() => setIsAuthModalOpen(false), 1200);
        }
      } else if (mode === 'forgot') {
        const res = await resetPassword(email);
        if (!res.success) {
          setErrorMsg(res.error || 'Failed to send password reset request.');
        } else {
          setSuccessMsg('Password reset instructions have been sent to your email.');
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An unexpected authentication error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Account sign in and registration"
      onClick={() => setIsAuthModalOpen(false)}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0D0C]/75 backdrop-blur-sm overflow-y-auto"
    >
      <div
        className="relative w-full max-w-md bg-[#FFFFFF] text-[#0B0D0C] border border-[#E3E7E0] rounded-2xl overflow-hidden shadow-2xl my-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 bg-[#0B0D0C] text-[#FFFFFF] flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-[#75B900]">
              <span>MESAM ENTERPRISES</span>
              <span aria-hidden="true" className="text-[#4F5651]">·</span>
              <span className="text-[#D5DBD2]">{isSupabaseActive ? 'SECURE AUTH' : 'CUSTOMER PORTAL'}</span>
            </div>
            <h2 className="text-lg font-display font-bold text-[#FFFFFF] mt-0.5">
              {mode === 'signin' && 'Sign In to Your Account'}
              {mode === 'signup' && 'Create Customer Account'}
              {mode === 'forgot' && 'Reset Your Password'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(false)}
            className="p-1.5 text-[#D5DBD2] hover:text-[#FFFFFF] rounded-lg hover:bg-[#171A18] transition-colors cursor-pointer"
            aria-label="Close sign in dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-[#E3E7E0] bg-[#F3F5F2] p-1 text-xs">
          <button
            type="button"
            onClick={() => { setMode('signin'); setErrorMsg(''); setSuccessMsg(''); }}
            className={`flex-1 py-2 font-medium rounded-lg transition-colors cursor-pointer ${
              mode === 'signin' ? 'bg-[#FFFFFF] text-[#0B0D0C] font-bold shadow-xs' : 'text-[#4E5550] hover:text-[#0B0D0C]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('signup'); setErrorMsg(''); setSuccessMsg(''); }}
            className={`flex-1 py-2 font-medium rounded-lg transition-colors cursor-pointer ${
              mode === 'signup' ? 'bg-[#FFFFFF] text-[#0B0D0C] font-bold shadow-xs' : 'text-[#4E5550] hover:text-[#0B0D0C]'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-300 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-lg bg-[#F3F5F2] border border-[#75B900] text-xs text-[#0B0D0C] flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#4A7700]" />
              <span>{successMsg}</span>
            </div>
          )}

          {mode === 'signup' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#373D39] mb-1">Full Name *</label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#5B635E] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Mesam Ali"
                    className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg pl-9 pr-3 py-2 text-xs text-[#0B0D0C] placeholder-[#7D8680] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#373D39] mb-1">Phone Number (Optional)</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#5B635E] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 0300 1234567"
                    className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg pl-9 pr-3 py-2 text-xs text-[#0B0D0C] placeholder-[#7D8680] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-[#373D39] mb-1">Email Address *</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#5B635E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg pl-9 pr-3 py-2 text-xs text-[#0B0D0C] placeholder-[#7D8680] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-[#373D39]">Password *</label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => { setMode('forgot'); setErrorMsg(''); setSuccessMsg(''); }}
                    className="text-[11px] font-medium text-[#4A7700] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#5B635E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg pl-9 pr-3 py-2 text-xs text-[#0B0D0C] placeholder-[#7D8680] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF] font-mono"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 px-4 bg-[#75B900] hover:bg-[#66A300] disabled:opacity-50 text-[#0B0D0C] font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <span>Processing...</span>
            ) : mode === 'signin' ? (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </>
            ) : mode === 'signup' ? (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Create Verified Account</span>
              </>
            ) : (
              <>
                <KeyRound className="w-4 h-4" />
                <span>Send Reset Link</span>
              </>
            )}
          </button>

          {mode === 'forgot' && (
            <button
              type="button"
              onClick={() => setMode('signin')}
              className="w-full text-center text-xs text-[#4E5550] hover:text-[#0B0D0C] underline cursor-pointer"
            >
              Back to Sign In
            </button>
          )}

          <div className="pt-3 border-t border-[#E3E7E0] text-[11px] text-[#5B635E]">
            Authenticated by Django session security with salted PBKDF2 password hashing.
          </div>
        </form>
      </div>
    </div>
  );
};
