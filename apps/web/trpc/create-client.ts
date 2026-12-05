import { httpBatchLink } from "@repo/trpc/client";

function getBaseUrl() {
  const raw =
    typeof window !== "undefined"
      ? process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
      : process.env.INTERNAL_API_URL || "http://localhost:8000";

  return raw.replace(/\/trpc\/?$/, "").replace(/\/$/, "");
}

export const createTRPCLink = () =>
  httpBatchLink({
    url: `${getBaseUrl()}/trpc`,
    fetch(url, options) {
      return fetch(url, { ...options, credentials: "include" });
    },
  });
