import type { PermissionRow } from "@/store/serverstate/server/permissions/queries";

export type PermissionAction = "view" | "edit" | "delete";

export type PermissionModuleRow = {
  id: string;
  label: string;
  view: boolean;
  edit: boolean;
  delete: boolean;
};

const MODULES: { id: string; label: string; test: RegExp }[] = [
  {
    id: "students",
    label: "Students Database",
    test: /student/i,
  },
  {
    id: "finance",
    label: "Finance & Billing",
    test: /finance|billing|fee|payroll|payment/i,
  },
  {
    id: "academics",
    label: "Academics & Grading",
    test:
      /academic|grade|exam|subject|section|class_level|classlevel|enroll|attendance|curriculum|term|year|stream|homeroom|teacher_assignment/i,
  },
  {
    id: "access",
    label: "Users & Security",
    test: /role|invite|approve_user|user/i,
  },
  {
    id: "system",
    label: "System Settings",
    test: /result.rule|setting|manage_role/i,
  },
];

export function classifyPermissionAction(key: string): PermissionAction | null {
  const k = key.toLowerCase();
  if (k.startsWith("view_") || k === "view_gradebook" || k === "view_exam_scores") {
    return "view";
  }
  if (k.startsWith("delete_") || k.includes("_delete")) {
    return "delete";
  }
  if (
    k.startsWith("create_") ||
    k.startsWith("edit_") ||
    k.startsWith("manage_") ||
    k.startsWith("enter_") ||
    k.startsWith("take_") ||
    k.startsWith("approve_") ||
    k.startsWith("generate_")
  ) {
    return "edit";
  }
  return null;
}

function moduleForKey(key: string): string | null {
  const k = key.toLowerCase();
  for (const mod of MODULES) {
    if (mod.test.test(k)) return mod.id;
  }
  return "system";
}

export function buildPermissionModuleMatrix(
  catalog: PermissionRow[],
  assignedPermissionIds: Set<string>,
): PermissionModuleRow[] {
  const assignedKeys = new Set(
    catalog
      .filter((p) => assignedPermissionIds.has(p.id))
      .map((p) => p.key.toLowerCase())
      .filter(Boolean),
  );

  const rows = new Map<string, PermissionModuleRow>();
  for (const mod of MODULES) {
    rows.set(mod.id, {
      id: mod.id,
      label: mod.label,
      view: false,
      edit: false,
      delete: false,
    });
  }

  for (const permission of catalog) {
    const key = permission.key.toLowerCase();
    if (!key) continue;
    const moduleId = moduleForKey(key);
    if (!moduleId) continue;
    const action = classifyPermissionAction(key);
    if (!action) continue;
    const row = rows.get(moduleId);
    if (!row) continue;
    if (assignedKeys.has(key)) {
      row[action] = true;
    }
  }

  return MODULES.map((mod) => rows.get(mod.id)!);
}

export function extractPermissionIdsFromRoleDetail(detail: unknown): string[] {
  if (!detail || typeof detail !== "object") return [];
  const ids = new Set<string>();
  const o = detail as Record<string, unknown>;

  const arrays = [o.permissions, o.rolePermissions];
  for (const arr of arrays) {
    if (!Array.isArray(arr)) continue;
    for (const item of arr) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      const nested =
        row.permission && typeof row.permission === "object"
          ? (row.permission as Record<string, unknown>)
          : null;
      const id = String(
        row.id ?? row.permissionId ?? nested?.id ?? "",
      ).trim();
      if (id) ids.add(id);
    }
  }

  return Array.from(ids);
}
