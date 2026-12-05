import { Inngest } from "inngest";
import { env } from "../env";

export const inngest = new Inngest({
  id: "zuri",
  ...(env.INNGEST_BASE_URL ? { baseUrl: env.INNGEST_BASE_URL } : {}),
});
