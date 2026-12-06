import React, { useEffect, useRef, useState } from 'react';
import {
  Save,
  CheckCircle2,
  Copy,
  Check,
  Upload,
  RotateCcw,
  Image as ImageIcon,
} from 'lucide-react';
import { useOrg } from '../contexts/OrgContext';
import { LogoSize } from '../types';
import { processLogoUpload } from '../lib/imageUpload';

const PREVIEW_SIZE_CLASS: Record<LogoSize, string> = {
  sm: 'h-10 max-w-[160px]',
  md: 'h-14 max-w-[210px]',
  lg: 'h-16 max-w-[260px]',
};

export const SettingsPage: React.FC = () => {
  const { activeOrg, orgLoading, updateCompanyProfile, currentMember } = useOrg();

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
  const [logoUrl, setLogoUrl] = useState('/niltydesk-logo.png');
  const [logoSize, setLogoSize] = useState<LogoSize>('md');
  const [logoError, setLogoError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
    setLogoUrl(activeOrg.companyProfile.logoUrl || '/niltydesk-logo.png');
    setLogoSize(activeOrg.companyProfile.logoSize || 'md');
  }, [activeOrg]);

  if (!activeOrg) {
    return (
      <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 p-10 text-center text-xs font-semibold text-[#1C3041]">
        {orgLoading ? 'Loading organization settings...' : 'Initializing organization settings...'}
      </div>
    );
  }

  const canEdit =
    currentMember?.role === 'CEO' ||
    currentMember?.role === 'ADMIN' ||
    Boolean(currentMember?.isSuperAdmin);

  const handleLogoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !canEdit) return;
    setLogoError(null);
    setSaveError(null);
    try {
      const processed = await processLogoUpload(file);
      setLogoUrl(processed);
      await updateCompanyProfile({ logoUrl: processed });
      setSavedBanner(true);
      window.setTimeout(() => setSavedBanner(false), 3000);
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Unable to upload logo.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSizeSelect = async (sz: LogoSize) => {
    if (!canEdit) return;
    setLogoSize(sz);
    setSaveError(null);
    try {
      await updateCompanyProfile({ logoSize: sz });
      setSavedBanner(true);
      window.setTimeout(() => setSavedBanner(false), 2500);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to update logo size.');
    }
  };

  const handleResetLogo = async () => {
    if (!canEdit) return;
    setLogoUrl('/niltydesk-logo.png');
    setLogoSize('md');
    setSaveError(null);
    try {
      await updateCompanyProfile({ logoUrl: '/niltydesk-logo.png', logoSize: 'md' });
      setSavedBanner(true);
      window.setTimeout(() => setSavedBanner(false), 2500);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to reset logo.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    setSaveError(null);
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
        logoUrl,
        logoSize,
      });
      setSavedBanner(true);
      window.setTimeout(() => setSavedBanner(false), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save organization profile.');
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
      <div className="bg-[#1C3041] text-white rounded-2xl p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="bg-white rounded-xl px-3.5 py-2 shadow-sm shrink-0">
            <img
              src={logoUrl || '/niltydesk-logo.png'}
              alt={activeOrg.name}
              className="h-11 w-auto max-w-[160px] object-contain"
            />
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
            title="Copy Organization ID"
          >
            {copiedId ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {savedBanner && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#E5E8B6] text-[#1C3041] text-xs font-bold">
          <CheckCircle2 className="w-4 h-4" />
          <span>Organization logo, branding &amp; billing profile saved!</span>
        </div>
      )}
      {saveError && (
        <div className="px-4 py-3 rounded-xl bg-[#89043D]/10 border border-[#89043D]/30 text-[#89043D] text-xs font-semibold">
          {saveError}
        </div>
      )}

      {/* Company Profile Form */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-[#3D3A4B]/15 p-4 sm:p-6 shadow-sm space-y-6"
      >
        {/* Company Logo Upload & Size Customization */}
        <div className="p-5 rounded-2xl bg-[#E3DFFF]/30 border border-[#3D3A4B]/15 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#89043D]" />
              <div>
                <h3 className="font-display font-bold text-sm text-[#1C3041]">
                  Company Logo Customization
                </h3>
                <p className="text-[11px] text-[#3D3A4B]/75">
                  Upload your organization&apos;s logo (PNG, JPG, SVG, WebP). Auto-sized for crisp
                  visibility on Invoices &amp; Quotations.
                </p>
              </div>
            </div>

            {canEdit && (
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#89043D] hover:bg-[#6f0331] text-white text-xs font-semibold shadow-sm"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Company Logo</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetLogo}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#3D3A4B]/20 bg-white text-xs font-semibold text-[#3D3A4B] hover:bg-slate-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            )}
          </div>

          {logoError && (
            <p className="text-xs font-semibold text-[#89043D]">{logoError}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-xl p-4 border border-[#3D3A4B]/10">
            <div className="flex items-center gap-4">
              <div className="text-[11px] font-semibold text-[#3D3A4B]/70">
                Visible Preview:
              </div>
              <div className="p-2 rounded-lg border border-dashed border-[#3D3A4B]/20 bg-white">
                <img
                  src={logoUrl || '/niltydesk-logo.png'}
                  alt="Company Logo Preview"
                  className={`${PREVIEW_SIZE_CLASS[logoSize]} w-auto object-contain`}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <span className="text-xs font-semibold text-[#1C3041]">Document Logo Size:</span>
              <div className="grid grid-cols-3 sm:inline-flex p-1 rounded-xl bg-[#E3DFFF]/50">
                {(['sm', 'md', 'lg'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => handleSizeSelect(sz)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold uppercase transition-colors ${
                      logoSize === sz
                        ? 'bg-[#1C3041] text-white shadow-sm'
                        : 'text-[#3D3A4B]'
                    }`}
                  >
                    {sz === 'sm' ? 'Compact' : sz === 'md' ? 'Standard' : 'Large'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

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
