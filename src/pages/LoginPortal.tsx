import React, { useState } from 'react';
import { ShieldCheck, Mail, Lock, User, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { DEMO_MEMBERS } from '../lib/demoData';

export const LoginPortal: React.FC = () => {
  const {
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    enterDemoAsRole,
    isDemoMode,
    authError,
    clearError,
  } = useAuth();

  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (isSignUp) {
        await signUpWithEmail(name, email, password);
      } else {
        await signInWithEmail(email, password);
      }
    } catch {
      // handled via authError
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E3DFFF]/35 flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="lg:w-5/12 bg-[#1C3041] text-white p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#89043D]/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#E3DFFF]/15 blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-11 h-11 rounded-xl bg-[#89043D] flex items-center justify-center font-display font-extrabold text-xl shadow-lg">
              N
            </div>
            <div>
              <div className="font-display font-bold text-2xl tracking-tight">NiltyDesk</div>
              <div className="text-xs text-[#E3DFFF]/80">desk.nilty.vercel.app</div>
            </div>
          </div>

          <h1 className="font-display font-extrabold text-3xl sm:text-4xl leading-tight mb-4">
            Run your agency &amp; company operations in one unified workspace.
          </h1>
          <p className="text-sm text-white/75 leading-relaxed mb-8">
            Built for <strong className="text-white">Nilty Technologies</strong> and architected
            with strict multi-tenant <code className="text-[#E3DFFF]">orgId</code> isolation on
            Firebase Spark Tier.
          </p>

          <div className="space-y-3 text-sm">
            {[
              'Role-locked Kanban tasks with multi-assignee accountability',
              '5-minute Spark-optimized attendance & live hour tracker',
              'Split-screen A4 Quotation & Invoice PDF generator',
              'Automated client payment ledger & balance tracking',
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5 text-white/85">
                <CheckCircle2 className="w-4 h-4 text-[#E5E8B6] shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-white/10 text-xs text-white/60 flex items-center justify-between">
          <span>Multi-Tenant SaaS Architecture</span>
          <span className="px-2 py-0.5 rounded bg-white/10 text-[#E3DFFF]">v1.0</span>
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-xl p-7 sm:p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display font-bold text-2xl text-[#1C3041]">
                {isSignUp ? 'Create Account' : 'Workspace Sign In'}
              </h2>
              <p className="text-xs text-[#3D3A4B]/75 mt-1">
                {isSignUp
                  ? 'Register to initialize or join an organization'
                  : 'Access your organization dashboard & tasks'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#E3DFFF] flex items-center justify-center text-[#1C3041]">
              <ShieldCheck className="w-5 h-5 text-[#89043D]" />
            </div>
          </div>

          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-[#89043D]/10 border border-[#89043D]/30 text-xs text-[#89043D] font-medium">
              {authError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <div>
                <label className="block text-xs font-semibold text-[#1C3041] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#3D3A4B]/50 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      clearError();
                      setName(e.target.value);
                    }}
                    placeholder="Aarav Mehta"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#89043D]/30 focus:border-[#89043D]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#1C3041] mb-1.5">
                Work Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#3D3A4B]/50 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    clearError();
                    setEmail(e.target.value);
                  }}
                  placeholder="name@nilty.tech"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#89043D]/30 focus:border-[#89043D]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C3041] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#3D3A4B]/50 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => {
                    clearError();
                    setPassword(e.target.value);
                  }}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#89043D]/30 focus:border-[#89043D]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-[#89043D] hover:bg-[#6f0331] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <span>{submitting ? 'Authenticating...' : isSignUp ? 'Create Account' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="flex-1 h-px bg-[#3D3A4B]/15" />
            <span className="text-[11px] uppercase tracking-wider text-[#3D3A4B]/50 font-semibold">
              or continue with
            </span>
            <div className="flex-1 h-px bg-[#3D3A4B]/15" />
          </div>

          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="w-full py-2.5 px-4 rounded-xl border border-[#3D3A4B]/20 bg-white hover:bg-[#E3DFFF]/30 text-[#1C3041] font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors"
          >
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
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>Sign in with Google</span>
          </button>

          {isDemoMode && (
            <div className="mt-6 p-4 rounded-xl bg-[#E3DFFF]/50 border border-[#3D3A4B]/15">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C3041] mb-2">
                <Sparkles className="w-3.5 h-3.5 text-[#89043D]" />
                <span>Demo Mode Quick Access</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_MEMBERS.map((m) => (
                  <button
                    key={m.uid}
                    type="button"
                    onClick={() => enterDemoAsRole(m.uid)}
                    className="text-left px-2.5 py-2 rounded-lg bg-white hover:bg-[#1C3041] hover:text-white border border-[#3D3A4B]/15 text-xs transition-colors group"
                  >
                    <div className="font-semibold truncate">{m.name}</div>
                    <div className="text-[10px] opacity-75">{m.role}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 text-center text-xs text-[#3D3A4B]/75">
            {isSignUp ? 'Already part of a workspace?' : 'New to NiltyDesk?'}{' '}
            <button
              type="button"
              onClick={() => {
                clearError();
                setIsSignUp(!isSignUp);
              }}
              className="font-semibold text-[#89043D] hover:underline"
            >
              {isSignUp ? 'Sign in instead' : 'Create an account'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
