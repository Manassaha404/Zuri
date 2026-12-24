import { type InputPrompt, FastMCP } from "fastmcp";

export const QUICK_NOTES_GUIDELINES_PROMPT = `# Quick Notes (End-to-End Encrypted Vault) Guidelines
Comprehensive guide for interacting with the zero-knowledge encrypted Quick Notes vault via MCP tools.

## 1. Zero-Knowledge E2EE Architecture
1. Client-Side Encryption: Titles, content, and tags are ALL encrypted in the browser with AES-256-GCM before reaching the server.
2. Fresh IV Per Save: Every create and update operation requires a freshly generated initialization vector (\`titleIv\`, \`contentIv\`, \`tagsIv\`). The server rejects reused IVs on updates.
3. Ciphertext Only: The server and MCP tools ONLY store and return encrypted ciphertext envelopes. Plaintext note data is never available server-side.

## 2. Available Tools (\`quick_notes_*\`)
- Vault Status: \`quick_notes_get_vault_status\` (returns safe metadata: \`exists\`, \`version\`, \`kdfIterations\`, \`createdAt\`, \`updatedAt\`).
- List Envelopes: \`quick_notes_list_notes\` (returns all encrypted note envelopes for the user).
- Get Envelope: \`quick_notes_get_note_by_id\` (retrieves one encrypted note envelope by \`noteId\`).
- Create Envelope: \`quick_notes_create_note\` (stores pre-encrypted base64 ciphertext fields with fresh IVs and optional \`keyVersion\`).
- Update Envelope: \`quick_notes_update_note\` (replaces ciphertext for \`noteId\` with new pre-encrypted fields and fresh IVs).
- Delete Envelope: \`quick_notes_delete_note\` (permanently deletes an encrypted note envelope by \`noteId\`).

## 3. Strict Security Rules
- NEVER ask the user for their vault password, passphrase, or recovery key.
- NEVER claim to decrypt, read, or summarize encrypted note contents, and NEVER store plaintext in ciphertext fields.
- Always call \`quick_notes_get_vault_status\` and \`quick_notes_list_notes\` first before creating, updating, or deleting envelopes.
- Confirm with the user before deleting an encrypted note if the request is ambiguous.
`;

export const quickNotePrompts: InputPrompt[] = [
  {
    name: "quick_notes_guidelines",
    description:
      "Guidelines and zero-knowledge E2EE security rules for interacting with the Quick Notes encrypted vault.",
    load: async () => QUICK_NOTES_GUIDELINES_PROMPT,
  },
];

export function registerQuickNotePrompts(server: FastMCP<any>) {
  for (const prompt of quickNotePrompts) {
    server.addPrompt(prompt);
  }
}
