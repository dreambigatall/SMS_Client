"use client";

import { CloseOutlined } from "@ant-design/icons";
import { Input } from "@ui-sdk/react/input";
import { useState } from "react";

export type TagInputProps = {
  value?: string[];
  onChange?: (value: string[]) => void;
  /** Names the box when no label points at it by `id`. */
  "aria-label"?: string;
  id?: string;
  placeholder?: string;
  /** What one entry is called, for "Remove tag algebra". */
  noun?: string;
  /** A comma ends an entry too. Leave off when an entry may contain one ("1,000"). */
  splitOnComma?: boolean;
  /** Entries offered as buttons under the box; ones already added are left out. */
  suggestions?: string[];
  max?: number;
  maxLength?: number;
  disabled?: boolean;
};

/**
 * Several short texts: tags, accepted answers. Enter adds what is typed, and so does
 * leaving the box; Backspace in an empty box takes the last one away.
 */
export function TagInput({
  value = [],
  onChange,
  id,
  placeholder,
  noun = "tag",
  splitOnComma = false,
  suggestions = [],
  max = Infinity,
  maxLength,
  disabled,
  ...aria
}: TagInputProps) {
  const [text, setText] = useState("");
  const full = value.length >= max;

  const add = (raw: string) => {
    const parts = (splitOnComma ? raw.split(",") : [raw]).map((part) => part.trim()).filter(Boolean);
    const next = [...new Set([...value, ...parts])].slice(0, max);
    if (next.length !== value.length) onChange?.(next);
    setText("");
  };

  const offered = full || disabled ? [] : suggestions.filter((s) => !value.includes(s)).slice(0, 8);

  return (
    <div className="ui-tags">
      {value.length ? (
        <ul className="ui-tag-list">
          {value.map((entry) => (
            <li key={entry} className="ui-tag">
              <span>{entry}</span>
              {disabled ? null : (
                <button
                  type="button"
                  className="ui-tag-remove"
                  aria-label={`Remove ${noun} ${entry}`}
                  onClick={() => onChange?.(value.filter((v) => v !== entry))}
                >
                  <CloseOutlined aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {full ? null : (
        <Input
          id={id}
          className="ui-fill"
          placeholder={placeholder}
          disabled={disabled}
          maxLength={maxLength}
          value={text}
          onValueChange={(next) => {
            if (splitOnComma && next.includes(",")) add(next);
            else setText(next);
          }}
          onKeyDown={(event) => {
            // Enter also confirms a word in an input method (Amharic keyboards): leave that one alone.
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              add(text);
            } else if (event.key === "Backspace" && !text && value.length) {
              onChange?.(value.slice(0, -1));
            }
          }}
          onBlur={() => add(text)}
          {...aria}
        />
      )}
      {offered.length ? (
        <div className="ui-tag-offers">
          <span>Used before:</span>
          {offered.map((entry) => (
            <button key={entry} type="button" className="ui-tag-offer" onClick={() => add(entry)}>
              {entry}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
