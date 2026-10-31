import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Trash2, ShoppingBag, Star } from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';

export function WishlistPage() {
  const { wishlist, products, toggleWishlist, addToCart } = useFashionKart();
  const navigate = useNavigate();
  const wishlisted = products.filter(p => wishlist.includes(p.id));

  if (wishlisted.length === 0) {
    return (
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
        <div className="w-24 h-24 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <Heart className="w-12 h-12 text-rose-400" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-800">Your wishlist is empty</h2>
        <p className="text-slate-400 mt-2">Tap the heart icon on any product to save it here.</p>
        <Link to="/products" className="mt-6 inline-block bg-blue-600 text-white font-extrabold text-sm px-8 py-3.5 rounded-xl shadow-lg hover:bg-blue-700 transition-colors">
          Explore Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-extrabold text-slate-900 mb-2 flex items-center gap-2">
        <Heart className="w-6 h-6 text-rose-500 fill-rose-500" />
        My Wishlist
        <span className="text-slate-400 text-lg font-bold">({wishlisted.length} items)</span>
      </h1>
      <p className="text-sm text-slate-500 mb-8">Saved items â€” add them to cart before they sell out!</p>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
        {wishlisted.map(prod => {
          const price = Math.round(prod.basePrice * (1 - prod.discountPercent / 100));
          return (
            <div key={prod.id} className="group bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-xl transition-all flex flex-col">
              <div className="relative aspect-[3/4] bg-slate-100 overflow-hidden cursor-pointer" onClick={() => navigate(`/products/${prod.id}`)}>
                <img src={prod.images[0]} alt={prod.title} referrerPolicy="no-referrer" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }} />
                {prod.discountPercent > 0 && (
                  <span className="absolute top-2 left-2 bg-rose-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">{prod.discountPercent}% OFF</span>
                )}
                <button
                  onClick={e => { e.stopPropagation(); toggleWishlist(prod.id); }}
                  className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center text-rose-500 hover:bg-rose-50 cursor-pointer shadow transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <div className="absolute bottom-2 left-2 bg-slate-900/80 text-white text-[9px] font-bold px-2 py-0.5 rounded-full backdrop-blur-sm flex items-center gap-1">
                  <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" /> {prod.rating}
                </div>
              </div>
              <div className="p-3 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">{prod.brand}</p>
                  <h3 onClick={() => navigate(`/products/${prod.id}`)} className="text-sm font-semibold text-slate-900 mt-0.5 line-clamp-2 leading-snug cursor-pointer hover:text-blue-600">{prod.title}</h3>
                  <div className="flex items-baseline gap-1.5 mt-2">
                    <span className="font-extrabold text-slate-900 tabular-nums">â‚¹{price.toLocaleString('en-IN')}</span>
                    {prod.discountPercent > 0 && <span className="text-xs text-slate-400 line-through">â‚¹{prod.basePrice.toLocaleString('en-IN')}</span>}
                  </div>
                </div>
                <button
                  onClick={() => { if (prod.variants[0]) { addToCart(prod.id, prod.variants[0].id, 1); navigate('/cart'); } }}
                  className="mt-3 w-full py-2.5 bg-blue-600 text-white text-xs font-extrabold rounded-xl hover:bg-blue-700 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ShoppingBag className="w-3.5 h-3.5" /> Move to Cart
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
