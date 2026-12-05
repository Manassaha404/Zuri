import crypto from "crypto";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@repo/database";
import {
  creditLedger,
  creditOrders,
  creditPacks,
  users,
} from "@repo/database/models";
import { AppError } from "@repo/error";
import { env } from "../env";
import razorpayInstance from "./client";
import type {
  CreateOrderDtoType,
  DeductUsageCreditsInput,
  MarkOrderFailedDtoType,
  VerifyPaymentDtoType,
} from "./model";

const MODEL_CREDIT_RATES_PER_1K: Record<
  string,
  { input: number; output: number }
> = {
  "gpt-5.6-luna": { input: 54, output: 324 },
  "gpt-5-nano": { input: 13.5, output: 108 },
};
const DEFAULT_CREDIT_RATE_PER_1K = { input: 54, output: 324 };
function getModelCreditRate(modelName: string): {
  input: number;
  output: number;
} {
  const normalized = modelName.trim().toLowerCase();
  if (normalized.startsWith("gpt-5-nano")) {
    return (
      MODEL_CREDIT_RATES_PER_1K["gpt-5-nano"] ?? DEFAULT_CREDIT_RATE_PER_1K
    );
  }
  if (normalized.startsWith("gpt-5.6-luna")) {
    return (
      MODEL_CREDIT_RATES_PER_1K["gpt-5.6-luna"] ?? DEFAULT_CREDIT_RATE_PER_1K
    );
  }
  return MODEL_CREDIT_RATES_PER_1K[normalized] ?? DEFAULT_CREDIT_RATE_PER_1K;
}

function calculateCreditsForUsage(input: DeductUsageCreditsInput): number {
  const byModelEntries = Object.entries(input.byModel ?? {});
  if (byModelEntries.length > 0) {
    let rawCredits = 0;
    for (const [modelName, usage] of byModelEntries) {
      const inTok = Math.max(0, Math.floor(usage?.inputTokens || 0));
      const outTok = Math.max(0, Math.floor(usage?.outputTokens || 0));
      const rate = getModelCreditRate(modelName);
      rawCredits += (inTok * rate.input + outTok * rate.output) / 1000;
    }
    return Math.max(1, Math.ceil(rawCredits));
  }

  const inputTokens = Math.max(0, Math.floor(input.inputTokens || 0));
  const outputTokens = Math.max(0, Math.floor(input.outputTokens || 0));
  const rawCredits =
    (inputTokens * DEFAULT_CREDIT_RATE_PER_1K.input +
      outputTokens * DEFAULT_CREDIT_RATE_PER_1K.output) /
    1000;
  return Math.max(1, Math.ceil(rawCredits));
}

export default class PaymentService {
  async getPacks() {
    let packs = await db
      .select()
      .from(creditPacks)
      .where(eq(creditPacks.isActive, true))
      .orderBy(asc(creditPacks.sortOrder), asc(creditPacks.amountPaise));

    return packs.map((pack) => ({
      packId: pack.packId,
      key: pack.key,
      name: pack.name,
      amountPaise: pack.amountPaise,
      credits: Number(pack.credits),
      isActive: pack.isActive,
      sortOrder: pack.sortOrder,
    }));
  }

  // Returns the user's current credit balance, recent orders, and ledger history.
  async getCreditsSummary(userId: string) {
    if (!userId) {
      throw new AppError("UNAUTHORIZED", "User ID is required");
    }

    const [user] = await db
      .select({ credits: users.credits })
      .from(users)
      .where(eq(users.userId, userId));

    if (!user) {
      throw new AppError("NOT_FOUND", "User not found");
    }

    const orders = await db
      .select({
        orderId: creditOrders.orderId,
        packId: creditOrders.packId,
        packName: creditPacks.name,
        packKey: creditPacks.key,
        razorpayOrderId: creditOrders.razorpayOrderId,
        razorpayPaymentId: creditOrders.razorpayPaymentId,
        amountPaise: creditOrders.amountPaise,
        credits: creditOrders.credits,
        status: creditOrders.status,
        createdAt: creditOrders.createdAt,
        paidAt: creditOrders.paidAt,
      })
      .from(creditOrders)
      .leftJoin(creditPacks, eq(creditOrders.packId, creditPacks.packId))
      .where(eq(creditOrders.userId, userId))
      .orderBy(desc(creditOrders.createdAt))
      .limit(20);

    const ledger = await db
      .select()
      .from(creditLedger)
      .where(eq(creditLedger.userId, userId))
      .orderBy(desc(creditLedger.createdAt))
      .limit(50);

    return {
      balance: Number(user.credits),
      orders: orders.map((order) => ({
        ...order,
        credits: Number(order.credits),
      })),
      ledger: ledger.map((entry) => ({
        ledgerId: entry.ledgerId,
        delta: Number(entry.delta),
        balanceAfter:
          entry.balanceAfter !== null ? Number(entry.balanceAfter) : null,
        reason: entry.reason,
        refId: entry.refId,
        inputTokens: entry.inputTokens,
        outputTokens: entry.outputTokens,
        meta: entry.meta,
        createdAt: entry.createdAt,
      })),
    };
  }

  // Ensures the user has a positive credit balance before running an AI feature.
  async assertHasCredits(userId: string): Promise<number> {
    if (!userId) {
      throw new AppError("UNAUTHORIZED", "User ID is required");
    }

    const [user] = await db
      .select({ credits: users.credits })
      .from(users)
      .where(eq(users.userId, userId));

    if (!user) {
      throw new AppError("NOT_FOUND", "User not found");
    }

    if (user.credits <= 0n) {
      throw new AppError(
        "FORBIDDEN",
        "Insufficient credits. Please buy a credit pack to continue using AI features.",
      );
    }
    return Number(user.credits);
  }

  // Creates a Razorpay order for the selected credit pack and records it in credit_orders.
  async createOrder(userId: string, input: CreateOrderDtoType) {
    if (!userId) {
      throw new AppError("UNAUTHORIZED", "User ID is required");
    }

    const [pack] = await db
      .select()
      .from(creditPacks)
      .where(
        and(
          eq(creditPacks.packId, input.packId),
          eq(creditPacks.isActive, true),
        ),
      );

    if (!pack) {
      throw new AppError("NOT_FOUND", "Credit pack not found or inactive");
    }

    const receipt = `cr_${Date.now()}_${userId.slice(0, 8)}`;
    let rzpOrder: { id: string };
    try {
      rzpOrder = await razorpayInstance.orders.create({
        amount: pack.amountPaise,
        currency: "INR",
        receipt,
        notes: {
          userId,
          packId: pack.packId,
          packKey: pack.key,
        },
      });
    } catch (err: any) {
      console.error(
        "[PaymentService] razorpayInstance.orders.create failed:",
        err,
      );
      const description =
        err?.error?.description ||
        err?.description ||
        err?.message ||
        "Failed to create Razorpay order";
      throw new AppError(
        err?.statusCode === 400 ? "BAD_REQUEST" : "INTERNAL_SERVER_ERROR",
        description,
      );
    }

    const [createdOrder] = await db
      .insert(creditOrders)
      .values({
        userId,
        packId: pack.packId,
        razorpayOrderId: rzpOrder.id,
        amountPaise: pack.amountPaise,
        credits: pack.credits,
        status: "created",
      })
      .returning();

    if (!createdOrder) {
      throw new AppError(
        "INTERNAL_SERVER_ERROR",
        "Failed to create credit order record",
      );
    }

    return {
      orderId: createdOrder.orderId,
      razorpayOrderId: createdOrder.razorpayOrderId,
      amountPaise: createdOrder.amountPaise,
      currency: "INR",
      keyId: env.RAZORPAY_KEY_ID,
      pack: {
        packId: pack.packId,
        key: pack.key,
        name: pack.name,
        credits: Number(pack.credits),
        amountPaise: pack.amountPaise,
      },
    };
  }

  // Atomically marks an order paid, credits the user's balance, and writes a ledger entry.
  private async fulfillPaidOrder(params: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    userId?: string;
    source: "verify" | "webhook";
  }) {
    return await db.transaction(async (tx) => {
      const whereClause = params.userId
        ? and(
            eq(creditOrders.razorpayOrderId, params.razorpayOrderId),
            eq(creditOrders.userId, params.userId),
          )
        : eq(creditOrders.razorpayOrderId, params.razorpayOrderId);

      const [order] = await tx
        .select()
        .from(creditOrders)
        .where(whereClause)
        .for("update");

      if (!order) {
        if (params.source === "webhook") {
          return null;
        }
        throw new AppError("NOT_FOUND", "Credit order not found");
      }

      if (order.status === "paid") {
        const [user] = await tx
          .select({ credits: users.credits })
          .from(users)
          .where(eq(users.userId, order.userId));

        return {
          alreadyProcessed: true,
          orderId: order.orderId,
          creditsAdded: Number(order.credits),
          balance: Number(user?.credits ?? 0n),
        };
      }

      await tx
        .update(creditOrders)
        .set({
          status: "paid",
          razorpayPaymentId: params.razorpayPaymentId,
          paidAt: new Date(),
        })
        .where(eq(creditOrders.orderId, order.orderId));

      const [updatedUser] = await tx
        .update(users)
        .set({
          credits: sql`${users.credits} + ${order.credits}`,
        })
        .where(eq(users.userId, order.userId))
        .returning({ credits: users.credits });

      if (!updatedUser) {
        throw new AppError("NOT_FOUND", "User not found");
      }

      await tx
        .insert(creditLedger)
        .values({
          userId: order.userId,
          delta: order.credits,
          balanceAfter: updatedUser.credits,
          reason: "purchase",
          refId: params.razorpayPaymentId,
          meta: {
            orderId: order.orderId,
            packId: order.packId,
            razorpayOrderId: order.razorpayOrderId,
            amountPaise: order.amountPaise,
            source: params.source,
          },
        })
        .onConflictDoNothing({ target: creditLedger.refId });

      return {
        alreadyProcessed: false,
        orderId: order.orderId,
        creditsAdded: Number(order.credits),
        balance: Number(updatedUser.credits),
      };
    });
  }

  // Verifies a Razorpay payment signature and atomically credits the user's balance.
  async verifyPayment(userId: string, input: VerifyPaymentDtoType) {
    if (!userId) {
      throw new AppError("UNAUTHORIZED", "User ID is required");
    }

    const expectedSignature = crypto
      .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
      .update(`${input.razorpayOrderId}|${input.razorpayPaymentId}`)
      .digest("hex");

    const sigBuffer = Buffer.from(input.razorpaySignature, "utf8");
    const expectedBuffer = Buffer.from(expectedSignature, "utf8");

    if (
      sigBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(sigBuffer, expectedBuffer)
    ) {
      throw new AppError("BAD_REQUEST", "Invalid payment signature");
    }

    const result = await this.fulfillPaidOrder({
      razorpayOrderId: input.razorpayOrderId,
      razorpayPaymentId: input.razorpayPaymentId,
      userId,
      source: "verify",
    });

    if (!result) {
      throw new AppError("NOT_FOUND", "Credit order not found");
    }
    return result;
  }

  // Verifies and processes Razorpay webhook events (payment.captured, order.paid,
  // payment.failed, refund.created / refund.processed).
  async handleWebhook(rawBody: Buffer | string, signature: string) {
    const webhookSecret = env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      throw new AppError(
        "PRECONDITION_FAILED",
        "RAZORPAY_WEBHOOK_SECRET is not configured",
      );
    }
    if (!signature) {
      throw new AppError("BAD_REQUEST", "Missing Razorpay webhook signature");
    }

    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    const sigBuffer = Buffer.from(signature, "utf8");
    const expectedBuffer = Buffer.from(expectedSignature, "utf8");
    if (
      sigBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(sigBuffer, expectedBuffer)
    ) {
      throw new AppError("UNAUTHORIZED", "Invalid Razorpay webhook signature");
    }

    const payload = JSON.parse(
      typeof rawBody === "string" ? rawBody : rawBody.toString("utf8"),
    ) as {
      event?: string;
      payload?: {
        payment?: { entity?: { id?: string; order_id?: string } };
        order?: { entity?: { id?: string } };
        refund?: { entity?: { id?: string; payment_id?: string } };
      };
    };

    const event = payload.event ?? "";
    const paymentEntity = payload.payload?.payment?.entity;
    const orderEntity = payload.payload?.order?.entity;
    const refundEntity = payload.payload?.refund?.entity;

    if (event === "payment.captured" || event === "order.paid") {
      const razorpayOrderId = paymentEntity?.order_id ?? orderEntity?.id;
      const razorpayPaymentId = paymentEntity?.id;
      if (!razorpayOrderId || !razorpayPaymentId) {
        return { handled: false, event };
      }
      const res = await this.fulfillPaidOrder({
        razorpayOrderId,
        razorpayPaymentId,
        source: "webhook",
      });
      return { handled: Boolean(res), event, result: res };
    }

    if (event === "payment.failed") {
      const razorpayOrderId = paymentEntity?.order_id;
      if (!razorpayOrderId) return { handled: false, event };

      const [updated] = await db
        .update(creditOrders)
        .set({ status: "failed" })
        .where(
          and(
            eq(creditOrders.razorpayOrderId, razorpayOrderId),
            eq(creditOrders.status, "created"),
          ),
        )
        .returning({ orderId: creditOrders.orderId });

      return { handled: Boolean(updated), event };
    }

    if (
      event === "refund.created" ||
      event === "refund.processed" ||
      event === "payment.refunded"
    ) {
      const razorpayPaymentId = refundEntity?.payment_id ?? paymentEntity?.id;
      if (!razorpayPaymentId) return { handled: false, event };
      const refundRefId = `refund:${refundEntity?.id ?? razorpayPaymentId}`;

      const res = await db.transaction(async (tx) => {
        const [order] = await tx
          .select()
          .from(creditOrders)
          .where(eq(creditOrders.razorpayPaymentId, razorpayPaymentId))
          .for("update");

        if (!order || order.status === "refunded") {
          return null;
        }

        const [existingRefund] = await tx
          .select({ ledgerId: creditLedger.ledgerId })
          .from(creditLedger)
          .where(eq(creditLedger.refId, refundRefId))
          .limit(1);

        if (existingRefund) {
          return null;
        }

        const [user] = await tx
          .select({ credits: users.credits })
          .from(users)
          .where(eq(users.userId, order.userId))
          .for("update");

        if (!user) return null;

        const deduct =
          user.credits < order.credits ? user.credits : order.credits;
        const balanceAfter = user.credits - deduct;

        await tx
          .update(creditOrders)
          .set({ status: "refunded" })
          .where(eq(creditOrders.orderId, order.orderId));

        await tx
          .update(users)
          .set({ credits: balanceAfter })
          .where(eq(users.userId, order.userId));

        await tx.insert(creditLedger).values({
          userId: order.userId,
          delta: -deduct,
          balanceAfter,
          reason: "refund",
          refId: refundRefId,
          meta: {
            orderId: order.orderId,
            razorpayPaymentId,
            refundId: refundEntity?.id,
          },
        });

        return { orderId: order.orderId, balanceAfter: Number(balanceAfter) };
      });
      return { handled: Boolean(res), event, result: res };
    }
    return { handled: false, event };
  }

  // Marks a pending Razorpay order as failed if checkout was dismissed or failed.
  async markOrderFailed(userId: string, input: MarkOrderFailedDtoType) {
    if (!userId) {
      throw new AppError("UNAUTHORIZED", "User ID is required");
    }

    const [updated] = await db
      .update(creditOrders)
      .set({ status: "failed" })
      .where(
        and(
          eq(creditOrders.razorpayOrderId, input.razorpayOrderId),
          eq(creditOrders.userId, userId),
          eq(creditOrders.status, "created"),
        ),
      )
      .returning({ orderId: creditOrders.orderId });

    return { updated: Boolean(updated) };
  }

  // Atomically deducts weighted AI credits (per model + input/output token rates)
  // from the user's credits and records an immutable usage entry in credit_ledger.
  async deductUsageCredits(userId: string, input: DeductUsageCreditsInput) {
    if (!userId) {
      throw new AppError("UNAUTHORIZED", "User ID is required");
    }

    const inputTokens = Math.max(0, Math.floor(input.inputTokens || 0));
    const outputTokens = Math.max(0, Math.floor(input.outputTokens || 0));
    const totalTokens = inputTokens + outputTokens;

    if (totalTokens <= 0) {
      return {
        deducted: 0,
        creditsBilled: 0,
        totalTokens: 0,
        balanceAfter: null,
        alreadyRecorded: false,
      };
    }

    const creditsToDeduct = calculateCreditsForUsage(input);

    return await db.transaction(async (tx) => {
      if (input.refId) {
        const [existingLedger] = await tx
          .select({ ledgerId: creditLedger.ledgerId })
          .from(creditLedger)
          .where(eq(creditLedger.refId, input.refId))
          .limit(1);

        if (existingLedger) {
          return {
            deducted: 0,
            creditsBilled: 0,
            totalTokens,
            balanceAfter: null,
            alreadyRecorded: true,
          };
        }
      }

      const [user] = await tx
        .select({ credits: users.credits })
        .from(users)
        .where(eq(users.userId, userId))
        .for("update");

      if (!user) {
        throw new AppError("NOT_FOUND", "User not found");
      }

      const requested = BigInt(creditsToDeduct);
      const actualDeducted =
        user.credits < requested ? user.credits : requested;
      const balanceAfter = user.credits - actualDeducted;
      const unbilledCredits = Number(requested - actualDeducted);

      await tx
        .update(users)
        .set({ credits: balanceAfter })
        .where(eq(users.userId, userId));

      await tx.insert(creditLedger).values({
        userId,
        delta: -actualDeducted,
        balanceAfter,
        reason: "usage",
        refId: input.refId ?? null,
        inputTokens,
        outputTokens,
        meta: {
          ...(input.meta ?? {}),
          totalTokens,
          creditsBilled: creditsToDeduct,
          ...(input.byModel ? { byModel: input.byModel } : {}),
          ...(unbilledCredits > 0 ? { unbilledCredits } : {}),
        },
      });

      return {
        deducted: Number(actualDeducted),
        creditsBilled: creditsToDeduct,
        totalTokens,
        balanceAfter: Number(balanceAfter),
        alreadyRecorded: false,
      };
    });
  }
}
