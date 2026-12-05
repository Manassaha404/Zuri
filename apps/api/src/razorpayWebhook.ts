import { Router, type Request, type Response } from "express";
import PaymentService from "@repo/services/payment";
import { AppError } from "@repo/error";
import logger from "@repo/logger/logger";

const razorpayWebhookRouter: Router = Router();
const paymentService = new PaymentService();

razorpayWebhookRouter.post("/", async (req: Request, res: Response) => {
  try {
    const signature = (req.headers["x-razorpay-signature"] as string) ?? "";
    const rawBody: Buffer | string =
      (req as any).rawBody ?? JSON.stringify(req.body ?? {});

    const result = await paymentService.handleWebhook(rawBody, signature);
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    logger.error("Razorpay webhook processing failed", { error });
    if (error instanceof AppError) {
      const status =
        error.code === "UNAUTHORIZED"
          ? 401
          : error.code === "BAD_REQUEST"
            ? 400
            : error.code === "PRECONDITION_FAILED"
              ? 500
              : 400;
      return res.status(status).json({ ok: false, error: error.message });
    }
    return res
      .status(500)
      .json({ ok: false, error: "Webhook processing failed" });
  }
});

export default razorpayWebhookRouter;
