# FashionKart – Complete Project Documentation & Architecture Guide

## 1. Executive Summary & Project Purpose

**FashionKart** is a production-grade mobile fashion e-commerce prototype tailored specifically for the Indian retail ecosystem, inspired by market leaders such as **Flipkart**, **Myntra**, and **Amazon India**.

### Why This Project Exists
Standard global e-commerce starter kits do not reflect the nuances of Indian online shopping. FashionKart was created to demonstrate a complete, hyper-localized experience including:
- **Indian Payment Methods:** Unified Payments Interface (UPI via PhonePe, Google Pay, Paytm, BHIM), RuPay cards with 2-factor OTP validation, Netbanking for top Indian banks, and Cash on Delivery (COD).
- **Indian Sizing Standards:** Footwear measured in **UK sizing (UK 6 to 10)**, apparel in standard chest/waist cuts (**XS to XXL**), and detailed imperial/metric size chart modals.
- **Pincode Delivery Estimates:** 6-digit postal code lookup (e.g., `560103`) simulating courier delivery timelines.
- **Indian Pricing Psychology:** Visible MRP striking, percentage discounts (e.g., `45% OFF`), bundle savings, and coupon validations (`FASHION500`, `SUMMER20`).
- **Full Merchant & Developer Blueprints:** Includes a merchant management dashboard to handle live inventory/orders and developer reference architecture (Prisma schemas, Express endpoints, Expo React Native migrations).

---

## 2. Technology Stack

| Layer | Technology | Purpose & Details |
| :--- | :--- | :--- |
| **Frontend Framework** | **React 19** (`react`, `react-dom`) | Modern component architecture, state management, and hooks. |
| **Language** | **TypeScript 7** | End-to-end type safety for catalog models, cart, and orders. |
| **Build & Dev Tool** | **Vite 8.3** (`@vitejs/plugin-react`) | Ultra-fast HMR and bundling with custom path aliases (`@/*`). |
| **Styling** | **Tailwind CSS v4** (`@tailwindcss/vite`) | Next-generation utility-first styling with modern CSS variables. |
| **Typography** | **Plus Jakarta Sans** | Modern geometric sans-serif font suited for clean mobile reading. |
| **Icons** | **Lucide React** (`lucide-react`) | Consistent iconography across navigation, status indicators, and actions. |
| **Animations** | **Motion** (`motion: ^12.x`) | Smooth UI transitions for modals, drawers, and bottom bars. |
| **AI Capabilities** | **@google/genai SDK** (`^2.4.0`) | Ready for Gemini AI styling, search, and customer assistance. |
| **Persistence** | **Node built-in SQLite** | Server-side persistence for catalog, inventory, accounts, events, reviews, and orders; browser storage remains a client cache for cart and presentation state. |

---

## 3. Universal Viewport Modes

The top bar in [`src/App.tsx`](src/App.tsx) allows switching between four distinct perspectives:

### 1. Android Smartphone View (`mobile_framed`)
- Renders the mobile app inside [`MobileDeviceFrame.tsx`](src/components/mobile/MobileDeviceFrame.tsx).
- Features realistic hardware bezels, front camera pinhole notch, dynamic time/battery/Wi-Fi status bar, and bottom swipe indicator.
- Designed to test native touch ergonomics on desktop browsers.

### 2. Full Responsive View (`mobile_full`)
- Removes the outer smartphone bezel and expands the mobile viewport to a centered, responsive card layout.
- Ideal for testing on actual physical phones, tablets, or full-width inspect views.

### 3. Admin Dashboard (`admin`)
- Accessible via [`AdminDashboardView.tsx`](src/components/admin/AdminDashboardView.tsx).
- Real-time operations center for store managers:
  - Live revenue analytics calculated from successful payments.
  - Active fulfillment queue counter (`Processing` / `Shipped`).
  - Low stock variant alerts (variants with $\le 10$ units remaining).
  - Order status changer (advances orders from `Processing` to `Delivered`).
  - Instant stock quantity and price discount editor.

### 4. Architecture & Monorepo Docs (`monorepo`)
- Accessible via [`MonorepoDocsView.tsx`](src/components/monorepo/MonorepoDocsView.tsx).
- Contains enterprise-grade reference code:
  - **Prisma Schema:** PostgreSQL schema covering `User`, `Product`, `ProductVariant`, `Order`, `OrderItem`, and `Coupon`.
  - **Express Backend:** REST endpoints for checkout initialization and Razorpay webhook signature verification (`crypto.createHmac`).
  - **Expo React Native:** Mobile bridge guidelines to export the web components to native iOS and Android apps.

---

## 4. End-to-End User Journey (What Happens Step-by-Step)

```
┌─────────────────────────────────────────────────────────────────┐
│ 1. Home Screen (Banners, Categories, Flash Deals)              │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│ 2. Category Browse & Filters (Men, Women, Sneakers, Footwear)   │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│ 3. Product Detail Page (Size Selection, Size Chart, Pincode)    │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│ 4. Cart & Coupons (Apply "FASHION500" or "SUMMER20", Free Ship) │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│ 5. Razorpay Checkout Modal (UPI / Card + OTP / Netbanking / COD)│
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│ 6. Order Confirmed & Live 5-Step Shipment Tracker               │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│ 7. Merchant Admin Portal (Fulfill order, change stock & price)   │
└─────────────────────────────────────────────────────────────────┘
```

### Phase 1: Storefront Exploration
1. **Header & Search:** Users can search products in real-time or tap their preferred delivery pincode.
2. **Category Carousel:** Quick visual navigation for *Men*, *Women*, *Sneakers*, *Footwear*, *Ethnic Wear*, and *Casual Wear*.
3. **Hero Banner:** Festival banner highlighting current promotional discounts.
4. **Deal of the Day & New Arrivals:** Discount-tagged product cards with live rating badges (e.g., ★ 4.5) and discount tags.

### Phase 2: Category Catalog & Filtering
1. **Split-Screen Categories:** Sidebar on the left selects the active vertical; product cards populate on the right.
2. **Gender Filters:** Segment items by Men, Women, or Unisex.
3. **Sorting Engine:** Sort by Price (Low to High), Customer Rating, or Discount Percentage.

### Phase 3: Product Detail Page (PDP) & Sizing
1. **Image Gallery:** Multi-image carousel with smooth swipe/indicator dots.
2. **Variant Selection:**
   - Apparel: `XS`, `S`, `M`, `L`, `XL`, `XXL`.
   - Footwear: `UK 6`, `UK 7`, `UK 8`, `UK 9`, `UK 10`.
   - Live inventory badges indicate when stock is low (e.g., *"Only 3 left in stock"*).
3. **Indian Size Chart:** Interactive modal in [`SizeChartModal.tsx`](src/components/SizeChartModal.tsx) displaying chest, waist, and length measurements in inches and centimeters.
4. **Pincode Delivery Check:** 6-digit pincode validator simulating courier serviceability and estimated delivery date.
5. **Call-To-Actions:** "Add to Cart" and "Buy Now" (which immediately opens the cart).

### Phase 4: Cart & Pricing Engine
1. **Item Control:** Modify item quantities or remove products.
2. **Coupon Engine:**
   - Supports percentage-based discounts (e.g., `SUMMER20` for 20% off) and flat discounts (e.g., `FASHION500` for ₹500 off).
   - Validates minimum order thresholds (e.g., minimum order value ₹1,999).
3. **Transparent Price Breakdown:**
   - Total MRP Subtotal
   - Product Discount Deductions
   - Coupon Savings
   - Delivery Charges (Free delivery on orders exceeding ₹999)
   - Final Total Amount

### Phase 5: Razorpay Checkout
The modal in [`RazorpayModal.tsx`](src/components/RazorpayModal.tsx) requests a server-created Razorpay order and opens Razorpay Checkout. The browser callback is sent to the server for HMAC-SHA256 signature verification before the order is confirmed.
- **Hosted Checkout:** Razorpay owns UPI, cards, and netbanking authentication; card details and OTPs never pass through the FashionKart UI.
- **Server credentials:** `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are server environment variables. No payment secret is bundled into the client.
- **Cash on Delivery (COD):** Local order confirmation remains available without a payment gateway.

### Phase 6: Post-Purchase Tracking & Orders
The user is redirected to the **Account & Orders** screen in [`MobileAccountScreen.tsx`](src/components/mobile/MobileAccountScreen.tsx):
- Unique order numbers generated (e.g., `FK-84291`).
- **5-Stage Live Timeline:**
  $$\text{Confirmed} \longrightarrow \text{Processing} \longrightarrow \text{Shipped} \longrightarrow \text{Out for Delivery} \longrightarrow \text{Delivered}$$
- Customer self-service: Initiate 7-day hassle-free returns or cancel pending orders.
- Saved Addresses: Manage primary shipping address details (Name, Street, Landmark, City, State, PIN).

---

## 5. State Management & Data Architecture

The single source of truth is [`FashionKartContext.tsx`](src/context/FashionKartContext.tsx).

### LocalStorage Keys & State Entities
| Key | Data Entity | Description |
| :--- | :--- | :--- |
| `fk_products_v2` | `Product[]` | Complete product catalog including variant stock levels and pricing. |
| `fk_cart_v2` | `CartItemState[]` | Active items in the cart with selected variant and quantities. |
| `fk_wishlist_v2` | `string[]` | Array of favorited product IDs. |
| `fk_orders_v2` | `Order[]` | Placed orders containing payment method, status, tracking, and timestamps. |
| `fk_addresses_v2` | `Address[]` | User's saved shipping addresses. |

Every stock deduction, price edit in the Admin portal, or new order automatically synchronizes across screens and persists across browser refreshes.

---

## 6. Gemini AI Integration Blueprint

The project includes `@google/genai` (`^2.4.0`) and is configured with environment variable support in [`.env.local`](.env.local) and [`vite.config.ts`](vite.config.ts).

### How Gemini Fits into FashionKart:
1. **AI Fashion Stylist (Chat Advisor):**
   - Shoppers can describe their occasion (*"Wedding reception in Delhi under ₹6,000"*) or ask for matching pairings (*"What trousers go with the denim jacket?"*).
   - Gemini evaluates the local catalog in [`fashionData.ts`](src/data/fashionData.ts) and responds with styled outfit bundles and direct "Add to Cart" links.
2. **Natural Language Semantic Search:**
   - Translates human queries (*"cotton kurtas for summer office wear"*) into catalog category and filter matches.
3. **Smart Size Recommendation:**
   - Calculates customer fit probabilities based on height, weight, and preferred cut (slim vs relaxed).

---

## 7. File & Directory Reference

```
fashionkart/
├── mobile/                           # Expo / React Native application
│   ├── App.tsx                       # Native tab shell and Razorpay checkout
│   ├── src/api/client.ts             # Shared Express API client
│   ├── src/store/MobileStore.tsx     # Native cart, auth, and order state
│   └── src/screens/StoreScreens.tsx  # Catalog, detail, cart, and account views
├── .env.example                     # Sanitized template for environment variables
├── .env.local                       # Local gitignored server environment values
├── .gitignore                       # Git ignore rules protecting .env files and builds
├── index.html                       # HTML5 entry with Plus Jakarta Sans web font
├── package.json                     # Node dependencies and project scripts
├── tsconfig.json                    # TypeScript compiler options and path aliases
├── vite.config.ts                   # Vite configuration with Tailwind v4 & env defines
├── src/
│   ├── main.tsx                     # React application root mounting
│   ├── App.tsx                      # Top mode switcher and screen routing
│   ├── index.css                    # Global Tailwind imports and scrollbar styles
│   ├── context/
│   │   └── FashionKartContext.tsx   # Global store for cart, orders, wishlist & admin
│   ├── data/
│   │   └── fashionData.ts           # Type definitions and seed catalog data
│   ├── assets/images/               # Local high-res product and banner imagery
│   └── components/
│       ├── RazorpayModal.tsx        # Razorpay Checkout launcher and verification flow
│       ├── SizeChartModal.tsx       # Indian apparel and footwear measurement chart
│       ├── admin/
│       │   └── AdminDashboardView.tsx # Merchant operations and analytics dashboard
│       ├── mobile/
│       │   ├── MobileDeviceFrame.tsx         # Realistic phone frame wrapper
│       │   ├── MobileHeader.tsx              # Search bar, pincode, and badges
│       │   ├── MobileBottomNav.tsx           # 5-tab mobile navigation bar
│       │   ├── MobileHomeScreen.tsx          # Storefront hero, categories & flash deals
│       │   ├── MobileCategoriesScreen.tsx    # Split-view category browser with filters
│       │   ├── MobileProductDetailScreen.tsx # PDP with variants, size chart & pincode
│       │   ├── MobileCartScreen.tsx          # Price breakdown and coupon application
│       │   ├── MobileWishlistScreen.tsx      # Saved items grid
│       │   └── MobileAccountScreen.tsx       # Order tracking and address book
│       └── monorepo/
│           └── MonorepoDocsView.tsx # Prisma schema, Express routes & Expo guides
```

---

## 8. Development & Run Commands

```powershell
# 1. Install dependencies
npm install

# 2. Start the local development server (runs on port 3000)
npm run dev

# 3. Check TypeScript types
npm run lint

# 4. Create production build bundle
npm run build

# 5. Serve the production bundle and API
npm start
```

### Native mobile client

The browser's `mobile_framed` mode is a responsive preview. The production mobile app lives in `mobile/` and uses Expo/React Native with the same Express API. Run `npm install` inside `mobile/`, set `EXPO_PUBLIC_API_URL`, start the root backend, then use `npm run android` or `npm run ios`. Razorpay requires a native development build rather than Expo Go.
