import React, { useEffect, useState } from 'react';
import {
  Mail,
  Lock,
  ArrowRight,
  Sparkles,
  ShieldAlert,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { DEMO_MEMBERS } from '../lib/demoData';
import { formatRoleLabel } from '../lib/roles';
import { NiltyLoader } from '../components/NiltyLoader';

export const Login: React.FC = () => {
  const {
    signInWithEmail,
    isDemoMode,
    authError,
    clearError,
    switchDemoUser,
    testUnauthorizedDemoVisitor,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [introLoading, setIntroLoading] = useState(!authError);

  useEffect(() => {
    if (authError) {
      setIntroLoading(false);
      return;
    }
    const timer = window.setTimeout(() => setIntroLoading(false), 950);
    return () => window.clearTimeout(timer);
  }, [authError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await signInWithEmail(email, password);
    } catch {
      // handled via authError state
    } finally {
      setSubmitting(false);
    }
  };

  if (introLoading) {
    return (
      <NiltyLoader
        label="NiltyDesk"
        sublabel="Preparing authorized workspace portal..."
      />
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-[#F7F6FF] via-[#FFFFFF] to-[#E3DFFF]/65 flex items-center justify-center p-5 sm:p-8">
      {/* Subtle Ambient Atmospheric Orbs */}
      <div className="pointer-events-none fixed -top-32 -left-32 w-96 h-96 rounded-full bg-[#E3DFFF]/80 blur-3xl" />
      <div className="pointer-events-none fixed -bottom-36 -right-28 w-[28rem] h-[28rem] rounded-full bg-[#89043D]/10 blur-3xl" />
      <div className="pointer-events-none fixed top-1/3 right-1/4 w-72 h-72 rounded-full bg-[#1C3041]/5 blur-3xl" />

      {submitting && (
        <NiltyLoader
          overlay
          label="Verifying Credentials"
          sublabel="Binding workspace permissions & session log..."
        />
      )}

      <div className="relative z-10 w-full max-w-[440px] animate-nilty-reveal">
        {/* Top Accent Pill */}
        <div className="flex justify-center mb-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/85 backdrop-blur-md border border-[#3D3A4B]/10 shadow-sm text-[11px] font-semibold text-[#1C3041]">
            <span className="w-2 h-2 rounded-full bg-[#89043D] animate-pulse" />
            <span>desk.nilty.vercel.app</span>
          </div>
        </div>

        {/* Premium Centered Sign-In Card */}
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl border border-[#3D3A4B]/15 shadow-[0_24px_60px_-15px_rgba(28,48,65,0.16)] p-7 sm:p-9">
          <div className="flex flex-col items-center text-center mb-7 pb-6 border-b border-[#3D3A4B]/10">
            <img
              src="/niltydesk-logo.png"
              alt="NiltyDesk"
              className="h-12 w-auto object-contain mb-4"
            />
            <h1 className="font-display font-bold text-2xl text-[#1C3041] tracking-tight">
              Authorized Sign In
            </h1>
            <p className="text-xs text-[#3D3A4B]/75 mt-1">
              Enter your administrator-provisioned credentials to continue
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-2xl bg-[#89043D]/10 border border-[#89043D]/30 text-xs text-[#89043D] font-semibold flex items-start gap-2.5"
            >
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C3041] mb-1.5">
                Work Email
              </label>
              <div className="relative group">
                <Mail className="w-4 h-4 text-[#3D3A4B]/45 group-focus-within:text-[#89043D] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    clearError();
                    setEmail(e.target.value);
                  }}
                  placeholder="name@nilty.tech"
                  className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-[#3D3A4B]/20 bg-[#FAFAFE] focus:bg-white text-sm text-[#1C3041] focus:outline-none focus:ring-2 focus:ring-[#89043D]/25 focus:border-[#89043D] transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C3041] mb-1.5">
                Password
              </label>
              <div className="relative group">
                <Lock className="w-4 h-4 text-[#3D3A4B]/45 group-focus-within:text-[#89043D] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => {
                    clearError();
                    setPassword(e.target.value);
                  }}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-3 rounded-xl border border-[#3D3A4B]/20 bg-[#FAFAFE] focus:bg-white text-sm text-[#1C3041] focus:outline-none focus:ring-2 focus:ring-[#89043D]/25 focus:border-[#89043D] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#3D3A4B]/45 hover:text-[#1C3041] transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#89043D] to-[#A6074B] hover:from-[#6f0331] hover:to-[#89043D] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-[0_10px_24px_-6px_rgba(137,4,61,0.45)]"
            >
              <span>{submitting ? 'Verifying Access...' : 'Sign In to Workspace'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {isDemoMode && (
            <div className="mt-6 p-4 rounded-2xl bg-[#E3DFFF]/45 border border-[#3D3A4B]/15 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C3041]">
                <Sparkles className="w-3.5 h-3.5 text-[#89043D]" />
                <span>Demo Mode Provisioned Accounts</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_MEMBERS.map((m) => (
                  <button
                    key={m.uid}
                    type="button"
                    onClick={() => switchDemoUser(m.uid)}
                    className="text-left px-2.5 py-2 rounded-xl bg-white hover:bg-[#1C3041] hover:text-white border border-[#3D3A4B]/15 text-xs transition-colors"
                  >
                    <div className="font-semibold truncate">{m.name}</div>
                    <div className="text-[10px] opacity-75">
                      {formatRoleLabel(m.role)} · {m.email}
                    </div>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={testUnauthorizedDemoVisitor}
                className="w-full py-1.5 px-3 rounded-xl border border-[#89043D]/30 bg-white hover:bg-[#89043D]/10 text-[11px] font-semibold text-[#89043D] transition-colors"
              >
                Simulate Unauthorized Visitor Login Guard
              </button>
            </div>
          )}

          {/* Mandatory Restricted Access Footer Note */}
          <div className="mt-6 pt-5 border-t border-[#3D3A4B]/10 text-center">
            <p className="text-xs text-[#3D3A4B]/75 leading-relaxed">
              Access restricted to authorized personnel. Contact your administrator for
              credentials.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
