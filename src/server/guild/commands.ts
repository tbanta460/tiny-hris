export type GuildCommand =
  | ["dispatch", string, string[]]
  | ["schedule", string, string]
  | ["equip", string, string | null]
  | [
      (
        | "recruit"
        | "rest"
        | "examine"
        | "partner"
        | "rename"
        | "startChapter"
        | "playStory"
        | "nextStory"
        | "coverLocation"
      ),
      string,
    ]
  | ["repair" | "expand" | "readReports" | "nextDay" | "reset"];

function isId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 100;
}

function isCommand(input: unknown): input is GuildCommand {
  if (!Array.isArray(input)) return false;
  const [action, first, second] = input;
  switch (action) {
    case "dispatch":
      return (
        input.length === 3 &&
        isId(first) &&
        Array.isArray(second) &&
        second.length >= 1 &&
        second.length <= 4 &&
        second.every(isId)
      );
    case "schedule":
      return input.length === 3 && isId(first) && isId(second);
    case "equip":
      return (
        input.length === 3 && isId(first) && (second === null || isId(second))
      );
    case "rename":
      return (
        input.length === 2 &&
        typeof first === "string" &&
        first.length <= 30 &&
        !!first.trim()
      );
    case "recruit":
    case "rest":
    case "examine":
    case "partner":
    case "startChapter":
    case "coverLocation":
      return input.length === 2 && isId(first);
    case "playStory":
    case "nextStory":
      return input.length === 2 && (first === "main" || first === "rowan");
    case "repair":
    case "expand":
    case "readReports":
    case "nextDay":
    case "reset":
      return input.length === 1;
    default:
      return false;
  }
}

export function parseGuildMutation(input: unknown) {
  if (
    !input ||
    typeof input !== "object" ||
    !("revision" in input) ||
    !("command" in input)
  )
    return null;
  const { revision, command } = input;
  if (
    typeof revision !== "number" ||
    !Number.isSafeInteger(revision) ||
    revision < 0 ||
    !isCommand(command)
  )
    return null;
  return { revision, command };
}
