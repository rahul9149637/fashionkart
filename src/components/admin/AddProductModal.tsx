import React, { useState } from 'react';
import {
  PackagePlus,
  X,
  Upload,
  Check,
  Tag,
  DollarSign,
  Layers,
  Sparkles,
} from 'lucide-react';
import { Product, ProductVariant } from '../../data/fashionData';

interface AddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddProduct: (product: Omit<Product, 'id'>) => void;
}

export const AddProductModal: React.FC<AddProductModalProps> = ({
  isOpen,
  onClose,
  onAddProduct,
}) => {
  const [title, setTitle] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<Product['category']>('Men');
  const [gender, setGender] = useState<Product['gender']>('Men');
  const [basePrice, setBasePrice] = useState(2999);
  const [discountPercent, setDiscountPercent] = useState(30);
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('https://images.unsplash.com/photo-1551537482-f2075a1d41f2?w=800&q=80');
  const [sizeType, setSizeType] = useState<'apparel' | 'footwear'>('apparel');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !brand.trim()) return;

    // Generate initial variants based on sizeType
    const variants: ProductVariant[] = sizeType === 'apparel'
      ? [
          { id: 'v-s', sku: 'SKU-' + Math.floor(Math.random() * 10000), size: 'S', colorHex: '#1e293b', colorName: 'Midnight Navy', additionalPrice: 0, stockQuantity: 25 },
          { id: 'v-m', sku: 'SKU-' + Math.floor(Math.random() * 10000), size: 'M', colorHex: '#1e293b', colorName: 'Midnight Navy', additionalPrice: 0, stockQuantity: 40 },
          { id: 'v-l', sku: 'SKU-' + Math.floor(Math.random() * 10000), size: 'L', colorHex: '#1e293b', colorName: 'Midnight Navy', additionalPrice: 0, stockQuantity: 18 },
          { id: 'v-xl', sku: 'SKU-' + Math.floor(Math.random() * 10000), size: 'XL', colorHex: '#1e293b', colorName: 'Midnight Navy', additionalPrice: 0, stockQuantity: 12 },
        ]
      : [
          { id: 'v-uk7', sku: 'SKU-' + Math.floor(Math.random() * 10000), size: 'UK 7', colorHex: '#0f172a', colorName: 'Classic Black', additionalPrice: 0, stockQuantity: 20 },
          { id: 'v-uk8', sku: 'SKU-' + Math.floor(Math.random() * 10000), size: 'UK 8', colorHex: '#0f172a', colorName: 'Classic Black', additionalPrice: 0, stockQuantity: 30 },
          { id: 'v-uk9', sku: 'SKU-' + Math.floor(Math.random() * 10000), size: 'UK 9', colorHex: '#0f172a', colorName: 'Classic Black', additionalPrice: 0, stockQuantity: 15 },
        ];

    onAddProduct({
      title,
      slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      brand,
      category,
      gender,
      description: description || 'High-grade Indian craftsmanship with tailored fit and durable fabrics.',
      basePrice: Number(basePrice),
      discountPercent: Number(discountPercent),
      images: [imageUrl],
      variants,
      specifications: {
        'Fabric': '100% Cotton & Blend',
        'Occasion': 'Casual & Festive',
        'Care Instructions': 'Gentle Machine Wash',
        'Country of Origin': 'India',
      },
      rating: 4.6,
      ratingCount: 14,
      sizeType,
      isNewArrival: true,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="bg-slate-900 p-4 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <PackagePlus className="w-5 h-5 text-[#2874F0]" />
            <div>
              <h3 className="font-bold text-sm text-white">Add New Catalog Product</h3>
              <p className="text-[11px] text-slate-400">Creates live variants, pricing, and image linkages</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs text-slate-700">
          <div>
            <label className="block font-bold text-slate-900 mb-1">Product Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Levi's Slim Fit Washed Denim Shirt"
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:border-[#2874F0]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-900 mb-1">Brand Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Levi's India"
                value={brand}
                onChange={e => setBrand(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:border-[#2874F0]"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-900 mb-1">Category</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as any)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:border-[#2874F0]"
              >
                <option value="Men">Men</option>
                <option value="Women">Women</option>
                <option value="Sneakers">Sneakers</option>
                <option value="Footwear">Footwear</option>
                <option value="Ethnic Wear">Ethnic Wear</option>
                <option value="Casual Wear">Casual Wear</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-900 mb-1">MRP Price (₹)</label>
              <input
                type="number"
                required
                value={basePrice}
                onChange={e => setBasePrice(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:border-[#2874F0]"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-900 mb-1">Discount %</label>
              <input
                type="number"
                required
                min="0"
                max="90"
                value={discountPercent}
                onChange={e => setDiscountPercent(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:border-[#2874F0]"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-900 mb-1">Selling Price</label>
              <div className="bg-slate-100 border border-slate-200 rounded-lg px-3 py-2 font-bold text-slate-900 flex items-center">
                ₹{Math.round(basePrice * (1 - discountPercent / 100))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-900 mb-1">Target Gender</label>
              <select
                value={gender}
                onChange={e => setGender(e.target.value as any)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:border-[#2874F0]"
              >
                <option value="Men">Men</option>
                <option value="Women">Women</option>
                <option value="Unisex">Unisex</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-900 mb-1">Size Standard</label>
              <select
                value={sizeType}
                onChange={e => setSizeType(e.target.value as any)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:border-[#2874F0]"
              >
                <option value="apparel">Apparel (S, M, L, XL)</option>
                <option value="footwear">Footwear (UK 7, 8, 9)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-900 mb-1">Image URL / Preset Asset</label>
            <input
              type="text"
              value={imageUrl}
              onChange={e => setImageUrl(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:border-[#2874F0]"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-900 mb-1">Product Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Comfortable everyday fit crafted with premium fabric..."
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:border-[#2874F0]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-xl font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#2874F0] hover:bg-blue-600 text-white rounded-xl font-bold shadow-sm cursor-pointer"
            >
              Publish to Storefront
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
