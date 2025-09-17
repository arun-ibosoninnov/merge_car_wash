import { Injectable } from '@angular/core';
import { loadStripe, Stripe, StripeElements, StripeElement, StripeCardElement } from '@stripe/stripe-js';
import { Observable, from, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { PaymentService, CreatePaymentIntentRequest } from './payment.service';

export interface PaymentIntentResponse {
  clientSecret: string;
  paymentIntentId: string;
}

export interface PaymentResult {
  success: boolean;
  paymentIntentId?: string;
  error?: string;
}

@Injectable({
  providedIn: 'root'
})
export class StripeService {
  private stripe: Stripe | null = null;
  private elements: StripeElements | null = null;
  private cardElement: StripeCardElement | null = null;

  constructor(private paymentService: PaymentService) {
    this.initializeStripe();
  }

  private async initializeStripe(): Promise<void> {
    try {
      this.stripe = await loadStripe(environment.stripePublicKey);
      if (!this.stripe) {
        throw new Error('Failed to load Stripe');
      }
    } catch (error) {
      console.error('Error initializing Stripe:', error);
      throw error;
    }
  }

  /**
   * Create payment intent on the server
   */
  createPaymentIntent(amount: number, currency: string = 'usd', metadata?: any): Observable<PaymentIntentResponse> {
    const request: CreatePaymentIntentRequest = {
      amount,
      currency,
      metadata
    };

    return this.paymentService.createPaymentIntent(request).pipe(
      map(response => response),
      catchError(error => {
        console.error('Error creating payment intent:', error);
        return throwError(() => new Error('Failed to create payment intent'));
      })
    );
  }

  /**
   * Initialize Stripe Elements for card input
   */
  initializeElements(clientSecret: string): Observable<StripeCardElement> {
    if (!this.stripe) {
      return throwError(() => new Error('Stripe not initialized'));
    }

    // Check if this is a mock client secret (for testing)
    if (clientSecret.includes('mock_secret')) {
      console.log('Using mock Stripe elements for testing');
      return this.createMockCardElement();
    }

    return from(this.setupElements(clientSecret)).pipe(
      map(() => this.cardElement!),
      catchError(error => {
        console.error('Error initializing elements:', error);
        return throwError(() => new Error('Failed to initialize payment form'));
      })
    );
  }



  /**
   * Process payment with the card element
   */
  processPayment(clientSecret: string): Observable<PaymentResult> {
    if (!this.stripe || !this.cardElement) {
      return throwError(() => new Error('Stripe or card element not initialized'));
    }

    // Check if this is a mock client secret (for testing)
    if (clientSecret.includes('mock_secret')) {
      console.log('Processing mock payment');
      return this.processMockPayment(clientSecret);
    }

    return from(this.confirmPayment(clientSecret)).pipe(
      map(result => result),
      catchError(error => {
        console.error('Payment error:', error);
        return throwError(() => new Error(this.getErrorMessage(error)));
      })
    );
  }

  /**
   * Create a mock card element for testing when backend is not available
   */
  private createMockCardElement(): Observable<StripeCardElement> {
    return new Observable(observer => {
      setTimeout(() => {
        // Create a mock card element that matches the Figma design
        const mockCardElement = {
          mount: (container: HTMLElement) => {
            console.log('Mounting mock card element');
            container.innerHTML = `
              <div class="mock-stripe-card" style="
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                font-size: 14px;
                color: #15172E;
                display: flex;
                flex-direction: column;
                gap: 24px;
                width: 100%;
              ">
                <!-- Row 1: Name on card and Card number -->
                <div style="display: flex; gap: 16px;">
                  <!-- Name on card -->
                  <div style="flex: 1; display: flex; flex-direction: column; gap: 8px;">
                    <label style="font-size: 14px; color: #15172E; font-weight: 500;">Name on card<span style="color: #EF4444;  margin-left: 2px;">*</span></label>
                    <input type="text" 
                           placeholder="e.g. John Smith" 
                           style="
                             background: white;
                             border: 1px solid #E9EAEC;
                             border-radius: 6px;
                             height: 38px;
                             padding: 0 10.5px;
                             outline: none;
                             font-size: 14px;
                             color: #15172E;
                             width: 100%;
                             box-sizing: border-box;
                           "
                           oninput="this.style.color = this.value ? '#15172E' : '#6B7280'; this.dispatchEvent(new Event('input', { bubbles: true }));">
                  </div>
                  
                  <!-- Card number -->
                  <div style="flex: 1; display: flex; flex-direction: column; gap: 8px;">
                    <label style="font-size: 14px; color: #15172E; font-weight: 500;">Card numbers<span style="color: #EF4444;  margin-left: 2px;">*</span></label>
                    <input type="text" 
                           placeholder="e.g. 8539 5932 9402 4739" 
                           style="
                             background: white;
                             border: 1px solid #E9EAEC;
                             border-radius: 6px;
                             height: 38px;
                             padding: 0 10.5px;
                             outline: none;
                             font-size: 14px;
                             color: #15172E;
                             width: 100%;
                             box-sizing: border-box;
                           "
                           maxlength="19"
                           oninput="this.value = this.value.replace(/[^0-9]/g, '').replace(/(.{4})/g, '$1 ').trim(); this.style.color = this.value ? '#15172E' : '#6B7280'; this.dispatchEvent(new Event('input', { bubbles: true }));">
                  </div>
                </div>
                
                <!-- Row 2: Expiration and CVC -->
                <div style="display: flex; gap: 16px;">
                  <!-- Expiration -->
                  <div style="flex: 1; display: flex; flex-direction: column; gap: 8px;">
                    <label style="font-size: 14px; color: #15172E; font-weight: 500;">Expiration<span style="color: #EF4444;  margin-left: 2px;">*</span></label>
                    <input type="text" 
                           placeholder="e.g. 05/30" 
                           style="
                             background: white;
                             border: 1px solid #E9EAEC;
                             border-radius: 6px;
                             height: 38px;
                             padding: 0 10.5px;
                             outline: none;
                             font-size: 14px;
                             color: #15172E;
                             width: 100%;
                             box-sizing: border-box;
                           "
                           maxlength="5"
                           oninput="this.value = this.value.replace(/[^0-9]/g, '').replace(/(.{2})/, '$1/'); this.style.color = this.value ? '#15172E' : '#6B7280'; this.dispatchEvent(new Event('input', { bubbles: true }));">
                  </div>
                  
                  <!-- CVV -->
                  <div style="flex: 1; display: flex; flex-direction: column; gap: 8px;">
                    <label style="font-size: 14px; color: #15172E; font-weight: 500;">CVV<span style="color: #EF4444;  margin-left: 2px;">*</span></label>
                    <input type="text" 
                           placeholder="e.g. 472" 
                           style="
                             background: white;
                             border: 1px solid #E9EAEC;
                             border-radius: 6px;
                             height: 38px;
                             padding: 0 10.5px;
                             outline: none;
                             font-size: 14px;
                             color: #15172E;
                             width: 100%;
                             box-sizing: border-box;
                           "
                           maxlength="4"
                           oninput="this.value = this.value.replace(/[^0-9]/g, ''); this.style.color = this.value ? '#15172E' : '#6B7280'; this.dispatchEvent(new Event('input', { bubbles: true }));">
                  </div>
                </div>
                
                <!-- Row 3: Billing address -->
                <div style="display: flex; flex-direction: column; gap: 8px;">
                  <label style="font-size: 14px; color: #15172E; font-weight: 500;">Billing address<span style="color: #6B7280;">*</span></label>
                  <input type="text" 
                         placeholder="e.g. 122B, Baker Street, NYC" 
                         style="
                           background: white;
                           border: 1px solid #E9EAEC;
                           border-radius: 6px;
                           height: 38px;
                           padding: 0 10.5px;
                           outline: none;
                           font-size: 14px;
                           color: #15172E;
                           width: 100%;
                           box-sizing: border-box;
                         "
                         oninput="this.style.color = this.value ? '#15172E' : '#6B7280'; this.dispatchEvent(new Event('input', { bubbles: true }));">
                </div>
              </div>
            `;
          },
          clear: () => {
            console.log('Clearing mock card element');
          },
          destroy: () => {
            console.log('Destroying mock card element');
          },
          on: (event: string, handler: any) => {
            console.log('Mock card element event:', event);
          }
        } as any;

        this.cardElement = mockCardElement;
        observer.next(mockCardElement);
        observer.complete();
      }, 100);
    });
  }

  /**
   * Process a mock payment for testing
   */
  private processMockPayment(clientSecret: string): Observable<PaymentResult> {
    return new Observable(observer => {
      setTimeout(() => {
        // Get the input values from the mock card element
        const cardContainer = document.getElementById('card-element');
        if (!cardContainer) {
          observer.error(new Error('Card element container not found'));
          return;
        }

        const nameInput = cardContainer.querySelector('input[placeholder*="John Smith"]') as HTMLInputElement;
        const cardNumberInput = cardContainer.querySelector('input[placeholder*="8539 5932"]') as HTMLInputElement;
        const expirationInput = cardContainer.querySelector('input[placeholder*="05/30"]') as HTMLInputElement;
        const cvcInput = cardContainer.querySelector('input[placeholder*="472"]') as HTMLInputElement;
        const billingInput = cardContainer.querySelector('input[placeholder*="122B, Baker Street"]') as HTMLInputElement;

        // Validate that all fields are filled
        if (!nameInput?.value?.trim() || 
            !cardNumberInput?.value?.trim() || 
            !expirationInput?.value?.trim() || 
            !cvcInput?.value?.trim() || 
            !billingInput?.value?.trim()) {
          observer.error(new Error('Please fill in all card details'));
          return;
        }

        // Validate card number format (basic validation)
        const cardNumber = cardNumberInput.value.replace(/\s/g, '');
        if (cardNumber.length < 13 || cardNumber.length > 19) {
          observer.error(new Error('Invalid card number'));
          return;
        }

        // Validate expiration format
        const expiration = expirationInput.value;
        if (!/^\d{2}\/\d{2}$/.test(expiration)) {
          observer.error(new Error('Invalid expiration date format'));
          return;
        }

        // Validate CVC
        const cvc = cvcInput.value;
        if (cvc.length < 3 || cvc.length > 4) {
          observer.error(new Error('Invalid CVC'));
          return;
        }

        // Simulate successful payment
        const result: PaymentResult = {
          success: true,
          paymentIntentId: 'mock_payment_' + Date.now()
        };
        observer.next(result);
        observer.complete();
      }, 2000);
    });
  }



  /**
   * Get the card element for form integration
   */
  getCardElement(): StripeCardElement | null {
    return this.cardElement;
  }

  /**
   * Clear the card element
   */
  clearCardElement(): void {
    if (this.cardElement) {
      this.cardElement.clear();
    }
  }

  /**
   * Destroy elements to clean up
   */
  destroyElements(): void {
    if (this.elements) {
      // Clear the card element first
      if (this.cardElement) {
        this.cardElement.destroy();
        this.cardElement = null;
      }
      this.elements = null;
    }
  }



  private async setupElements(clientSecret: string): Promise<void> {
    if (!this.stripe) {
      throw new Error('Stripe not initialized');
    }

    this.elements = this.stripe.elements({
      clientSecret,
      appearance: {
        theme: 'stripe',
        variables: {
          colorPrimary: '#1366FB',
          colorBackground: '#ffffff',
          colorText: '#15172E',
          colorDanger: '#dc2626',
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
          spacingUnit: '4px',
          borderRadius: '6px'
        }
      }
    });

    this.cardElement = this.elements.create('card', {
      style: {
        base: {
          fontSize: '14px',
          color: '#15172E',
          '::placeholder': {
            color: '#9CA3AF'
          }
        },
        invalid: {
          color: '#dc2626'
        }
      }
    });
  }

  private async confirmPayment(clientSecret: string): Promise<PaymentResult> {
    if (!this.stripe || !this.cardElement) {
      throw new Error('Stripe or card element not initialized');
    }

    const { error, paymentIntent } = await this.stripe.confirmCardPayment(clientSecret, {
      payment_method: {
        card: this.cardElement,
        billing_details: {
          // Add billing details here if needed
        }
      }
    });

    if (error) {
      return {
        success: false,
        error: error.message || 'Payment failed'
      };
    }

    if (paymentIntent && paymentIntent.status === 'succeeded') {
      return {
        success: true,
        paymentIntentId: paymentIntent.id
      };
    }

    return {
      success: false,
      error: 'Payment was not completed'
    };
  }

  private getErrorMessage(error: any): string {
    if (error.type === 'card_error' || error.type === 'validation_error') {
      return error.message;
    } else {
      return 'An unexpected error occurred. Please try again.';
    }
  }
}
