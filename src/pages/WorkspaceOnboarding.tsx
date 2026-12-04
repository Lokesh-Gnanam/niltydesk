import React, { useState } from 'react';
import { Building2, Rocket, Users, ArrowRight, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useOrg } from '../contexts/OrgContext';
import { OrgPlan } from '../types';

export const WorkspaceOnboarding: React.FC = () => {
  const { user, signOut } = useAuth();
  const { initializeNiltyWorkspace, createTenantOrg, joinOrgById } = useOrg();

  const [mode, setMode] = useState<'bootstrap' | 'create' | 'join'>('bootstrap');
  const [orgName, setOrgName] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [plan, setPlan] = useState<OrgPlan>('pro');
  const [tagline, setTagline] = useState('');
  const [joinId, setJoinId] = useState('');
  const [designation, setDesignation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleInitNilty = async () => {
    setError(null);
    setBusy(true);
    try {
      await initializeNiltyWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to initialize workspace');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await createTenantOrg({
        name: orgName,
        subdomain: subdomain || orgName.toLowerCase().replace(/[^a-z0-9]/g, ''),
        plan,
        tagline,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create organization');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await joinOrgById(joinId, designation || 'Team Member');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join organization');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E3DFFF]/35 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-xl overflow-hidden">
        <div className="bg-[#1C3041] text-white px-7 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#89043D] flex items-center justify-center font-display font-extrabold text-lg">
              N
            </div>
            <div>
              <h1 className="font-display font-bold text-xl">Workspace Onboarding</h1>
              <p className="text-xs text-[#E3DFFF]/80">
                Signed in as {user?.displayName} ({user?.email})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => signOut()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="p-7">
          {error && (
            <div className="mb-5 p-3 rounded-xl bg-[#89043D]/10 border border-[#89043D]/30 text-xs text-[#89043D] font-medium">
              {error}
            </div>
          )}

          {/* Mode Tabs */}
          <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[#E3DFFF]/50 mb-6">
            <button
              type="button"
              onClick={() => setMode('bootstrap')}
              className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                mode === 'bootstrap'
                  ? 'bg-[#1C3041] text-white shadow-sm'
                  : 'text-[#3D3A4B] hover:bg-white/60'
              }`}
            >
              Nilty Technologies HQ
            </button>
            <button
              type="button"
              onClick={() => setMode('create')}
              className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                mode === 'create'
                  ? 'bg-[#1C3041] text-white shadow-sm'
                  : 'text-[#3D3A4B] hover:bg-white/60'
              }`}
            >
              New SaaS Tenant
            </button>
            <button
              type="button"
              onClick={() => setMode('join')}
              className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                mode === 'join'
                  ? 'bg-[#1C3041] text-white shadow-sm'
                  : 'text-[#3D3A4B] hover:bg-white/60'
              }`}
            >
              Join by Org ID
            </button>
          </div>

          {mode === 'bootstrap' && (
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-[#E3DFFF]/40 border border-[#3D3A4B]/15">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#1C3041] text-white flex items-center justify-center shrink-0">
                    <Rocket className="w-5 h-5 text-[#E5E8B6]" />
                  </div>
                  <div>
                    <h2 className="font-display font-bold text-base text-[#1C3041]">
                      One-Click Nilty Technologies Bootstrap
                    </h2>
                    <p className="text-xs text-[#3D3A4B]/80 mt-1 leading-relaxed">
                      Initializes <code className="px-1 py-0.5 bg-white rounded">/organizations/nilty_hq</code>{' '}
                      with Nilty Technologies default billing profile and provisions your account with{' '}
                      <strong className="text-[#89043D]">CEO</strong> privileges.
                    </p>
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleInitNilty}
                className="w-full py-3 px-5 rounded-xl bg-[#89043D] hover:bg-[#6f0331] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <Building2 className="w-4 h-4" />
                <span>
                  {busy
                    ? 'Initializing Nilty Technologies Workspace...'
                    : 'Initialize Nilty Technologies Workspace'}
                </span>
              </button>
            </div>
          )}

          {mode === 'create' && (
            <form onSubmit={handleCreateTenant} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1C3041] mb-1.5">
                    Organization Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="Acme Studio Pvt Ltd"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#89043D]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C3041] mb-1.5">
                    Subdomain Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={subdomain}
                    onChange={(e) => setSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    placeholder="acme"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#89043D]/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1C3041] mb-1.5">
                    Subscription Plan
                  </label>
                  <select
                    value={plan}
                    onChange={(e) => setPlan(e.target.value as OrgPlan)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#89043D]/30"
                  >
                    <option value="starter">Starter</option>
                    <option value="pro">Pro</option>
                    <option value="enterprise">Enterprise</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C3041] mb-1.5">
                    Company Tagline
                  </label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="Product Engineering & Design"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#89043D]/30"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 px-5 rounded-xl bg-[#89043D] hover:bg-[#6f0331] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <span>{busy ? 'Creating Tenant...' : 'Create Isolated Organization (CEO)'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {mode === 'join' && (
            <form onSubmit={handleJoin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1C3041] mb-1.5">
                  Organization ID *
                </label>
                <input
                  type="text"
                  required
                  value={joinId}
                  onChange={(e) => setJoinId(e.target.value)}
                  placeholder="nilty_hq"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#89043D]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C3041] mb-1.5">
                  Your Designation
                </label>
                <input
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="Full-Stack Engineer"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#89043D]/30"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 px-5 rounded-xl bg-[#1C3041] hover:bg-[#132230] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Users className="w-4 h-4" />
                <span>{busy ? 'Joining Workspace...' : 'Join Organization'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
