import { describe, expect, it } from 'vitest';
import { assertRuntimeEnv, validateRuntimeEnv } from '../server/env.ts';

const strongEnv = {
  AUTH_SECRET: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  ADMIN_PASSWORD: 'Phase1A-Test-Admin-2026!',
  RAZORPAY_WEBHOOK_SECRET: 'whsec_0123456789abcdef0123456789abcdef',
} as NodeJS.ProcessEnv;

describe('runtime environment validation', () => {
  it('rejects missing required secrets', () => {
    const issues = validateRuntimeEnv({});
    expect(issues.map(issue => issue.variable)).toEqual([
      'AUTH_SECRET',
      'ADMIN_PASSWORD',
      'RAZORPAY_WEBHOOK_SECRET',
    ]);
  });

  it('rejects short and known-default secrets', () => {
    const issues = validateRuntimeEnv({
      AUTH_SECRET: 'change-me-to-a-random-64-char-secret',
      ADMIN_PASSWORD: 'admin123',
      RAZORPAY_WEBHOOK_SECRET: 'short',
    } as NodeJS.ProcessEnv);
    expect(issues.map(issue => issue.variable)).toEqual([
      'AUTH_SECRET',
      'ADMIN_PASSWORD',
      'RAZORPAY_WEBHOOK_SECRET',
    ]);
  });

  it('requires the admin password to differ from the auth secret', () => {
    const issues = validateRuntimeEnv({
      ...strongEnv,
      ADMIN_PASSWORD: strongEnv.AUTH_SECRET,
    });
    expect(issues).toHaveLength(1);
    expect(issues[0].variable).toBe('ADMIN_PASSWORD');
  });

  it('accepts strong unique values', () => {
    expect(validateRuntimeEnv(strongEnv)).toEqual([]);
  });

  it('throws at boot when configuration is invalid', () => {
    expect(() => assertRuntimeEnv({})).toThrow(/Invalid runtime configuration/);
    expect(() => assertRuntimeEnv(strongEnv)).not.toThrow();
  });
});
