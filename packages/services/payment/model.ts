import { z } from "zod";

export const createOrderDto = z.object({
  packId: z.string().uuid(),
});
export type CreateOrderDtoType = z.infer<typeof createOrderDto>;

export const verifyPaymentDto = z.object({
  razorpayOrderId: z.string().trim().min(1),
  razorpayPaymentId: z.string().trim().min(1),
  razorpaySignature: z.string().trim().min(1),
});
export type VerifyPaymentDtoType = z.infer<typeof verifyPaymentDto>;

export const markOrderFailedDto = z.object({
  razorpayOrderId: z.string().trim().min(1),
});
export type MarkOrderFailedDtoType = z.infer<typeof markOrderFailedDto>;

export interface ModelTokenUsageInput {
  inputTokens: number;
  outputTokens: number;
}

export interface DeductUsageCreditsInput {
  inputTokens: number;
  outputTokens: number;
  byModel?: Record<string, ModelTokenUsageInput>;
  refId?: string;
  meta?: Record<string, unknown>;
}
