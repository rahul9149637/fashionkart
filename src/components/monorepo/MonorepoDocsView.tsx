import React, { useState } from 'react';
import {
  FileCode,
  FolderTree,
  Terminal,
  Shield,
  CreditCard,
  Copy,
  Check,
  Smartphone,
  Server,
  Layers,
} from 'lucide-react';

export const MonorepoDocsView: React.FC = () => {
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [activeCodeTab, setActiveCodeTab] = useState<'prisma' | 'backend' | 'razorpay' | 'expo'>('prisma');

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(id);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const prismaSchemaCode = `// backend/prisma/schema.prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  CUSTOMER
  ADMIN
  SUPPORT
}

enum PaymentMethod {
  RAZORPAY
  COD
}

enum PaymentStatus {
  PENDING
  SUCCESS
  FAILED
  REFUNDED
}

enum OrderStatus {
  PENDING
  CONFIRMED
  PROCESSING
  SHIPPED
  DELIVERED
  CANCELLED
}

model User {
  id               String    @id @default(uuid())
  email            String    @unique
  phone            String?   @unique
  passwordHash     String
  fullName         String
  role             Role      @default(CUSTOMER)
  refreshTokenHash String?
  addresses        Address[]
  orders           Order[]
  cart             Cart?
  createdAt        DateTime  @default(now())
}

model Product {
  id              String           @id @default(uuid())
  title           String
  slug            String           @unique
  description     String
  basePrice       Decimal          @db.Decimal(10, 2)
  discountPercent Int              @default(0)
  categoryId      String
  variants        ProductVariant[]
  images          ProductImage[]
  isDealOfTheDay  Boolean          @default(false)
  createdAt       DateTime         @default(now())
}

model ProductVariant {
  id            String   @id @default(uuid())
  productId     String
  sku           String   @unique
  size          String   // Indian sizing: XS-XXL or UK 6-11
  colorHex      String
  colorName     String
  stockQuantity Int      @default(0)
  createdAt     DateTime @default(now())
}

model Order {
  id              String        @id @default(uuid())
  orderNumber     String        @unique // FK-YYYYMMDD-XXXX
  userId          String
  subtotalAmount  Decimal       @db.Decimal(10, 2)
  discountAmount  Decimal       @default(0.00) @db.Decimal(10, 2)
  shippingFee     Decimal       @default(0.00) @db.Decimal(10, 2)
  totalAmount     Decimal       @db.Decimal(10, 2)
  orderStatus     OrderStatus   @default(PENDING)
  paymentStatus   PaymentStatus @default(PENDING)
  payment         Payment?
  items           OrderItem[]
  createdAt       DateTime      @default(now())
}

model Payment {
  id                String        @id @default(uuid())
  orderId           String        @unique
  order             Order         @relation(fields: [orderId], references: [id])
  razorpayOrderId   String        @unique
  razorpayPaymentId String?       @unique
  razorpaySignature String?
  amount            Decimal       @db.Decimal(10, 2)
  status            PaymentStatus @default(PENDING)
}`;

  const razorpayVerificationCode = `// backend/src/controllers/payment.controller.ts
import crypto from 'crypto';
import { Request, Response } from 'express';
import { prisma } from '../db';
import { ENV } from '../config/env';

export const verifyRazorpaySignature = async (req: Request, res: Response) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

  // 1. Authoritative cryptographic HMAC SHA-256 verification
  const generatedSignature = crypto
    .createHmac('sha256', ENV.RAZORPAY_KEY_SECRET)
    .update(\`\${razorpayOrderId}|\${razorpayPaymentId}\`)
    .digest('hex');

  if (generatedSignature !== razorpaySignature) {
    return res.status(400).json({ 
      success: false, 
      message: 'Cryptographic signature verification failed. Tampering detected.' 
    });
  }

  // 2. Atomic database transaction: Update payment, confirm order, decrement warehouse SKU stock
  await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.update({
      where: { razorpayOrderId },
      data: { status: 'SUCCESS', razorpayPaymentId, razorpaySignature },
      include: { order: { include: { items: true } } }
    });

    await tx.order.update({
      where: { id: payment.orderId },
      data: { orderStatus: 'CONFIRMED', paymentStatus: 'SUCCESS' }
    });

    for (const item of payment.order.items) {
      await tx.productVariant.update({
        where: { id: item.variantId },
        data: { stockQuantity: { decrement: item.quantity } }
      });
    }

    // Clear user cart
    await tx.cartItem.deleteMany({
      where: { cart: { userId: payment.order.userId } }
    });
  });

  return res.status(200).json({ success: true, message: 'Order confirmed successfully' });
};`;

  const expoSetupCode = `# Mobile Setup Runbook for FashionKart (React Native + Expo)

# 1. Install Expo dependencies
cd mobile
npm install

# 2. Configure app.json with Razorpay Native SDK plugins
# (Ensure react-native-razorpay is registered in Expo plugins)

# 3. Start local development server
npx expo start --dev-client

# 4. Run on Android Emulator or Physical Device
# For Android Emulator:
npx expo run:android

# For Physical Device:
# Connect device over USB with USB Debugging enabled, or scan QR with Expo Go.
# Ensure mobile/src/api/client.ts points to your dev machine's local IP (e.g., http://192.168.1.10:5000/api/v1)`;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Monorepo Header */}
        <div className="pb-4 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="w-6 h-6 text-blue-400" />
              <h2 className="text-xl font-bold text-white">FashionKart Monorepo Architecture</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Production source code specification for Mobile (React Native/Expo), Backend (Express/Prisma), and Admin (React).
            </p>
          </div>
        </div>

        {/* Directory Structure Grid */}
        <div className="bg-slate-800/60 border border-slate-700/80 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider">
            <FolderTree className="w-4 h-4 text-emerald-400" />
            <span>Monorepo Workspace Layout</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
              <div className="font-bold text-blue-400 flex items-center gap-1.5 mb-1.5">
                <Smartphone className="w-4 h-4" /> mobile/
              </div>
              <ul className="text-slate-400 space-y-1 text-[11px] font-mono">
                <li>• app/ (Expo Router)</li>
                <li>• src/api/client.ts</li>
                <li>• src/context/CartContext</li>
                <li>• src/components/</li>
                <li>• package.json</li>
              </ul>
            </div>

            <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
              <div className="font-bold text-emerald-400 flex items-center gap-1.5 mb-1.5">
                <Server className="w-4 h-4" /> backend/
              </div>
              <ul className="text-slate-400 space-y-1 text-[11px] font-mono">
                <li>• prisma/schema.prisma</li>
                <li>• prisma/seed.ts</li>
                <li>• src/controllers/</li>
                <li>• src/services/pricing</li>
                <li>• src/app.ts</li>
              </ul>
            </div>

            <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
              <div className="font-bold text-amber-400 flex items-center gap-1.5 mb-1.5">
                <Shield className="w-4 h-4" /> admin/
              </div>
              <ul className="text-slate-400 space-y-1 text-[11px] font-mono">
                <li>• src/pages/Orders.tsx</li>
                <li>• src/pages/Inventory.tsx</li>
                <li>• src/api/adminClient.ts</li>
                <li>• vite.config.ts</li>
              </ul>
            </div>

            <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
              <div className="font-bold text-purple-400 flex items-center gap-1.5 mb-1.5">
                <Layers className="w-4 h-4" /> shared/
              </div>
              <ul className="text-slate-400 space-y-1 text-[11px] font-mono">
                <li>• types.ts</li>
                <li>• constants.ts</li>
                <li>• sizingCharts.ts</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Code Tabs */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl overflow-hidden shadow-lg">
          <div className="bg-slate-900 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between">
            <div className="flex gap-2">
              <button
                onClick={() => setActiveCodeTab('prisma')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                  activeCodeTab === 'prisma'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Prisma Schema
              </button>
              <button
                onClick={() => setActiveCodeTab('razorpay')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                  activeCodeTab === 'razorpay'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Razorpay HMAC Verification
              </button>
              <button
                onClick={() => setActiveCodeTab('expo')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                  activeCodeTab === 'expo'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Android Expo Runbook
              </button>
            </div>

            <button
              onClick={() => {
                const code =
                  activeCodeTab === 'prisma'
                    ? prismaSchemaCode
                    : activeCodeTab === 'razorpay'
                    ? razorpayVerificationCode
                    : expoSetupCode;
                copyToClipboard(code, activeCodeTab);
              }}
              className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded cursor-pointer"
            >
              {copiedSection === activeCodeTab ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy Code
                </>
              )}
            </button>
          </div>

          <div className="p-4 bg-slate-950/80 overflow-x-auto max-h-[500px]">
            <pre className="font-mono text-xs text-slate-300 leading-relaxed">
              {activeCodeTab === 'prisma' && prismaSchemaCode}
              {activeCodeTab === 'razorpay' && razorpayVerificationCode}
              {activeCodeTab === 'expo' && expoSetupCode}
            </pre>
          </div>
        </div>

      </div>
    </div>
  );
};
