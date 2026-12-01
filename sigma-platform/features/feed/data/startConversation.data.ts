import type { StartConversationContact } from "../types/feed.types";

export const suggestedContacts: StartConversationContact[] = [
  { id: "sarah_jenkins", name: "Sarah Jenkins", username: "@sarah_creates", online: true, selectable: true },
  { id: "marcus_thorne", name: "Marcus Thorne", username: "@mthorne_studio", selectable: true },
];

export const followingContacts: StartConversationContact[] = [
  { id: "elena_rodriguez", name: "Elena Rodriguez", username: "@lenny_rod", online: true },
  { id: "david_chen", name: "David Chen", username: "@dchen.design" },
  { id: "sienna_miller", name: "Sienna Miller", username: "@sienna_captured" },
  { id: "julian_voss", name: "Julian Voss", username: "@jvoss_prime", online: true },
];
