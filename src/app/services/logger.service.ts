import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

export enum LogLevel {
  ERROR = 0,
  WARN = 1,
  INFO = 2,
  DEBUG = 3
}

@Injectable({
  providedIn: 'root'
})
export class LoggerService {
  private logLevel: LogLevel = environment.production ? LogLevel.ERROR : LogLevel.DEBUG;

  constructor() { }

  error(message: string, data?: any, source?: string): void {
    this.log(LogLevel.ERROR, message, data, source);
  }

  warn(message: string, data?: any, source?: string): void {
    this.log(LogLevel.WARN, message, data, source);
  }

  info(message: string, data?: any, source?: string): void {
    this.log(LogLevel.INFO, message, data, source);
  }

  debug(message: string, data?: any, source?: string): void {
    this.log(LogLevel.DEBUG, message, data, source);
  }

  private log(level: LogLevel, message: string, data?: any, source?: string): void {
    if (level <= this.logLevel) {
      const timestamp = new Date().toISOString();
      const logEntry = {
        timestamp,
        level: LogLevel[level],
        message,
        source: source || 'Unknown',
        data
      };

      // In development, still log to console for debugging
      if (!environment.production) {
        switch (level) {
          case LogLevel.ERROR:
            console.error(`[${timestamp}] ERROR [${source}]:`, message, data);
            break;
          case LogLevel.WARN:
            console.warn(`[${timestamp}] WARN [${source}]:`, message, data);
            break;
          case LogLevel.INFO:
            console.info(`[${timestamp}] INFO [${source}]:`, message, data);
            break;
          case LogLevel.DEBUG:
            console.debug(`[${timestamp}] DEBUG [${source}]:`, message, data);
            break;
        }
      }

      // In production, you could send logs to a remote logging service
      if (environment.production && level <= LogLevel.ERROR) {
        this.sendToRemoteLogger(logEntry);
      }
    }
  }

  private sendToRemoteLogger(logEntry: any): void {
    // Implementation for sending logs to remote service
    // This could be integration with services like Sentry, LogRocket, etc.
    try {
      // Example: Send to remote logging endpoint
      // fetch('/api/logs', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(logEntry)
      // });
    } catch (error) {
      // Fail silently in production to avoid breaking the app
    }
  }

  // Helper method for tracking user actions
  logUserAction(action: string, data?: any): void {
    this.info(`User action: ${action}`, data, 'UserActions');
  }

  // Helper method for API call logging
  logApiCall(method: string, endpoint: string, status?: number, data?: any): void {
    const message = `API ${method} ${endpoint}${status ? ` (${status})` : ''}`;
    if (status && status >= 400) {
      this.error(message, data, 'API');
    } else {
      this.debug(message, data, 'API');
    }
  }

  // Helper method for component lifecycle logging
  logComponentLifecycle(component: string, lifecycle: string, data?: any): void {
    this.debug(`${component} - ${lifecycle}`, data, 'ComponentLifecycle');
  }
} 