import type { PaymentMethod, PaymentVerificationStatus } from "@/types/domain";

export interface PaymentInitiationResult {
  method: PaymentMethod;
  status: PaymentVerificationStatus;
  requiresManualVerification: boolean;
  instructions: string;
}

export interface PaymentGatewayAdapter {
  readonly method: PaymentMethod;
  initiate(params: {
    orderNumber: string;
    amount: number;
    transactionId?: string;
    senderPhone?: string;
  }): Promise<PaymentInitiationResult>;
}

class CashOnDeliveryAdapter implements PaymentGatewayAdapter {
  readonly method: PaymentMethod = "cod";
  async initiate() {
    return {
      method: "cod" as const,
      status: "unpaid" as const,
      requiresManualVerification: false,
      instructions: "Pay in cash upon delivery verification.",
    };
  }
}

class ManualMobileWalletAdapter implements PaymentGatewayAdapter {
  constructor(readonly method: Exclude<PaymentMethod, "cod">) {}

  async initiate(params: {
    orderNumber: string;
    amount: number;
    transactionId?: string;
    senderPhone?: string;
  }) {
    // Manual mobile banking submissions ALWAYS enter pending_verification
    // until an authorized admin verifies the transaction against settlement records.
    if (!params.transactionId || params.transactionId.trim().length < 5) {
      throw new Error("A valid Transaction ID is required for mobile wallet payments.");
    }
    return {
      method: this.method,
      status: "pending_verification" as const,
      requiresManualVerification: true,
      instructions: `Submitted ${this.method.toUpperCase()} TrxID ${params.transactionId.trim()} for admin verification.`,
    };
  }
}

export function getPaymentAdapter(method: PaymentMethod): PaymentGatewayAdapter {
  if (method === "cod") {
    return new CashOnDeliveryAdapter();
  }
  return new ManualMobileWalletAdapter(method);
}
