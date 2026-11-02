export interface RuntimeEnvIssue {
  variable: string;
  message: string;
}

const KNOWN_WEAK_VALUES = new Set([
  'change-me-to-a-random-64-char-secret',
  'development-only-change-me',
  'change-me',
  'changeme',
  'secret',
  'password',
  'password123',
  'admin',
  'admin123',
  'admin1234',
  'admin@1234',
  'your-secret-here',
  'your-webhook-secret',
  'test',
  'test-secret',
]);

function valueOf(env: NodeJS.ProcessEnv, key: string): string {
  return String(env[key] || '').trim();
}

function isKnownWeak(value: string, variable: string): boolean {
  const normalized = value.toLowerCase();
  if (KNOWN_WEAK_VALUES.has(normalized)) return true;
  if (normalized.startsWith('change-me') || normalized.startsWith('your-')) return true;
  if (normalized.includes('password') && variable === 'ADMIN_PASSWORD') return true;
  return false;
}

function hasLowVariety(value: string, minimumDistinct: number): boolean {
  return new Set(value).size < minimumDistinct;
}

export function validateRuntimeEnv(env: NodeJS.ProcessEnv = process.env): RuntimeEnvIssue[] {
  const issues: RuntimeEnvIssue[] = [];

  const authSecret = valueOf(env, 'AUTH_SECRET');
  if (!authSecret) {
    issues.push({ variable: 'AUTH_SECRET', message: 'AUTH_SECRET is required.' });
  } else if (authSecret.length < 32) {
    issues.push({ variable: 'AUTH_SECRET', message: 'AUTH_SECRET must be at least 32 characters long.' });
  } else if (isKnownWeak(authSecret, 'AUTH_SECRET') || hasLowVariety(authSecret, 8)) {
    issues.push({ variable: 'AUTH_SECRET', message: 'AUTH_SECRET is a known or low-variety value. Generate a random secret.' });
  }

  const adminPassword = valueOf(env, 'ADMIN_PASSWORD');
  if (!adminPassword) {
    issues.push({ variable: 'ADMIN_PASSWORD', message: 'ADMIN_PASSWORD is required.' });
  } else if (adminPassword.length < 12) {
    issues.push({ variable: 'ADMIN_PASSWORD', message: 'ADMIN_PASSWORD must be at least 12 characters long.' });
  } else if (isKnownWeak(adminPassword, 'ADMIN_PASSWORD') || hasLowVariety(adminPassword, 4)) {
    issues.push({ variable: 'ADMIN_PASSWORD', message: 'ADMIN_PASSWORD is a known or low-variety value. Choose a strong unique password.' });
  } else if (adminPassword === authSecret) {
    issues.push({ variable: 'ADMIN_PASSWORD', message: 'ADMIN_PASSWORD must be different from AUTH_SECRET.' });
  }

  const webhookSecret = valueOf(env, 'RAZORPAY_WEBHOOK_SECRET');
  if (!webhookSecret) {
    issues.push({ variable: 'RAZORPAY_WEBHOOK_SECRET', message: 'RAZORPAY_WEBHOOK_SECRET is required.' });
  } else if (webhookSecret.length < 16) {
    issues.push({ variable: 'RAZORPAY_WEBHOOK_SECRET', message: 'RAZORPAY_WEBHOOK_SECRET must be at least 16 characters long.' });
  } else if (isKnownWeak(webhookSecret, 'RAZORPAY_WEBHOOK_SECRET') || hasLowVariety(webhookSecret, 6)) {
    issues.push({ variable: 'RAZORPAY_WEBHOOK_SECRET', message: 'RAZORPAY_WEBHOOK_SECRET is a known or low-variety value. Use the value from Razorpay.' });
  }

  return issues;
}

export function assertRuntimeEnv(env: NodeJS.ProcessEnv = process.env): void {
  const issues = validateRuntimeEnv(env);
  if (issues.length > 0) {
    const details = issues.map(issue => `- ${issue.variable}: ${issue.message}`).join('\n');
    throw new Error(`Invalid runtime configuration:\n${details}`);
  }
}
