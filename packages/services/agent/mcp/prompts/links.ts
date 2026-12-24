import { type InputPrompt, FastMCP } from "fastmcp";

export const LINKS_GUIDELINES_PROMPT = `# Link Management System Guidelines
Guide for saving, organizing, searching, and managing web links via MCP tools.

## 1. Core Capabilities
1. Duplicate Detection: URLs are normalized by stripping tracking parameters (\`utm_*\`, \`fbclid\`, \`gclid\`, \`ref\`, hashes, trailing slashes, and default ports). Always call \`links_check_duplicate\` or expect a conflict if a link is already saved.
2. Auto-Fetched Metadata: \`links_create_link\` automatically fetches title, description, favicon, and preview image unless manual overrides are supplied. Manual fields always override fetched metadata.
3. Organization: Links can be grouped into Collections (folders) and labeled with lowercase Tags (auto-created on save if missing).
4. Favorites: Links support an \`isFavorite\` flag for quick access.
5. Full Search: \`links_list_links\` searches across title, URL, domain, description, tag names, and the user's personal note.

## 2. Available Tools (\`links_*\`)
- Workspace: \`links_get_workspace\`
- Search & Read: \`links_list_links\`, \`links_get_link_by_id\`, \`links_fetch_metadata\`, \`links_check_duplicate\`
- Mutate Links: \`links_create_link\`, \`links_update_link\`, \`links_refresh_metadata\`, \`links_toggle_favorite\`, \`links_delete_link\`
- Collections: \`links_list_collections\`, \`links_create_collection\`, \`links_update_collection\`, \`links_delete_collection\`
- Tags: \`links_list_tags\`, \`links_create_tag\`, \`links_update_tag\`, \`links_delete_tag\`

## 3. Best Practices
- Call \`links_get_workspace\` first when organizing across existing collections or tags so you reuse existing IDs and tag names.
- Always confirm with the user before deleting links or collections if the target is ambiguous.
`;

export const linkPrompts: InputPrompt[] = [
  {
    name: "links_guidelines",
    description:
      "Guidelines for saving, deduplicating, organizing, searching, and managing links in the Link Management system.",
    load: async () => LINKS_GUIDELINES_PROMPT,
  },
];

export function registerLinkPrompts(server: FastMCP<any>) {
  for (const prompt of linkPrompts) {
    server.addPrompt(prompt);
  }
}
