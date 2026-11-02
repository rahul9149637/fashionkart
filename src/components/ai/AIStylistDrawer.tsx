import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  X,
  Send,
  ShoppingBag,
  ArrowRight,
  Bot,
  User,
  Zap,
  Check,
  Tag,
} from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';
import { Product } from '../../data/fashionData';
import { getApiErrorMessage } from '../../lib/apiError';

interface Message {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  products?: Product[];
  timestamp: string;
}

interface AIStylistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
}

export const AIStylistDrawer: React.FC<AIStylistDrawerProps> = ({
  isOpen,
  onClose,
  onSelectProduct,
}) => {
  const { addToCart, showToast, authToken } = useFashionKart();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'm-1',
      sender: 'assistant',
      text: 'Namaste! I am Kartik, your AI Fashion Stylist powered by Gemini. Looking for an outfit for a wedding, party, or casual streetwear? Tell me your vibe, budget, or preferred colors!',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(() => `web-session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const quickPrompts = [
    '✨ Summer wedding outfit under ₹5,000',
    '👟 Best sneakers for daily college wear',
    '👗 Traditional ethnic wear for Diwali',
    '🧥 Matching jacket for streetwear look',
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  if (!isOpen) return null;

  const handleSend = async (messageText?: string) => {
    const textToSend = (messageText || input).trim();
    if (!textToSend || isLoading) return;
    if (!authToken) {
      showToast('Please sign in to chat with the AI stylist.');
      return;
    }

    const userMsg: Message = {
      id: 'msg-' + Date.now(),
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/ai/stylist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ message: textToSend, sessionId }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        if (typeof data.sessionId === 'string') setSessionId(data.sessionId);
        setMessages(prev => [
          ...prev,
          {
            id: 'ai-' + Date.now(),
            sender: 'assistant',
            text: data.reply,
            products: data.recommendedProducts || [],
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      } else {
        throw new Error(getApiErrorMessage(data, 'Failed to get recommendation'));
      }
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          id: 'ai-err-' + Date.now(),
          sender: 'assistant',
          text: err instanceof Error ? err.message : 'I could not reach the stylist right now. Please try again.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAdd = (product: Product) => {
    const defaultVariant = product.variants[0];
    if (defaultVariant) {
      addToCart(product.id, defaultVariant.id, 1);
      showToast(`Added ${product.title} (${defaultVariant.size}) to cart!`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
      <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
        
        {/* Drawer Header */}
        <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 p-4 text-white flex items-center justify-between border-b border-indigo-700/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-500/30 border border-indigo-400 flex items-center justify-center shadow-inner">
              <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm tracking-tight">AI Fashion Stylist</h3>
                <span className="text-[10px] bg-indigo-500/40 text-indigo-200 border border-indigo-400/40 px-1.5 py-0.2 rounded font-semibold">
                  Gemini 2.5
                </span>
              </div>
              <p className="text-[11px] text-indigo-200/80">Real-time outfit pairing & smart sizing advice</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Suggestion Chips */}
        <div className="px-3 py-2 bg-indigo-50/70 border-b border-indigo-100 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2 min-w-max">
            {quickPrompts.map((prompt, i) => (
              <button
                key={i}
                onClick={() => handleSend(prompt.replace(/^✨ |^👟 |^👗 |^🧥 /, ''))}
                className="text-[11px] font-medium bg-white hover:bg-indigo-600 hover:text-white text-indigo-950 px-2.5 py-1 rounded-full border border-indigo-200 shadow-2xs transition-all cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
          {messages.map(msg => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-end gap-2 max-w-[88%]">
                {msg.sender === 'assistant' && (
                  <div className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 mb-1">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                )}
                
                <div
                  className={`p-3 rounded-2xl text-xs leading-relaxed shadow-xs ${
                    msg.sender === 'user'
                      ? 'bg-indigo-600 text-white rounded-br-none'
                      : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.text}</p>
                  <span
                    className={`block text-[9px] mt-1 text-right ${
                      msg.sender === 'user' ? 'text-indigo-200' : 'text-slate-400'
                    }`}
                  >
                    {msg.timestamp}
                  </span>
                </div>
              </div>

              {/* Render Recommended Products if attached */}
              {msg.products && msg.products.length > 0 && (
                <div className="mt-3 w-full space-y-2 pl-8">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-1">
                    <Zap className="w-3 h-3" /> Recommended Outfit Matches:
                  </span>
                  {msg.products.map(p => {
                    const price = Math.round(p.basePrice * (1 - p.discountPercent / 100));
                    return (
                      <div
                        key={p.id}
                        className="bg-white rounded-xl p-2.5 border border-indigo-100 shadow-sm flex items-center gap-3 hover:border-indigo-300 transition-all"
                      >
                        <img
                          src={p.images[0]}
                          alt={p.title}
                          className="w-14 h-14 rounded-lg object-cover shrink-0 border border-slate-100"
                        />
                        <div className="flex-1 min-w-0">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">{p.brand}</span>
                          <h4 className="text-xs font-semibold text-slate-900 truncate">{p.title}</h4>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs font-extrabold text-slate-900">₹{price}</span>
                            <span className="text-[10px] text-slate-400 line-through">₹{p.basePrice}</span>
                            <span className="text-[10px] font-bold text-emerald-600">{p.discountPercent}% OFF</span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1 shrink-0">
                          <button
                            onClick={() => {
                              onSelectProduct(p);
                              onClose();
                            }}
                            className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1 rounded font-semibold cursor-pointer"
                          >
                            View
                          </button>
                          <button
                            onClick={() => handleQuickAdd(p)}
                            className="text-[10px] bg-indigo-600 hover:bg-indigo-700 text-white px-2 py-1 rounded font-semibold flex items-center gap-1 shadow-2xs cursor-pointer"
                          >
                            <ShoppingBag className="w-2.5 h-2.5" /> +Cart
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-2 text-indigo-600 pl-8">
              <Sparkles className="w-4 h-4 animate-spin" />
              <span className="text-xs font-medium animate-pulse">Kartik is analyzing style pairs & sizes...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={e => {
            e.preventDefault();
            handleSend();
          }}
          className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Ask styling tips (e.g. shoes to pair with jacket)..."
            maxLength={1000}
            className="flex-1 bg-slate-100 text-slate-900 text-xs px-3.5 py-2.5 rounded-xl border border-transparent focus:border-indigo-500 focus:bg-white focus:outline-hidden transition-all"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white flex items-center justify-center shrink-0 shadow-sm transition-all cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

      </div>
    </div>
  );
};
