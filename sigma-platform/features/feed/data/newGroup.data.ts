import type { GroupContact } from "../types/feed.types";

export const newGroupContacts: GroupContact[] = [
  { id: "maya_sterling", name: "Maya Sterling", username: "@maya_st", online: true },
  { id: "jordan_patel", name: "Jordan Patel", username: "@j_patel" },
  { id: "leo_rossi", name: "Leo Rossi", username: "@leooo" },
  { id: "avery_cho", name: "Avery Cho", username: "@ave_cho" },
];

export const defaultSelectedGroupContactIds: string[] = ["maya_sterling", "jordan_patel", "leo_rossi"];
