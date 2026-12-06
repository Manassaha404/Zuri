import { YoutubeTranscript, type TranscriptResponse } from "youtube-transcript";
import { Document } from "@langchain/core/documents";
import { AppError } from "@repo/error";

// Regex matching YouTube URLs
const YOUTUBE_URL_REGEX =
  /(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|v\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i;

const GLOBAL_YOUTUBE_URL_REGEX =
  /(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|v\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/gi;

// Validate if a URL string is a valid YouTube video URL
export function isYouTubeUrl(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  return YOUTUBE_URL_REGEX.test(url.trim());
}

// Extract 11-character video ID from YouTube URL
export function extractYouTubeVideoId(url: string): string | null {
  if (!url || typeof url !== "string") return null;
  const match = url.trim().match(YOUTUBE_URL_REGEX);
  return match ? (match[1] ?? null) : null;
}

// Extract all unique normalized YouTube watch URLs from arbitrary text
export function extractYouTubeUrls(text: string): string[] {
  if (!text || typeof text !== "string") return [];
  const matches = [...text.matchAll(GLOBAL_YOUTUBE_URL_REGEX)];
  const uniqueIds = new Set<string>();
  const urls: string[] = [];

  for (const match of matches) {
    const videoId = match[1];
    if (videoId && !uniqueIds.has(videoId)) {
      uniqueIds.add(videoId);
      urls.push(`https://www.youtube.com/watch?v=${videoId}`);
    }
  }

  return urls;
}

// Format milliseconds into human-readable timestamp [HH:MM:SS] or [MM:SS]
export function formatTranscriptTimestamp(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");

  return hours > 0 ? `[${hours}:${mm}:${ss}]` : `[${mm}:${ss}]`;
}

// Fetch YouTube video metadata via public oEmbed endpoint
export async function fetchYouTubeMetadata(videoId: string): Promise<{
  title: string;
  author: string;
}> {
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`,
      { signal: AbortSignal.timeout(4000) },
    );
    if (res.ok) {
      const data = (await res.json()) as {
        title?: string;
        author_name?: string;
      };
      return {
        title: data?.title?.trim() || `YouTube Video (${videoId})`,
        author: data?.author_name?.trim() || "YouTube Creator",
      };
    }
  } catch {
    // Fallback to video id if oembed fails
  }

  return {
    title: `YouTube Video (${videoId})`,
    author: "YouTube Creator",
  };
}

type CaptionTrack = {
  baseUrl?: string;
  languageCode?: string;
  kind?: string;
};

type TranscriptSegment = {
  text: string;
  offsetMs: number;
};

const INNERTUBE_PLAYER_URL =
  "https://www.youtube.com/youtubei/v1/player?prettyPrint=false";

const INNERTUBE_CLIENTS = [
  {
    name: "IOS",
    context: {
      client: {
        clientName: "IOS",
        clientVersion: "20.10.4",
        deviceMake: "Apple",
        deviceModel: "iPhone16,2",
        hl: "en",
        gl: "US",
      },
    },
    userAgent:
      "com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X)",
  },
  {
    name: "ANDROID",
    context: {
      client: {
        clientName: "ANDROID",
        clientVersion: "20.10.38",
        androidSdkVersion: 34,
        hl: "en",
        gl: "US",
      },
    },
    userAgent:
      "com.google.android.youtube/20.10.38 (Linux; U; Android 14) gzip",
  },
  {
    name: "WEB",
    context: {
      client: {
        clientName: "WEB",
        clientVersion: "2.20250312.04.00",
        hl: "en",
        gl: "US",
      },
    },
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
  },
] as const;

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

function selectPreferredCaptionTrack(
  tracks: CaptionTrack[],
): CaptionTrack | undefined {
  const valid = tracks.filter((t) => Boolean(t?.baseUrl));
  if (valid.length === 0) return undefined;

  const isEnglish = (code?: string) =>
    Boolean(code && /^en(-|$)/i.test(code.trim()));

  // Prefer manual English, then auto-generated English, then any manual, then first available
  return (
    valid.find((t) => isEnglish(t.languageCode) && t.kind !== "asr") ??
    valid.find((t) => isEnglish(t.languageCode)) ??
    valid.find((t) => t.kind !== "asr") ??
    valid[0]
  );
}

function parseTranscriptXmlBody(xml: string): TranscriptSegment[] {
  const segments: TranscriptSegment[] = [];

  // 1. srv3 format: <p t="ms" d="ms"><s>word</s>...</p>
  const pRegex = /<p\s+[^>]*t="(\d+)"[^>]*>([\s\S]*?)<\/p>/g;
  let match: RegExpExecArray | null;
  while ((match = pRegex.exec(xml)) !== null) {
    const offsetMs = parseInt(match[1] ?? "0", 10);
    const inner = match[2] ?? "";
    let text = "";
    const sRegex = /<s[^>]*>([^<]*)<\/s>/g;
    let sMatch: RegExpExecArray | null;
    while ((sMatch = sRegex.exec(inner)) !== null) {
      text += sMatch[1] ?? "";
    }
    if (!text) {
      text = inner.replace(/<[^>]+>/g, "");
    }
    text = decodeHtmlEntities(text).replace(/\s+/g, " ").trim();
    if (text) {
      segments.push({ text, offsetMs });
    }
  }
  if (segments.length > 0) return segments;

  // 2. Classic format: <text start="seconds" dur="seconds">content</text>
  const textRegex = /<text\s+start="([^"]*)"[^>]*>([\s\S]*?)<\/text>/g;
  while ((match = textRegex.exec(xml)) !== null) {
    const startSec = parseFloat(match[1] ?? "0");
    const raw = (match[2] ?? "").replace(/<[^>]+>/g, "");
    const text = decodeHtmlEntities(raw).replace(/\s+/g, " ").trim();
    if (text) {
      segments.push({
        text,
        offsetMs: Number.isFinite(startSec) ? Math.round(startSec * 1000) : 0,
      });
    }
  }
  return segments;
}

async function fetchTranscriptViaInnerTube(
  videoId: string,
): Promise<TranscriptSegment[] | null> {
  for (const client of INNERTUBE_CLIENTS) {
    try {
      const playerRes = await fetch(INNERTUBE_PLAYER_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": client.userAgent,
        },
        body: JSON.stringify({
          context: client.context,
          videoId,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (!playerRes.ok) continue;

      const data = (await playerRes.json()) as {
        captions?: {
          playerCaptionsTracklistRenderer?: {
            captionTracks?: CaptionTrack[];
          };
        };
      };
      const tracks =
        data?.captions?.playerCaptionsTracklistRenderer?.captionTracks;
      if (!Array.isArray(tracks) || tracks.length === 0) continue;

      const track = selectPreferredCaptionTrack(tracks);
      if (!track?.baseUrl) continue;

      const captionUrl = new URL(track.baseUrl);
      if (!captionUrl.hostname.endsWith(".youtube.com")) continue;

      // Try srv3 first, then raw baseUrl
      const candidateUrls = [
        (() => {
          const u = new URL(captionUrl.toString());
          if (!u.searchParams.has("fmt")) u.searchParams.set("fmt", "srv3");
          return u.toString();
        })(),
        captionUrl.toString(),
      ];

      for (const url of candidateUrls) {
        const capRes = await fetch(url, {
          headers: { "User-Agent": client.userAgent },
          signal: AbortSignal.timeout(8000),
        });
        if (!capRes.ok) continue;
        const body = await capRes.text();
        const parsed = parseTranscriptXmlBody(body);
        if (parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Try next InnerTube client
    }
  }
  return null;
}

// Load YouTube video transcript and convert to LangChain Document
export async function loadYouTubeTranscript(
  source: string,
): Promise<Document[]> {
  const videoId = extractYouTubeVideoId(source);
  if (!videoId) {
    throw new AppError("BAD_REQUEST", `Invalid YouTube URL: ${source}`);
  }

  const { title, author } = await fetchYouTubeMetadata(videoId);

  let segments: TranscriptSegment[] = [];
  const innerTubeSegments = await fetchTranscriptViaInnerTube(videoId);
  if (innerTubeSegments && innerTubeSegments.length > 0) {
    segments = innerTubeSegments;
  } else {
    let rawTranscript: TranscriptResponse[] = [];
    try {
      rawTranscript = await YoutubeTranscript.fetchTranscript(videoId);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error(
        `[YouTubeLoader] Failed fetching transcript for ${videoId}:`,
        errMsg,
      );
      throw new AppError(
        "BAD_REQUEST",
        `Unable to load transcript for YouTube video "${title}" (${videoId}). Please ensure the video has closed captions/subtitles available.`,
      );
    }

    segments = (rawTranscript ?? [])
      .map((entry) => ({
        text: decodeHtmlEntities(entry.text).replace(/\s+/g, " ").trim(),
        offsetMs: entry.offset,
      }))
      .filter((s) => Boolean(s.text));
  }

  if (segments.length === 0) {
    throw new AppError(
      "BAD_REQUEST",
      `No transcript tracks found for YouTube video "${title}" (${videoId}).`,
    );
  }

  // Format into timestamped lines
  const formattedLines = segments.map((entry) => {
    const ts = formatTranscriptTimestamp(entry.offsetMs);
    return `${ts} ${entry.text}`;
  });

  const pageContent = [
    `# Video Title: ${title}`,
    `Channel: ${author}`,
    `URL: https://www.youtube.com/watch?v=${videoId}`,
    ``,
    `## Full Video Transcript with Timestamps`,
    ``,
    ...formattedLines,
  ].join("\n");

  return [
    new Document({
      pageContent,
      metadata: {
        source: `https://www.youtube.com/watch?v=${videoId}`,
        videoId,
        title,
        author,
        type: "youtube_transcript",
      },
    }),
  ];
}
