// Payment Provider Abstraction Layer
// Ready for PayFast, Ozow, or any future payment gateway

export interface PaymentResult {
  success: boolean;
  transactionId?: string;
  redirectUrl?: string;
  error?: string;
}

export interface PaymentRequest {
  orderId: string;
  orderNumber: string;
  amount: number;
  currency: string;
  customerEmail: string;
  customerName: string;
  description: string;
  returnUrl: string;
  cancelUrl: string;
  notifyUrl: string;
}

export interface PaymentProvider {
  name: string;
  initiatePayment(request: PaymentRequest): Promise<PaymentResult>;
  verifyPayment(transactionId: string): Promise<PaymentResult>;
  handleWebhook(payload: any, signature?: string): Promise<{ orderId: string; status: string }>;
}

// EFT / Manual payment (default)
export class ManualPaymentProvider implements PaymentProvider {
  name = 'EFT';

  async initiatePayment(request: PaymentRequest): Promise<PaymentResult> {
    return {
      success: true,
      transactionId: `EFT-${request.orderNumber}`,
    };
  }

  async verifyPayment(_transactionId: string): Promise<PaymentResult> {
    return { success: true };
  }

  async handleWebhook(_payload: any): Promise<{ orderId: string; status: string }> {
    throw new Error('Manual payments do not support webhooks');
  }
}

// WhatsApp checkout (existing flow)
export class WhatsAppPaymentProvider implements PaymentProvider {
  name = 'WHATSAPP';

  async initiatePayment(request: PaymentRequest): Promise<PaymentResult> {
    return {
      success: true,
      transactionId: `WA-${request.orderNumber}`,
    };
  }

  async verifyPayment(_transactionId: string): Promise<PaymentResult> {
    return { success: true };
  }

  async handleWebhook(_payload: any): Promise<{ orderId: string; status: string }> {
    throw new Error('WhatsApp payments do not support webhooks');
  }
}

// PayFast: the real integration lives in ./payfast.ts (signed redirect form + validated ITN).
// This class only exists so getPaymentProvider() keeps its shape; it never marks anything paid.
export class PayFastProvider implements PaymentProvider {
  name = 'PAYFAST';

  async initiatePayment(_request: PaymentRequest): Promise<PaymentResult> {
    return { success: false, error: 'Use buildPayFastCheckout() from payments/payfast.ts' };
  }

  async verifyPayment(_transactionId: string): Promise<PaymentResult> {
    return { success: false, error: 'PayFast payments are confirmed via ITN only' };
  }

  async handleWebhook(_payload: any): Promise<{ orderId: string; status: string }> {
    throw new Error('PayFast ITN is handled by POST /api/payments/payfast/notify');
  }
}

// Ozow placeholder — implement when API keys are available
export class OzowProvider implements PaymentProvider {
  name = 'OZOW';

  async initiatePayment(request: PaymentRequest): Promise<PaymentResult> {
    // TODO: Implement Ozow API integration
    return {
      success: true,
      transactionId: `OZ-${request.orderNumber}`,
    };
  }

  async verifyPayment(_transactionId: string): Promise<PaymentResult> {
    return { success: true };
  }

  async handleWebhook(payload: any): Promise<{ orderId: string; status: string }> {
    return {
      orderId: payload.OrderId,
      status: payload.Status === 'Complete' ? 'PAID' : 'PENDING',
    };
  }
}

// Factory
export function getPaymentProvider(method: string): PaymentProvider {
  switch (method) {
    case 'PAYFAST': return new PayFastProvider();
    case 'OZOW': return new OzowProvider();
    case 'WHATSAPP': return new WhatsAppPaymentProvider();
    case 'EFT':
    default:
      return new ManualPaymentProvider();
  }
}
