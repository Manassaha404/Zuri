import { z } from "zod";

export const createOrderDto = z.object({
  packId: z.string().uuid(),
});

export const verifyPaymentDto = z.object({
  razorpayOrderId: z.string().trim().min(1),
  razorpayPaymentId: z.string().trim().min(1),
  razorpaySignature: z.string().trim().min(1),
});

export const markOrderFailedDto = z.object({
  razorpayOrderId: z.string().trim().min(1),
});
