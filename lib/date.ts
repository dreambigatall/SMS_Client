export function toApiDate(value: unknown): string {
  if (value && typeof value === "object" && "format" in value) {
    const maybeDayjs = value as { format: (fmt: string) => string };
    return maybeDayjs.format("YYYY-MM-DD");
  }
  return String(value ?? "");
}
