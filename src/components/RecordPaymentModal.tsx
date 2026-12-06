import React, { useEffect, useState } from 'react';
import { X, IndianRupee, CheckCircle2 } from 'lucide-react';
import { Client } from '../types';
import { useOrg } from '../contexts/OrgContext';
import { formatCurrency } from '../lib/formatters';

interface RecordPaymentModalProps {
  client: Client | null;
  onClose: () => void;
}

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  client,
  onClose,
}) => {
  const { recordClientPayment } = useOrg();
  const [amount, setAmount] = useState<number>(0);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (client) {
      setAmount(client.balanceDue > 0 ? client.balanceDue : 0);
      setNote('');
    }
  }, [client]);

  if (!client) return null;

  const projectedBalance = Math.max(0, client.balanceDue - (amount || 0));
  const willSettle = projectedBalance <= 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return;
    setSaving(true);
    try {
      await recordClientPayment(client.id, amount, note);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1C3041]/55 backdrop-blur-sm">
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-2xl">
        <div className="bg-[#1C3041] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-[#E5E8B6]" />
            <div>
              <h2 className="font-display font-bold text-base">Record Client Payment</h2>
              <p className="text-[11px] text-[#E3DFFF]/80">{client.companyName}</p>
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
          <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#E3DFFF]/40 border border-[#3D3A4B]/10 text-xs">
            <div>
              <div className="text-[#3D3A4B]/70">Total Invoiced</div>
              <div className="font-bold text-[#1C3041] mt-0.5">
                {formatCurrency(client.totalInvoiced)}
              </div>
            </div>
            <div>
              <div className="text-[#3D3A4B]/70">Current Balance Due</div>
              <div className="font-bold text-[#89043D] mt-0.5">
                {formatCurrency(client.balanceDue)}
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#1C3041]">
                Payment Received (₹) *
              </label>
              {client.balanceDue > 0 && (
                <button
                  type="button"
                  onClick={() => setAmount(client.balanceDue)}
                  className="text-[11px] font-semibold text-[#89043D] hover:underline"
                >
                  Fill Full Balance
                </button>
              )}
            </div>
            <input
              type="number"
              min={1}
              step="0.01"
              required
              value={amount || ''}
              onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm font-semibold text-[#1C3041]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">
              Payment Reference / Mode
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="UPI Ref #4029182 / HDFC NEFT"
              className="w-full px-3.5 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
            />
          </div>

          <div
            className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
              willSettle
                ? 'bg-[#E5E8B6] border-[#1C3041]/15 text-[#1C3041]'
                : 'bg-[#E3DFFF]/35 border-[#3D3A4B]/15 text-[#1C3041]'
            }`}
          >
            <span className="font-medium">Projected Balance:</span>
            <span className="font-bold flex items-center gap-1.5">
              {willSettle && <CheckCircle2 className="w-3.5 h-3.5" />}
              {formatCurrency(projectedBalance)} ({willSettle ? 'SETTLED' : 'ONGOING'})
            </span>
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
              disabled={saving || amount <= 0}
              className="px-4 py-2 rounded-xl bg-[#89043D] hover:bg-[#6f0331] disabled:opacity-50 text-white text-xs font-semibold"
            >
              {saving ? 'Logging...' : 'Confirm Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
