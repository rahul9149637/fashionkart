import { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';

export type LogLevel = 'info' | 'warn' | 'error' | 'debug';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  requestId?: string;
  [key: string]: any;
}

class Logger {
  private isTest = process.env.NODE_ENV === 'test';

  private output(level: LogLevel, message: string, meta: Record<string, any> = {}) {
    if (this.isTest && level !== 'error') return; // keep test runner output clean

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...meta,
    };

    const serialized = JSON.stringify(entry);
    if (level === 'error') {
      console.error(serialized);
    } else if (level === 'warn') {
      console.warn(serialized);
    } else {
      console.log(serialized);
    }
  }

  public info(message: string, meta?: Record<string, any>) {
    this.output('info', message, meta);
  }

  public warn(message: string, meta?: Record<string, any>) {
    this.output('warn', message, meta);
  }

  public error(message: string, meta?: Record<string, any>) {
    this.output('error', message, meta);
  }

  public debug(message: string, meta?: Record<string, any>) {
    if (process.env.DEBUG) {
      this.output('debug', message, meta);
    }
  }
}

export const logger = new Logger();

export interface CorrelatedRequest extends Request {
  requestId?: string;
}

export function requestLogger(req: CorrelatedRequest, res: Response, next: NextFunction) {
  const incomingId = req.header('x-request-id');
  const requestId = incomingId || `req_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const start = Date.now();

  res.on('finish', () => {
    const durationMs = Date.now() - start;
    const statusCode = res.statusCode;
    const isError = statusCode >= 400;

    const meta = {
      requestId,
      method: req.method,
      path: req.originalUrl || req.url,
      status: statusCode,
      durationMs,
      ip: req.ip || req.socket?.remoteAddress || 'unknown',
    };

    if (isError) {
      if (statusCode >= 500) {
        logger.error(`HTTP request failed`, meta);
      } else {
        logger.warn(`HTTP client error`, meta);
      }
    } else {
      logger.info(`HTTP request completed`, meta);
    }
  });

  next();
}
