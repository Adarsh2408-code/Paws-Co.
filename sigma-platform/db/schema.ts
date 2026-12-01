import { appSchema, tableSchema } from "@nozbe/watermelondb";

/**
 * On-device chat messages (1:1 and group use the same table; grouped by owner_id + peer_id).
 */
export const CHAT_TABLE = "chat_messages";

export const sigmaChatSchema = appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: CHAT_TABLE,
      columns: [
        { name: "owner_id", type: "string", isIndexed: true },
        { name: "peer_id", type: "string", isIndexed: true },
        { name: "direction", type: "string" },
        { name: "body", type: "string" },
        { name: "image_url", type: "string", isOptional: true },
        { name: "status", type: "string", isOptional: true },
        { name: "created_at", type: "number", isIndexed: true },
        { name: "sender_label", type: "string", isOptional: true },
      ],
    }),
  ],
});
