import React from 'react';
import {
  ClientSnapshot,
  CompanyProfile,
  DocumentStatus,
  DocumentType,
  LineItem,
  LogoSize,
  Organization,
} from '../types';
import { formatCurrency, formatShortDate } from '../lib/formatters';

interface A4DocumentPreviewProps {
  org: Organization;
  docType: DocumentType;
  docNumber: string;
  customTitle?: string;
  taxLabel?: string;
  showBankDetails?: boolean;
  signatoryLabel?: string;
  companyOverride?: Partial<CompanyProfile> & { name?: string };
  status: DocumentStatus;
  issueDate: string;
  dueDate: string;
  client: ClientSnapshot;
  lineItems: LineItem[];
  subtotal: number;
  taxTotal: number;
  discount: number;
  grandTotal: number;
  notes: string;
}

const LOGO_SIZE_CLASS: Record<LogoSize, string> = {
  sm: 'h-10 max-w-[150px]',
  md: 'h-14 max-w-[205px]',
  lg: 'h-16 max-w-[250px]',
};

export const A4DocumentPreview: React.FC<A4DocumentPreviewProps> = ({
  org,
  docType,
  docNumber,
  customTitle,
  taxLabel = 'GST',
  showBankDetails = true,
  signatoryLabel = 'Authorized Signatory',
  companyOverride,
  status,
  issueDate,
  dueDate,
  client,
  lineItems,
  subtotal,
  taxTotal,
  discount,
  grandTotal,
  notes,
}) => {
  const isInvoice = docType === 'INVOICE';
  const companyName = companyOverride?.name?.trim() || org.name;
  const profile: CompanyProfile = {
    ...org.companyProfile,
    ...(companyOverride
      ? Object.fromEntries(
          Object.entries(companyOverride).filter(([, v]) => v !== undefined && v !== '')
        )
      : {}),
  };

  const logoSrc = profile.logoUrl || '/niltydesk-logo.png';
  const logoSize: LogoSize = profile.logoSize || 'md';
  const documentBadgeTitle =
    customTitle?.trim() || (isInvoice ? 'Tax Invoice' : 'Quotation');

  return (
    <div className="a4-sheet bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-lg overflow-hidden text-[#3D3A4B]">
      {/* Top White High-Contrast Header with Crimson Accent Border */}
      <div className="bg-white text-[#1C3041] px-4 sm:px-7 py-5 sm:py-6 border-b-4 border-[#89043D]">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="max-w-sm">
            <div className="mb-3">
              <img
                src={logoSrc}
                alt={companyName}
                className={`${LOGO_SIZE_CLASS[logoSize]} w-auto object-contain`}
              />
            </div>

            <h2 className="font-display font-extrabold text-lg tracking-tight text-[#1C3041]">
              {companyName}
            </h2>
            {profile.tagline && (
              <p className="text-[11px] text-[#3D3A4B]/80 mt-0.5">{profile.tagline}</p>
            )}
            <div className="mt-2.5 text-[11px] text-[#3D3A4B] space-y-0.5 leading-relaxed break-words">
              {profile.address && <div>{profile.address}</div>}
              <div>
                {profile.email} {profile.phone ? `· ${profile.phone}` : ''}
              </div>
              {profile.gstin && (
                <div className="text-[#89043D] font-bold">GSTIN: {profile.gstin}</div>
              )}
            </div>
          </div>

          <div className="text-left sm:text-right">
            <div className="inline-block px-3 py-1 rounded-md bg-[#89043D] text-white font-display font-bold text-xs uppercase tracking-widest mb-2">
              {documentBadgeTitle}
            </div>
            <div className="font-display font-bold text-lg text-[#1C3041]">{docNumber}</div>
            <div className="text-[11px] text-[#3D3A4B] mt-1 space-y-0.5">
              <div>Issued: {formatShortDate(issueDate)}</div>
              <div>
                {isInvoice ? 'Due Date' : 'Valid Until'}: {formatShortDate(dueDate)}
              </div>
              <div className="pt-1">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    status === 'PAID' || status === 'APPROVED' || status === 'CONVERTED'
                      ? 'bg-[#E5E8B6] text-[#1C3041]'
                      : 'bg-[#E3DFFF] text-[#1C3041]'
                  }`}
                >
                  {status}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 sm:p-7 space-y-5 sm:space-y-6">
        {/* Bill To Block */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-[#E3DFFF]/30 border border-[#3D3A4B]/10">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#89043D] mb-1">
              {isInvoice ? 'Billed To' : 'Prepared For'}
            </div>
            <div className="font-display font-bold text-sm text-[#1C3041]">
              {client.companyName || 'Select a Client'}
            </div>
            <div className="text-xs text-[#3D3A4B] mt-0.5">{client.clientName}</div>
            {client.address && (
              <div className="text-[11px] text-[#3D3A4B]/80 mt-0.5">{client.address}</div>
            )}
          </div>
          <div className="sm:text-right text-[11px] text-[#3D3A4B]/85 space-y-0.5">
            {client.email && <div>Email: {client.email}</div>}
            {client.phone && <div>Phone: {client.phone}</div>}
            {client.gstin && (
              <div className="font-semibold text-[#1C3041]">Client GSTIN: {client.gstin}</div>
            )}
          </div>
        </div>

        {/* Line Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-[#1C3041] text-[10px] uppercase tracking-wider text-[#1C3041] font-bold">
                <th className="py-2.5 pr-3">#</th>
                <th className="py-2.5 pr-3">Description</th>
                <th className="py-2.5 px-2 text-right">Qty</th>
                <th className="py-2.5 px-2 text-right">Rate (₹)</th>
                <th className="py-2.5 px-2 text-right">{taxLabel} %</th>
                <th className="py-2.5 pl-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D3A4B]/10 text-xs">
              {lineItems.map((item, idx) => (
                <tr key={item.id} className="align-top">
                  <td className="py-3 pr-3 text-[#3D3A4B]/60 font-medium">{idx + 1}</td>
                  <td className="py-3 pr-3">
                    <div className="font-semibold text-[#1C3041]">
                      {item.description || 'Service / Deliverable'}
                    </div>
                    {item.details && (
                      <div className="text-[11px] text-[#3D3A4B]/75 mt-0.5 whitespace-pre-line leading-relaxed">
                        {item.details}
                      </div>
                    )}
                    {item.hsnSac && (
                      <div className="text-[10px] text-[#3D3A4B]/60 mt-0.5">
                        HSN/SAC: {item.hsnSac}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-2 text-right whitespace-nowrap">
                    {item.qty}
                    {item.unit ? ` ${item.unit}` : ''}
                  </td>
                  <td className="py-3 px-2 text-right whitespace-nowrap">
                    {formatCurrency(item.unitPrice)}
                  </td>
                  <td className="py-3 px-2 text-right whitespace-nowrap">
                    {item.taxPercent}%
                  </td>
                  <td className="py-3 pl-2 text-right font-semibold text-[#1C3041] whitespace-nowrap">
                    {formatCurrency(item.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals & Payment Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-3 border-t border-[#3D3A4B]/15">
          <div className="space-y-3">
            {showBankDetails && (
              <div className="p-3.5 rounded-xl bg-[#E3DFFF]/25 border border-[#3D3A4B]/10 text-[11px] space-y-1">
                <div className="font-bold text-[#1C3041] uppercase tracking-wider text-[10px] mb-1">
                  Bank &amp; UPI Settlement Details
                </div>
                {profile.bankName && (
                  <div>
                    <span className="text-[#3D3A4B]/70">Bank:</span>{' '}
                    <strong className="text-[#1C3041]">{profile.bankName}</strong>
                  </div>
                )}
                {profile.accountNumber && (
                  <div>
                    <span className="text-[#3D3A4B]/70">A/C No:</span>{' '}
                    <strong className="text-[#1C3041]">{profile.accountNumber}</strong>
                  </div>
                )}
                {profile.ifsc && (
                  <div>
                    <span className="text-[#3D3A4B]/70">IFSC:</span>{' '}
                    <strong className="text-[#1C3041]">{profile.ifsc}</strong>
                  </div>
                )}
                {profile.upiId && (
                  <div>
                    <span className="text-[#3D3A4B]/70">UPI ID:</span>{' '}
                    <strong className="text-[#89043D]">{profile.upiId}</strong>
                  </div>
                )}
              </div>
            )}

            {notes && (
              <div className="text-[11px] text-[#3D3A4B]/80 leading-relaxed whitespace-pre-line">
                <span className="font-bold text-[#1C3041]">Notes &amp; Terms: </span>
                {notes}
              </div>
            )}
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1">
              <span className="text-[#3D3A4B]/80">Subtotal</span>
              <span className="font-semibold text-[#1C3041]">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#3D3A4B]/80">{taxLabel} Total</span>
              <span className="font-semibold text-[#1C3041]">{formatCurrency(taxTotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between py-1 text-[#89043D]">
                <span>Discount</span>
                <span className="font-semibold">- {formatCurrency(discount)}</span>
              </div>
            )}
            <div className="flex justify-between items-center p-3.5 rounded-xl bg-[#1C3041] text-white mt-2">
              <span className="font-display font-bold text-xs uppercase tracking-wider">
                Grand Total
              </span>
              <span className="font-display font-extrabold text-lg text-[#E5E8B6]">
                {formatCurrency(grandTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-[#3D3A4B]/10 flex items-center justify-between text-[10px] text-[#3D3A4B]/60">
          <span>
            Generated via NiltyDesk · {companyName}
          </span>
          <span>{signatoryLabel}</span>
        </div>
      </div>
    </div>
  );
};
