import React, { useState } from 'react';
import { X, Building2 } from 'lucide-react';
import { useOrg } from '../contexts/OrgContext';
import { OrgPlan } from '../types';

interface NewTenantModalProps {
  open: boolean;
  onClose: () => void;
}

export const NewTenantModal: React.FC<NewTenantModalProps> = ({ open, onClose }) => {
  const { createTenantOrg } = useOrg();
  const [name, setName] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [plan, setPlan] = useState<OrgPlan>('pro');
  const [tagline, setTagline] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await createTenantOrg({
        name,
        subdomain: subdomain || name.toLowerCase().replace(/[^a-z0-9]/g, ''),
        plan,
        tagline,
      });
      setName('');
      setSubdomain('');
      setTagline('');
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1C3041]/55 backdrop-blur-sm">
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-2xl">
        <div className="bg-[#1C3041] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-[#E5E8B6]" />
            <div>
              <h2 className="font-display font-bold text-base">Onboard New Tenant Org</h2>
              <p className="text-[11px] text-[#E3DFFF]/75">
                Isolated /organizations/&#123;orgId&#125; workspace
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1.5">
              Company / Organization Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!subdomain) {
                  setSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16));
                }
              }}
              placeholder="NovaCraft Digital LLP"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#89043D]/30"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1C3041] mb-1.5">
                Subdomain *
              </label>
              <input
                type="text"
                required
                value={subdomain}
                onChange={(e) =>
                  setSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
                }
                placeholder="novacraft"
                className="w-full px-3 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#89043D]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C3041] mb-1.5">
                SaaS Tier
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
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1.5">
              Business Tagline
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Cloud Consulting & AI Automation"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#89043D]/30"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs font-semibold text-[#3D3A4B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-[#89043D] hover:bg-[#6f0331] text-white text-xs font-semibold"
            >
              {busy ? 'Creating...' : 'Launch Tenant Workspace'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
