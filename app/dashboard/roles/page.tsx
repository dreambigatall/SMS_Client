"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  getPermissionLabel,
  permissionCatalogQueryOptions,
  permissionKeys,
  type PermissionRow,
} from "@/store/serverstate/server/permissions/queries";
import {
  useCreateRole,
  useDeleteRole,
} from "@/store/serverstate/server/roles/mutation";
import {
  roleKeys,
  rolesListQueryOptions,
} from "@/store/serverstate/server/roles/queries";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PlusOutlined, SafetyCertificateOutlined } from "@ant-design/icons";
import {
  App,
  Alert,
  Button,
  Card,
  Checkbox,
  Form,
  Input,
  Modal,
  Popconfirm,
  Spin,
  Tooltip,
  Typography,
} from "antd";
import { useMemo, useState } from "react";

export default function DashboardRolesPage() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm<{
    name: string;
    description?: string;
    permissionIds?: string[];
  }>();

  const rolesQuery = useQuery(rolesListQueryOptions());
  const catalogQuery = useQuery(permissionCatalogQueryOptions());

  const createRole = useCreateRole();
  const deleteRole = useDeleteRole();

  const permissionOptions: PermissionRow[] = useMemo(
    () => catalogQuery.data ?? [],
    [catalogQuery.data],
  );

  const canPickPermissions = permissionOptions.length > 0;
  const catalogEmpty =
    !catalogQuery.isPending &&
    !catalogQuery.isFetching &&
    permissionOptions.length === 0;

  return (
    <div>
      <DashboardPageHeader
        icon={<SafetyCertificateOutlined />}
        title="Roles & permissions"
        description={
          <>
            Select permissions by name. Your session must include{" "}
            <Typography.Text code className="text-[13px]">
              manage_roles
            </Typography.Text>{" "}
            to load{" "}
            <Typography.Text code className="text-[13px]">
              GET /permissions
            </Typography.Text>
            .
          </>
        }
        extra={
          <Button
            type="primary"
            size="large"
            icon={<PlusOutlined />}
            onClick={() => setOpen(true)}
            disabled={catalogEmpty}
          >
            New role
          </Button>
        }
      />

      {catalogQuery.isError && (
        <Alert
          type="error"
          showIcon
          className="mb-6 border-red-200 shadow-sm"
          message="Could not load permission catalog"
          description={getApiErrorMessage(
            catalogQuery.error,
            "Check your network or API.",
          )}
        />
      )}

      {catalogEmpty && !catalogQuery.isError && (
        <Alert
          type="info"
          showIcon
          className="mb-6 border-teal-200 bg-teal-50/80 shadow-sm"
          message="No permissions loaded"
          description={
            <>
              Call <Typography.Text code>GET /permissions</Typography.Text> with
              a user that has{" "}
              <Typography.Text code>manage_roles</Typography.Text>, or ensure role
              details include permission relations for the fallback.
            </>
          }
        />
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(Array.isArray(rolesQuery.data) ? rolesQuery.data : []).map((raw) => {
          const role = raw as {
            id: string;
            name?: string;
            description?: string;
          };
          return (
            <Card
              key={role.id}
              variant="outlined"
              className="border-teal-900/10 bg-white/90 shadow-md shadow-teal-900/5 transition-shadow hover:shadow-lg hover:shadow-teal-900/10"
              title={
                <span className="font-semibold text-neutral-900">{role.name}</span>
              }
              extra={
                <Popconfirm
                  title="Delete this role?"
                  okButtonProps={{ loading: deleteRole.isPending }}
                  onConfirm={async () => {
                    try {
                      await deleteRole.mutateAsync(role.id);
                      message.success("Role removed.");
                      void qc.invalidateQueries({ queryKey: permissionKeys.catalog });
                    } catch (e) {
                      message.error(getApiErrorMessage(e, "Could not delete."));
                    }
                  }}
                >
                  <Button type="link" danger size="small">
                    Delete
                  </Button>
                </Popconfirm>
              }
            >
              <Typography.Paragraph type="secondary" className="!mb-0 leading-relaxed">
                {role.description ?? "—"}
              </Typography.Paragraph>
            </Card>
          );
        })}
      </div>

      <Modal
        title="Create role"
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        destroyOnHidden
        afterClose={() => form.resetFields()}
      >
        {!canPickPermissions ? (
          <Spin spinning tip="Loading permissions…">
            <div className="min-h-[120px]" />
          </Spin>
        ) : null}

        {canPickPermissions ? (
          <Form
            form={form}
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
                form.resetFields();
                setOpen(false);
                void qc.invalidateQueries({ queryKey: roleKeys.all });
                void qc.invalidateQueries({ queryKey: permissionKeys.catalog });
              } catch (e) {
                message.error(getApiErrorMessage(e, "Could not create role."));
              }
            }}
          >
            <Form.Item name="name" label="Name" rules={[{ required: true }]}>
              <Input placeholder="Math teacher" size="large" />
            </Form.Item>
            <Form.Item name="description" label="Description">
              <Input.TextArea rows={2} placeholder="Optional" />
            </Form.Item>
            <Form.Item
              name="permissionIds"
              label="Permissions"
              rules={[{ required: true, message: "Pick at least one" }]}
            >
              <Checkbox.Group className="flex max-h-64 flex-col gap-2 overflow-y-auto rounded-lg border border-neutral-200/80 bg-neutral-50/50 p-3">
                {permissionOptions.map((p) => {
                  const label = getPermissionLabel(p);
                  const desc = p.description?.trim();
                  const tooltip =
                    desc && label === desc
                      ? p.key
                      : desc && label !== desc
                        ? desc
                        : p.key || undefined;
                  return (
                    <Checkbox key={p.id} value={p.id}>
                      <Tooltip title={tooltip}>
                        <span>{label}</span>
                      </Tooltip>
                    </Checkbox>
                  );
                })}
              </Checkbox.Group>
            </Form.Item>
            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                loading={createRole.isPending}
              >
                Create
              </Button>
            </Form.Item>
          </Form>
        ) : null}
      </Modal>
    </div>
  );
}
