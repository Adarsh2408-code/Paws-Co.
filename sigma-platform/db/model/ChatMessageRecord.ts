import { Model } from "@nozbe/watermelondb";
import { field, text } from "@nozbe/watermelondb/decorators";
import { CHAT_TABLE } from "../schema";

export default class ChatMessageRecord extends Model {
  static table = CHAT_TABLE;

  @text("owner_id") ownerId!: string;
  @text("peer_id") peerId!: string;
  @text("direction") direction!: string;
  @text("body") body!: string;
  @text("image_url") imageUrl?: string;
  @text("status") status?: string;
  @field("created_at") createdAt!: number;
  @text("sender_label") senderLabel?: string;
}
