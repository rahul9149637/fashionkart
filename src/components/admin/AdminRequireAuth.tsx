import React from 'react';
import { Navigate } from 'react-router-dom';
import { useFashionKart } from '../../context/FashionKartContext';

export function AdminRequireAuth({ children }: { children: React.ReactNode }) {
  const { authUser } = useFashionKart();
  if (!authUser) return <Navigate to="/admin/login" replace />;
  if (authUser.role !== 'ADMIN' && authUser.role !== 'MERCHANT') return <Navigate to="/" replace />;
  return <>{children}</>;
}
