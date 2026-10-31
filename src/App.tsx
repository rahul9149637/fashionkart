import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { FashionKartProvider } from './context/FashionKartContext';

// ── Storefront (User Experience) ──
import { StorefrontLayout }  from './layouts/StorefrontLayout';
import { HomePage }          from './pages/storefront/HomePage';
import { ProductsPage }      from './pages/storefront/ProductsPage';
import { ProductDetailPage } from './pages/storefront/ProductDetailPage';
import { CartPage }          from './pages/storefront/CartPage';
import { WishlistPage }      from './pages/storefront/WishlistPage';
import { AccountPage }       from './pages/storefront/AccountPage';

// ── Admin Dashboard ──
import { AdminLoginPage }    from './pages/admin/AdminLoginPage';
import { AdminDashboard }    from './pages/admin/AdminDashboard';
import { AdminRequireAuth }  from './components/admin/AdminRequireAuth';

export default function App() {
  return (
    <FashionKartProvider>
      <Routes>
        {/* 1. Customer Storefront — full desktop shopping experience */}
        <Route element={<StorefrontLayout />}>
          <Route index element={<HomePage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="products/:id" element={<ProductDetailPage />} />
          <Route path="cart" element={<CartPage />} />
          <Route path="wishlist" element={<WishlistPage />} />
          <Route path="account" element={<AccountPage />} />
        </Route>

        {/* 2. Admin Dashboard — single protected page */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route
          path="/admin"
          element={
            <AdminRequireAuth>
              <AdminDashboard />
            </AdminRequireAuth>
          }
        />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </FashionKartProvider>
  );
}
