"use client";

import { SelectField } from "@/components/ui";
import type { LinkedChild } from "@/lib/session-user";
import { getSessionUser } from "@/store/uistate/user-session";
import { parentChildrenQueryOptions } from "@/store/serverstate/server/parent-portal/queries";
import { useQuery } from "@tanstack/react-query";
import { startTransition, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "parent-portal:selected-child-id";

export function getStoredChildId() {
  if (typeof window === "undefined") return undefined;
  return window.localStorage.getItem(STORAGE_KEY) ?? undefined;
}

export function setStoredChildId(childId: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, childId);
}

function childLabel(child: LinkedChild) {
  const name =
    `${child.firstName ?? ""} ${child.lastName ?? ""}`.trim() ||
    child.admissionNumber ||
    child.id;
  return child.admissionNumber ? `${name} (${child.admissionNumber})` : name;
}

export function useSelectedChild() {
  const [selectedChildId, setSelectedChildId] = useState<string>();
  const childrenQuery = useQuery(parentChildrenQueryOptions());

  const sessionChildren = useMemo(
    () => getSessionUser()?.children ?? [],
    [],
  );

  const children = useMemo(() => {
    if (childrenQuery.data?.length) return childrenQuery.data;
    return sessionChildren;
  }, [childrenQuery.data, sessionChildren]);

  useEffect(() => {
    startTransition(() => {
      const stored = getStoredChildId();
      if (stored && children.some((child) => child.id === stored)) {
        setSelectedChildId(stored);
        return;
      }
      if (children.length === 1) {
        setSelectedChildId(children[0].id);
        setStoredChildId(children[0].id);
      } else if (children.length > 0 && !selectedChildId) {
        setSelectedChildId(children[0].id);
      }
    });
  }, [children, selectedChildId]);

  const selectedChild = children.find((child) => child.id === selectedChildId);

  const selectChild = (childId: string) => {
    setSelectedChildId(childId);
    setStoredChildId(childId);
  };

  return {
    children,
    selectedChildId,
    selectedChild,
    selectChild,
    isLoading: childrenQuery.isPending,
  };
}

export function ParentChildPicker({
  value,
  onChange,
}: {
  value?: string;
  onChange: (childId: string) => void;
}) {
  const { children, isLoading } = useSelectedChild();

  if (children.length <= 1) return null;

  return (
    <div className="parent-child-picker">
      <SelectField
        label="Child"
        placeholder={isLoading ? "Loading children…" : "Choose a child"}
        value={value ?? null}
        options={children.map((child) => ({
          value: child.id,
          label: childLabel(child),
        }))}
        onValueChange={(next) => {
          if (next) onChange(next);
        }}
      />
    </div>
  );
}

export function childDisplayName(child?: LinkedChild | null) {
  if (!child) return "Child";
  return childLabel(child);
}
