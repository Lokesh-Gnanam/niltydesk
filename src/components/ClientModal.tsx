import React, { useEffect, useState } from 'react';
import { X, Building2 } from 'lucide-react';
import { Client } from '../types';
import { useOrg } from '../contexts/OrgContext';

interface ClientModalProps {
  open: boolean;
  editingClient: Client | null;
  onClose: () => void;
}

export const ClientModal: React.FC<ClientModalProps> = ({
  open,
  editingClient,
  onClose,
}) => {
  const { createClient, updateClient } = useOrg();

  const [clientName, setClientName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [gstin, setGstin] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (editingClient) {
      setClientName(editingClient.clientName);
      setCompanyName(editingClient.companyName);
      setEmail(editingClient.email);
      setPhone(editingClient.phone);
      setGstin(editingClient.gstin);
      setAddress(editingClient.address);
      setNotes(editingClient.notes);
    } else {
      setClientName('');
      setCompanyName('');
      setEmail('');
      setPhone('');
      setGstin('');
      setAddress('');
      setNotes('');
    }
  }, [editingClient, open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !companyName.trim()) return;
    setErrorMsg(null);
    setSaving(true);
    try {
      if (editingClient) {
        await updateClient(editingClient.id, {
          clientName,
          companyName,
          email,
          phone,
          gstin: gstin.toUpperCase(),
          address,
          notes,
        });
      } else {
        await createClient({
          clientName,
          companyName,
          email,
          phone,
          gstin,
          address,
          notes,
        });
      }
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save client.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1C3041]/55 backdrop-blur-sm">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-2xl">
        <div className="bg-[#1C3041] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#E5E8B6]" />
            <h2 className="font-display font-bold text-base">
              {editingClient ? 'Edit Client Record' : 'Add New Client'}
            </h2>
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
          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#89043D]/10 border border-[#89043D]/30 text-xs text-[#89043D] font-semibold">
              {errorMsg}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1C3041] mb-1">
                Company Name *
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Velora Cloud Systems"
                className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C3041] mb-1">
                Primary Contact Name *
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Siddharth Rao"
                className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1C3041] mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contact@client.com"
                className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C3041] mb-1">Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98450 11223"
                className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1C3041] mb-1">GSTIN</label>
              <input
                type="text"
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                placeholder="29AAACV9281L1Z2"
                className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C3041] mb-1">
                Billing Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Bengaluru, Karnataka"
                className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Project scope, billing cycle, or contract terms..."
              className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs resize-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-[#3D3A4B]/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs font-semibold text-[#3D3A4B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#89043D] hover:bg-[#6f0331] text-white text-xs font-semibold"
            >
              {saving ? 'Saving...' : editingClient ? 'Update Client' : 'Save Client'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
