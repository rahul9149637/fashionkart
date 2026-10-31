import React, { useState } from 'react';
import {
  ShieldCheck,
  X,
  FileText,
  RotateCcw,
  Scale,
  Receipt,
  UserCheck,
  Building,
} from 'lucide-react';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms' | 'returns' | 'disclosures'>('privacy');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
        
        {/* Header */}
        <div className="bg-slate-900 p-4 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="font-bold text-sm text-white">Trust, Legal & Compliance</h3>
              <p className="text-[11px] text-slate-400">Compliant with Indian DPDP Act 2023 & E-Commerce Rules</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab('privacy')}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'privacy'
                ? 'border-[#2874F0] text-[#2874F0] bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Privacy (DPDP 2023)
          </button>
          <button
            onClick={() => setActiveTab('returns')}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'returns'
                ? 'border-[#2874F0] text-[#2874F0] bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" /> 7-Day Returns & Refund
          </button>
          <button
            onClick={() => setActiveTab('terms')}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'terms'
                ? 'border-[#2874F0] text-[#2874F0] bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Scale className="w-3.5 h-3.5" /> Terms of Use & GST
          </button>
          <button
            onClick={() => setActiveTab('disclosures')}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'disclosures'
                ? 'border-[#2874F0] text-[#2874F0] bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building className="w-3.5 h-3.5" /> Grievance & Seller Info
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 text-slate-700 text-xs leading-relaxed space-y-4">
          
          {activeTab === 'privacy' && (
            <div className="space-y-3">
              <h4 className="font-bold text-sm text-slate-900">Privacy Policy (India DPDP Act 2023 Compliant)</h4>
              <p>
                FashionKart India operates in strict compliance with the <strong>Digital Personal Data Protection (DPDP) Act 2023</strong>. We process your data exclusively for order fulfillment, courier delivery, and personalized shopping assistance.
              </p>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                <span className="font-bold text-slate-900">1. Data Collected:</span>
                <p>• Mobile Number & Name (for OTP sign-in and shipment updates).</p>
                <p>• Shipping Address and PIN code (shared securely with courier partners such as BlueDart/Delhivery).</p>
                <p>• We <strong>never</strong> store your Credit/Debit card numbers or CVV. All transactions are securely routed through PCI-DSS Level 1 certified Razorpay servers.</p>
              </div>
              <p>
                You retain the right to withdraw consent, request erasure of your data, or nominate a representative as outlined under Section 11 of the DPDP Act.
              </p>
            </div>
          )}

          {activeTab === 'returns' && (
            <div className="space-y-3">
              <h4 className="font-bold text-sm text-slate-900">7-Day Hassle-Free Return & Refund Policy</h4>
              <p>
                We want you to love your fashion choices. If an item doesn't fit or meet your expectations, we offer a comprehensive 7-day return guarantee.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl">
                  <span className="font-bold text-emerald-900 block mb-1">Eligible for Return:</span>
                  <p className="text-emerald-800">• Unwashed garments with original tags intact.</p>
                  <p className="text-emerald-800">• Footwear in original box without scuffs.</p>
                  <p className="text-emerald-800">• Size exchange requests.</p>
                </div>
                <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl">
                  <span className="font-bold text-amber-900 block mb-1">Refund Timelines:</span>
                  <p className="text-amber-800">• UPI / Cards: 24 to 48 hours post pickup inspection.</p>
                  <p className="text-amber-800">• COD Orders: Instant refund to your bank UPI VPA.</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'terms' && (
            <div className="space-y-3">
              <h4 className="font-bold text-sm text-slate-900">Terms of Use & GST Invoicing</h4>
              <p>
                Every transaction on FashionKart generates a GST-compliant tax invoice containing:
              </p>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                <p>• <strong>GSTIN:</strong> 29AAECF1234F1Z8 (Karnataka State)</p>
                <p>• <strong>Applicable Tax Rate:</strong> 5% GST on apparel below ₹1,000; 12% on apparel & footwear above ₹1,000.</p>
                <p>• Invoices can be downloaded as PDF from your Account & Orders screen.</p>
              </div>
              <p>
                All promotional coupons are non-transferable and subject to minimum order basket conditions.
              </p>
            </div>
          )}

          {activeTab === 'disclosures' && (
            <div className="space-y-3">
              <h4 className="font-bold text-sm text-slate-900">Consumer Grievance & E-Commerce Disclosures</h4>
              <p>
                Mandatory disclosures under the Consumer Protection (E-Commerce) Rules:
              </p>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                <div>
                  <span className="font-bold text-slate-900 block">Registered Entity & Headquarters:</span>
                  <span>FashionKart E-Commerce Private Limited, Outer Ring Road, Bellandur, Bengaluru, Karnataka 560103.</span>
                </div>
                <div>
                  <span className="font-bold text-slate-900 block">Grievance Redressal Officer:</span>
                  <span>Vikram Singhania, Head of Customer Care</span>
                  <span className="block text-slate-500">Email: grievance@fashionkart.in | Phone: 1800-208-9898 (Toll Free)</span>
                </div>
                <div>
                  <span className="font-bold text-slate-900 block">Country of Origin:</span>
                  <span>All apparel & footwear listed are manufactured in India unless specified otherwise on the product page.</span>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-100 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
          >
            Understood & Close
          </button>
        </div>

      </div>
    </div>
  );
};
