import React, { useEffect, useState } from 'react';
import { Building2, Save, CheckCircle2, Copy, Check } from 'lucide-react';
import { useOrg } from '../contexts/OrgContext';

export const SettingsPage: React.FC = () => {
  const { activeOrg, updateCompanyProfile, currentMember } = useOrg();

  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [gstin, setGstin] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [upiId, setUpiId] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    if (!activeOrg) return;
    setName(activeOrg.name);
    setTagline(activeOrg.companyProfile.tagline || '');
    setEmail(activeOrg.companyProfile.email || '');
    setPhone(activeOrg.companyProfile.phone || '');
    setAddress(activeOrg.companyProfile.address || '');
    setGstin(activeOrg.companyProfile.gstin || '');
    setBankName(activeOrg.companyProfile.bankName || '');
    setAccountNumber(activeOrg.companyProfile.accountNumber || '');
    setIfsc(activeOrg.companyProfile.ifsc || '');
    setUpiId(activeOrg.companyProfile.upiId || '');
  }, [activeOrg]);

  if (!activeOrg) return null;

  const canEdit = currentMember?.role === 'CEO' || currentMember?.role === 'ADMIN';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    try {
      await updateCompanyProfile({
        name,
        tagline,
        email,
        phone,
        address,
        gstin: gstin.toUpperCase(),
        bankName,
        accountNumber,
        ifsc: ifsc.toUpperCase(),
        upiId,
      });
      setSavedBanner(true);
      window.setTimeout(() => setSavedBanner(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const copyOrgId = () => {
    navigator.clipboard?.writeText(activeOrg.id);
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 2000);
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Tenant Identity Card */}
      <div className="bg-[#1C3041] text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#89043D] flex items-center justify-center">
            <Building2 className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="font-display font-bold text-lg">{activeOrg.name}</h2>
            <p className="text-xs text-[#E3DFFF]/80">
              Subdomain: <strong>{activeOrg.subdomain}.nilty.vercel.app</strong> · Plan:{' '}
              <strong className="uppercase text-[#E5E8B6]">{activeOrg.plan}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-white/10 px-3.5 py-2 rounded-xl border border-white/15">
          <span className="text-[11px] text-[#E3DFFF]/80">Tenant Org ID:</span>
          <code className="text-xs font-bold text-white">{activeOrg.id}</code>
          <button
            type="button"
            onClick={copyOrgId}
            className="p-1 rounded hover:bg-white/15 text-[#E5E8B6]"
            title="Copy Organization ID for team invites"
          >
            {copiedId ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {savedBanner && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#E5E8B6] text-[#1C3041] text-xs font-bold">
          <CheckCircle2 className="w-4 h-4" />
          <span>Organization billing &amp; branding profile updated!</span>
        </div>
      )}

      {/* Company Profile Form */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-[#3D3A4B]/15 p-6 shadow-sm space-y-5"
      >
        <div>
          <h3 className="font-display font-bold text-base text-[#1C3041]">
            Company Profile &amp; Invoice Auto-Fill Settings
          </h3>
          <p className="text-xs text-[#3D3A4B]/70 mt-0.5">
            These details automatically populate your A4 Quotation &amp; Invoice headers and
            payment footers.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">
              Organization Name
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">Tagline</label>
            <input
              type="text"
              disabled={!canEdit}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">
              Official Email
            </label>
            <input
              type="email"
              disabled={!canEdit}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">Phone</label>
            <input
              type="text"
              disabled={!canEdit}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs disabled:bg-slate-50"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">
              Registered Office Address
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">GSTIN</label>
            <input
              type="text"
              disabled={!canEdit}
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              className="w-full px-3.5 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs uppercase disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">UPI ID</label>
            <input
              type="text"
              disabled={!canEdit}
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">
              Bank Name
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">
              Account Number
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">IFSC Code</label>
            <input
              type="text"
              disabled={!canEdit}
              value={ifsc}
              onChange={(e) => setIfsc(e.target.value.toUpperCase())}
              className="w-full px-3.5 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs uppercase disabled:bg-slate-50"
            />
          </div>
        </div>

        {canEdit ? (
          <div className="pt-3 border-t border-[#3D3A4B]/10 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#89043D] hover:bg-[#6f0331] text-white text-xs font-semibold shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Organization Profile'}</span>
            </button>
          </div>
        ) : (
          <p className="text-xs text-[#89043D] font-medium">
            Only CEO or Admin roles can modify organization billing settings.
          </p>
        )}
      </form>
    </div>
  );
};
