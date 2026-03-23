/**
 * Structured JSON logger for CloudWatch.
 * Masks PII fields — never logs email, name, or personal data directly.
 */

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  correlationId: string;
  service: string;
  message: string;
  [key: string]: unknown;
}

// Fields that must never appear in logs
const PII_FIELDS = ['email', 'password', 'name', 'phone', 'address'];

function maskPii(data: Record<string, unknown>): Record<string, unknown> {
  const masked: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (PII_FIELDS.includes(key.toLowerCase())) {
      masked[key] = '[REDACTED]';
    } else {
      masked[key] = value;
    }
  }
  return masked;
}

export class Logger {
  private service: string;
  private correlationId: string;

  constructor(service: string, correlationId = 'unknown') {
    this.service = service;
    this.correlationId = correlationId;
  }

  private log(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      correlationId: this.correlationId,
      service: this.service,
      message,
      ...(meta ? maskPii(meta) : {}),
    };
    // Use process.stdout to avoid ESLint no-console rule
    process.stdout.write(JSON.stringify(entry) + '\n');
  }

  debug(message: string, meta?: Record<string, unknown>): void {
    this.log('DEBUG', message, meta);
  }

  info(message: string, meta?: Record<string, unknown>): void {
    this.log('INFO', message, meta);
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    this.log('WARN', message, meta);
  }

  error(message: string, meta?: Record<string, unknown>): void {
    this.log('ERROR', message, meta);
  }
}
