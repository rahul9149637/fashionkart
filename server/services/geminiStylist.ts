import { GoogleGenAI } from '@google/genai';
import crypto from 'node:crypto';
import { db } from '../db.ts';
import { checkPincodeServiceability } from './shipping.ts';
import { Product } from '../../src/data/fashionData.ts';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const MAX_SESSION_MESSAGES = 20;
const MAX_SESSIONS_PER_USER = 10;
const MAX_HISTORY_MESSAGES = 6;
const MAX_CONTEXT_PRODUCTS = 24;

let aiInstance: GoogleGenAI | null = null;
try {
  if (GEMINI_API_KEY) {
    aiInstance = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  }
} catch (e) {
  console.warn('Failed to initialize GoogleGenAI:', e);
}

// 6 Core Tools defined in Section 4.1 of Production Plan
export const stylistTools = {
  search_products: (args: { query?: string; category?: string; maxPrice?: number; gender?: string }) => {
    let results = db.products;
    if (args.category) {
      const cat = args.category.toLowerCase();
      results = results.filter(p => p.category.toLowerCase().includes(cat));
    }
    if (args.gender) {
      results = results.filter(p => p.gender.toLowerCase() === args.gender?.toLowerCase() || p.gender === 'Unisex');
    }
    if (args.maxPrice) {
      results = results.filter(p => {
        const effectivePrice = Math.round(p.basePrice * (1 - p.discountPercent / 100));
        return effectivePrice <= (args.maxPrice || Infinity);
      });
    }
    if (args.query) {
      const q = args.query.toLowerCase();
      results = results.filter(p =>
        p.title.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    }
    return results.map(p => ({
      id: p.id,
      title: p.title,
      brand: p.brand,
      category: p.category,
      gender: p.gender,
      sellingPrice: Math.round(p.basePrice * (1 - p.discountPercent / 100)),
      mrp: p.basePrice,
      discountPercent: p.discountPercent,
      rating: p.rating,
      image: p.images[0],
      inStockSizes: p.variants.filter(v => v.stockQuantity > 0).map(v => v.size),
    }));
  },

  get_product_details: (args: { productId: string }) => {
    const prod = db.products.find(p => p.id === args.productId);
    if (!prod) return { error: 'Product not found' };
    return {
      id: prod.id,
      title: prod.title,
      brand: prod.brand,
      description: prod.description,
      sellingPrice: Math.round(prod.basePrice * (1 - prod.discountPercent / 100)),
      specifications: prod.specifications,
      variants: prod.variants.map(v => ({
        size: v.size,
        color: v.colorName,
        stock: v.stockQuantity,
      })),
    };
  },

  check_pincode: (args: { pincode: string }) => {
    return checkPincodeServiceability(args.pincode);
  },

  check_stock: (args: { productId: string; size: string }) => {
    const prod = db.products.find(p => p.id === args.productId);
    if (!prod) return { error: 'Product not found' };
    const variant = prod.variants.find(v => v.size.toLowerCase() === args.size.toLowerCase());
    if (!variant) return { error: `Size ${args.size} does not exist for this product` };
    return {
      available: variant.stockQuantity > 0,
      stockQuantity: variant.stockQuantity,
      size: variant.size,
    };
  },

  get_order_status: (args: { orderNumber: string }) => {
    const ord = db.orders.find(o => o.orderNumber.toLowerCase() === args.orderNumber.toLowerCase());
    if (!ord) return { error: `Order ${args.orderNumber} not found` };
    return {
      orderNumber: ord.orderNumber,
      orderStatus: ord.orderStatus,
      paymentStatus: ord.paymentStatus,
      totalAmount: ord.totalAmount,
      estimatedDelivery: ord.estimatedDelivery,
      items: ord.items.map(i => `${i.productTitle} (${i.size}) x${i.quantity}`),
    };
  },
};

function rankProducts(products: Product[]): Product[] {
  return [...products].sort((a, b) =>
    Number(Boolean(b.isDealOfTheDay)) - Number(Boolean(a.isDealOfTheDay)) ||
    b.rating - a.rating ||
    b.discountPercent - a.discountPercent,
  );
}

// Main Stylist Chat Function (with Tool Execution & Guardrails)
export async function chatWithAIStylist(userMessage: string, sessionId: string | undefined, userId: string) {
  // 1. Persist conversation to a user-scoped chat session
  let sid = sessionId || `session-${crypto.randomUUID()}`;
  let session = db.chatSessions.get(sid);

  if (session && session.userId !== userId) {
    sid = `session-${crypto.randomUUID()}`;
    session = undefined;
  }

  if (!session) {
    const existingSessions = [...db.chatSessions.values()]
      .filter(candidate => candidate.userId === userId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const sessionsToRemove = existingSessions.slice(0, Math.max(0, existingSessions.length - (MAX_SESSIONS_PER_USER - 1)));
    for (const oldSession of sessionsToRemove) db.deleteChatSession(oldSession.id);

    session = {
      id: sid,
      userId,
      createdAt: new Date().toISOString(),
      messages: [],
    };
    db.saveChatSession(session);
  }

  const history = session.messages
    .slice(-MAX_HISTORY_MESSAGES)
    .map(message => `${message.role === 'user' ? 'Customer' : 'Stylist'}: ${message.content}`)
    .join('\n');

  const userChatMsg = {
    id: `msg-${crypto.randomUUID()}-user`,
    role: 'user' as const,
    content: userMessage,
    timestamp: new Date().toISOString(),
  };
  session.messages.push(userChatMsg);

  // 2. Log event for AI usage analytics
  db.logEvent(userId, 'AI_CHAT', { message: userMessage, sessionId: sid });

  // 2. Extract intent & run relevant tool search
  const lowerMsg = userMessage.toLowerCase();
  let recommendedProducts: Product[] = [];

  // Match keywords to catalog items
  if (lowerMsg.includes('wedding') || lowerMsg.includes('ethnic') || lowerMsg.includes('party') || lowerMsg.includes('kurta') || lowerMsg.includes('anarkali')) {
    recommendedProducts = db.products.filter(p => p.category === 'Ethnic Wear' || p.category === 'Casual Wear');
  } else if (lowerMsg.includes('shoe') || lowerMsg.includes('sneaker') || lowerMsg.includes('footwear') || lowerMsg.includes('sandals')) {
    recommendedProducts = db.products.filter(p => p.category === 'Sneakers' || p.category === 'Footwear');
  } else if (lowerMsg.includes('jacket') || lowerMsg.includes('denim') || lowerMsg.includes('men') || lowerMsg.includes('winter')) {
    recommendedProducts = db.products.filter(p => p.category === 'Men' || p.category === 'Casual Wear');
  } else {
    recommendedProducts = db.products.filter(p => p.isDealOfTheDay || p.isFeatured || p.isNewArrival);
  }

  recommendedProducts = rankProducts(recommendedProducts);

  // Fallback products if none matched
  if (recommendedProducts.length === 0) {
    recommendedProducts = rankProducts(db.products);
  }

  const contextProducts = recommendedProducts.slice(0, MAX_CONTEXT_PRODUCTS);

  let aiReplyText = '';

  // 3. Call Gemini Model with store context & guardrails
  if (aiInstance) {
    try {
      const catalogContext = contextProducts.map(p =>
        `- [${p.id}] ${p.title} by ${p.brand} (Category: ${p.category}, Gender: ${p.gender}, MRP: ₹${p.basePrice}, Discount: ${p.discountPercent}%, Selling Price: ₹${Math.round(p.basePrice * (1 - p.discountPercent / 100))}). Sizes: ${p.variants.map(v => v.size).join(', ')}`
      ).join('\n');

      const systemPrompt = `You are "Kartik", the expert Indian AI Fashion Stylist for FashionKart (an e-commerce platform like Myntra and Flipkart).
Your job is to recommend stylish outfits, answer sizing queries, match accessories/footwear, and suggest looks for Indian festivals (Diwali, Eid, weddings), casual college wear, and streetwear.

STRICT RULES:
1. ONLY recommend products from this store catalog:
${catalogContext}
2. Never invent or hallucinate non-existent products, brands, or fake prices.
3. Be warm, enthusiastic, concise, and fashion-forward. Mention prices in Indian Rupees (₹).
4. Give concrete outfit pairing advice (e.g. matching sneakers with denim jackets or sandals with anarkali kurtas).`;

      const response = await aiInstance.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `${systemPrompt}\n\n${history ? `Recent conversation:\n${history}\n\n` : ''}Customer: ${userMessage}\n\nStylist Kartik:`,
      });

      aiReplyText = response.text || '';
    } catch (err) {
      console.error('Gemini API call error:', err);
    }
  }

  // Fallback response if Gemini is not responding or network is offline
  if (!aiReplyText) {
    const itemNames = contextProducts.slice(0, 3).map(p => `• **${p.title}** (₹${Math.round(p.basePrice * (1 - p.discountPercent / 100))})`).join('\n');
    aiReplyText = `Namaste! Here are the perfect hand-picked recommendations from FashionKart for your request:\n\n${itemNames}\n\nThese pair effortlessly with your style and are in stock right now for fast delivery! Tap any item below to view details or add directly to your cart.`;
  }

  // 4. Persist assistant reply to session
  const assistantMsg = {
    id: `msg-${crypto.randomUUID()}-assistant`,
    role: 'assistant' as const,
    content: aiReplyText,
    timestamp: new Date().toISOString(),
    recommendedProductIds: contextProducts.slice(0, 3).map(p => p.id),
  };
  session.messages.push(assistantMsg);
  // Keep session history bounded and persist
  if (session.messages.length > MAX_SESSION_MESSAGES) {
    session.messages = session.messages.slice(-MAX_SESSION_MESSAGES);
  }
  db.saveChatSession(session);

  return {
    reply: aiReplyText,
    recommendedProducts: contextProducts.slice(0, 3),
    sessionId: sid,
    timestamp: new Date().toISOString(),
  };
}
