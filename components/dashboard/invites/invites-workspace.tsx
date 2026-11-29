"use client";

import "../users/users-page.css";
import { DirectoryTable } from "@/components/dashboard/styled-directory-table";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  getListData,
  type ProfileType,
} from "@/store/serverstate/server/lib/types";
import {
  useDeleteInviteCode,
  useGenerateInviteCode,
} from "@/store/serverstate/server/invite-codes/mutation";
import {
  inviteCodeKeys,
  inviteCodesListQueryOptions,
} from "@/store/serverstate/server/invite-codes/queries";
import { rolesListQueryOptions } from "@/store/serverstate/server/roles/queries";
import { studentsListQueryOptions } from "@/store/serverstate/server/students/queries";
import {
  CopyOutlined,
  DeleteOutlined,
  FilterOutlined,
  KeyOutlined,
  LeftOutlined,
  PlusOutlined,
  RightOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Form, InputNumber, Modal, Select } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useRouter } from "next/navigation";
import {
  startTransition,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type InviteRow = {
  id: string;
  code: string;
  profileType?: string;
  roleId?: string;
  maxUses?: number;
  usesCount?: number;
};

type GenerateFormValues = {
  roleId: string;
  profileType: ProfileType;
  maxUses: number;
  linkedStudentId?: string;
};

function usagePercent(row: InviteRow) {
  const max = row.maxUses ?? 1;
  const used = row.usesCount ?? 0;
  return Math.min(100, Math.round((used / max) * 100));
}

function isExhausted(row: InviteRow) {
  const max = row.maxUses ?? 1;
  const used = row.usesCount ?? 0;
  return used >= max;
}

function normalizeInviteRow(raw: Record<string, unknown>): InviteRow | null {
  const id = String(raw.id ?? raw.inviteCodeId ?? "").trim();
  const code = String(
    raw.code ?? raw.inviteCode ?? raw.invite_code ?? "",
  ).trim();
  if (!id && !code) return null;

  const maxUses = Number(raw.maxUses ?? raw.max_uses ?? 1);
  const usesCount = Number(raw.usesCount ?? raw.uses_count ?? raw.useCount ?? 0);

  return {
    id: id || code,
    code,
    profileType: String(
      raw.profileType ?? raw.profile_type ?? "",
    ).toUpperCase() || undefined,
    roleId: String(raw.roleId ?? raw.role_id ?? "").trim() || undefined,
    maxUses: Number.isFinite(maxUses) ? maxUses : 1,
    usesCount: Number.isFinite(usesCount) ? usesCount : 0,
  };
}

function parseInviteRows(payload: unknown): InviteRow[] {
  return getListData<Record<string, unknown>>(payload)
    .map((row) => normalizeInviteRow(row))
    .filter((row): row is InviteRow => Boolean(row));
}

export function InvitesWorkspace() {
  const router = useRouter();
  const { message, modal } = App.useApp();
  const qc = useQueryClient();
  const searchRef = useRef<HTMLInputElement>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [profileFilter, setProfileFilter] = useState<string | undefined>();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [form] = Form.useForm<GenerateFormValues>();
  const deferredSearch = useDeferredValue(search.trim().toLowerCase());

  const invitesQuery = useQuery(
    inviteCodesListQueryOptions({ page: 1, limit: 100 }),
  );
  const rolesQuery = useQuery(rolesListQueryOptions({ page: 1, limit: 100 }));
  const studentsQuery = useQuery(
    studentsListQueryOptions({ page: 1, limit: 100 }),
  );

  const generateInvite = useGenerateInviteCode();
  const deleteInvite = useDeleteInviteCode();

  const allInvites = useMemo(
    () => parseInviteRows(invitesQuery.data),
    [invitesQuery.data],
  );

  const roles = useMemo(
    () =>
      (Array.isArray(rolesQuery.data) ? rolesQuery.data : []) as {
        id: string;
        name?: string;
      }[],
    [rolesQuery.data],
  );

  const filtered = useMemo(() => {
    return allInvites.filter((row) => {
      if (
        profileFilter &&
        (row.profileType ?? "").toUpperCase() !== profileFilter.toUpperCase()
      ) {
        return false;
      }
      if (!deferredSearch) return true;
      const code = (row.code ?? "").toLowerCase();
      const roleName =
        roles.find((r) => r.id === row.roleId)?.name?.toLowerCase() ?? "";
      return (
        code.includes(deferredSearch) ||
        roleName.includes(deferredSearch) ||
        (row.profileType ?? "").toLowerCase().includes(deferredSearch)
      );
    });
  }, [allInvites, deferredSearch, profileFilter, roles]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const slice = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  useEffect(() => {
    if (page > totalPages) {
      startTransition(() => setPage(totalPages));
    }
  }, [page, totalPages]);

  const showingFrom = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const showingTo = Math.min(safePage * pageSize, total);
  const canPrev = safePage > 1;
  const canNext = safePage < totalPages;

  const stats = useMemo(() => {
    const totalCodes = allInvites.length;
    const available = allInvites.filter((row) => !isExhausted(row)).length;
    const staffCodes = allInvites.filter(
      (row) => row.profileType === "STAFF",
    ).length;
    return { totalCodes, available, staffCodes };
  }, [allInvites]);

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      message.success("Code copied.");
    } catch {
      message.error("Could not copy code.");
    }
  };

  const confirmDelete = (row: InviteRow) => {
    modal.confirm({
      title: "Delete this invite code?",
      content: "New sign-ups will no longer be able to use this code.",
      okText: "Delete",
      okType: "danger",
      cancelText: "Cancel",
      onOk: async () => {
        try {
          await deleteInvite.mutateAsync(row.id);
          message.success("Invite removed.");
          void qc.invalidateQueries({ queryKey: inviteCodeKeys.all });
        } catch (error) {
          message.error(getApiErrorMessage(error, "Could not delete."));
        }
      },
    });
  };

  const columns: ColumnsType<InviteRow> = useMemo(
    () => [
      {
        title: "Code",
        key: "code",
        render: (_, row) => (
          <div className="users-page__code">
            <span className="users-page__code-value" title={row.code}>
              {row.code}
            </span>
            <button
              type="button"
              className="users-page__code-copy"
              title="Copy code"
              onClick={() => void copyCode(row.code)}
            >
              <CopyOutlined />
            </button>
          </div>
        ),
      },
      {
        title: "Type",
        key: "type",
        render: (_, row) => (
          <span className="users-page__role-chip">{row.profileType ?? "—"}</span>
        ),
      },
      {
        title: "Usage",
        key: "usage",
        render: (_, row) => {
          const percent = usagePercent(row);
          const exhausted = isExhausted(row);
          return (
            <div className="users-page__usage">
              <div className="users-page__usage-track">
                <div
                  className={`users-page__usage-fill ${exhausted ? "users-page__usage-fill--full" : ""}`}
                  style={{ width: `${percent}%` }}
                />
              </div>
              <span className="users-page__usage-label">
                {row.usesCount ?? 0}/{row.maxUses ?? 1}
              </span>
            </div>
          );
        },
      },
      {
        title: "Role",
        key: "role",
        render: (_, row) => (
          <span className="users-page__user-name">
            {roles.find((r) => r.id === row.roleId)?.name ?? row.roleId}
          </span>
        ),
      },
      {
        title: "Action",
        key: "action",
        align: "right",
        render: (_, row) => (
          <div className="users-page__row-actions">
            <button
              type="button"
              className="users-page__action-btn users-page__action-btn--danger"
              title="Delete"
              disabled={deleteInvite.isPending}
              onClick={() => confirmDelete(row)}
            >
              <DeleteOutlined />
            </button>
          </div>
        ),
      },
    ],
    [deleteInvite.isPending, roles],
  );

  const emptyText =
    allInvites.length === 0
      ? "No invite codes yet. Generate your first code to get started."
      : "No invite codes match your filters.";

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
            <KeyOutlined />
          </div>
          <div>
            <h1 className="users-page__title">Invite codes</h1>
            <p className="users-page__subtitle">
              Staff and parent onboarding via secure, limited-use codes.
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
                placeholder="Search by code, role, or type"
                value={search}
                onChange={(event) => {
                  startTransition(() => {
                    setSearch(event.target.value);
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
              placeholder="Profile type"
              value={profileFilter}
              onChange={(value) => {
                startTransition(() => {
                  setProfileFilter(value);
                  setPage(1);
                });
              }}
              options={[
                { value: "STAFF", label: "Staff" },
                { value: "PARENT", label: "Parent" },
              ]}
            />
          </div>
          <div className="users-page__context-stats">
            <div className="users-page__stat">
              <span className="users-page__stat-label">Total Codes</span>
              <span className="users-page__stat-value">{stats.totalCodes}</span>
            </div>
            <div className="users-page__stat-divider" aria-hidden />
            <div className="users-page__stat">
              <span className="users-page__stat-label">Available</span>
              <span className="users-page__stat-value">{stats.available}</span>
            </div>
            <div className="users-page__stat-divider" aria-hidden />
            <div className="users-page__stat">
              <span className="users-page__stat-label">Staff Codes</span>
              <span className="users-page__stat-value">{stats.staffCodes}</span>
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
        <button
          type="button"
          className="users-page__btn-primary"
          onClick={() => setModalOpen(true)}
        >
          <PlusOutlined />
          Generate code
        </button>
      </div>

      <section className="users-page__card">
        <div className="users-page__table-wrap">
          {invitesQuery.isError ? (
            <p className="users-page__empty">
              {getApiErrorMessage(
                invitesQuery.error,
                "Could not load invite codes.",
              )}
            </p>
          ) : (
            <DirectoryTable<InviteRow>
              variant="users"
              rowKey="id"
              columns={columns}
              dataSource={slice}
              loading={invitesQuery.isLoading && allInvites.length === 0}
              locale={{ emptyText }}
              scroll={{ x: "max-content" }}
            />
          )}
        </div>

        <footer className="users-page__footer">
          <span className="users-page__footer-meta">
            {total === 0
              ? "No invite codes"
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
        title="Generate invite code"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
        destroyOnHidden
        afterClose={() => form.resetFields()}
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ profileType: "STAFF" as ProfileType, maxUses: 1 }}
          onFinish={async (values) => {
            if (values.profileType === "PARENT" && !values.linkedStudentId) {
              message.error("Parent invites require a linked student.");
              return;
            }
            if (values.profileType === "STAFF" && values.linkedStudentId) {
              message.error("Remove linked student for staff invites.");
              return;
            }
            try {
              await generateInvite.mutateAsync({
                roleId: values.roleId,
                profileType: values.profileType,
                maxUses: values.maxUses,
                linkedStudentId:
                  values.profileType === "PARENT"
                    ? values.linkedStudentId
                    : undefined,
              });
              message.success("Code generated.");
              setModalOpen(false);
              form.resetFields();
              void qc.invalidateQueries({ queryKey: inviteCodeKeys.all });
            } catch (error) {
              message.error(getApiErrorMessage(error, "Could not generate."));
            }
          }}
        >
          <Form.Item
            name="roleId"
            label="Role for invitee"
            rules={[{ required: true }]}
          >
            <Select
              placeholder="Select role"
              options={roles.map((role) => ({
                value: role.id,
                label: role.name ?? role.id,
              }))}
            />
          </Form.Item>
          <Form.Item
            name="profileType"
            label="Profile type"
            rules={[{ required: true }]}
          >
            <Select
              options={[
                { value: "STAFF", label: "Staff" },
                { value: "PARENT", label: "Parent" },
              ]}
            />
          </Form.Item>
          <Form.Item shouldUpdate noStyle>
            {({ getFieldValue }) =>
              getFieldValue("profileType") === "PARENT" ? (
                <Form.Item
                  name="linkedStudentId"
                  label="Student"
                  rules={[{ required: true }]}
                >
                  <Select
                    showSearch
                    optionFilterProp="label"
                    placeholder="Link parent to student"
                    options={(studentsQuery.data?.data ?? []).map((raw) => {
                      const student = raw as {
                        id: string;
                        firstName?: string;
                        lastName?: string;
                        admissionNumber?: string;
                      };
                      return {
                        value: student.id,
                        label: `${student.firstName ?? ""} ${student.lastName ?? ""} (${student.admissionNumber ?? student.id})`,
                      };
                    })}
                  />
                </Form.Item>
              ) : null
            }
          </Form.Item>
          <Form.Item
            name="maxUses"
            label="Max uses"
            rules={[{ required: true }]}
          >
            <InputNumber min={1} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item className="!mb-0">
            <Button
              type="primary"
              htmlType="submit"
              block
              loading={generateInvite.isPending}
            >
              Generate
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
