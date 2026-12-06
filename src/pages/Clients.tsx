import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  IndianRupee,
  CheckCircle2,
  Clock,
  Mail,
  Phone,
  Edit3,
  Trash2,
} from 'lucide-react';
import { useOrg } from '../contexts/OrgContext';
import { Client, PaymentStatus } from '../types';
import { formatCurrency } from '../lib/formatters';
import { ClientModal } from '../components/ClientModal';
import { RecordPaymentModal } from '../components/RecordPaymentModal';

export const Clients: React.FC = () => {
  const { clients, deleteClient, currentMember } = useOrg();
  const canDelete =
    currentMember?.role === 'CEO' ||
    currentMember?.role === 'ADMIN' ||
    Boolean(currentMember?.isSuperAdmin);

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | PaymentStatus>('ALL');
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [paymentClient, setPaymentClient] = useState<Client | null>(null);

  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      const matchesStatus = filterStatus === 'ALL' || c.paymentStatus === filterStatus;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        c.clientName.toLowerCase().includes(q) ||
        c.companyName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [clients, filterStatus, search]);

  const totals = useMemo(() => {
    return clients.reduce(
      (acc, c) => ({
        quoted: acc.quoted + c.totalQuoted,
        invoiced: acc.invoiced + c.totalInvoiced,
        paid: acc.paid + c.totalPaid,
        due: acc.due + c.balanceDue,
      }),
      { quoted: 0, invoiced: 0, paid: 0, due: 0 }
    );
  }, [clients]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-[#3D3A4B]/15 shadow-sm">
          <div className="text-xs text-[#3D3A4B]/70 font-medium">Total Quoted</div>
          <div className="font-display font-bold text-xl text-[#1C3041] mt-1">
            {formatCurrency(totals.quoted)}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#3D3A4B]/15 shadow-sm">
          <div className="text-xs text-[#3D3A4B]/70 font-medium">Total Invoiced</div>
          <div className="font-display font-bold text-xl text-[#1C3041] mt-1">
            {formatCurrency(totals.invoiced)}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#3D3A4B]/15 shadow-sm">
          <div className="text-xs text-[#3D3A4B]/70 font-medium">Total Collected</div>
          <div className="font-display font-bold text-xl text-[#1C3041] mt-1 flex items-center gap-2">
            <span>{formatCurrency(totals.paid)}</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E5E8B6] text-[#1C3041] text-[10px] font-bold">
              PAID
            </span>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#3D3A4B]/15 shadow-sm">
          <div className="text-xs text-[#3D3A4B]/70 font-medium">Outstanding Balance</div>
          <div className="font-display font-bold text-xl text-[#89043D] mt-1">
            {formatCurrency(totals.due)}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 flex-1">
          <div className="relative w-full sm:min-w-[220px] sm:flex-1 sm:max-w-xs">
            <Search className="w-4 h-4 text-[#3D3A4B]/50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client or company..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
            />
          </div>

          <div className="grid grid-cols-3 sm:inline-flex p-1 rounded-xl bg-[#E3DFFF]/50">
            {(['ALL', 'ONGOING', 'SETTLED'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterStatus(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filterStatus === tab
                    ? 'bg-[#1C3041] text-white shadow-sm'
                    : 'text-[#3D3A4B] hover:bg-white/60'
                }`}
              >
                {tab === 'ALL' ? 'All' : tab === 'ONGOING' ? 'Ongoing' : 'Settled'}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingClient(null);
            setClientModalOpen(true);
          }}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#89043D] hover:bg-[#6f0331] text-white text-xs font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Add Client</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredClients.map((client) => {
          const isSettled = client.paymentStatus === 'SETTLED';
          return (
            <div
              key={client.id}
              className="bg-white rounded-2xl border border-[#3D3A4B]/15 p-5 shadow-sm flex flex-col justify-between gap-4 hover:border-[#1C3041]/35 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-base text-[#1C3041] truncate">
                      {client.companyName}
                    </h3>
                    <div className="text-xs font-medium text-[#3D3A4B]/80">
                      {client.clientName}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${
                      isSettled
                        ? 'bg-[#E5E8B6] text-[#1C3041]'
                        : 'bg-[#E3DFFF] text-[#89043D]'
                    }`}
                  >
                    {isSettled ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <Clock className="w-3 h-3" />
                    )}
                    {client.paymentStatus}
                  </span>
                </div>

                <div className="space-y-1 text-[11px] text-[#3D3A4B]/80 mb-4">
                  {client.email && (
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-[#1C3041]/60 shrink-0" />
                      <span className="truncate">{client.email}</span>
                    </div>
                  )}
                  {client.phone && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#1C3041]/60 shrink-0" />
                      <span>{client.phone}</span>
                    </div>
                  )}
                  {client.gstin && (
                    <div className="text-[10px] font-semibold text-[#1C3041]">
                      GSTIN: {client.gstin}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 p-3.5 rounded-xl bg-[#E3DFFF]/30 border border-[#3D3A4B]/10 text-xs">
                  <div>
                    <div className="text-[10px] text-[#3D3A4B]/70">Total Quoted</div>
                    <div className="font-bold text-[#1C3041]">
                      {formatCurrency(client.totalQuoted)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#3D3A4B]/70">Total Invoiced</div>
                    <div className="font-bold text-[#1C3041]">
                      {formatCurrency(client.totalInvoiced)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#3D3A4B]/70">Paid Amount</div>
                    <div className="font-bold text-emerald-700">
                      {formatCurrency(client.totalPaid)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#3D3A4B]/70">Balance Due</div>
                    <div
                      className={`font-bold ${
                        client.balanceDue > 0 ? 'text-[#89043D]' : 'text-[#1C3041]'
                      }`}
                    >
                      {formatCurrency(client.balanceDue)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#3D3A4B]/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingClient(client);
                      setClientModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-xs font-semibold text-[#1C3041] hover:bg-[#E3DFFF]/35"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => deleteClient(client.id)}
                      className="p-1.5 rounded-lg border border-[#3D3A4B]/15 text-[#3D3A4B]/60 hover:text-[#89043D] hover:border-[#89043D]/30 transition-colors"
                      title="Delete client"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setPaymentClient(client)}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#1C3041] hover:bg-[#89043D] text-white text-xs font-semibold transition-colors"
                >
                  <IndianRupee className="w-3.5 h-3.5" />
                  <span>Record Payment</span>
                </button>
              </div>
            </div>
          );
        })}

        {filteredClients.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl border border-[#3D3A4B]/15 p-10 text-center text-xs text-[#3D3A4B]/60">
            No clients match your current search or filter.
          </div>
        )}
      </div>

      <ClientModal
        open={clientModalOpen}
        editingClient={editingClient}
        onClose={() => setClientModalOpen(false)}
      />

      <RecordPaymentModal
        client={paymentClient}
        onClose={() => setPaymentClient(null)}
      />
    </div>
  );
};
