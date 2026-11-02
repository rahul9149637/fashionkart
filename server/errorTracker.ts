import { logger } from './logger.ts';

export interface ErrorReportContext {
  requestId?: string;
  userId?: string;
  path?: string;
  method?: string;
  params?: Record<string, any>;
  query?: Record<string, any>;
  tags?: Record<string, string>;
}

export interface ErrorTracker {
  captureException(error: unknown, context?: ErrorReportContext): void;
  captureMessage(message: string, level?: 'info' | 'warning' | 'error', context?: ErrorReportContext): void;
}

class ProductionErrorTracker implements ErrorTracker {
  private readonly sentryDsn = process.env.SENTRY_DSN;
  private readonly errorWebhookUrl = process.env.ERROR_WEBHOOK_URL;

  public captureException(error: unknown, context: ErrorReportContext = {}): void {
    const err = error instanceof Error ? error : new Error(String(error));
    const payload = {
      name: err.name,
      message: err.message,
      stack: err.stack,
      ...context,
    };

    logger.error(`Exception captured: ${err.message}`, payload);

    // Optional webhook dispatch for alerting (Slack/Discord/Sentry webhook)
    if (this.errorWebhookUrl) {
      try {
        fetch(this.errorWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: `[FashionKart Error] ${err.name}: ${err.message} at ${context.method || ''} ${context.path || ''}`,
            details: payload,
          }),
        }).catch(() => {});
      } catch {
        // best-effort without throwing
      }
    }
  }

  public captureMessage(message: string, level: 'info' | 'warning' | 'error' = 'info', context: ErrorReportContext = {}): void {
    if (level === 'error') {
      logger.error(message, context);
    } else if (level === 'warning') {
      logger.warn(message, context);
    } else {
      logger.info(message, context);
    }
  }
}

export const errorTracker: ErrorTracker = new ProductionErrorTracker();
