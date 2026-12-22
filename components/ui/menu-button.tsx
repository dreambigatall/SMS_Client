"use client";

import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu";
import type { ReactNode } from "react";

export type MenuChoice<V extends string> = { value: V; label: string };

export type MenuButtonProps<V extends string> = {
  /** The button's content. */
  children: ReactNode;
  choices: MenuChoice<V>[];
  onChoose: (value: V) => void;
  className?: string;
};

/** A button that opens a short list of actions, e.g. "Add question" and its types. */
export function MenuButton<V extends string>({ children, choices, onChoose, className }: MenuButtonProps<V>) {
  return (
    <Menu>
      <MenuTrigger className={className ? `ui-menu-button ${className}` : "ui-menu-button"}>{children}</MenuTrigger>
      <MenuContent className="ui-menu">
        {choices.map((choice) => (
          <MenuItem key={choice.value} value={choice.value} onSelect={() => onChoose(choice.value)}>
            {choice.label}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}
