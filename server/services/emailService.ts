import { Order } from '../../src/data/fashionData.ts';

export interface GstTaxBreakdown {
  hsnCode: string;
  itemTitle: string;
  quantity: number;
  grossAmount: number;
  taxableValue: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  totalTax: number;
  itemTotal: number;
}

export interface GstInvoiceDetails {
  invoiceNumber: string;
  invoiceDate: string;
  seller: {
    legalName: string;
    tradeName: string;
    gstin: string;
    address: string;
    state: string;
    stateCode: string;
    pan: string;
  };
  buyer: {
    recipientName: string;
    address: string;
    city: string;
    state: string;
    postalCode: string;
    phoneNumber: string;
    placeOfSupply: string;
  };
  orderNumber: string;
  orderDate: string;
  paymentMethod: string;
  paymentStatus: string;
  items: GstTaxBreakdown[];
  subtotalTaxable: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  totalTax: number;
  shippingFee: number;
  discountAmount: number;
  grandTotal: number;
}

export function generateGstInvoiceData(order: Order): GstInvoiceDetails {
  const sellerStateCode = '27'; // Maharashtra
  const isIntrastate = (order.shippingAddress.state || '').toLowerCase().includes('maharashtra');

  const items: GstTaxBreakdown[] = order.items.map(item => {
    // Standard Indian GST for apparel / footwear:
    // Apparel <= 1000: 5%, > 1000: 12%. Footwear <= 1000: 5%, > 1000: 12%.
    const isHighTax = item.unitPrice > 1000;
    const taxRate = isHighTax ? 12 : 5;
    const hsnCode = item.productTitle.toLowerCase().includes('shoe') || item.productTitle.toLowerCase().includes('sneaker')
      ? '6403'
      : '6109';

    const grossAmount = item.totalPrice;
    const taxableValue = Math.round((grossAmount * 100) / (100 + taxRate));
    const totalTax = grossAmount - taxableValue;

    let cgstRate = 0;
    let cgstAmount = 0;
    let sgstRate = 0;
    let sgstAmount = 0;
    let igstRate = 0;
    let igstAmount = 0;

    if (isIntrastate) {
      cgstRate = taxRate / 2;
      sgstRate = taxRate / 2;
      cgstAmount = Math.round(totalTax / 2);
      sgstAmount = totalTax - cgstAmount;
    } else {
      igstRate = taxRate;
      igstAmount = totalTax;
    }

    return {
      hsnCode,
      itemTitle: `${item.brand} - ${item.productTitle} (${item.size})`,
      quantity: item.quantity,
      grossAmount,
      taxableValue,
      cgstRate,
      cgstAmount,
      sgstRate,
      sgstAmount,
      igstRate,
      igstAmount,
      totalTax,
      itemTotal: grossAmount,
    };
  });

  const subtotalTaxable = items.reduce((s, i) => s + i.taxableValue, 0);
  const totalCgst = items.reduce((s, i) => s + i.cgstAmount, 0);
  const totalSgst = items.reduce((s, i) => s + i.sgstAmount, 0);
  const totalIgst = items.reduce((s, i) => s + i.igstAmount, 0);
  const totalTax = totalCgst + totalSgst + totalIgst;

  return {
    invoiceNumber: order.invoiceNumber || `INV-${order.orderNumber}`,
    invoiceDate: new Date(order.createdAt).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }),
    seller: {
      legalName: 'FashionKart Retail Private Limited',
      tradeName: 'FashionKart India',
      gstin: '27AAACF8899K1Z4',
      address: 'Plot 42, Bandra-Kurla Complex, Bandra East, Mumbai, Maharashtra 400051',
      state: 'Maharashtra',
      stateCode: sellerStateCode,
      pan: 'AAACF8899K',
    },
    buyer: {
      recipientName: order.shippingAddress.recipientName,
      address: `${order.shippingAddress.streetAddress}${order.shippingAddress.landmark ? ', ' + order.shippingAddress.landmark : ''}`,
      city: order.shippingAddress.city,
      state: order.shippingAddress.state,
      postalCode: order.shippingAddress.postalCode,
      phoneNumber: order.shippingAddress.phoneNumber,
      placeOfSupply: `${order.shippingAddress.state} (${isIntrastate ? '27' : 'Interstate'})`,
    },
    orderNumber: order.orderNumber,
    orderDate: new Date(order.createdAt).toLocaleString('en-IN'),
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    items,
    subtotalTaxable,
    totalCgst,
    totalSgst,
    totalIgst,
    totalTax,
    shippingFee: order.shippingFee,
    discountAmount: order.discountAmount,
    grandTotal: order.totalAmount,
  };
}

export function renderInvoiceHtml(order: Order): string {
  const inv = generateGstInvoiceData(order);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Tax Invoice - ${inv.invoiceNumber}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; line-height: 1.5; margin: 0; padding: 24px; background: #f8fafc; }
    .invoice-card { max-width: 800px; margin: 0 auto; background: #ffffff; padding: 36px; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #2874f0; padding-bottom: 20px; margin-bottom: 24px; }
    .logo-badge { font-weight: 800; font-size: 24px; color: #2874f0; letter-spacing: -0.5px; }
    .badge { display: inline-block; padding: 4px 10px; background: #e0f2fe; color: #0369a1; border-radius: 9999px; font-size: 11px; font-weight: 700; text-transform: uppercase; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; font-size: 13px; }
    .section-title { font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px; }
    th { background: #f1f5f9; padding: 10px 12px; text-align: left; font-weight: 600; color: #475569; border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; }
    td { padding: 12px; border-bottom: 1px solid #f1f5f9; }
    .totals { width: 280px; margin-left: auto; font-size: 13px; margin-bottom: 24px; }
    .totals-row { display: flex; justify-content: space-between; padding: 4px 0; }
    .totals-row.grand { border-top: 2px solid #0f172a; padding-top: 8px; font-size: 16px; font-weight: 800; color: #0f172a; }
    .footer { border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 11px; color: #94a3b8; text-align: center; }
    @media print { body { background: #fff; padding: 0; } .invoice-card { box-shadow: none; border: none; padding: 0; } }
  </style>
</head>
<body>
  <div class="invoice-card">
    <div class="header">
      <div>
        <div class="logo-badge">FashionKart</div>
        <div style="font-size: 12px; color: #64748b;">India's Premier Fashion Destination</div>
        <div style="font-size: 12px; color: #64748b; margin-top: 4px;"><strong>GSTIN:</strong> ${inv.seller.gstin} | <strong>PAN:</strong> ${inv.seller.pan}</div>
      </div>
      <div style="text-align: right;">
        <span class="badge">Tax Invoice / Bill of Supply</span>
        <h2 style="margin: 8px 0 2px 0; font-size: 18px;">${inv.invoiceNumber}</h2>
        <div style="font-size: 12px; color: #64748b;">Date: ${inv.invoiceDate}</div>
        <div style="font-size: 12px; color: #64748b;">Order #: ${inv.orderNumber}</div>
      </div>
    </div>

    <div class="grid-2">
      <div>
        <div class="section-title">Sold By (Seller)</div>
        <strong>${inv.seller.legalName}</strong><br>
        ${inv.seller.address}<br>
        State: ${inv.seller.state} (State Code: ${inv.seller.stateCode})
      </div>
      <div>
        <div class="section-title">Billing & Shipping Address (Buyer)</div>
        <strong>${inv.buyer.recipientName}</strong><br>
        ${inv.buyer.address}<br>
        ${inv.buyer.city}, ${inv.buyer.state} - ${inv.buyer.postalCode}<br>
        Phone: ${inv.buyer.phoneNumber}<br>
        Place of Supply: ${inv.buyer.placeOfSupply}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th>HSN</th>
          <th>Qty</th>
          <th>Gross (₹)</th>
          <th>Taxable (₹)</th>
          <th>Tax Rate</th>
          <th>Tax (₹)</th>
          <th style="text-align: right;">Total (₹)</th>
        </tr>
      </thead>
      <tbody>
        ${inv.items.map(item => `
          <tr>
            <td><strong>${item.itemTitle}</strong></td>
            <td>${item.hsnCode}</td>
            <td>${item.quantity}</td>
            <td>₹${item.grossAmount}</td>
            <td>₹${item.taxableValue}</td>
            <td>${item.cgstRate > 0 ? `CGST ${item.cgstRate}% + SGST ${item.sgstRate}%` : `IGST ${item.igstRate}%`}</td>
            <td>₹${item.totalTax}</td>
            <td style="text-align: right;"><strong>₹${item.itemTotal}</strong></td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="totals">
      <div class="totals-row">
        <span>Taxable Value:</span>
        <span>₹${inv.subtotalTaxable}</span>
      </div>
      ${inv.totalCgst > 0 ? `
        <div class="totals-row">
          <span>CGST:</span>
          <span>₹${inv.totalCgst}</span>
        </div>
        <div class="totals-row">
          <span>SGST:</span>
          <span>₹${inv.totalSgst}</span>
        </div>
      ` : `
        <div class="totals-row">
          <span>IGST:</span>
          <span>₹${inv.totalIgst}</span>
        </div>
      `}
      <div class="totals-row">
        <span>Total Tax:</span>
        <span>₹${inv.totalTax}</span>
      </div>
      <div class="totals-row">
        <span>Delivery Fee:</span>
        <span>${inv.shippingFee === 0 ? 'FREE' : `₹${inv.shippingFee}`}</span>
      </div>
      ${inv.discountAmount > 0 ? `
        <div class="totals-row" style="color: #16a34a;">
          <span>Coupon Discount:</span>
          <span>-₹${inv.discountAmount}</span>
        </div>
      ` : ''}
      <div class="totals-row grand">
        <span>Grand Total:</span>
        <span>₹${inv.grandTotal}</span>
      </div>
    </div>

    <div style="margin-bottom: 20px; font-size: 12px; color: #475569;">
      <strong>Payment Details:</strong> Method: ${inv.paymentMethod} | Status: ${inv.paymentStatus}
    </div>

    <div class="footer">
      This is a computer-generated tax invoice and requires no physical signature.<br>
      FashionKart E-Commerce Private Limited · Registered Office: Mumbai, Maharashtra · support@fashionkart.in
    </div>
  </div>
</body>
</html>`;
}

export interface SentEmailRecord {
  to: string;
  subject: string;
  orderNumber: string;
  timestamp: string;
  html: string;
}

// In-memory audit log of sent confirmation emails for verification and testing
export const sentEmailAuditLog: SentEmailRecord[] = [];

export async function sendOrderConfirmationEmail(order: Order, recipientEmail?: string): Promise<{ success: boolean; emailId: string }> {
  const email = recipientEmail || 'customer@fashionkart.in';
  const invoiceHtml = renderInvoiceHtml(order);
  const emailId = `mail-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

  const subject = `Order Confirmed: ${order.orderNumber} - FashionKart`;

  sentEmailAuditLog.unshift({
    to: email,
    subject,
    orderNumber: order.orderNumber,
    timestamp: new Date().toISOString(),
    html: invoiceHtml,
  });

  // Keep log capped
  if (sentEmailAuditLog.length > 100) sentEmailAuditLog.pop();

  return { success: true, emailId };
}
