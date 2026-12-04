import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  Printer,
  ArrowRightLeft,
  FileCheck2,
  Eye,
  Save,
  CheckCircle2,
} from 'lucide-react';
import { useOrg } from '../contexts/OrgContext';
import {
  BusinessDocument,
  DocumentStatus,
  DocumentType,
  LineItem,
} from '../types';
import {
  formatCurrency,
  formatShortDate,
  generateDocNumber,
  getOffsetDateKey,
  getTodayDateKey,
} from '../lib/formatters';
import { A4DocumentPreview } from '../components/A4DocumentPreview';

export const DocumentsPage: React.FC = () => {
  const {
    activeOrg,
    clients,
    documents,
    createDocument,
    convertQuotationToInvoice,
    updateDocumentStatus,
  } = useOrg();

  const [viewMode, setViewMode] = useState<'builder' | 'registry'>('builder');
  const [docType, setDocType] = useState<DocumentType>('QUOTATION');
  const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id || '');
  const [issueDate, setIssueDate] = useState<string>(getTodayDateKey());
  const [dueDate, setDueDate] = useState<string>(getOffsetDateKey(14));
  const [discount, setDiscount] = useState<number>(0);
  const [notes, setNotes] = useState<string>(
    'Payment due within 14 days. Quote validity: 14 days from issue date.'
  );
  const [lineItems, setLineItems] = useState<LineItem[]>([
    {
      id: 'row_1',
      description: 'Full-Stack Web Application Development',
      qty: 1,
      unitPrice: 85000,
      taxPercent: 18,
      amount: 100300,
    },
  ]);

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<BusinessDocument | null>(null);

  const activeClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || clients[0],
    [clients, selectedClientId]
  );

  const prefix =
    activeOrg?.id === 'nilty_hq'
      ? 'NLT'
      : activeOrg?.subdomain.slice(0, 3).toUpperCase() || 'ORG';

  const nextDocNumber = useMemo(
    () =>
      generateDocNumber(
        docType,
        documents.map((d) => d.docNumber),
        prefix
      ),
    [docType, documents, prefix]
  );

  const totals = useMemo(() => {
    let subtotal = 0;
    let taxTotal = 0;
    for (const item of lineItems) {
      const base = (Number(item.qty) || 0) * (Number(item.unitPrice) || 0);
      const tax = base * ((Number(item.taxPercent) || 0) / 100);
      subtotal += base;
      taxTotal += tax;
    }
    const grandTotal = Math.max(0, subtotal + taxTotal - (Number(discount) || 0));
    return { subtotal, taxTotal, grandTotal };
  }, [lineItems, discount]);

  const updateRow = (id: string, field: keyof LineItem, value: string | number) => {
    setLineItems((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const updated = { ...row, [field]: value };
        const base = (Number(updated.qty) || 0) * (Number(updated.unitPrice) || 0);
        const tax = base * ((Number(updated.taxPercent) || 0) / 100);
        updated.amount = Math.round((base + tax) * 100) / 100;
        return updated;
      })
    );
  };

  const addRow = () => {
    setLineItems((prev) => [
      ...prev,
      {
        id: `row_${Date.now()}`,
        description: '',
        qty: 1,
        unitPrice: 0,
        taxPercent: 18,
        amount: 0,
      },
    ]);
  };

  const removeRow = (id: string) => {
    if (lineItems.length <= 1) return;
    setLineItems((prev) => prev.filter((r) => r.id !== id));
  };

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const handleSaveDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClient) return;
    setSaving(true);
    try {
      const created = await createDocument({
        docType,
        clientId: activeClient.id,
        issueDate,
        dueDate,
        lineItems,
        subtotal: totals.subtotal,
        taxTotal: totals.taxTotal,
        discount,
        grandTotal: totals.grandTotal,
        status: 'SENT',
        notes,
      });
      showToast(`${created.docType} ${created.docNumber} saved & client ledger updated!`);
      setPreviewDoc(created);
      setViewMode('registry');
    } finally {
      setSaving(false);
    }
  };

  const handleConvert = async (quotationId: string) => {
    const inv = await convertQuotationToInvoice(quotationId);
    if (inv) {
      showToast(`Converted to Invoice ${inv.docNumber} & updated client balance!`);
      setPreviewDoc(inv);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (!activeOrg) return null;

  return (
    <div className="space-y-5">
      {/* Top Mode Switcher */}
      <div className="no-print bg-white rounded-2xl border border-[#3D3A4B]/15 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-[#E3DFFF]/50">
          <button
            type="button"
            onClick={() => {
              setPreviewDoc(null);
              setViewMode('builder');
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              viewMode === 'builder'
                ? 'bg-[#1C3041] text-white shadow-sm'
                : 'text-[#3D3A4B] hover:bg-white/60'
            }`}
          >
            Split-Screen Builder
          </button>
          <button
            type="button"
            onClick={() => setViewMode('registry')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              viewMode === 'registry'
                ? 'bg-[#1C3041] text-white shadow-sm'
                : 'text-[#3D3A4B] hover:bg-white/60'
            }`}
          >
            Saved Documents ({documents.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C3041] hover:bg-[#132230] text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save as PDF</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="no-print flex items-center gap-2 px-4 py-3 rounded-xl bg-[#E5E8B6] text-[#1C3041] border border-[#1C3041]/15 text-xs font-bold shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-[#1C3041]" />
          <span>{toast}</span>
        </div>
      )}

      {viewMode === 'builder' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Builder Form */}
          <form
            onSubmit={handleSaveDocument}
            className="no-print xl:col-span-5 bg-white rounded-2xl border border-[#3D3A4B]/15 p-5 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-[#1C3041]">
                Document Configuration
              </h2>
              <div className="inline-flex p-1 rounded-xl bg-[#E3DFFF]/50">
                <button
                  type="button"
                  onClick={() => setDocType('QUOTATION')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    docType === 'QUOTATION'
                      ? 'bg-[#89043D] text-white shadow-sm'
                      : 'text-[#3D3A4B]'
                  }`}
                >
                  Quotation
                </button>
                <button
                  type="button"
                  onClick={() => setDocType('INVOICE')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    docType === 'INVOICE'
                      ? 'bg-[#89043D] text-white shadow-sm'
                      : 'text-[#3D3A4B]'
                  }`}
                >
                  Invoice
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C3041] mb-1">
                Client *
              </label>
              <select
                value={activeClient?.id || ''}
                onChange={(e) => setSelectedClientId(e.target.value)}
                required
                className="w-full px-3 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-xs bg-white font-medium"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName} ({c.clientName})
                  </option>
                ))}
              </select>
              {clients.length === 0 && (
                <p className="text-[11px] text-[#89043D] mt-1">
                  Create a client in Clients &amp; Ledger first.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1C3041] mb-1">
                  Issue Date
                </label>
                <input
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C3041] mb-1">
                  {docType === 'INVOICE' ? 'Due Date' : 'Valid Until'}
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
                />
              </div>
            </div>

            {/* Dynamic Line Items */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#1C3041]">Line Items</label>
                <button
                  type="button"
                  onClick={addRow}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#89043D] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Row</span>
                </button>
              </div>

              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {lineItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-[#E3DFFF]/25 border border-[#3D3A4B]/15 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        required
                        value={item.description}
                        onChange={(e) => updateRow(item.id, 'description', e.target.value)}
                        placeholder="Item or service description"
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => removeRow(item.id)}
                        disabled={lineItems.length <= 1}
                        className="p-1.5 rounded-lg text-[#3D3A4B]/50 hover:text-[#89043D] disabled:opacity-30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <span className="block text-[10px] text-[#3D3A4B]/70 mb-0.5">Qty</span>
                        <input
                          type="number"
                          min={1}
                          value={item.qty}
                          onChange={(e) =>
                            updateRow(item.id, 'qty', parseFloat(e.target.value) || 0)
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] text-[#3D3A4B]/70 mb-0.5">
                          Rate (₹)
                        </span>
                        <input
                          type="number"
                          min={0}
                          value={item.unitPrice}
                          onChange={(e) =>
                            updateRow(item.id, 'unitPrice', parseFloat(e.target.value) || 0)
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] text-[#3D3A4B]/70 mb-0.5">
                          GST %
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={28}
                          value={item.taxPercent}
                          onChange={(e) =>
                            updateRow(item.id, 'taxPercent', parseFloat(e.target.value) || 0)
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1C3041] mb-1">
                  Discount (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={discount}
                  onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
                />
              </div>
              <div className="flex flex-col justify-end text-right">
                <span className="text-[11px] text-[#3D3A4B]/70">Grand Total</span>
                <span className="font-display font-extrabold text-lg text-[#89043D]">
                  {formatCurrency(totals.grandTotal)}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C3041] mb-1">
                Notes &amp; Payment Terms
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={saving || !activeClient}
              className="w-full py-2.5 px-4 rounded-xl bg-[#89043D] hover:bg-[#6f0331] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>
                {saving
                  ? 'Saving Document...'
                  : `Save ${docType === 'QUOTATION' ? 'Quotation' : 'Invoice'} (${nextDocNumber})`}
              </span>
            </button>
          </form>

          {/* Right Live A4 Preview */}
          <div className="xl:col-span-7 print-only-container">
            <A4DocumentPreview
              org={activeOrg}
              docType={docType}
              docNumber={nextDocNumber}
              status="SENT"
              issueDate={issueDate}
              dueDate={dueDate}
              client={
                activeClient
                  ? {
                      clientName: activeClient.clientName,
                      companyName: activeClient.companyName,
                      email: activeClient.email,
                      phone: activeClient.phone,
                      gstin: activeClient.gstin,
                      address: activeClient.address,
                    }
                  : {
                      clientName: 'Client Contact',
                      companyName: 'Select a Client',
                      email: '',
                      phone: '',
                      gstin: '',
                      address: '',
                    }
              }
              lineItems={lineItems}
              subtotal={totals.subtotal}
              taxTotal={totals.taxTotal}
              discount={discount}
              grandTotal={totals.grandTotal}
              notes={notes}
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Saved Documents Table */}
          <div className="no-print xl:col-span-6 bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-[#3D3A4B]/10">
              <h3 className="font-display font-bold text-sm text-[#1C3041]">
                Quotations &amp; Invoices Registry
              </h3>
              <p className="text-[11px] text-[#3D3A4B]/70">
                Click any document to preview A4 PDF or convert a quotation in 1 click
              </p>
            </div>
            <div className="divide-y divide-[#3D3A4B]/10">
              {documents.map((docItem) => (
                <div
                  key={docItem.id}
                  className={`p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-[#E3DFFF]/20 transition-colors ${
                    previewDoc?.id === docItem.id ? 'bg-[#E3DFFF]/40' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-xs text-[#1C3041]">
                        {docItem.docNumber}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          docItem.docType === 'INVOICE'
                            ? 'bg-[#1C3041] text-white'
                            : 'bg-[#E3DFFF] text-[#1C3041]'
                        }`}
                      >
                        {docItem.docType}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          docItem.status === 'PAID' || docItem.status === 'CONVERTED'
                            ? 'bg-[#E5E8B6] text-[#1C3041]'
                            : 'bg-[#89043D]/10 text-[#89043D]'
                        }`}
                      >
                        {docItem.status}
                      </span>
                    </div>
                    <div className="text-xs text-[#3D3A4B] mt-1 font-medium">
                      {docItem.clientSnapshot.companyName}
                    </div>
                    <div className="text-[11px] text-[#3D3A4B]/65">
                      Issued {formatShortDate(docItem.issueDate)} · Total{' '}
                      <strong className="text-[#1C3041]">
                        {formatCurrency(docItem.grandTotal)}
                      </strong>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(docItem)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 bg-white hover:bg-[#E3DFFF]/40 text-[11px] font-semibold text-[#1C3041]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>

                    {docItem.docType === 'QUOTATION' && docItem.status !== 'CONVERTED' && (
                      <button
                        type="button"
                        onClick={() => handleConvert(docItem.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#89043D] hover:bg-[#6f0331] text-white text-[11px] font-semibold shadow-sm"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        <span>Convert to Invoice</span>
                      </button>
                    )}

                    {docItem.docType === 'INVOICE' && docItem.status !== 'PAID' && (
                      <select
                        value={docItem.status}
                        onChange={(e) =>
                          updateDocumentStatus(docItem.id, e.target.value as DocumentStatus)
                        }
                        aria-label={`Status for ${docItem.docNumber}`}
                        className="px-2 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-[11px] font-semibold bg-white"
                      >
                        <option value="SENT">SENT</option>
                        <option value="PARTIAL">PARTIAL</option>
                        <option value="PAID">PAID</option>
                      </select>
                    )}
                  </div>
                </div>
              ))}
              {documents.length === 0 && (
                <div className="p-8 text-center text-xs text-[#3D3A4B]/60">
                  No saved quotations or invoices yet.
                </div>
              )}
            </div>
          </div>

          {/* Right Selected Document A4 Preview */}
          <div className="xl:col-span-6 print-only-container">
            {previewDoc || documents[0] ? (
              (() => {
                const target = previewDoc || documents[0];
                return (
                  <A4DocumentPreview
                    org={activeOrg}
                    docType={target.docType}
                    docNumber={target.docNumber}
                    status={target.status}
                    issueDate={target.issueDate}
                    dueDate={target.dueDate}
                    client={target.clientSnapshot}
                    lineItems={target.lineItems}
                    subtotal={target.subtotal}
                    taxTotal={target.taxTotal}
                    discount={target.discount}
                    grandTotal={target.grandTotal}
                    notes={target.notes}
                  />
                );
              })()
            ) : (
              <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 p-12 text-center text-xs text-[#3D3A4B]/60">
                <FileCheck2 className="w-8 h-8 mx-auto mb-2 text-[#1C3041]/40" />
                Select a document to render its A4 PDF preview.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
