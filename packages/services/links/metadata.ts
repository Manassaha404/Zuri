import * as cheerio from "cheerio";
import {
  isSafePublicHost,
  normalizeLinkUrl,
  resolveAbsoluteHttpUrl,
} from "./urlUtils";

export interface LinkMetadata {
  url: string;
  normalizedUrl: string;
  domain: string;
  title: string;
  description: string | null;
  faviconUrl: string | null;
  previewImageUrl: string | null;
  fetched: boolean;
}

const FETCH_TIMEOUT_MS = 6000;
const MAX_HTML_BYTES = 512 * 1024;

// Clean whitespace from extracted metadata strings
function cleanText(value: string | undefined | null): string | null {
  if (!value) return null;
  const normalized = value.replace(/\s+/g, " ").trim();
  return normalized.length > 0 ? normalized : null;
}

// Fetch title, description, favicon, and preview image for a web URL
export async function fetchUrlMetadata(rawUrl: string): Promise<LinkMetadata> {
  const { url, normalizedUrl, domain } = normalizeLinkUrl(rawUrl);
  const defaultFavicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;

  const fallback: LinkMetadata = {
    url,
    normalizedUrl,
    domain,
    title: domain,
    description: null,
    faviconUrl: defaultFavicon,
    previewImageUrl: null,
    fetched: false,
  };

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return fallback;
  }

  if (!isSafePublicHost(parsed.hostname)) {
    return fallback;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; LinkMetadataBot/1.0; +https://localhost)",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });

    if (!response.ok) {
      return fallback;
    }

    // Re-check final URL after redirects to avoid SSRF via 302
    const finalUrl = response.url || url;
    try {
      const finalParsed = new URL(finalUrl);
      if (!isSafePublicHost(finalParsed.hostname)) {
        return fallback;
      }
    } catch {
      return fallback;
    }

    const contentType = response.headers.get("content-type") || "";
    if (
      !contentType.includes("text/html") &&
      !contentType.includes("application/xhtml")
    ) {
      return fallback;
    }

    const rawText = await response.text();
    const html =
      rawText.length > MAX_HTML_BYTES
        ? rawText.slice(0, MAX_HTML_BYTES)
        : rawText;

    const $ = cheerio.load(html);

    const title =
      cleanText($('meta[property="og:title"]').attr("content")) ||
      cleanText($('meta[name="twitter:title"]').attr("content")) ||
      cleanText($("title").first().text()) ||
      domain;

    const description =
      cleanText($('meta[property="og:description"]').attr("content")) ||
      cleanText($('meta[name="twitter:description"]').attr("content")) ||
      cleanText($('meta[name="description"]').attr("content")) ||
      null;

    const rawPreview =
      cleanText($('meta[property="og:image:secure_url"]').attr("content")) ||
      cleanText($('meta[property="og:image"]').attr("content")) ||
      cleanText($('meta[name="twitter:image:src"]').attr("content")) ||
      cleanText($('meta[name="twitter:image"]').attr("content")) ||
      null;

    const rawFavicon =
      cleanText($('link[rel="apple-touch-icon"]').first().attr("href")) ||
      cleanText($('link[rel="icon"]').first().attr("href")) ||
      cleanText($('link[rel="shortcut icon"]').first().attr("href")) ||
      null;

    const previewImageUrl = resolveAbsoluteHttpUrl(rawPreview, finalUrl);
    const faviconUrl =
      resolveAbsoluteHttpUrl(rawFavicon, finalUrl) || defaultFavicon;

    return {
      url,
      normalizedUrl,
      domain,
      title: title.slice(0, 300),
      description: description ? description.slice(0, 600) : null,
      faviconUrl,
      previewImageUrl,
      fetched: true,
    };
  } catch {
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}
