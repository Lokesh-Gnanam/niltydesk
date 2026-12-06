import React, { useState } from 'react';
import {
  X,
  Building2,
  Plus,
  Trash2,
  CheckCircle2,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { useOrg } from '../contexts/OrgContext';
import { OrgPlan } from '../types';

interface ManageTenantsModalProps {
  open: boolean;
  onClose: () => void;
  onOpenCreateOrg: () => void;
}

export const ManageTenantsModal: React.FC<ManageTenantsModalProps> = ({
  open,
  onClose,
  onOpenCreateOrg,
}) => {
  const {
    organizations,
    activeOrg,
    switchOrg,
    updateTenantOrg,
    deleteTenantOrg,
    currentMember,
  } = useOrg();

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const isCEO = currentMember?.role === 'CEO' || Boolean(currentMember?.isSuperAdmin);
  if (!isCEO) return null;

  const handlePlanChange = async (orgId: string, plan: OrgPlan) => {
    setErrorMsg(null);
    setBusyId(orgId);
    try {
      await updateTenantOrg(orgId, { plan });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update organization.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (orgId: string) => {
    setErrorMsg(null);
    setBusyId(orgId);
    try {
      await deleteTenantOrg(orgId);
      setConfirmDeleteId(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete organization.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1C3041]/55 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-2xl">
        <div className="bg-[#1C3041] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-[#E5E8B6]" />
            <div>
              <h2 className="font-display font-bold text-base">
                Manage Workspace Tenants (CEO Only)
              </h2>
              <p className="text-[11px] text-[#E3DFFF]/80">
                Create, switch, update plans, or remove client organizations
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

        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#3D3A4B]">
              {organizations.length} workspace organization
              {organizations.length === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCreateOrg();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#89043D] hover:bg-[#6f0331] text-white text-xs font-semibold shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Organization</span>
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#89043D]/10 border border-[#89043D]/30 text-xs font-semibold text-[#89043D]">
              {errorMsg}
            </div>
          )}

          <div className="space-y-3">
            {organizations.map((org) => {
              const isActive = org.id === activeOrg?.id;
              const isHQ = org.id === 'nilty_hq';
              const isConfirming = confirmDeleteId === org.id;
              const isBusy = busyId === org.id;

              return (
                <div
                  key={org.id}
                  className={`p-4 rounded-xl border transition-all ${
                    isActive
                      ? 'bg-[#E3DFFF]/35 border-[#1C3041]/40'
                      : 'bg-white border-[#3D3A4B]/15'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display font-bold text-sm text-[#1C3041]">
                          {org.name}
                        </span>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E5E8B6] text-[#1C3041] text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            ACTIVE
                          </span>
                        )}
                        {isHQ && (
                          <span className="px-2 py-0.5 rounded-full bg-[#1C3041] text-white text-[10px] font-bold">
                            HQ
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#3D3A4B]/75 mt-1 break-all">
                        ID: <code>{org.id}</code> · {org.subdomain}.nilty.vercel.app
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={org.plan}
                        disabled={isBusy}
                        onChange={(e) =>
                          handlePlanChange(org.id, e.target.value as OrgPlan)
                        }
                        aria-label={`Plan for ${org.name}`}
                        className="px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 bg-white text-xs font-bold uppercase text-[#1C3041]"
                      >
                        <option value="starter">Starter</option>
                        <option value="pro">Pro</option>
                        <option value="enterprise">Enterprise</option>
                      </select>

                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => {
                            switchOrg(org.id);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1C3041] hover:bg-[#132230] text-white text-xs font-semibold"
                        >
                          <span>Switch</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}

                      {!isHQ && !isConfirming && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(org.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#89043D]/30 text-[#89043D] hover:bg-[#89043D]/10 text-xs font-semibold"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {isConfirming && (
                    <div className="mt-3 pt-3 border-t border-[#89043D]/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 text-[#89043D] font-semibold">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        Delete <strong>{org.name}</strong> and all its workspace data?
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3 py-1 rounded-lg border border-[#3D3A4B]/20 text-[#3D3A4B] font-semibold"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(org.id)}
                          className="px-3 py-1 rounded-lg bg-[#89043D] hover:bg-[#6f0331] text-white font-semibold"
                        >
                          {isBusy ? 'Deleting...' : 'Confirm Delete'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
