import { Database } from "@nozbe/watermelondb";
import SQLiteAdapter from "@nozbe/watermelondb/adapters/sqlite";
import { Platform } from "react-native";
import { sigmaChatSchema } from "./schema";
import { sigmaMigrations } from "./migrations";
import ChatMessageRecord from "./model/ChatMessageRecord";

let db: Database | null = null;

/**
 * Watermelon + SQLite. Requires a native build (`npx expo prebuild` + dev client);
 * not available in Expo Go.
 */
export function getSigmaDatabase(): Database {
  if (Platform.OS === "web") {
    throw new Error("WatermelonDB is not used on web; use ChatStorage (AsyncStorage) instead.");
  }
  if (!db) {
    const adapter = new SQLiteAdapter({
      schema: sigmaChatSchema,
      migrations: sigmaMigrations,
      dbName: "sigma_chat",
      jsi: Platform.OS === "ios",
      onSetUpError: (error) => {
        console.warn("[SigmaDB] setup error:", error);
      },
    });
    db = new Database({
      adapter,
      modelClasses: [ChatMessageRecord],
    });
  }
  return db;
}

export function resetSigmaDatabaseForTests(): void {
  db = null;
}
