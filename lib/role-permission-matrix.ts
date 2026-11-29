import type { PermissionRow } from "@/store/serverstate/server/permissions/queries";

export type PermissionAction = "view" | "edit" | "delete";

export type PermissionModuleRow = {
  id: string;
  label: string;
  view: boolean;
  edit: boolean;
  delete: boolean;
};

type ModuleDef = {
  id: string;
  label: string;
  test: (key: string) => boolean;
};

const MODULE_DEFS: ModuleDef[] = [
  {
    id: "students",
    label: "Students Database",
    test: (k) => /student|admission/i.test(k),
  },
  {
    id: "users",
    label: "Users & Invites",
    test: (k) =>
      /user|invite|approve_user|pending/i.test(k) && !/student/i.test(k),
  },
  {
    id: "academics",
    label: "Academics & Grading",
    test: (k) =>
      /academic|class_level|section|subject|enroll|attendance|grade|exam|result|teacher|homeroom|stream|term|year|calendar|staff/i.test(
        k,
      ),
  },
  {
    id: "system",
    label: "System Settings",
    test: (k) => /role|permission|setting|config|school/i.test(k),
  },
];

function classifyAction(key: string): PermissionAction | null {
  const k = key.toLowerCase();
  if (
    k.startsWith("view_") ||
    k === "view_gradebook" ||
    k === "view_exam_scores" ||
    k === "view_result_rules" ||
    k === "view_attendance"
  ) {
    return "view";
  }
  if (k.startsWith("delete_")) {
    return "delete";
  }
  if (
    k.startsWith("manage_") ||
    k.startsWith("edit_") ||
    k.startsWith("create_") ||
    k.startsWith("enter_") ||
    k.startsWith("take_") ||
    k.startsWith("approve_") ||
    k.startsWith("generate_")
  ) {
    return "edit";
  }
  return null;
}

function moduleForKey(key: string): string {
  const k = key.toLowerCase();
  for (const mod of MODULE_DEFS) {
    if (mod.test(k)) return mod.id;
  }
  return "other";
}

/** Build matrix rows for the selected role from catalog + assigned permission ids. */
export function buildPermissionModuleRows(
  catalog: PermissionRow[],
  assignedIds: Set<string>,
): PermissionModuleRow[] {
  const buckets = new Map<
    string,
    { label: string; view: boolean; edit: boolean; delete: boolean }
  >();

  for (const mod of MODULE_DEFS) {
    buckets.set(mod.id, {
      label: mod.label,
      view: false,
      edit: false,
      delete: false,
    });
  }

  for (const perm of catalog) {
    if (!assignedIds.has(perm.id)) continue;
    const key = perm.key?.trim();
    if (!key) continue;

    const modId = moduleForKey(key);
    if (modId === "other") continue;

    const action = classifyAction(key);
    const bucket = buckets.get(modId);
    if (!bucket || !action) continue;
    bucket[action] = true;
  }

  return MODULE_DEFS.map((mod) => {
    const b = buckets.get(mod.id)!;
    return {
      id: mod.id,
      label: b.label,
      view: b.view,
      edit: b.edit,
      delete: b.delete,
    };
  });
}

export function extractPermissionIdsFromRoleDetail(
  detail: unknown,
): string[] {
  if (!detail || typeof detail !== "object") return [];
  const o = detail as Record<string, unknown>;
  const ids: string[] = [];

  const arrays = [o.permissions, o.rolePermissions] as unknown[];
  for (const arr of arrays) {
    if (!Array.isArray(arr)) continue;
    for (const p of arr) {
      if (!p || typeof p !== "object") continue;
      const row = p as Record<string, unknown>;
      const nested =
        row.permission && typeof row.permission === "object"
          ? (row.permission as { id?: string })
          : undefined;
      const id = String(
        row.id ?? row.permissionId ?? nested?.id ?? "",
      ).trim();
      if (id) ids.push(id);
    }
  }

  return [...new Set(ids)];
}

export function countUsersForRole(
  users: { roleIds?: string[]; roles?: { id: string }[] }[],
  roleId: string,
): number {
  return users.filter((user) => {
    if (user.roleIds?.includes(roleId)) return true;
    return user.roles?.some((r) => r.id === roleId) ?? false;
  }).length;
}
