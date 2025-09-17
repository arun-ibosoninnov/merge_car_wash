import { Injectable, ErrorHandler } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { MessageService } from 'primeng/api';
import { LoggerService } from './logger.service';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class GlobalErrorHandlerService implements ErrorHandler {

  constructor(
    private logger: LoggerService,
    private messageService: MessageService,
    private router: Router
  ) {}

  handleError(error: any): void {
    if (error instanceof HttpErrorResponse) {
      this.handleHttpError(error);
    } else if (error instanceof TypeError) {
      this.handleTypeError(error);
    } else if (error instanceof ReferenceError) {
      this.handleReferenceError(error);
    } else {
      this.handleGenericError(error);
    }
  }

  private handleHttpError(error: HttpErrorResponse): void {
    const errorMessage = this.getHttpErrorMessage(error);
    
    this.logger.error('HTTP Error occurred', {
      status: error.status,
      statusText: error.statusText,
      url: error.url,
      message: error.message,
      error: error.error
    }, 'GlobalErrorHandler');

    // Handle specific HTTP error codes
    switch (error.status) {
      case 401:
        this.handle401Error();
        break;
      case 403:
        this.handle403Error();
        break;
      case 404:
        this.handle404Error(error);
        break;
      case 500:
        this.handle500Error();
        break;
      default:
        this.showUserFriendlyMessage(errorMessage);
        break;
    }
  }

  private handleTypeError(error: TypeError): void {
    this.logger.error('Type Error occurred', {
      message: error.message,
      stack: error.stack
    }, 'GlobalErrorHandler');
    
    // this.showUserFriendlyMessage('A technical error occurred. Please try again.');
  }

  private handleReferenceError(error: ReferenceError): void {
    this.logger.error('Reference Error occurred', {
      message: error.message,
      stack: error.stack
    }, 'GlobalErrorHandler');
    
    this.showUserFriendlyMessage('A technical error occurred. Please refresh the page.');
  }

  private handleGenericError(error: any): void {
    this.logger.error('Unhandled error occurred', {
      message: error?.message || 'Unknown error',
      stack: error?.stack,
      error: error
    }, 'GlobalErrorHandler');
    
    this.showUserFriendlyMessage('An unexpected error occurred. Please try again.');
  }

  private handle401Error(): void {
    // this.showUserFriendlyMessage('Your session has expired. Please log in again.');
    this.router.navigate(['/login']);
  }

  private handle403Error(): void {
    this.showUserFriendlyMessage('You do not have permission to access this resource.');
  }

  private handle404Error(error: HttpErrorResponse): void {
    this.showUserFriendlyMessage('The requested resource was not found.');
  }

  private handle500Error(): void {
    // this.showUserFriendlyMessage('A server error occurred. Please try again later.');
  }

  private getHttpErrorMessage(error: HttpErrorResponse): string {
    if (error.error?.message) {
      return error.error.message;
    }
    
    if (error.error?.error?.message) {
      return error.error.error.message;
    }
    
    return error.message || 'An error occurred';
  }

  private showUserFriendlyMessage(message: string): void {
    this.messageService.add({
      severity: 'error',
      summary: 'Error',
      detail: message,
      life: 5000
    });
  }

  // Method for components to handle specific errors
  handleComponentError(error: any, componentName: string, context?: any): void {
    this.logger.error(`Error in ${componentName}`, {
      error,
      context
    }, componentName);

    if (error instanceof HttpErrorResponse) {
      const message = this.getHttpErrorMessage(error);
      this.showUserFriendlyMessage(message);
    } else {
      this.showUserFriendlyMessage('An error occurred. Please try again.');
    }
  }

  // Method for handling validation errors
  handleValidationError(errors: any, formName: string): void {
    this.logger.warn(`Validation errors in ${formName}`, errors, 'ValidationError');
    
    this.messageService.add({
      severity: 'warn',
      summary: 'Validation Error',
      detail: 'Please check the form and fix any errors.',
      life: 3000
    });
  }

  // Method for handling network errors
  handleNetworkError(): void {
    this.logger.error('Network error occurred', {}, 'NetworkError');
    
    this.messageService.add({
      severity: 'error',
      summary: 'Network Error',
      detail: 'Please check your internet connection and try again.',
      life: 5000
    });
  }
} 