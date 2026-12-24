// URL normalization, tracking param stripping, and host safety helpers

const TRACKING_PARAM_PREFIXES = ["utm_", "mtm_", "pk_", "hsa_", "mc_"];

const TRACKING_PARAM_EXACT = new Set([
  "fbclid",
  "gclid",
  "gclsrc",
  "dclid",
  "msclkid",
  "twclid",
  "ttclid",
  "igshid",
  "yclid",
  "srsltid",
  "ref",
  "ref_src",
  "ref_url",
  "source",
  "si",
  "feature",
  "spm",
  "vero_id",
  "vero_conv",
  "_ga",
  "_gl",
  "_hsenc",
  "_hsmi",
  "mkt_tok",
  "oly_enc_id",
  "oly_anon_id",
  "s_kwcid",
  "rb_clickid",
  "wickedid",
]);

// Ensure input URL uses http or https protocol
export function ensureHttpUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error("URL cannot be empty");
  }
  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;
  const parsed = new URL(candidate);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http and https URLs are supported");
  }
  return parsed.toString();
}

// Check if a tracking query parameter should be stripped
function isTrackingParam(key: string): boolean {
  const lower = key.toLowerCase();
  if (TRACKING_PARAM_EXACT.has(lower)) return true;
  return TRACKING_PARAM_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

// Normalize URL for duplicate detection ignoring tracking params, hashes, and default ports
export function normalizeLinkUrl(rawUrl: string): {
  url: string;
  normalizedUrl: string;
  domain: string;
} {
  const validUrl = ensureHttpUrl(rawUrl);
  const parsed = new URL(validUrl);
  const hostname = parsed.hostname.toLowerCase();
  const domain = hostname.startsWith("www.") ? hostname.slice(4) : hostname;

  const canonical = new URL(parsed.toString());
  canonical.protocol = "https:";
  canonical.hostname = domain;
  canonical.hash = "";

  if (canonical.port === "80" || canonical.port === "443") {
    canonical.port = "";
  }

  // Strip tracking parameters and sort remaining keys deterministically
  const kept: Array<[string, string]> = [];
  canonical.searchParams.forEach((value, key) => {
    if (!isTrackingParam(key)) {
      kept.push([key, value]);
    }
  });
  kept.sort(([aKey, aVal], [bKey, bVal]) => {
    const keyDiff = aKey.localeCompare(bKey);
    return keyDiff !== 0 ? keyDiff : aVal.localeCompare(bVal);
  });

  canonical.search = "";
  for (const [key, value] of kept) {
    canonical.searchParams.append(key, value);
  }

  // Trim trailing slash on non-root paths
  if (canonical.pathname.length > 1 && canonical.pathname.endsWith("/")) {
    canonical.pathname = canonical.pathname.replace(/\/+$/, "");
  }

  let normalizedUrl = canonical.toString();
  if (
    canonical.pathname === "/" &&
    !canonical.search &&
    normalizedUrl.endsWith("/")
  ) {
    normalizedUrl = normalizedUrl.slice(0, -1);
  }

  return {
    url: validUrl,
    normalizedUrl,
    domain,
  };
}

// Block loopback, private, and link-local hosts to prevent SSRF during metadata fetch
export function isSafePublicHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return false;
  }

  // Check IPv4 private and reserved ranges
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 10 || a === 127 || a === 0) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a >= 224) return false;
  }

  // Block IPv6 link-local and unique local ranges
  if (
    host.startsWith("fe80:") ||
    host.startsWith("fc") ||
    host.startsWith("fd")
  ) {
    return false;
  }

  return true;
}

// Resolve a potentially relative asset URL against the page base URL
export function resolveAbsoluteHttpUrl(
  candidate: string | undefined | null,
  baseUrl: string,
): string | null {
  if (!candidate) return null;
  const trimmed = candidate.trim();
  if (!trimmed) return null;
  try {
    const resolved = new URL(trimmed, baseUrl);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
      return null;
    }
    return resolved.toString();
  } catch {
    return null;
  }
}
