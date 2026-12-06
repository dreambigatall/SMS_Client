import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { palette } from "@/lib/theme";

const css = readFileSync(join(process.cwd(), "design", "tokens.css"), "utf8");

function cssColor(name: string) {
  const match = css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})\\s*;`, "i"));
  return match?.[1].toLowerCase();
}

const PAIRS: [cssName: string, paletteKey: keyof typeof palette][] = [
  ["primary", "primary"],
  ["primary-strong", "primaryStrong"],
  ["primary-pressed", "primaryPressed"],
  ["secondary", "secondary"],
  ["tertiary", "tertiary"],
  ["light", "light"],
  ["subtle", "subtle"],
  ["sidebar", "sidebar"],
  ["sidebar-hover", "sidebarHover"],
  ["page", "surface"],
  ["text", "onSurface"],
  ["muted", "onSurfaceVariant"],
  ["line", "border"],
  ["line-strong", "lineStrong"],
  ["error", "error"],
  ["success", "success"],
  ["warning", "warning"],
];

test.each(PAIRS)("tokens.css --%s matches palette.%s in lib/theme.ts", (cssName, key) => {
  expect(cssColor(cssName)).toBe(palette[key].toLowerCase());
});

test("tokens.css uses no Tailwind theme names, which would resize Tailwind's utilities", () => {
  expect(css).not.toMatch(/--(text|radius|shadow|color|font|spacing)-[\w-]+\s*:/);
});
