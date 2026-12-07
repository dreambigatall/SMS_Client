"use client";

import {
  Avatar,
  Badge,
  Button,
  confirm,
  DataTable,
  Form,
  FormMultiSelect,
  MetricCard,
  MetricGrid,
  Modal,
  PageHeader,
  Pager,
  Panel,
  SelectField,
  TextField,
  toast,
  type Tone,
} from "@/components/ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { PERMISSIONS } from "@/lib/constants";
import { useDeleteUser, usePatchUserRoles } from "@/store/serverstate/server/users/mutation";
import { userKeys, usersListQueryOptions } from "@/store/serverstate/server/users/queries";
import { rolesListQueryOptions } from "@/store/serverstate/server/roles/queries";
import { getSessionUser } from "@/store/uistate/user-session";
import { PlusOutlined, SafetyOutlined, TeamOutlined, UserOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { startTransition, useDeferredValue, useEffect, useMemo, useState } from "react";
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

const PAGE_SIZE = 20;

const STATUS_TONE: Record<string, Tone> = {
  ACTIVE: "success",
  PENDING: "warning",
  INACTIVE: "neutral",
};

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "PENDING", label: "Pending" },
  { value: "INACTIVE", label: "Inactive" },
];

function fullName(user: UserRow) {
  return `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || "Unnamed user";
}

function titleCase(value: string) {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

function isAdminRole(name: string) {
  return /admin/i.test(name);
}

/** The roles form. It lives inside the modal, so it starts from the user's roles each time. */
function EditRolesForm({
  user,
  roleOptions,
  rolesLoading,
  onDone,
}: {
  user: UserRow;
  roleOptions: { value: string; label: string }[];
  rolesLoading: boolean;
  onDone: () => void;
}) {
  const qc = useQueryClient();
  const [form] = Form.useForm<{ roleIds: string[] }>();
  const patchRoles = usePatchUserRoles();

  return (
    <Form
      form={form}
      layout="vertical"
      requiredMark={false}
      initialValues={{ roleIds: user.roleIds ?? user.roles?.map((role) => role.id) ?? [] }}
      onFinish={async (values) => {
        try {
          await patchRoles.mutateAsync({ userId: user.id, body: { roleIds: values.roleIds } });
          toast.success(`Roles updated for ${fullName(user)}.`);
          void qc.invalidateQueries({ queryKey: userKeys.all });
          onDone();
        } catch (error) {
          toast.error(getApiErrorMessage(error, "Could not update the roles."));
        }
      }}
    >
      <Form.Item
        name="roleIds"
        label="Roles"
        rules={[{ required: true, type: "array", min: 1, message: "Choose at least one role" }]}
      >
        <FormMultiSelect
          options={roleOptions}
          placeholder={rolesLoading ? "Loading roles…" : "Choose one or more roles"}
        />
      </Form.Item>
      <div className="ui-modal-foot">
        <Button type="button" onClick={onDone}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" disabled={patchRoles.isPending}>
          {patchRoles.isPending ? "Saving…" : "Save roles"}
        </Button>
      </div>
    </Form>
  );
}

export function UsersWorkspace() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [childrenUser, setChildrenUser] = useState<UserRow | null>(null);
  const [canManageRoles, setCanManageRoles] = useState(false);
  const deferredSearch = useDeferredValue(search.trim());

  useEffect(() => {
    const user = getSessionUser();
    startTransition(() => {
      setCanManageRoles(Boolean(user?.permissions?.includes(PERMISSIONS.MANAGE_ROLES)));
    });
  }, []);

  const params = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: deferredSearch || undefined,
      status: status || undefined,
    }),
    [deferredSearch, page, status],
  );

  const usersQuery = useQuery(usersListQueryOptions(params));
  const statsQuery = useQuery({
    ...usersListQueryOptions({ page: 1, limit: 500 }),
    staleTime: 60_000,
  });
  const rolesQuery = useQuery(rolesListQueryOptions());
  const deleteUser = useDeleteUser();

  const rows = useMemo(() => (usersQuery.data?.data ?? []) as UserRow[], [usersQuery.data?.data]);
  const total = usersQuery.data?.meta?.total ?? 0;

  const roles = useMemo(
    () => (Array.isArray(rolesQuery.data) ? rolesQuery.data : []) as RoleOption[],
    [rolesQuery.data],
  );
  const roleOptions = useMemo(() => roles.map((role) => ({ value: role.id, label: role.name })), [roles]);

  const rolesOf = (user: UserRow) =>
    user.roles?.length ? user.roles : roles.filter((role) => user.roleIds?.includes(role.id));

  const stats = useMemo(() => {
    const list = (statsQuery.data?.data ?? []) as UserRow[];
    let activeStaff = 0;
    let admins = 0;
    for (const user of list) {
      if (user.profileType === "STAFF" && user.status === "ACTIVE") activeStaff += 1;
      const assigned = user.roles?.length ? user.roles : roles.filter((role) => user.roleIds?.includes(role.id));
      if (assigned.some((role) => isAdminRole(role.name))) admins += 1;
    }
    return { totalUsers: statsQuery.data?.meta?.total ?? list.length, activeStaff, admins };
  }, [statsQuery.data, roles]);

  const confirmDelete = (user: UserRow) =>
    void confirm({
      title: `Remove ${fullName(user)}?`,
      description: "Their account leaves the staff and user lists, and they can no longer sign in.",
      confirmLabel: "Remove",
      pendingLabel: "Removing…",
      danger: true,
      action: async () => {
        try {
          await deleteUser.mutateAsync(user.id);
          toast.success(`${fullName(user)} removed.`);
          void qc.invalidateQueries({ queryKey: userKeys.all });
        } catch (error) {
          throw new Error(getApiErrorMessage(error, "Could not remove the user."));
        }
      },
    });

  const statsLoading = statsQuery.isPending;

  return (
    <div>
      <PageHeader
        title="Users"
        icon={<TeamOutlined />}
        description="Staff and parent accounts. Change someone's roles, link a parent's children, or remove an account."
        actions={
          <Button variant="primary" render={<Link href="/dashboard/invites" />}>
            <PlusOutlined aria-hidden="true" />
            Add user
          </Button>
        }
      />

      <MetricGrid label="User totals" className="mb-4">
        <MetricCard
          label="Total users"
          value={stats.totalUsers}
          icon={<TeamOutlined />}
          tone="blue"
          loading={statsLoading}
        />
        <MetricCard
          label="Active staff"
          value={stats.activeStaff}
          icon={<UserOutlined />}
          tone="green"
          loading={statsLoading}
        />
        <MetricCard
          label="Admins"
          value={stats.admins}
          icon={<SafetyOutlined />}
          tone="violet"
          loading={statsLoading}
        />
      </MetricGrid>

      <Panel className="mb-4">
        <div className="ui-toolbar">
          <TextField
            label="Search"
            type="search"
            placeholder="Name or email"
            value={search}
            onChange={(event) => {
              const value = event.target.value;
              startTransition(() => {
                setSearch(value);
                setPage(1);
              });
            }}
          />
          <SelectField
            label="Status"
            options={STATUS_OPTIONS}
            value={status}
            onValueChange={(value) => {
              startTransition(() => {
                setStatus(value ?? "");
                setPage(1);
              });
            }}
          />
        </div>
      </Panel>

      <Panel flush>
        <DataTable<UserRow>
          rowKey="id"
          dataSource={rows}
          loading={usersQuery.isPending && rows.length === 0}
          emptyText={deferredSearch || status ? "No users match these filters." : "No users yet."}
          scroll={{ x: "max-content" }}
          columns={[
            {
              title: "User",
              key: "user",
              render: (_, user) => (
                <span className="ui-person-cell">
                  <Avatar name={fullName(user)} size="sm" />
                  <span className="ui-person">
                    <span className="ui-person-name">{fullName(user)}</span>
                    <span className="ui-person-meta">{user.email ?? "No email"}</span>
                  </span>
                </span>
              ),
            },
            {
              title: "Type",
              key: "type",
              render: (_, user) => (user.profileType ? titleCase(user.profileType) : "Account"),
            },
            {
              title: "Status",
              key: "status",
              render: (_, user) =>
                user.status ? (
                  <Badge tone={STATUS_TONE[user.status] ?? "neutral"}>{titleCase(user.status)}</Badge>
                ) : (
                  "—"
                ),
            },
            {
              title: "Roles",
              key: "roles",
              render: (_, user) => {
                const assigned = rolesOf(user);
                return assigned.length ? (
                  <span className="inline-flex flex-wrap gap-1">
                    {assigned.map((role) => (
                      <Badge key={role.id} tone="info">
                        {role.name}
                      </Badge>
                    ))}
                  </span>
                ) : (
                  <span className="text-[var(--muted)]">No role</span>
                );
              },
            },
            {
              title: "Phone",
              key: "phone",
              render: (_, user) => user.phoneNumber ?? <span className="text-[var(--muted)]">Not set</span>,
            },
            {
              title: <span className="sr-only">Actions</span>,
              key: "actions",
              align: "right",
              render: (_, user) => (
                <div className="ui-row-actions">
                  {user.profileType === "PARENT" ? (
                    <Button
                      size="sm"
                      variant="quiet"
                      aria-label={`Children of ${fullName(user)}`}
                      onClick={() => setChildrenUser(user)}
                    >
                      Children
                    </Button>
                  ) : null}
                  {canManageRoles ? (
                    <Button
                      size="sm"
                      variant="quiet"
                      aria-label={`Roles for ${fullName(user)}`}
                      onClick={() => setEditingUser(user)}
                    >
                      Roles
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="quiet"
                    className="ui-danger-text"
                    aria-label={`Remove ${fullName(user)}`}
                    onClick={() => confirmDelete(user)}
                  >
                    Remove
                  </Button>
                </div>
              ),
            },
          ]}
        />
      </Panel>
      <Pager
        label="User pages"
        noun="users"
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
        onPageChange={setPage}
        disabled={usersQuery.isFetching}
      />

      <Modal
        title={editingUser ? `Roles for ${fullName(editingUser)}` : "Roles"}
        description="What this person can see and do in the school."
        open={Boolean(editingUser)}
        onOpenChange={(next) => {
          if (!next) setEditingUser(null);
        }}
      >
        {editingUser ? (
          <EditRolesForm
            user={editingUser}
            roleOptions={roleOptions}
            rolesLoading={rolesQuery.isPending}
            onDone={() => setEditingUser(null)}
          />
        ) : null}
      </Modal>

      <ParentChildrenModal
        userId={childrenUser?.id}
        parentName={childrenUser ? fullName(childrenUser) : undefined}
        open={Boolean(childrenUser)}
        onClose={() => setChildrenUser(null)}
      />
    </div>
  );
}
