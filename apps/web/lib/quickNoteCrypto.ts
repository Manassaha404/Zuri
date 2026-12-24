// Browser-side AES-256-GCM end-to-end encryption helpers for Quick Notes

export const DEFAULT_KDF_ITERATIONS = 600_000;
const IV_LENGTH_BYTES = 12;
const SALT_LENGTH_BYTES = 16;
const RECOVERY_KEY_BYTES = 32;
const AES_KEY_LENGTH_BITS = 256;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export interface QuickNoteVault {
  vaultId: string;
  userId: string;
  version: number;
  kdfIterations: number;
  passwordSalt: string;
  passwordWrapIv: string;
  wrappedKeyByPassword: string;
  recoverySalt: string;
  recoveryWrapIv: string;
  wrappedKeyByRecovery: string;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface EncryptedQuickNoteRow {
  noteId: string;
  userId: string;
  encryptedTitle: string;
  titleIv: string;
  encryptedContent: string;
  contentIv: string;
  encryptedTags: string;
  tagsIv: string;
  keyVersion: number;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface DecryptedQuickNote {
  noteId: string;
  title: string;
  content: string;
  tags: string[];
  titleIv: string;
  contentIv: string;
  tagsIv: string;
  keyVersion: number;
  createdAt: string;
  updatedAt: string;
  decryptionError?: boolean;
}

export interface EncryptedQuickNotePayload {
  encryptedTitle: string;
  titleIv: string;
  encryptedContent: string;
  contentIv: string;
  encryptedTags: string;
  tagsIv: string;
}

export interface VaultEnvelopePayload {
  version: 1;
  kdfIterations: number;
  passwordSalt: string;
  passwordWrapIv: string;
  wrappedKeyByPassword: string;
  recoverySalt: string;
  recoveryWrapIv: string;
  wrappedKeyByRecovery: string;
}

export interface VaultEnvelopeResult {
  recoveryKey: string;
  dek: CryptoKey;
  payload: VaultEnvelopePayload;
}

export interface RewrappedPasswordPayload {
  kdfIterations: number;
  passwordSalt: string;
  passwordWrapIv: string;
  wrappedKeyByPassword: string;
}

function getSubtleCrypto(): SubtleCrypto {
  if (typeof globalThis === "undefined" || !globalThis.crypto?.subtle) {
    throw new Error("Web Crypto API is not available in this browser.");
  }
  return globalThis.crypto.subtle;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function toIsoString(value: string | Date): string {
  if (typeof value === "string") return value;
  return value.toISOString();
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateRandomBytes(length: number): Uint8Array<ArrayBuffer> {
  const buffer = new ArrayBuffer(length);
  const bytes = new Uint8Array(buffer);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

// Always generate a fresh 96-bit IV for AES-256-GCM
export function generateFreshIv(): Uint8Array<ArrayBuffer> {
  return generateRandomBytes(IV_LENGTH_BYTES);
}

// Generate 256-bit recovery key formatted as 16 uppercase hex groups of 4
export function generateRecoveryKey(): string {
  const bytes = generateRandomBytes(RECOVERY_KEY_BYTES);
  let hex = "";
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i]!.toString(16).padStart(2, "0").toUpperCase();
  }
  const groups: string[] = [];
  for (let i = 0; i < hex.length; i += 4) {
    groups.push(hex.slice(i, i + 4));
  }
  return groups.join("-");
}

export function normalizeRecoveryKey(key: string): string {
  return key.replace(/[\s-]+/g, "").toUpperCase();
}

export async function deriveKeyFromSecret(
  secret: string,
  salt: Uint8Array,
  iterations: number,
): Promise<CryptoKey> {
  const subtle = getSubtleCrypto();
  const baseKey = await subtle.importKey(
    "raw",
    textEncoder.encode(secret),
    "PBKDF2",
    false,
    ["deriveKey"],
  );

  return subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: toArrayBuffer(salt),
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    {
      name: "AES-GCM",
      length: AES_KEY_LENGTH_BITS,
    },
    false,
    ["encrypt", "decrypt"],
  );
}

// Extractable DEK allows re-wrapping during password change or recovery
export async function generateDataEncryptionKey(): Promise<CryptoKey> {
  const subtle = getSubtleCrypto();
  return subtle.generateKey(
    {
      name: "AES-GCM",
      length: AES_KEY_LENGTH_BITS,
    },
    true,
    ["encrypt", "decrypt"],
  );
}

export async function wrapDek(
  dek: CryptoKey,
  kek: CryptoKey,
): Promise<{ iv: string; wrappedKey: string }> {
  const subtle = getSubtleCrypto();
  const rawDek = await subtle.exportKey("raw", dek);
  const iv = generateFreshIv();
  const encrypted = await subtle.encrypt({ name: "AES-GCM", iv }, kek, rawDek);
  return {
    iv: bytesToBase64(iv),
    wrappedKey: bytesToBase64(new Uint8Array(encrypted)),
  };
}

export async function unwrapDek(
  wrappedKeyB64: string,
  ivB64: string,
  kek: CryptoKey,
): Promise<CryptoKey> {
  const subtle = getSubtleCrypto();
  const wrappedBytes = base64ToBytes(wrappedKeyB64);
  const iv = base64ToBytes(ivB64);
  const rawDek = await subtle.decrypt(
    { name: "AES-GCM", iv },
    kek,
    wrappedBytes,
  );
  return subtle.importKey(
    "raw",
    rawDek,
    { name: "AES-GCM", length: AES_KEY_LENGTH_BITS },
    true,
    ["encrypt", "decrypt"],
  );
}

export async function createVaultEnvelope(
  password: string,
): Promise<VaultEnvelopeResult> {
  const kdfIterations = DEFAULT_KDF_ITERATIONS;
  const dek = await generateDataEncryptionKey();
  const passwordSalt = generateRandomBytes(SALT_LENGTH_BYTES);
  const recoveryKey = generateRecoveryKey();
  const recoverySalt = generateRandomBytes(SALT_LENGTH_BYTES);

  const [passwordKek, recoveryKek] = await Promise.all([
    deriveKeyFromSecret(password, passwordSalt, kdfIterations),
    deriveKeyFromSecret(
      normalizeRecoveryKey(recoveryKey),
      recoverySalt,
      kdfIterations,
    ),
  ]);

  const [passwordWrap, recoveryWrap] = await Promise.all([
    wrapDek(dek, passwordKek),
    wrapDek(dek, recoveryKek),
  ]);

  return {
    recoveryKey,
    dek,
    payload: {
      version: 1,
      kdfIterations,
      passwordSalt: bytesToBase64(passwordSalt),
      passwordWrapIv: passwordWrap.iv,
      wrappedKeyByPassword: passwordWrap.wrappedKey,
      recoverySalt: bytesToBase64(recoverySalt),
      recoveryWrapIv: recoveryWrap.iv,
      wrappedKeyByRecovery: recoveryWrap.wrappedKey,
    },
  };
}

export async function unlockVaultWithPassword(
  password: string,
  vault: QuickNoteVault,
): Promise<CryptoKey> {
  try {
    const salt = base64ToBytes(vault.passwordSalt);
    const kek = await deriveKeyFromSecret(password, salt, vault.kdfIterations);
    return await unwrapDek(
      vault.wrappedKeyByPassword,
      vault.passwordWrapIv,
      kek,
    );
  } catch {
    throw new Error("Incorrect vault password.");
  }
}

export async function unlockVaultWithRecoveryKey(
  recoveryKey: string,
  vault: QuickNoteVault,
): Promise<CryptoKey> {
  try {
    const normalized = normalizeRecoveryKey(recoveryKey);
    if (!normalized) {
      throw new Error("Invalid recovery key.");
    }
    const salt = base64ToBytes(vault.recoverySalt);
    const kek = await deriveKeyFromSecret(
      normalized,
      salt,
      vault.kdfIterations,
    );
    return await unwrapDek(
      vault.wrappedKeyByRecovery,
      vault.recoveryWrapIv,
      kek,
    );
  } catch {
    throw new Error("Invalid recovery key.");
  }
}

export async function rewrapDekWithNewPassword(
  dek: CryptoKey,
  newPassword: string,
  kdfIterations: number = DEFAULT_KDF_ITERATIONS,
): Promise<RewrappedPasswordPayload> {
  const passwordSalt = generateRandomBytes(SALT_LENGTH_BYTES);
  const passwordKek = await deriveKeyFromSecret(
    newPassword,
    passwordSalt,
    kdfIterations,
  );
  const wrapped = await wrapDek(dek, passwordKek);

  return {
    kdfIterations,
    passwordSalt: bytesToBase64(passwordSalt),
    passwordWrapIv: wrapped.iv,
    wrappedKeyByPassword: wrapped.wrappedKey,
  };
}

export async function encryptTextField(
  plaintext: string,
  dek: CryptoKey,
): Promise<{ ciphertext: string; iv: string }> {
  const subtle = getSubtleCrypto();
  const iv = generateFreshIv();
  const encoded = textEncoder.encode(plaintext);
  const encrypted = await subtle.encrypt({ name: "AES-GCM", iv }, dek, encoded);
  return {
    ciphertext: bytesToBase64(new Uint8Array(encrypted)),
    iv: bytesToBase64(iv),
  };
}

export async function decryptTextField(
  ciphertextB64: string,
  ivB64: string,
  dek: CryptoKey,
): Promise<string> {
  const subtle = getSubtleCrypto();
  const ciphertext = base64ToBytes(ciphertextB64);
  const iv = base64ToBytes(ivB64);
  const decrypted = await subtle.decrypt(
    { name: "AES-GCM", iv },
    dek,
    ciphertext,
  );
  return textDecoder.decode(decrypted);
}

// Encrypt title, content, and tags each with its own fresh 12-byte IV
export async function encryptQuickNote(
  input: { title: string; content: string; tags: string[] },
  dek: CryptoKey,
): Promise<EncryptedQuickNotePayload> {
  const normalizedTags = input.tags
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);

  const [titleEnc, contentEnc, tagsEnc] = await Promise.all([
    encryptTextField(input.title, dek),
    encryptTextField(input.content, dek),
    encryptTextField(JSON.stringify(normalizedTags), dek),
  ]);

  return {
    encryptedTitle: titleEnc.ciphertext,
    titleIv: titleEnc.iv,
    encryptedContent: contentEnc.ciphertext,
    contentIv: contentEnc.iv,
    encryptedTags: tagsEnc.ciphertext,
    tagsIv: tagsEnc.iv,
  };
}

function parseTagsSafely(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

export async function decryptQuickNote(
  note: EncryptedQuickNoteRow,
  dek: CryptoKey,
): Promise<DecryptedQuickNote> {
  const [title, content, rawTags] = await Promise.all([
    decryptTextField(note.encryptedTitle, note.titleIv, dek),
    decryptTextField(note.encryptedContent, note.contentIv, dek),
    decryptTextField(note.encryptedTags, note.tagsIv, dek),
  ]);

  return {
    noteId: note.noteId,
    title,
    content,
    tags: parseTagsSafely(rawTags),
    titleIv: note.titleIv,
    contentIv: note.contentIv,
    tagsIv: note.tagsIv,
    keyVersion: note.keyVersion,
    createdAt: toIsoString(note.createdAt),
    updatedAt: toIsoString(note.updatedAt),
  };
}

export function evaluatePasswordStrength(password: string): {
  score: number;
  label: string;
} {
  if (!password) return { score: 0, label: "Empty" };

  let points = 0;
  if (password.length >= 8) points += 1;
  if (password.length >= 12) points += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) points += 1;
  if (/\d/.test(password)) points += 1;
  if (/[^A-Za-z0-9]/.test(password)) points += 1;

  const score = Math.min(4, points > 0 ? points - 1 : 0);
  const labels = ["Very weak", "Weak", "Fair", "Strong", "Very strong"];
  return { score, label: labels[score] ?? "Weak" };
}

export function downloadRecoveryKeyFile(recoveryKey: string): void {
  const timestamp = new Date().toISOString();
  const content = [
    "Zuri Quick Notes — Encrypted Vault Recovery Key",
    "================================================",
    "",
    `Generated: ${timestamp}`,
    "",
    "RECOVERY KEY:",
    recoveryKey,
    "",
    "IMPORTANT WARNING:",
    "- Store this file in a safe, offline location.",
    "- This key is the ONLY way to recover your encrypted Quick Notes if you forget your vault password.",
    "- Zuri uses zero-knowledge end-to-end encryption and cannot reset or recover your password or this key.",
    "- Anyone with access to this key and your account can decrypt your Quick Notes.",
    "",
  ].join("\n");

  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "zuri-quick-notes-recovery-key.txt";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
