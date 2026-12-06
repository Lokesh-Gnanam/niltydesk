import React, { useState } from 'react';
import {
  ShieldCheck,
  Mail,
  Lock,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  ShieldAlert,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { DEMO_MEMBERS } from '../lib/demoData';
import { formatRoleLabel } from '../lib/roles';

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

  return (
    <div className="min-h-screen bg-[#E3DFFF]/30 flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="lg:w-5/12 bg-[#1C3041] text-white p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#89043D]/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#E3DFFF]/15 blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="mb-10 flex items-center justify-between gap-4">
            <div className="inline-flex items-center bg-white rounded-2xl px-4 py-2.5 shadow-lg">
              <img
                src="/niltydesk-logo.png"
                alt="NiltyDesk"
                className="h-11 w-auto object-contain"
              />
            </div>
            <span className="text-xs font-semibold text-[#E3DFFF]/80 hidden sm:inline">
              desk.nilty.vercel.app
            </span>
          </div>

          <h1 className="font-display font-extrabold text-3xl sm:text-4xl leading-tight mb-4">
            Invite-only operations platform for high-trust teams.
          </h1>
          <p className="text-sm text-white/75 leading-relaxed mb-8">
            Engineered for <strong className="text-white">Nilty Technologies</strong> with closed
            administrator-provisioned access, strict multi-tenant <code className="text-[#E3DFFF]">orgId</code>{' '}
            isolation, and Spark-tier optimization.
          </p>

          <div className="space-y-3 text-sm">
            {[
              'Closed invite-only sign-in with automatic UID & role binding',
              '5-minute heartbeat attendance & login/logout session logs',
              'Strict assignee-locked Kanban board with CEO oversight',
              'Live A4 Quotation & Invoice PDF engine + client ledger',
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5 text-white/85">
                <CheckCircle2 className="w-4 h-4 text-[#E5E8B6] shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-white/10 text-xs text-white/60 flex items-center justify-between">
          <span>Multi-Tenant SaaS · Closed Access</span>
          <span className="px-2 py-0.5 rounded bg-white/10 text-[#E3DFFF]">Spark Ready</span>
        </div>
      </div>

      {/* Right Sign-In Card (Strictly Login-Only) */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-xl p-7 sm:p-8">
          <div className="mb-5 pb-4 border-b border-[#3D3A4B]/10 flex items-center justify-between">
            <img
              src="/niltydesk-logo.png"
              alt="NiltyDesk"
              className="h-10 w-auto object-contain"
            />
            <div className="w-9 h-9 rounded-xl bg-[#E3DFFF] flex items-center justify-center text-[#1C3041]">
              <ShieldCheck className="w-5 h-5 text-[#89043D]" />
            </div>
          </div>

          <div className="mb-6">
            <h2 className="font-display font-bold text-2xl text-[#1C3041]">
              Authorized Sign In
            </h2>
            <p className="text-xs text-[#3D3A4B]/75 mt-1">
              Enter your administrator-provisioned credentials
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-[#89043D]/10 border border-[#89043D]/35 text-xs text-[#89043D] font-semibold flex items-start gap-2.5"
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
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => {
                    clearError();
                    setPassword(e.target.value);
                  }}
                  placeholder="Enter your password"
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#89043D]/30 focus:border-[#89043D]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#3D3A4B]/50 hover:text-[#1C3041]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-[#89043D] hover:bg-[#6f0331] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <span>{submitting ? 'Verifying Access...' : 'Sign In to Workspace'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {isDemoMode && (
            <div className="mt-6 p-4 rounded-xl bg-[#E3DFFF]/50 border border-[#3D3A4B]/15 space-y-2.5">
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
                    className="text-left px-2.5 py-2 rounded-lg bg-white hover:bg-[#1C3041] hover:text-white border border-[#3D3A4B]/15 text-xs transition-colors"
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
                className="w-full py-1.5 px-3 rounded-lg border border-[#89043D]/30 bg-white hover:bg-[#89043D]/10 text-[11px] font-semibold text-[#89043D] transition-colors"
              >
                Simulate Unauthorized Visitor Login Guard
              </button>
            </div>
          )}

          {/* Mandatory Restricted Access Footer Note */}
          <div className="mt-6 pt-5 border-t border-[#3D3A4B]/15 text-center">
            <p className="text-xs text-[#3D3A4B]/80 leading-relaxed">
              Access restricted to authorized personnel. Contact your administrator for
              credentials.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
