import { queryOptions } from "@tanstack/react-query";
import { api } from "../lib/api-client";

export const permissionKeys = {
  all: ["permissions"] as const,
  catalog: ["permissions", "catalog"] as const,
};

/** Matches `GET /permissions` rows (ids align with `permissionIds` on POST /roles). */
export type PermissionApiRow = {
  id: string;
  key: string;
  description?: string | null;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
};

/** Normalized row for the UI checkbox list. */
export type PermissionRow = {
  id: string;
  key: string;
  description?: string | null;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
};

/** Human-readable label: never the UUID. Prefer description if set, else formatted key. */
export function getPermissionLabel(row: PermissionRow): string {
  const d = row.description?.trim();
  if (d) return d;
  return formatPermissionKey(row.key);
}

/** Turn `manage_roles` into “manage roles” style (sentence case from slug). */
export function formatPermissionKey(key: string): string {
  if (!key) return "";
  return key.replace(/_/g, " ");
}

function mergePermissionMaps(maps: Map<string, string>[]): PermissionRow[] {
  const merged = new Map<string, string>();
  for (const m of maps) {
    for (const [id, label] of m) merged.set(id, label);
  }
  return Array.from(merged, ([id, key]) => ({
    id,
    key,
    description: null,
  })).sort((a, b) => a.key.localeCompare(b.key));
}

function addPermissionRow(
  m: Map<string, string>,
  id: string | undefined,
  label: string,
): void {
  if (!id) return;
  m.set(id, label);
}

function extractFromPermissionArray(
  m: Map<string, string>,
  perms: unknown[] | undefined,
): void {
  if (!Array.isArray(perms)) return;
  for (const p of perms) {
    if (!p || typeof p !== "object") continue;
    const row = p as Record<string, unknown>;
    const id =
      (row.id as string | undefined) ??
      (row.permissionId as string | undefined);
    const nested =
      row.permission && typeof row.permission === "object"
        ? (row.permission as { id?: string; name?: string; slug?: string; key?: string })
        : undefined;
    const resolvedId = id ?? nested?.id;
    const label =
      (typeof row.key === "string" && row.key) ||
      (typeof row.name === "string" && row.name) ||
      (typeof row.slug === "string" && row.slug) ||
      nested?.key ||
      nested?.name ||
      nested?.slug ||
      resolvedId ||
      "";
    addPermissionRow(m, resolvedId, label || resolvedId || "");
  }
}

function extractPermissionsFromRoleDetail(detail: unknown): Map<string, string> {
  const m = new Map<string, string>();
  if (!detail || typeof detail !== "object") return m;
  const o = detail as Record<string, unknown>;
  extractFromPermissionArray(m, o.permissions as unknown[] | undefined);
  extractFromPermissionArray(m, o.rolePermissions as unknown[] | undefined);
  return m;
}

function normalizePermissionsResponse(data: PermissionApiRow[]): PermissionRow[] {
  return data.map((p) => ({
    id: p.id,
    key: p.key ?? "",
    description: p.description ?? null,
    status: p.status,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  }));
}

/**
 * 1) `GET /permissions` (Bearer token; requires `manage_roles` on backend).
 * 2) Fallback: merge permission-like arrays from each `GET /roles/:id`.
 */
export const permissionCatalogQueryOptions = () =>
  queryOptions({
    queryKey: permissionKeys.catalog,
    queryFn: async (): Promise<PermissionRow[]> => {
      try {
        const { data } = await api.get<PermissionApiRow[]>("/permissions");
        if (Array.isArray(data) && data.length > 0) {
          return normalizePermissionsResponse(data).sort((a, b) =>
            a.key.localeCompare(b.key),
          );
        }
      } catch {
        /* fall through */
      }

      const { data: roles } = await api.get<unknown[] | undefined>("/roles");
      if (!Array.isArray(roles) || roles.length === 0) return [];

      const maps = await Promise.all(
        roles.map(async (r) => {
          const id = (r as { id?: string })?.id;
          if (!id) return new Map<string, string>();
          try {
            const { data: detail } = await api.get<unknown>(`/roles/${id}`);
            return extractPermissionsFromRoleDetail(detail);
          } catch {
            return new Map<string, string>();
          }
        }),
      );

      return mergePermissionMaps(maps);
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
