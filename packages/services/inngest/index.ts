import { serve } from "inngest/express";
import { inngest } from "./client";
import { AgentFunction } from "./AgentFunction";
import { env } from "../env";

export const inngestRouter = serve({
  client: inngest,
  functions: [...AgentFunction],
  serveOrigin: env.INNGEST_SERVE_ORIGIN,
});

export { inngest };
