"use client";

import { Avatar as UiAvatar, AvatarFallback, AvatarImage } from "@ui-sdk/react/avatar";

export type AvatarProps = {
  /** The person's name: gives the initials, and the photo's alt text. */
  name: string;
  src?: string | null;
  size?: "sm" | "md" | "lg";
};

export function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "")).toUpperCase();
}

/** A round photo, or the person's initials when there is none. Decorative next to the name. */
export function Avatar({ name, src, size = "md" }: AvatarProps) {
  return (
    <UiAvatar className="ui-avatar" data-size={size} aria-hidden="true">
      {src ? <AvatarImage src={src} alt="" /> : null}
      <AvatarFallback>{initialsOf(name)}</AvatarFallback>
    </UiAvatar>
  );
}
