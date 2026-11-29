"use client";

import "./roles-page.css";
import { DirectoryTable } from "@/components/dashboard/styled-directory-table";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  buildPermissionModuleRows,
  countUsersForRole,
  extractPermissionIdsFromRoleDetail,
  type PermissionModuleRow,
} from "@/lib/role-permission-matrix";
import {
  getPermissionLabel,
  permissionCatalogQueryOptions,
  permissionKeys,
  type PermissionRow,
} from "@/store/serverstate/server/permissions/queries";
import {
  useCreateRole,
  useDeleteRole,
  usePatchRole,
} from "@/store/serverstate/server/roles/mutation";
import {
  roleDetailQueryOptions,
  roleKeys,
  rolesListQueryOptions,
} from "@/store/serverstate/server/roles/queries";
import { getListData } from "@/store/serverstate/server/lib/types";
import { usersListQueryOptions } from "@/store/serverstate/server/users/queries";
import {
  BankOutlined,
  BorderOutlined,
  BookOutlined,
  CheckSquareFilled,
  FolderOutlined,
  PlusOutlined,
  ReadOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  TeamOutlined,
  UserOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  App,
  Button,
  Checkbox,
  Form,
  Input,
  Modal,
  Spin,
  Tooltip,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { useEffect, useMemo, useState } from "react";

type RoleRow = {
  id: string;
  name: string;
  description?: string;
  isSystem?: boolean;
};

const PROTECTED_ROLE_NAMES = /^super admin$|^teachers$/i;

function normalizeRole(raw: Record<string, unknown>): RoleRow | null {
  const id = String(raw.id ?? "").trim();
  const name = String(raw.name ?? "").trim();
  if (!id || !name) return null;

  const description = String(raw.description ?? "").trim();

  return {
    id,
    name,
    description: description || undefined,
    isSystem: Boolean(raw.isSystem ?? raw.is_system ?? raw.isDefault),
  };
}

function parseRoles(payload: unknown): RoleRow[] {
  return getListData<Record<string, unknown>>(payload)
    .map((row) => normalizeRole(row))
    .filter((row): row is RoleRow => Boolean(row));
}

function isProtectedRole(role: RoleRow) {
  return role.isSystem || PROTECTED_ROLE_NAMES.test(role.name);
}

function roleListIcon(name: string) {
  if (/admin/i.test(name)) return SafetyCertificateOutlined;
  if (/teacher/i.test(name)) return ReadOutlined;
  if (/account/i.test(name)) return BankOutlined;
  if (/registrar/i.test(name)) return FolderOutlined;
  return TeamOutlined;
}

function moduleIcon(moduleId: string) {
  switch (moduleId) {
    case "students":
      return TeamOutlined;
    case "users":
      return UserOutlined;
    case "academics":
      return BookOutlined;
    case "system":
      return SettingOutlined;
    default:
      return WalletOutlined;
  }
}

function CheckCell({ enabled }: { enabled: boolean }) {
  return enabled ? (
    <CheckSquareFilled className="roles-page__check-on" aria-label="Granted" />
  ) : (
    <BorderOutlined className="roles-page__check-off" aria-label="Not granted" />
  );
}

const matrixColumns: ColumnsType<PermissionModuleRow> = [
  {
    title: "Module Area",
    dataIndex: "label",
    key: "module",
    width: "40%",
    render: (label: string, row) => {
      const Icon = moduleIcon(row.id);
      return (
        <div className="roles-page__module-cell">
          <Icon className="roles-page__module-icon" />
          <span className="roles-page__module-label">{label}</span>
        </div>
      );
    },
  },
  {
    title: "View",
    key: "view",
    align: "center",
    width: "20%",
    render: (_, row) => <CheckCell enabled={row.view} />,
  },
  {
    title: "Edit",
    key: "edit",
    align: "center",
    width: "20%",
    render: (_, row) => <CheckCell enabled={row.edit} />,
  },
  {
    title: "Delete",
    key: "delete",
    align: "center",
    width: "20%",
    render: (_, row) => <CheckCell enabled={row.delete} />,
  },
];

type RoleFormValues = {
  name: string;
  description?: string;
  permissionIds?: string[];
};

function RolePermissionFields({
  permissionOptions,
}: {
  permissionOptions: PermissionRow[];
}) {
  return (
    <Form.Item
      name="permissionIds"
      label="Permissions"
      rules={[{ required: true, message: "Pick at least one" }]}
    >
      <Checkbox.Group
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 8,
          maxHeight: 280,
          overflowY: "auto",
          padding: 12,
          border: "1px solid var(--rp-outline-variant)",
          borderRadius: 8,
          background: "var(--rp-surface-container-lowest)",
        }}
      >
        {permissionOptions.map((permission) => {
          const label = getPermissionLabel(permission);
          const desc = permission.description?.trim();
          const tooltip =
            desc && label === desc
              ? permission.key
              : desc && label !== desc
                ? desc
                : permission.key || undefined;
          return (
            <Checkbox key={permission.id} value={permission.id}>
              <Tooltip title={tooltip}>
                <span>{label}</span>
              </Tooltip>
            </Checkbox>
          );
        })}
      </Checkbox.Group>
    </Form.Item>
  );
}

export function RolesWorkspace() {
  const { message, modal } = App.useApp();
  const qc = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [selectedRoleId, setSelectedRoleId] = useState<string>();
  const [createForm] = Form.useForm<RoleFormValues>();
  const [editForm] = Form.useForm<RoleFormValues>();

  const rolesQuery = useQuery(rolesListQueryOptions({ page: 1, limit: 100 }));
  const catalogQuery = useQuery(permissionCatalogQueryOptions());
  const usersQuery = useQuery(usersListQueryOptions({ page: 1, limit: 500 }));

  const createRole = useCreateRole();
  const patchRole = usePatchRole();
  const deleteRole = useDeleteRole();

  const roles = useMemo(
    () => parseRoles(rolesQuery.data),
    [rolesQuery.data],
  );

  const permissionOptions: PermissionRow[] = useMemo(
    () => catalogQuery.data ?? [],
    [catalogQuery.data],
  );

  const users = useMemo(() => {
    const data = usersQuery.data?.data ?? [];
    return data.map((row) => ({
      roleIds: Array.isArray(row.roleIds)
        ? (row.roleIds as string[])
        : undefined,
      roles: Array.isArray(row.roles)
        ? (row.roles as { id: string }[])
        : undefined,
    }));
  }, [usersQuery.data]);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId),
    [roles, selectedRoleId],
  );

  const roleDetailQuery = useQuery({
    ...roleDetailQueryOptions(selectedRoleId ?? ""),
    enabled: Boolean(selectedRoleId),
  });

  useEffect(() => {
    if (roles.length === 0) {
      setSelectedRoleId(undefined);
      return;
    }
    if (!selectedRoleId || !roles.some((r) => r.id === selectedRoleId)) {
      setSelectedRoleId(roles[0].id);
    }
  }, [roles, selectedRoleId]);

  const assignedPermissionIds = useMemo(() => {
    const ids = extractPermissionIdsFromRoleDetail(roleDetailQuery.data);
    return new Set(ids);
  }, [roleDetailQuery.data]);

  const matrixRows = useMemo(
    () => buildPermissionModuleRows(permissionOptions, assignedPermissionIds),
    [permissionOptions, assignedPermissionIds],
  );

  const userCount = selectedRoleId
    ? countUsersForRole(users, selectedRoleId)
    : 0;

  const canPickPermissions = permissionOptions.length > 0;
  const catalogEmpty =
    !catalogQuery.isPending &&
    !catalogQuery.isFetching &&
    permissionOptions.length === 0;
  const protectedSelected = selectedRole
    ? isProtectedRole(selectedRole)
    : false;

  const openEditModal = () => {
    if (!selectedRole || protectedSelected) return;
    const ids = extractPermissionIdsFromRoleDetail(roleDetailQuery.data);
    editForm.setFieldsValue({
      name: selectedRole.name,
      description: selectedRole.description,
      permissionIds: ids,
    });
    setEditOpen(true);
  };

  const confirmDelete = (role: RoleRow) => {
    if (isProtectedRole(role)) {
      message.warning("This role cannot be deleted.");
      return;
    }

    modal.confirm({
      title: "Delete this role?",
      content: `Remove "${role.name}" and unassign it from users who have it.`,
      okText: "Delete",
      okType: "danger",
      cancelText: "Cancel",
      onOk: async () => {
        try {
          await deleteRole.mutateAsync(role.id);
          message.success("Role removed.");
          setEditOpen(false);
          void qc.invalidateQueries({ queryKey: roleKeys.all });
          void qc.invalidateQueries({ queryKey: permissionKeys.catalog });
        } catch (error) {
          message.error(getApiErrorMessage(error, "Could not delete."));
        }
      },
    });
  };

  return (
    <div className="roles-page">
      <div className="roles-page__header-row">
        <div>
          <h1 className="roles-page__title">Roles &amp; Permissions</h1>
          <p className="roles-page__subtitle">
            Manage access control and define security policies across the
            institution.
          </p>
        </div>
        <button
          type="button"
          className="roles-page__btn-primary"
          disabled={catalogEmpty}
          onClick={() => setCreateOpen(true)}
        >
          <PlusOutlined />
          Create New Role
        </button>
      </div>

      {catalogQuery.isError ? (
        <div className="roles-page__alert roles-page__alert--error" role="alert">
          <strong>Could not load permission catalog.</strong>{" "}
          {getApiErrorMessage(catalogQuery.error, "Check your network or API.")}
        </div>
      ) : null}

      {catalogEmpty && !catalogQuery.isError ? (
        <div className="roles-page__alert roles-page__alert--info" role="status">
          No permissions loaded yet. Ensure your account has{" "}
          <code>manage_roles</code> to call <code>GET /permissions</code>.
        </div>
      ) : null}

      <div className="roles-page__bento">
        <aside className="roles-page__roles-panel">
          <div className="roles-page__roles-card">
            <div className="roles-page__roles-card-head">
              <h3>System roles</h3>
            </div>
            <div className="roles-page__roles-list">
              {rolesQuery.isLoading && roles.length === 0 ? (
                <div className="roles-page__roles-empty">
                  <Spin />
                </div>
              ) : rolesQuery.isError ? (
                <p className="roles-page__roles-empty">
                  {getApiErrorMessage(rolesQuery.error, "Could not load roles.")}
                </p>
              ) : roles.length === 0 ? (
                <p className="roles-page__roles-empty">
                  No roles yet. Create your first role to get started.
                </p>
              ) : (
                roles.map((role) => {
                  const active = role.id === selectedRoleId;
                  const protectedRole = isProtectedRole(role);
                  const Icon = roleListIcon(role.name);
                  return (
                    <button
                      key={role.id}
                      type="button"
                      className={[
                        "roles-page__role-item",
                        active ? "roles-page__role-item--active" : "",
                        protectedRole ? "roles-page__role-item--muted" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      onClick={() => setSelectedRoleId(role.id)}
                    >
                      <Icon className="roles-page__role-icon" />
                      <div>
                        <p className="roles-page__role-name">{role.name}</p>
                        <p className="roles-page__role-desc">
                          {role.description ??
                            (protectedRole
                              ? "Built-in role for your school."
                              : "Custom role — select to view permissions.")}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </aside>

        <section className="roles-page__detail-panel">
          <div className="roles-page__detail-card">
            {!selectedRole ? (
              <p className="roles-page__detail-placeholder">
                Select a role to view its permission matrix.
              </p>
            ) : (
              <>
                <div className="roles-page__detail-head">
                  <div>
                    <h2 className="roles-page__detail-title">
                      {selectedRole.name} Settings
                    </h2>
                    <div className="roles-page__detail-meta">
                      <span className="roles-page__detail-dot" aria-hidden />
                      <span>
                        {userCount === 1
                          ? "1 user assigned"
                          : `${userCount} users assigned`}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="roles-page__btn-secondary"
                    disabled={
                      protectedSelected ||
                      !canPickPermissions ||
                      roleDetailQuery.isLoading
                    }
                    onClick={openEditModal}
                  >
                    Edit Role
                  </button>
                </div>

                <div className="roles-page__matrix-wrap">
                  {roleDetailQuery.isLoading && !roleDetailQuery.data ? (
                    <div className="roles-page__matrix-loading">
                      <Spin />
                    </div>
                  ) : roleDetailQuery.isError ? (
                    <p className="roles-page__matrix-empty">
                      {getApiErrorMessage(
                        roleDetailQuery.error,
                        "Could not load role details.",
                      )}
                    </p>
                  ) : assignedPermissionIds.size === 0 ? (
                    <p className="roles-page__matrix-empty">
                      No permissions assigned to this role yet.
                    </p>
                  ) : (
                    <DirectoryTable<PermissionModuleRow>
                      className="roles-page__matrix"
                      variant="academics"
                      rowKey="id"
                      columns={matrixColumns}
                      dataSource={matrixRows}
                      pagination={false}
                      locale={{ emptyText: "No modules." }}
                    />
                  )}
                </div>
              </>
            )}
          </div>
        </section>
      </div>

      <Modal
        title="Create New Role"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        footer={null}
        destroyOnHidden
        afterClose={() => createForm.resetFields()}
      >
        {!canPickPermissions ? (
          <Spin spinning tip="Loading permissions…">
            <div style={{ minHeight: 120 }} />
          </Spin>
        ) : (
          <Form
            form={createForm}
            layout="vertical"
            initialValues={{ permissionIds: [] }}
            onFinish={async (values) => {
              const permissionIds = values.permissionIds ?? [];
              if (!permissionIds.length) {
                message.error("Select at least one permission.");
                return;
              }
              try {
                await createRole.mutateAsync({
                  name: values.name,
                  description: values.description,
                  permissionIds,
                });
                message.success("Role created.");
                createForm.resetFields();
                setCreateOpen(false);
                void qc.invalidateQueries({ queryKey: roleKeys.all });
                void qc.invalidateQueries({ queryKey: permissionKeys.catalog });
              } catch (error) {
                message.error(
                  getApiErrorMessage(error, "Could not create role."),
                );
              }
            }}
          >
            <Form.Item name="name" label="Name" rules={[{ required: true }]}>
              <Input placeholder="Registrar" />
            </Form.Item>
            <Form.Item name="description" label="Description">
              <Input.TextArea
                rows={2}
                placeholder="Handle admissions, student records, and scheduling."
              />
            </Form.Item>
            <RolePermissionFields permissionOptions={permissionOptions} />
            <Form.Item className="!mb-0">
              <Button
                type="primary"
                htmlType="submit"
                block
                loading={createRole.isPending}
              >
                Create role
              </Button>
            </Form.Item>
          </Form>
        )}
      </Modal>

      <Modal
        title={`Edit ${selectedRole?.name ?? "role"}`}
        open={editOpen}
        onCancel={() => setEditOpen(false)}
        footer={null}
        destroyOnHidden
        afterClose={() => editForm.resetFields()}
      >
        {selectedRole && canPickPermissions ? (
          <Form
            form={editForm}
            layout="vertical"
            onFinish={async (values) => {
              const permissionIds = values.permissionIds ?? [];
              if (!permissionIds.length) {
                message.error("Select at least one permission.");
                return;
              }
              try {
                await patchRole.mutateAsync({
                  roleId: selectedRole.id,
                  body: {
                    name: values.name,
                    description: values.description,
                    permissionIds,
                  },
                });
                message.success("Role updated.");
                setEditOpen(false);
                void qc.invalidateQueries({ queryKey: roleKeys.all });
                void qc.invalidateQueries({
                  queryKey: roleKeys.detail(selectedRole.id),
                });
                void qc.invalidateQueries({ queryKey: permissionKeys.catalog });
              } catch (error) {
                message.error(
                  getApiErrorMessage(error, "Could not update role."),
                );
              }
            }}
          >
            <Form.Item name="name" label="Name" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item name="description" label="Description">
              <Input.TextArea rows={2} placeholder="Optional" />
            </Form.Item>
            <RolePermissionFields permissionOptions={permissionOptions} />
            <Form.Item className="!mb-0">
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  block
                  loading={patchRole.isPending}
                >
                  Save changes
                </Button>
                <Button
                  danger
                  type="text"
                  disabled={deleteRole.isPending}
                  onClick={() => confirmDelete(selectedRole)}
                >
                  Delete role
                </Button>
              </div>
            </Form.Item>
          </Form>
        ) : (
          <Spin />
        )}
      </Modal>
    </div>
  );
}
