import { router, protectedProcedure } from "../../trpc";
import { handleRouteError } from "../../utils/error";
import { paymentService } from "../../services";
import { createOrderDto, markOrderFailedDto, verifyPaymentDto } from "./model";

export const paymentRouter = router({
  getPacks: protectedProcedure.query(async () => {
    try {
      return await paymentService.getPacks();
    } catch (error) {
      handleRouteError(error);
    }
  }),
  getCreditsSummary: protectedProcedure.query(async ({ ctx }) => {
    try {
      return await paymentService.getCreditsSummary(ctx.user.id);
    } catch (error) {
      handleRouteError(error);
    }
  }),
  createOrder: protectedProcedure
    .input(createOrderDto)
    .mutation(async ({ input, ctx }) => {
      try {
        return await paymentService.createOrder(ctx.user.id, input);
      } catch (error) {
        handleRouteError(error);
      }
    }),
  verifyPayment: protectedProcedure
    .input(verifyPaymentDto)
    .mutation(async ({ input, ctx }) => {
      try {
        return await paymentService.verifyPayment(ctx.user.id, input);
      } catch (error) {
        handleRouteError(error);
      }
    }),
  markOrderFailed: protectedProcedure
    .input(markOrderFailedDto)
    .mutation(async ({ input, ctx }) => {
      try {
        return await paymentService.markOrderFailed(ctx.user.id, input);
      } catch (error) {
        handleRouteError(error);
      }
    }),
});
