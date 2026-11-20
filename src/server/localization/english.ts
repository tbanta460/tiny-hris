import { legacyText, legacyTemplates } from "./legacyEnglish";
import { legacyOverrides } from "./legacyOverrides";
const dictionary = { ...legacyText, ...legacyOverrides };

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const templates = legacyTemplates.map((rule) => ({
  ...rule,
  anchors: rule.before.filter((part) => part.trim().length >= 3),
  pattern: new RegExp("^" + rule.before.map(escape).join("([\\s\\S]*?)") + "$"),
}));
// Long phrases first; complete authored templates are preferred over fragments.
const phrases = Object.entries(dictionary)
  .filter(([before, after]) => before !== after && before.trim().length > 2)
  .sort((a, b) => b[0].length - a[0].length);
const cache = new Map<string, string>();
export function englishText(value: string, depth = 0): string {
  const cached = cache.get(value);
  if (cached !== undefined) return cached;
  const result = resolveEnglish(value, depth);
  if (cache.size >= 4096) cache.delete(cache.keys().next().value!);
  cache.set(value, result);
  return result;
}
function resolveEnglish(value: string, depth: number): string {
  if (Object.hasOwn(dictionary, value)) return dictionary[value];
  if (depth < 3)
    for (const rule of templates) {
      if (!rule.anchors.every((part) => value.includes(part))) continue;
      const match = rule.pattern.exec(value);
      if (match) {
        return rule.after.reduce(
          (result, part, index) =>
            result +
            (index ? englishText(match[index], depth + 1) : "") +
            englishText(part, depth + 1),
          "",
        );
      }
    }
  let result = value;
  for (const [before, after] of phrases) {
    if (result.includes(before))
      result = result.replace(
        new RegExp(
          (/^[\p{L}\p{N}]/u.test(before) ? "(?<![\\p{L}\\p{N}])" : "") +
            escape(before) +
            (/[\p{L}\p{N}]$/u.test(before) ? "(?![\\p{L}\\p{N}])" : ""),
          "gu",
        ),
        after,
      );
  }
  return result;
}

/** Translate old system-authored saves without changing identifiers or player names. */
export function englishPayload<T>(value: T): T {
  if (value instanceof Date) return value;
  if (typeof value === "string") return englishText(value) as T;
  if (Array.isArray(value))
    return value.map((item) => englishPayload(item)) as T;
  if (value && typeof value === "object") {
    const item = value as Record<string, unknown>;
    const story =
      item.storyId === "main" ||
      item.storyId === "rowan" ||
      item.kind === "story";
    return Object.fromEntries(
      Object.entries(item).map(([key, field]) => [
        key,
        key === "guildName" ||
        key === "username" ||
        key === "id" ||
        key.endsWith("Id") ||
        key.endsWith("Ids") ||
        key === "starterSeed" ||
        (story &&
          ["title", "body", "description", "briefing", "narrative"].includes(
            key,
          ))
          ? field
          : englishPayload(field),
      ]),
    ) as T;
  }
  return value;
}
