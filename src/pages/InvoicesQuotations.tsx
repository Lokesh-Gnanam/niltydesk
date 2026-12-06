import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Printer,
  ArrowRightLeft,
  FileCheck2,
  Eye,
  Save,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  Copy,
  Edit3,
  Upload,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useOrg } from '../contexts/OrgContext';
import {
  BusinessDocument,
  ClientSnapshot,
  CompanyProfile,
  DocumentStatus,
  DocumentType,
  LineItem,
  LogoSize,
} from '../types';
import {
  formatCurrency,
  formatShortDate,
  generateDocNumber,
  getOffsetDateKey,
  getTodayDateKey,
} from '../lib/formatters';
import { processLogoUpload } from '../lib/imageUpload';
import { A4DocumentPreview } from '../components/A4DocumentPreview';

export const InvoicesQuotations: React.FC = () => {
  const {
    activeOrg,
    orgLoading,
    clients,
    documents,
    createDocument,
    updateDocument,
    updateCompanyProfile,
    convertQuotationToInvoice,
    updateDocumentStatus,
  } = useOrg();

  const [viewMode, setViewMode] = useState<'builder' | 'registry'>('builder');
  const [editingDocId, setEditingDocId] = useState<string | null>(null);

  const [docType, setDocType] = useState<DocumentType>('QUOTATION');
  const [customDocNumber, setCustomDocNumber] = useState<string>('');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [docStatus, setDocStatus] = useState<DocumentStatus>('SENT');
  const [taxLabel, setTaxLabel] = useState<string>('GST');
  const [showBankDetails, setShowBankDetails] = useState<boolean>(true);
  const [signatoryLabel, setSignatoryLabel] = useState<string>('Authorized Signatory');

  const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id || '');
  const [clientOverride, setClientOverride] = useState<ClientSnapshot | null>(null);
  const [companyOverride, setCompanyOverride] = useState<
    Partial<CompanyProfile> & { name?: string }
  >({});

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
      details: 'Responsive React + TypeScript frontend & Firebase backend setup',
      hsnSac: '998314',
      unit: 'project',
      qty: 1,
      unitPrice: 85000,
      taxPercent: 18,
      amount: 100300,
    },
  ]);

  const [showBrandingPanel, setShowBrandingPanel] = useState(false);
  const [showClientOverride, setShowClientOverride] = useState(false);
  const [saving, setSaving] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<BusinessDocument | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const activeClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || clients[0],
    [clients, selectedClientId]
  );

  // Sync client override when user selects a different client in new doc mode
  useEffect(() => {
    if (!editingDocId && activeClient) {
      setClientOverride({
        clientName: activeClient.clientName,
        companyName: activeClient.companyName,
        email: activeClient.email,
        phone: activeClient.phone,
        gstin: activeClient.gstin,
        address: activeClient.address,
      });
    }
  }, [activeClient, editingDocId]);

  const prefix =
    activeOrg?.id === 'nilty_hq'
      ? 'NLT'
      : activeOrg?.subdomain.slice(0, 3).toUpperCase() || 'ORG';

  const autoDocNumber = useMemo(
    () =>
      generateDocNumber(
        docType,
        documents.map((d) => d.docNumber),
        prefix
      ),
    [docType, documents, prefix]
  );

  const effectiveDocNumber = customDocNumber.trim() || autoDocNumber;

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
        details: '',
        hsnSac: '',
        unit: '',
        qty: 1,
        unitPrice: 0,
        taxPercent: 18,
        amount: 0,
      },
    ]);
  };

  const duplicateRow = (item: LineItem) => {
    setLineItems((prev) => [
      ...prev,
      { ...item, id: `row_${Date.now()}_${Math.random().toString(36).slice(2, 5)}` },
    ]);
  };

  const moveRow = (index: number, direction: -1 | 1) => {
    setLineItems((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const removeRow = (id: string) => {
    if (lineItems.length <= 1) return;
    setLineItems((prev) => prev.filter((r) => r.id !== id));
  };

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError(null);
    try {
      const dataUrl = await processLogoUpload(file);
      setCompanyOverride((prev) => {
        const { logoUrl: _omit, ...rest } = prev;
        return rest;
      });
      await updateCompanyProfile({ logoUrl: dataUrl });
      showToast('Company logo updated across your workspace & A4 documents!');
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      e.target.value = '';
    }
  };

  const handleLogoSizeChange = async (size: LogoSize) => {
    setCompanyOverride((prev) => {
      const { logoSize: _omit, ...rest } = prev;
      return rest;
    });
    await updateCompanyProfile({ logoSize: size });
  };

  const handleResetLogo = async () => {
    setCompanyOverride((prev) => {
      const { logoUrl: _omitUrl, logoSize: _omitSz, ...rest } = prev;
      return rest;
    });
    await updateCompanyProfile({ logoUrl: '/niltydesk-logo.png', logoSize: 'md' });
    showToast('Reset to default NiltyDesk logo.');
  };

  const startNewDocument = () => {
    setEditingDocId(null);
    setCustomDocNumber('');
    setCustomTitle('');
    setDocStatus('SENT');
    setTaxLabel('GST');
    setShowBankDetails(true);
    setSignatoryLabel('Authorized Signatory');
    setCompanyOverride({});
    setIssueDate(getTodayDateKey());
    setDueDate(getOffsetDateKey(14));
    setDiscount(0);
    setViewMode('builder');
  };

  const loadDocumentIntoBuilder = (docItem: BusinessDocument) => {
    setEditingDocId(docItem.id);
    setDocType(docItem.docType);
    setCustomDocNumber(docItem.docNumber);
    setCustomTitle(docItem.customTitle || '');
    setDocStatus(docItem.status);
    setTaxLabel(docItem.taxLabel || 'GST');
    setShowBankDetails(docItem.showBankDetails !== false);
    setSignatoryLabel(docItem.signatoryLabel || 'Authorized Signatory');
    setSelectedClientId(docItem.clientId);
    setClientOverride(docItem.clientSnapshot);
    setCompanyOverride(docItem.companyOverride || {});
    setIssueDate(docItem.issueDate);
    setDueDate(docItem.dueDate);
    setDiscount(docItem.discount);
    setNotes(docItem.notes);
    setLineItems(docItem.lineItems.map((li) => ({ ...li })));
    setViewMode('builder');
  };

  const handleSaveDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClient) return;
    setSaving(true);
    try {
      const cleanCompanyOverride =
        Object.keys(companyOverride).length > 0 ? companyOverride : undefined;
      const clientSnap: ClientSnapshot = clientOverride || {
        clientName: activeClient.clientName,
        companyName: activeClient.companyName,
        email: activeClient.email,
        phone: activeClient.phone,
        gstin: activeClient.gstin,
        address: activeClient.address,
      };

      if (editingDocId) {
        await updateDocument(editingDocId, {
          docType,
          docNumber: effectiveDocNumber,
          customTitle: customTitle.trim() || undefined,
          taxLabel: taxLabel.trim() || 'GST',
          showBankDetails,
          signatoryLabel: signatoryLabel.trim() || 'Authorized Signatory',
          clientId: activeClient.id,
          clientSnapshot: clientSnap,
          companyOverride: cleanCompanyOverride,
          issueDate,
          dueDate,
          lineItems,
          subtotal: totals.subtotal,
          taxTotal: totals.taxTotal,
          discount,
          grandTotal: totals.grandTotal,
          status: docStatus,
          notes,
        });
        const updatedDoc: BusinessDocument = {
          id: editingDocId,
          docType,
          docNumber: effectiveDocNumber,
          customTitle: customTitle.trim() || undefined,
          taxLabel: taxLabel.trim() || 'GST',
          showBankDetails,
          signatoryLabel: signatoryLabel.trim() || 'Authorized Signatory',
          clientId: activeClient.id,
          clientSnapshot: clientSnap,
          companyOverride: cleanCompanyOverride,
          issueDate,
          dueDate,
          lineItems,
          subtotal: totals.subtotal,
          taxTotal: totals.taxTotal,
          discount,
          grandTotal: totals.grandTotal,
          status: docStatus,
          notes,
          createdAt: new Date().toISOString(),
        };
        showToast(`Updated ${effectiveDocNumber} line-by-line!`);
        setPreviewDoc(updatedDoc);
        setEditingDocId(null);
        setViewMode('registry');
      } else {
        const created = await createDocument({
          docType,
          docNumber: effectiveDocNumber,
          customTitle: customTitle.trim() || undefined,
          taxLabel: taxLabel.trim() || 'GST',
          showBankDetails,
          signatoryLabel: signatoryLabel.trim() || 'Authorized Signatory',
          clientId: activeClient.id,
          clientSnapshotOverride: clientSnap,
          companyOverride: cleanCompanyOverride,
          issueDate,
          dueDate,
          lineItems,
          subtotal: totals.subtotal,
          taxTotal: totals.taxTotal,
          discount,
          grandTotal: totals.grandTotal,
          status: docStatus,
          notes,
        });
        showToast(`${created.docType} ${created.docNumber} saved & client ledger updated!`);
        setPreviewDoc(created);
        setViewMode('registry');
      }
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

  if (!activeOrg) {
    return (
      <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 p-10 text-center text-xs font-semibold text-[#1C3041]">
        {orgLoading ? 'Loading workspace documents...' : 'Initializing organization workspace...'}
      </div>
    );
  }

  const currentLogoSrc =
    companyOverride.logoUrl || activeOrg.companyProfile.logoUrl || '/niltydesk-logo.png';
  const currentLogoSize: LogoSize =
    companyOverride.logoSize || activeOrg.companyProfile.logoSize || 'md';

  return (
    <div className="space-y-5">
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
            {editingDocId ? 'Editing Document' : 'Line-by-Line Builder'}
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
          {editingDocId && (
            <button
              type="button"
              onClick={startNewDocument}
              className="px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs font-semibold text-[#1C3041] hover:bg-[#E3DFFF]/40"
            >
              + New Blank Document
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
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
          <form
            onSubmit={handleSaveDocument}
            className="no-print xl:col-span-5 bg-white rounded-2xl border border-[#3D3A4B]/15 p-5 shadow-sm space-y-4"
          >
            {/* Header & Type */}
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-base text-[#1C3041]">
                {editingDocId ? 'Edit Document Line-by-Line' : 'Document Builder'}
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

            {/* Doc Number, Custom Title & Status */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#1C3041] mb-1">
                  Document No.
                </label>
                <input
                  type="text"
                  value={customDocNumber}
                  onChange={(e) => setCustomDocNumber(e.target.value)}
                  placeholder={autoDocNumber}
                  className="w-full px-2.5 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#1C3041] mb-1">
                  Header Label
                </label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder={docType === 'INVOICE' ? 'Tax Invoice' : 'Quotation'}
                  className="w-full px-2.5 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#1C3041] mb-1">
                  Status
                </label>
                <select
                  value={docStatus}
                  onChange={(e) => setDocStatus(e.target.value as DocumentStatus)}
                  className="w-full px-2.5 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs bg-white font-semibold"
                >
                  <option value="DRAFT">DRAFT</option>
                  <option value="SENT">SENT</option>
                  <option value="APPROVED">APPROVED</option>
                  <option value="PARTIAL">PARTIAL</option>
                  <option value="PAID">PAID</option>
                </select>
              </div>
            </div>

            {/* Company Logo & Branding Customization Accordion */}
            <div className="rounded-xl border border-[#3D3A4B]/15 bg-[#E3DFFF]/20 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowBrandingPanel((v) => !v)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-[#1C3041] hover:bg-[#E3DFFF]/35"
              >
                <span>Company Logo &amp; Sender Overrides</span>
                {showBrandingPanel ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {showBrandingPanel && (
                <div className="p-3.5 pt-1 space-y-3 border-t border-[#3D3A4B]/10">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-xl border border-[#3D3A4B]/10">
                    <img
                      src={currentLogoSrc}
                      alt="Company Logo Preview"
                      className="h-12 max-w-[170px] object-contain"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleLogoFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1C3041] hover:bg-[#89043D] text-white text-[11px] font-semibold transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Logo</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleResetLogo}
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-[11px] font-semibold text-[#3D3A4B] hover:bg-slate-50"
                        title="Reset to default NiltyDesk logo"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  {logoError && (
                    <p className="text-[11px] text-[#89043D] font-semibold">{logoError}</p>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#1C3041]">
                      Logo Display Size
                    </span>
                    <div className="inline-flex p-0.5 rounded-lg bg-white border border-[#3D3A4B]/15">
                      {(['sm', 'md', 'lg'] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => handleLogoSizeChange(sz)}
                          className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase ${
                            currentLogoSize === sz
                              ? 'bg-[#89043D] text-white'
                              : 'text-[#3D3A4B]'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={companyOverride.name ?? activeOrg.name}
                      onChange={(e) =>
                        setCompanyOverride((p) => ({ ...p, name: e.target.value }))
                      }
                      placeholder="Sender Company Name"
                      className="px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white"
                    />
                    <input
                      type="text"
                      value={companyOverride.gstin ?? activeOrg.companyProfile.gstin}
                      onChange={(e) =>
                        setCompanyOverride((p) => ({
                          ...p,
                          gstin: e.target.value.toUpperCase(),
                        }))
                      }
                      placeholder="Sender GSTIN"
                      className="px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white uppercase"
                    />
                    <input
                      type="text"
                      value={companyOverride.tagline ?? activeOrg.companyProfile.tagline}
                      onChange={(e) =>
                        setCompanyOverride((p) => ({ ...p, tagline: e.target.value }))
                      }
                      placeholder="Tagline"
                      className="col-span-2 px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white"
                    />
                    <input
                      type="text"
                      value={companyOverride.address ?? activeOrg.companyProfile.address}
                      onChange={(e) =>
                        setCompanyOverride((p) => ({ ...p, address: e.target.value }))
                      }
                      placeholder="Sender Address"
                      className="col-span-2 px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Client Selection + Line-by-Line Recipient Override */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#1C3041]">Client *</label>
                <button
                  type="button"
                  onClick={() => setShowClientOverride((v) => !v)}
                  className="text-[11px] font-semibold text-[#89043D] hover:underline"
                >
                  {showClientOverride ? 'Hide Client Fields' : 'Customize Recipient Lines'}
                </button>
              </div>
              <select
                value={activeClient?.id || ''}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedClientId(id);
                  const c = clients.find((item) => item.id === id);
                  if (c) {
                    setClientOverride({
                      clientName: c.clientName,
                      companyName: c.companyName,
                      email: c.email,
                      phone: c.phone,
                      gstin: c.gstin,
                      address: c.address,
                    });
                  }
                }}
                required
                className="w-full px-3 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-xs bg-white font-medium"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName} ({c.clientName})
                  </option>
                ))}
              </select>

              {showClientOverride && clientOverride && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-xl bg-[#E3DFFF]/20 border border-[#3D3A4B]/15">
                  <input
                    type="text"
                    value={clientOverride.companyName}
                    onChange={(e) =>
                      setClientOverride((p) =>
                        p ? { ...p, companyName: e.target.value } : p
                      )
                    }
                    placeholder="Client Company"
                    className="px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white"
                  />
                  <input
                    type="text"
                    value={clientOverride.clientName}
                    onChange={(e) =>
                      setClientOverride((p) =>
                        p ? { ...p, clientName: e.target.value } : p
                      )
                    }
                    placeholder="Contact Person"
                    className="px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white"
                  />
                  <input
                    type="email"
                    value={clientOverride.email}
                    onChange={(e) =>
                      setClientOverride((p) => (p ? { ...p, email: e.target.value } : p))
                    }
                    placeholder="Client Email"
                    className="px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white"
                  />
                  <input
                    type="text"
                    value={clientOverride.gstin}
                    onChange={(e) =>
                      setClientOverride((p) =>
                        p ? { ...p, gstin: e.target.value.toUpperCase() } : p
                      )
                    }
                    placeholder="Client GSTIN"
                    className="px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white uppercase"
                  />
                  <input
                    type="text"
                    value={clientOverride.address}
                    onChange={(e) =>
                      setClientOverride((p) => (p ? { ...p, address: e.target.value } : p))
                    }
                    placeholder="Client Billing Address"
                    className="col-span-2 px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white"
                  />
                </div>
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

            {/* Line-by-Line Items Editor */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#1C3041]">
                  Line Items ({lineItems.length})
                </label>
                <button
                  type="button"
                  onClick={addRow}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#89043D] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Line Item</span>
                </button>
              </div>

              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {lineItems.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-[#E3DFFF]/25 border border-[#3D3A4B]/15 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-bold uppercase text-[#1C3041]/70">
                        Line #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveRow(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded text-[#3D3A4B]/60 hover:bg-white disabled:opacity-30"
                          title="Move line up"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveRow(idx, 1)}
                          disabled={idx === lineItems.length - 1}
                          className="p-1 rounded text-[#3D3A4B]/60 hover:bg-white disabled:opacity-30"
                          title="Move line down"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateRow(item)}
                          className="p-1 rounded text-[#3D3A4B]/60 hover:bg-white"
                          title="Duplicate line"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeRow(item.id)}
                          disabled={lineItems.length <= 1}
                          className="p-1 rounded text-[#3D3A4B]/60 hover:text-[#89043D] disabled:opacity-30"
                          title="Delete line"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      required
                      value={item.description}
                      onChange={(e) => updateRow(item.id, 'description', e.target.value)}
                      placeholder="Line item title / service"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-xs font-medium bg-white"
                    />

                    <textarea
                      rows={2}
                      value={item.details || ''}
                      onChange={(e) => updateRow(item.id, 'details', e.target.value)}
                      placeholder="Optional scope breakdown / milestone sub-notes..."
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-[11px] bg-white resize-none"
                    />

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      <div>
                        <span className="block text-[10px] text-[#3D3A4B]/70 mb-0.5">
                          HSN/SAC
                        </span>
                        <input
                          type="text"
                          value={item.hsnSac || ''}
                          onChange={(e) => updateRow(item.id, 'hsnSac', e.target.value)}
                          placeholder="998314"
                          className="w-full px-2 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-[11px] bg-white"
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] text-[#3D3A4B]/70 mb-0.5">Qty</span>
                        <input
                          type="number"
                          min={1}
                          value={item.qty}
                          onChange={(e) =>
                            updateRow(item.id, 'qty', parseFloat(e.target.value) || 0)
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-[11px] bg-white"
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] text-[#3D3A4B]/70 mb-0.5">Unit</span>
                        <input
                          type="text"
                          value={item.unit || ''}
                          onChange={(e) => updateRow(item.id, 'unit', e.target.value)}
                          placeholder="hrs"
                          className="w-full px-2 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-[11px] bg-white"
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
                          className="w-full px-2 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-[11px] bg-white"
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] text-[#3D3A4B]/70 mb-0.5">
                          {taxLabel} %
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={28}
                          value={item.taxPercent}
                          onChange={(e) =>
                            updateRow(item.id, 'taxPercent', parseFloat(e.target.value) || 0)
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-[#3D3A4B]/20 text-[11px] bg-white"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tax Label, Discount & Footer Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#1C3041] mb-1">
                  Tax Label
                </label>
                <input
                  type="text"
                  value={taxLabel}
                  onChange={(e) => setTaxLabel(e.target.value)}
                  placeholder="GST"
                  className="w-full px-2.5 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#1C3041] mb-1">
                  Discount (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={discount}
                  onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                  className="w-full px-2.5 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
                />
              </div>
              <div className="flex flex-col justify-end text-right">
                <span className="text-[11px] text-[#3D3A4B]/70">Grand Total</span>
                <span className="font-display font-extrabold text-base text-[#89043D]">
                  {formatCurrency(totals.grandTotal)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
              <div>
                <label className="block text-[11px] font-semibold text-[#1C3041] mb-1">
                  Signatory Label
                </label>
                <input
                  type="text"
                  value={signatoryLabel}
                  onChange={(e) => setSignatoryLabel(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#1C3041] pt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showBankDetails}
                  onChange={(e) => setShowBankDetails(e.target.checked)}
                  className="rounded border-[#3D3A4B]/30 text-[#89043D] focus:ring-[#89043D]"
                />
                <span>Include Bank &amp; UPI Block</span>
              </label>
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
                  : editingDocId
                    ? `Update Document (${effectiveDocNumber})`
                    : `Save ${docType === 'QUOTATION' ? 'Quotation' : 'Invoice'} (${effectiveDocNumber})`}
              </span>
            </button>
          </form>

          {/* Live A4 Preview */}
          <div className="xl:col-span-7 print-only-container">
            <A4DocumentPreview
              org={activeOrg}
              docType={docType}
              docNumber={effectiveDocNumber}
              customTitle={customTitle}
              taxLabel={taxLabel}
              showBankDetails={showBankDetails}
              signatoryLabel={signatoryLabel}
              companyOverride={companyOverride}
              status={docStatus}
              issueDate={issueDate}
              dueDate={dueDate}
              client={
                clientOverride ||
                (activeClient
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
                    })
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
          <div className="no-print xl:col-span-6 bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-[#3D3A4B]/10">
              <h3 className="font-display font-bold text-sm text-[#1C3041]">
                Quotations &amp; Invoices Registry
              </h3>
              <p className="text-[11px] text-[#3D3A4B]/70">
                Preview A4 PDF, edit line-by-line, or convert a Quotation to Invoice in 1 click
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

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(docItem)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 bg-white hover:bg-[#E3DFFF]/40 text-[11px] font-semibold text-[#1C3041]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => loadDocumentIntoBuilder(docItem)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 bg-white hover:bg-[#E3DFFF]/40 text-[11px] font-semibold text-[#1C3041]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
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

          <div className="xl:col-span-6 print-only-container">
            {previewDoc || documents[0] ? (
              (() => {
                const target = previewDoc || documents[0];
                return (
                  <A4DocumentPreview
                    org={activeOrg}
                    docType={target.docType}
                    docNumber={target.docNumber}
                    customTitle={target.customTitle}
                    taxLabel={target.taxLabel}
                    showBankDetails={target.showBankDetails}
                    signatoryLabel={target.signatoryLabel}
                    companyOverride={target.companyOverride}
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
