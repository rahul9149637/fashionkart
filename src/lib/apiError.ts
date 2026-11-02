type ApiError = {
  code?: string;
  message?: string;
};

export type ApiErrorPayload = {
  error?: string | ApiError;
  message?: string;
} | null | undefined;

export function getApiErrorMessage(payload: ApiErrorPayload, fallback: string): string {
  if (!payload) return fallback;

  if (typeof payload.error === 'string' && payload.error.trim()) {
    return payload.error;
  }

  if (payload.error && typeof payload.error === 'object' && typeof payload.error.message === 'string' && payload.error.message.trim()) {
    return payload.error.message;
  }

  if (typeof payload.message === 'string' && payload.message.trim()) {
    return payload.message;
  }

  return fallback;
}
