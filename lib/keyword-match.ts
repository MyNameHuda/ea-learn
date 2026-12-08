/**
 * Pure client-safe whole-word keyword matcher used by both server auto-grading
 * (`lib/grading.ts`) and live essay keyword highlight badges (`AttemptDetail`).
 */
export function matchKeyword(text: string, keyword: string): boolean {
  if (!keyword.trim()) return false;
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(^|\\s|[.,!?;:])${escaped}($|\\s|[.,!?;:])`, "i");
  return regex.test(text);
}
