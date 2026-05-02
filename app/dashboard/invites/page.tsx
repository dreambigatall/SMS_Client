"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { getApiErrorMessage } from "@/lib/api-error";
import type { ProfileType } from "@/store/serverstate/server/lib/types";
import {
  useGenerateInviteCode,
  useDeleteInviteCode,
} from "@/store/serverstate/server/invite-codes/mutation";
import {
  inviteCodeKeys,
  inviteCodesListQueryOptions,
} from "@/store/serverstate/server/invite-codes/queries";
import { rolesListQueryOptions } from "@/store/serverstate/server/roles/queries";
import { studentsListQueryOptions } from "@/store/serverstate/server/students/queries";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PlusOutlined, UserAddOutlined } from "@ant-design/icons";
import {
  App,
  Button,
  Card,
  Empty,
  Form,
  InputNumber,
  Modal,
  Progress,
  Select,
  Table,
  Tag,
  Typography,
} from "antd";
import { useMemo, useState } from "react";

type InviteRow = {
  id: string;
  code: string;
  profileType?: string;
  roleId?: string;
  maxUses?: number;
  usesCount?: number;
};

export default function DashboardInvitesPage() {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm<{
    roleId: string;
    profileType: ProfileType;
    maxUses: number;
    linkedStudentId?: string;
  }>();

  const invitesQuery = useQuery(inviteCodesListQueryOptions());
  const rolesQuery = useQuery(rolesListQueryOptions());
  const studentsQuery = useQuery(studentsListQueryOptions());

  const generateInvite = useGenerateInviteCode();
  const deleteInvite = useDeleteInviteCode();

  const invites = useMemo(
    () =>
      (Array.isArray(invitesQuery.data) ? invitesQuery.data : []) as InviteRow[],
    [invitesQuery.data],
  );
  const roles = (Array.isArray(rolesQuery.data) ? rolesQuery.data : []) as {
    id: string;
    name?: string;
  }[];

  return (
    <div>
      <DashboardPageHeader
        icon={<UserAddOutlined />}
        title="Invite codes"
        description="Staff and parent onboarding via secure, limited-use codes."
        extra={
          <Button
            type="primary"
            size="large"
            icon={<PlusOutlined />}
            onClick={() => setOpen(true)}
          >
            Generate code
          </Button>
        }
      />

      <Card
        variant="outlined"
        className="overflow-hidden border-teal-900/10 bg-white/90 shadow-md shadow-teal-900/5"
        styles={{ body: { padding: 0 } }}
      >
        <Table<InviteRow>
          rowKey="id"
          loading={invitesQuery.isPending}
          dataSource={invites}
          pagination={{ pageSize: 10 }}
          size="middle"
          scroll={{ x: "max-content" }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No invite codes yet"
              />
            ),
          }}
          columns={[
            {
              title: "Code",
              dataIndex: "code",
              ellipsis: true,
              render: (c: string) => (
                <Typography.Text code copyable className="text-[13px]">
                  {c}
                </Typography.Text>
              ),
            },
            {
              title: "Type",
              dataIndex: "profileType",
              render: (t: string) => (
                <Tag className="border-teal-200 bg-teal-50 text-teal-900">{t}</Tag>
              ),
            },
            {
              title: "Usage",
              key: "usage",
              render: (_, row) => {
                const max = row.maxUses ?? 1;
                const used = row.usesCount ?? 0;
                return (
                  <div className="flex max-w-[140px] items-center gap-2">
                    <Progress
                      percent={Math.round((used / max) * 100)}
                      size="small"
                      showInfo={false}
                    />
                    <Typography.Text type="secondary" className="text-xs">
                      {used}/{max}
                    </Typography.Text>
                  </div>
                );
              },
            },
            {
              title: "Role",
              key: "role",
              render: (_, row) =>
                roles.find((r) => r.id === row.roleId)?.name ?? row.roleId,
            },
            {
              title: "",
              key: "actions",
              width: 100,
              render: (_, row) => (
                <Button
                  type="link"
                  danger
                  size="small"
                  onClick={async () => {
                    try {
                      await deleteInvite.mutateAsync(row.id);
                      message.success("Invite removed.");
                      void qc.invalidateQueries({ queryKey: inviteCodeKeys.all });
                    } catch (e) {
                      message.error(getApiErrorMessage(e, "Could not delete."));
                    }
                  }}
                >
                  Delete
                </Button>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title="Generate invite code"
        open={open}
        onCancel={() => setOpen(false)}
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
              setOpen(false);
              form.resetFields();
              void qc.invalidateQueries({ queryKey: inviteCodeKeys.all });
            } catch (e) {
              message.error(getApiErrorMessage(e, "Could not generate."));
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
              options={roles.map((r) => ({
                value: r.id,
                label: r.name ?? r.id,
              }))}
            />
          </Form.Item>
          <Form.Item name="profileType" label="Profile type" rules={[{ required: true }]}>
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
                    options={(Array.isArray(studentsQuery.data)
                      ? studentsQuery.data
                      : []
                    ).map((raw) => {
                      const s = raw as {
                        id: string;
                        firstName?: string;
                        lastName?: string;
                        admissionNumber?: string;
                      };
                      return {
                        value: s.id,
                        label: `${s.firstName ?? ""} ${s.lastName ?? ""} (${s.admissionNumber ?? s.id})`,
                      };
                    })}
                  />
                </Form.Item>
              ) : null
            }
          </Form.Item>
          <Form.Item name="maxUses" label="Max uses" rules={[{ required: true }]}>
            <InputNumber min={1} className="w-full" />
          </Form.Item>
          <Form.Item>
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
