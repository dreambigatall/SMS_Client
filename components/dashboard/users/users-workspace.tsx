"use client";

import "./users-page.css";
import { DirectoryTable } from "@/components/dashboard/styled-directory-table";
import { getApiErrorMessage } from "@/lib/api-error";
import { PERMISSIONS } from "@/lib/constants";
import {
  useDeleteUser,
  usePatchUserRoles,
} from "@/store/serverstate/server/users/mutation";
import {
  userKeys,
  usersListQueryOptions,
} from "@/store/serverstate/server/users/queries";
import { rolesListQueryOptions } from "@/store/serverstate/server/roles/queries";
import { getSessionUser } from "@/store/uistate/user-session";
import {
  DeleteOutlined,
  EditOutlined,
  FilterOutlined,
  LeftOutlined,
  PlusOutlined,
  RightOutlined,
  SearchOutlined,
  TeamOutlined,
  UsergroupAddOutlined,
} from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Form, Modal, Select } from "antd";
import type { ColumnsType } from "antd/es/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  startTransition,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ParentChildrenModal } from "@/components/dashboard/users/parent-children-modal";

type RoleOption = {
  id: string;
  name: string;
};

type UserRow = {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  status?: string;
  profileType?: string | null;
  roleIds?: string[];
  roles?: RoleOption[];
};

type RoleFormValues = {
  roleIds: string[];
};

function fullName(user: UserRow) {
  return (
    `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || "Unnamed user"
  );
}

function initials(user: UserRow) {
  const name = fullName(user);
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function isAdminRole(name: string) {
  return /admin/i.test(name);
}

function statusClass(status?: string) {
  if (status === "ACTIVE") return "users-page__status--active";
  if (status === "PENDING") return "users-page__status--pending";
  if (status === "INACTIVE") return "users-page__status--inactive";
  return "users-page__status--default";
}

export function UsersWorkspace() {
  const router = useRouter();
  const { message, modal } = App.useApp();
  const qc = useQueryClient();
  const searchRef = useRef<HTMLInputElement>(null);
  const [form] = Form.useForm<RoleFormValues>();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string | undefined>();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [childrenUser, setChildrenUser] = useState<UserRow | null>(null);
  const [canManageRoles, setCanManageRoles] = useState(false);
  const deferredSearch = useDeferredValue(search.trim());

  useEffect(() => {
    const user = getSessionUser();
    startTransition(() => {
      setCanManageRoles(
        Boolean(user?.permissions?.includes(PERMISSIONS.MANAGE_ROLES)),
      );
    });
  }, []);

  const params = useMemo(
    () => ({
      page,
      limit: pageSize,
      search: deferredSearch || undefined,
      status,
    }),
    [deferredSearch, page, pageSize, status],
  );

  const usersQuery = useQuery(usersListQueryOptions(params));
  const statsQuery = useQuery({
    ...usersListQueryOptions({ page: 1, limit: 500 }),
    staleTime: 60_000,
  });
  const rolesQuery = useQuery(rolesListQueryOptions());
  const patchRoles = usePatchUserRoles();
  const deleteUser = useDeleteUser();

  const rows = useMemo(
    () => (usersQuery.data?.data ?? []) as UserRow[],
    [usersQuery.data?.data],
  );

  const roles = useMemo(
    () =>
      (Array.isArray(rolesQuery.data) ? rolesQuery.data : []) as RoleOption[],
    [rolesQuery.data],
  );

  const roleOptions = useMemo(
    () => roles.map((role) => ({ value: role.id, label: role.name })),
    [roles],
  );

  const total = usersQuery.data?.meta?.total ?? 0;
  const showingFrom = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const showingTo = Math.min(page * pageSize, total);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const canPrev = page > 1;
  const canNext = page < totalPages;

  const stats = useMemo(() => {
    const list = (statsQuery.data?.data ?? []) as UserRow[];
    const totalUsers = statsQuery.data?.meta?.total ?? list.length;
    let activeStaff = 0;
    let admins = 0;

    for (const user of list) {
      if (user.profileType === "STAFF" && user.status === "ACTIVE") {
        activeStaff += 1;
      }
      const assignedRoles = user.roles?.length
        ? user.roles
        : roles.filter((role) => user.roleIds?.includes(role.id));
      if (assignedRoles.some((role) => isAdminRole(role.name))) {
        admins += 1;
      }
    }

    return { totalUsers, activeStaff, admins };
  }, [statsQuery.data, roles]);

  const getAssignedRoles = (user: UserRow) =>
    user.roles?.length
      ? user.roles
      : roles.filter((role) => user.roleIds?.includes(role.id));

  const confirmDelete = (user: UserRow) => {
    modal.confirm({
      title: "Delete this user?",
      content:
        "This removes the account from active staff and user lists.",
      okText: "Delete",
      okType: "danger",
      cancelText: "Cancel",
      onOk: async () => {
        try {
          await deleteUser.mutateAsync(user.id);
          message.success("User deleted.");
          void qc.invalidateQueries({ queryKey: userKeys.all });
        } catch (error) {
          message.error(getApiErrorMessage(error, "Could not delete user."));
        }
      },
    });
  };

  const columns: ColumnsType<UserRow> = useMemo(
    () => [
      {
        title: "User",
        key: "user",
        render: (_, user) => (
          <div className="users-page__user-cell">
            <div className="users-page__avatar">{initials(user)}</div>
            <div style={{ minWidth: 0 }}>
              <div className="users-page__user-name">{fullName(user)}</div>
              <div className="users-page__user-email">
                {user.email ?? "No email"}
              </div>
            </div>
          </div>
        ),
      },
      {
        title: "Type",
        key: "type",
        render: (_, user) => user.profileType ?? "Account",
      },
      {
        title: "Status",
        key: "status",
        render: (_, user) => (
          <span
            className={`users-page__status ${statusClass(user.status)}`}
          >
            {user.status ?? "UNKNOWN"}
          </span>
        ),
      },
      {
        title: "Roles",
        key: "roles",
        render: (_, user) => {
          const assignedRoles = getAssignedRoles(user);
          return assignedRoles.length > 0 ? (
            <div className="users-page__roles">
              {assignedRoles.map((role) => (
                <span key={role.id} className="users-page__role-chip">
                  {role.name}
                </span>
              ))}
            </div>
          ) : (
            <span className="users-page__phone-empty">No role</span>
          );
        },
      },
      {
        title: "Phone",
        key: "phone",
        render: (_, user) =>
          user.phoneNumber ? (
            user.phoneNumber
          ) : (
            <span className="users-page__phone-empty">Not set</span>
          ),
      },
      {
        title: "Action",
        key: "action",
        align: "right",
        render: (_, user) => (
          <div className="users-page__row-actions">
            {user.profileType === "PARENT" ? (
              <button
                type="button"
                className="users-page__action-btn"
                title="Manage linked children"
                onClick={() => setChildrenUser(user)}
              >
                <UsergroupAddOutlined />
              </button>
            ) : null}
            {canManageRoles ? (
              <button
                type="button"
                className="users-page__action-btn"
                title="Edit Roles"
                onClick={() => {
                  setEditingUser(user);
                  form.setFieldsValue({
                    roleIds:
                      user.roleIds ??
                      user.roles?.map((role) => role.id) ??
                      [],
                  });
                }}
              >
                <EditOutlined />
              </button>
            ) : null}
            <button
              type="button"
              className="users-page__action-btn users-page__action-btn--danger"
              title="Remove"
              disabled={deleteUser.isPending}
              onClick={() => confirmDelete(user)}
            >
              <DeleteOutlined />
            </button>
          </div>
        ),
      },
    ],
    [canManageRoles, deleteUser.isPending, form, roles],
  );

  return (
    <div className="users-page">
      <header className="users-page__header">
        <button
          type="button"
          className="users-page__back"
          aria-label="Go back"
          onClick={() => router.back()}
        >
          <LeftOutlined style={{ fontSize: 12 }} />
        </button>
        <div className="users-page__header-body">
          <div className="users-page__icon">
            <TeamOutlined />
          </div>
          <div>
            <h1 className="users-page__title">Users</h1>
            <p className="users-page__subtitle">
              Admin directory for staff and parents. Edit assigned roles or
              remove a user account from one place.
            </p>
          </div>
        </div>
      </header>

      <section className="users-page__context">
        <div className="users-page__context-grid">
          <div className="users-page__context-field">
            <div className="users-page__search-wrap">
              <SearchOutlined className="users-page__search-icon" />
              <input
                ref={searchRef}
                type="search"
                className="users-page__search"
                placeholder="Search by name or email"
                value={search}
                onChange={(event) => {
                  const value = event.target.value;
                  startTransition(() => {
                    setSearch(value);
                    setPage(1);
                  });
                }}
              />
            </div>
          </div>
          <div className="users-page__context-field">
            <Select
              allowClear
              className="users-page__select"
              placeholder="Status"
              value={status}
              onChange={(value) => {
                startTransition(() => {
                  setStatus(value);
                  setPage(1);
                });
              }}
              options={[
                { value: "ACTIVE", label: "Active" },
                { value: "PENDING", label: "Pending" },
                { value: "INACTIVE", label: "Inactive" },
              ]}
            />
          </div>
          <div className="users-page__context-stats">
            <div className="users-page__stat">
              <span className="users-page__stat-label">Total Users</span>
              <span className="users-page__stat-value">{stats.totalUsers}</span>
            </div>
            <div className="users-page__stat-divider" aria-hidden />
            <div className="users-page__stat">
              <span className="users-page__stat-label">Active Staff</span>
              <span className="users-page__stat-value">{stats.activeStaff}</span>
            </div>
            <div className="users-page__stat-divider" aria-hidden />
            <div className="users-page__stat">
              <span className="users-page__stat-label">Admins</span>
              <span className="users-page__stat-value">{stats.admins}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="users-page__toolbar">
        <button
          type="button"
          className="users-page__btn-secondary"
          onClick={() => searchRef.current?.focus()}
        >
          <FilterOutlined />
          Filter
        </button>
        <Link href="/dashboard/invites" className="users-page__btn-primary">
          <PlusOutlined />
          Add User
        </Link>
      </div>

      <section className="users-page__card">
        <div className="users-page__table-wrap">
          <DirectoryTable<UserRow>
            variant="users"
            rowKey="id"
            columns={columns}
            dataSource={rows}
            loading={usersQuery.isPending && rows.length === 0}
            locale={{ emptyText: "No users found." }}
            scroll={{ x: "max-content" }}
          />
        </div>

        <footer className="users-page__footer">
          <span className="users-page__footer-meta">
            {total === 0
              ? "No users"
              : `Showing ${showingFrom} to ${showingTo} of ${total}`}
          </span>
          <div className="users-page__footer-controls">
            <Select
              className="users-page__page-size"
              value={pageSize}
              onChange={(value) => {
                startTransition(() => {
                  setPageSize(value);
                  setPage(1);
                });
              }}
              options={[
                { value: 12, label: "12 / page" },
                { value: 24, label: "24 / page" },
                { value: 48, label: "48 / page" },
              ]}
            />
            <button
              type="button"
              className="users-page__page-btn"
              disabled={!canPrev}
              aria-label="Previous page"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <LeftOutlined style={{ fontSize: 14 }} />
            </button>
            <button
              type="button"
              className="users-page__page-btn"
              disabled={!canNext}
              aria-label="Next page"
              onClick={() => setPage((p) => p + 1)}
            >
              <RightOutlined style={{ fontSize: 14 }} />
            </button>
          </div>
        </footer>
      </section>

      <Modal
        title={
          editingUser ? `Edit roles for ${fullName(editingUser)}` : "Edit roles"
        }
        open={Boolean(editingUser)}
        onCancel={() => setEditingUser(null)}
        footer={null}
        destroyOnHidden
        afterClose={() => form.resetFields()}
      >
        <Form<RoleFormValues>
          form={form}
          layout="vertical"
          onFinish={async (values) => {
            if (!editingUser) return;
            try {
              await patchRoles.mutateAsync({
                userId: editingUser.id,
                body: { roleIds: values.roleIds },
              });
              message.success("Roles updated.");
              setEditingUser(null);
              void qc.invalidateQueries({ queryKey: userKeys.all });
            } catch (error) {
              message.error(
                getApiErrorMessage(error, "Could not update roles."),
              );
            }
          }}
        >
          <Form.Item
            name="roleIds"
            label="Assigned roles"
            rules={[{ required: true, message: "Select at least one role." }]}
          >
            <Select
              mode="multiple"
              loading={rolesQuery.isPending}
              placeholder="Select one or more roles"
              options={roleOptions}
            />
          </Form.Item>
          <Form.Item className="!mb-0">
            <Button
              type="primary"
              htmlType="submit"
              block
              loading={patchRoles.isPending}
            >
              Save roles
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <ParentChildrenModal
        userId={childrenUser?.id}
        open={Boolean(childrenUser)}
        onClose={() => setChildrenUser(null)}
      />
    </div>
  );
}
