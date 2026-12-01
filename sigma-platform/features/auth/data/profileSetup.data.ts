import type { Interest } from "../types/auth.types";

export const defaultUsername = "sigma_creator";

export const defaultSelectedInterests: string[] = ["Graphic Design", "Typography", "Motion Design"];

export const profileInterests: Interest[] = [
  { id: "graphic-design", name: "Graphic Design", icon: "🎨" },
  { id: "3d-printing", name: "3D Printing", icon: "🧩" },
  { id: "typography", name: "Typography", icon: "🔤" },
  { id: "branding", name: "Branding", icon: "✨" },
  { id: "motion-design", name: "Motion Design", icon: "🎬" },
  { id: "product-print", name: "Product Print", icon: "📦" },
  { id: "photography", name: "Photography", icon: "📷" },
  { id: "illustration", name: "Illustration", icon: "✏️" },
  { id: "ui-ux", name: "UI/UX Design", icon: "🖥️" },
];
