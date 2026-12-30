export const CATEGORIES = ["skill", "interest", "project", "experience", "goal"] as const;
export type Category = (typeof CATEGORIES)[number];
export interface ExtractedItem { category: Category; value: string; action?: "add" | "remove"; }
