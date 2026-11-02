import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db.ts';
import type { User } from './db.ts';

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export interface AuthenticatedRequest extends Request {
  authUser?: User;
}

function getAuthSecret() {
  return process.env.AUTH_SECRET || '';
}

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString('hex');
  const digest = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${digest}`;
}

export function verifyPassword(password: string, storedHash: string) {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function encode(value: object) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function sign(value: string) {
  const secret = getAuthSecret();
  if (!secret) throw new Error('AUTH_SECRET is required');
  return crypto.createHmac('sha256', secret).update(value).digest('base64url');
}

export function createSession(user: User) {
  const payload = encode({
    sub: user.id,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  });
  return `${payload}.${sign(payload)}`;
}

export function publicUser(user: User) {
  const safeUser = { ...user } as User & { token?: string };
  delete safeUser.passwordHash;
  delete safeUser.token;
  return safeUser;
}

export function ensureConfiguredAccounts() {
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) return;

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@fashionkart.in').trim().toLowerCase();
  let admin = db.users.find(user => user.role === 'ADMIN');

  if (!admin) {
    admin = {
      id: 'usr-admin-1',
      name: 'FashionKart Merchant Admin',
      phone: '+91 98111 22233',
      email: adminEmail,
      role: 'ADMIN',
    };
    db.saveUser(admin);
  }

  let changed = false;
  if (admin.email !== adminEmail) {
    admin.email = adminEmail;
    changed = true;
  }

  if (!admin.passwordHash || !verifyPassword(adminPassword, admin.passwordHash)) {
    admin.passwordHash = hashPassword(adminPassword);
    changed = true;
  }

  if (changed) db.saveUser(admin);
}

function getBearerToken(req: Request) {
  const header = req.header('authorization');
  if (!header?.startsWith('Bearer ')) return null;
  return header.slice('Bearer '.length).trim();
}

export function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = getBearerToken(req);
  const secret = getAuthSecret();
  if (!token || !secret) return res.status(401).json({ success: false, error: 'Authentication required' });

  const [payload, receivedSignature] = token.split('.');
  if (!payload || !receivedSignature) return res.status(401).json({ success: false, error: 'Invalid session' });

  const expectedSignature = sign(payload);
  if (
    expectedSignature.length !== receivedSignature.length ||
    !crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(receivedSignature))
  ) {
    return res.status(401).json({ success: false, error: 'Invalid session' });
  }

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      role?: User['role'];
      exp?: number;
    };
    if (!session.sub || !session.role || !session.exp || session.exp < Math.floor(Date.now() / 1000)) {
      return res.status(401).json({ success: false, error: 'Session expired' });
    }
    const user = db.findUserById(session.sub);
    if (!user || user.role !== session.role) return res.status(401).json({ success: false, error: 'User not found' });
    req.authUser = user;
    return next();
  } catch {
    return res.status(401).json({ success: false, error: 'Invalid session' });
  }
}

export function requireRole(...roles: User['role'][]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.authUser || !roles.includes(req.authUser.role)) {
      return res.status(403).json({ success: false, error: 'Insufficient permissions' });
    }
    return next();
  };
}
