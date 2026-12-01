import type { ShareContact } from "../types/feed.types";

export const shareContacts: ShareContact[] = [
  {
    id: "elena",
    name: "Elena Rossi",
    handle: "@elena_curates",
    avatar:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuC-fmAQwh9Z3OsicR0ry0_qpv54qM6g4QgDl_EioSpiM81bxXymYwNOwv1UvDhmOx7FH63xltD4YtN_w4AKWlxezQk4UQVtPP1UORpYiNnQuR8tMVfjlafh_uCZmg2KAmo85QnUfkve4lQzqjD3VjWJx_QBEoa57S2B7syDxT6ABihyO2bIKI6OoSFAfXq-KaHQeR7yi-v3bzwgGvmOrrrOh4-kuGcAoHYjyOk96gyaX7RK_RbLVCRdkNZj0lD8LIIZ_l4uVbJXpLRJ",
    online: true,
  },
];

export const shareActions: Array<{ label: string; icon: string }> = [
  { label: "Copy Link", icon: "🔗" },
  { label: "WhatsApp", icon: "💬" },
  { label: "Messenger", icon: "➤" },
  { label: "Stories", icon: "🕘" },
  { label: "More", icon: "⋯" },
];
