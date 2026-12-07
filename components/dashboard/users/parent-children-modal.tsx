"use client";

import {
  Button,
  confirm,
  DataTable,
  Form,
  FormSelect,
  Modal,
  Notice,
  toast,
} from "@/components/ui";
import { optionFromName } from "@/components/dashboard/academics/academics-utils";
import { getApiErrorMessage } from "@/lib/api-error";
import { PERMISSIONS } from "@/lib/constants";
import {
  academicYearsQueryOptions,
  classLevelsQueryOptions,
  sectionEnrollmentsQueryOptions,
  sectionsQueryOptions,
} from "@/store/serverstate/server/academics/queries";
import type { SectionEnrollment } from "@/store/serverstate/server/academics/types";
import { useLinkParentStudent, useUnlinkParentStudent } from "@/store/serverstate/server/users/mutation";
import { userDetailQueryOptions, userKeys } from "@/store/serverstate/server/users/queries";
import { getSessionUser } from "@/store/uistate/user-session";
import { PlusOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { startTransition, useEffect, useMemo, useState } from "react";

type LinkedStudent = {
  id: string;
  firstName?: string;
  lastName?: string;
  admissionNumber?: string;
};

type UserDetail = {
  id: string;
  firstName?: string;
  lastName?: string;
  profileType?: string | null;
  parentProfile?: { id?: string; students?: LinkedStudent[] } | null;
};

type LinkFormValues = {
  academicYearId?: string | null;
  classLevelId?: string | null;
  sectionId?: string | null;
  studentId?: string | null;
};

function studentName(student: LinkedStudent) {
  return `${student.firstName ?? ""} ${student.lastName ?? ""}`.trim() || student.admissionNumber || student.id;
}

function enrollmentLabel(enrollment: SectionEnrollment) {
  if (!enrollment.student) return enrollment.studentId;
  const name = studentName(enrollment.student);
  return enrollment.student.admissionNumber ? `${name} (${enrollment.student.admissionNumber})` : name;
}

/**
 * Picks a student by year, grade and section, then links them to the parent.
 * Rendered once the years have loaded, so the current year is already chosen.
 */
function LinkChildForm({
  userId,
  linkedIds,
  defaultYearId,
  yearOptions,
}: {
  userId: string;
  linkedIds: Set<string>;
  defaultYearId?: string;
  yearOptions: { value: string; label: string }[];
}) {
  const qc = useQueryClient();
  const [form] = Form.useForm<LinkFormValues>();
  const linkStudent = useLinkParentStudent();

  const academicYearId = Form.useWatch("academicYearId", form);
  const classLevelId = Form.useWatch("classLevelId", form);
  const sectionId = Form.useWatch("sectionId", form);

  const levelsQuery = useQuery(classLevelsQueryOptions());
  const sectionsQuery = useQuery(sectionsQueryOptions());
  const enrollmentsQuery = useQuery({
    ...sectionEnrollmentsQueryOptions(sectionId ?? undefined, academicYearId ?? undefined),
    enabled: Boolean(sectionId && academicYearId),
  });

  const levelOptions = useMemo(() => (levelsQuery.data ?? []).map(optionFromName), [levelsQuery.data]);
  const sectionOptions = useMemo(
    () =>
      (sectionsQuery.data ?? [])
        .filter((section) => section.classLevelId === classLevelId)
        .map((section) => ({
          value: section.id,
          label: section.stream?.name ? `${section.name} · ${section.stream.name}` : section.name,
        })),
    [classLevelId, sectionsQuery.data],
  );
  const studentOptions = useMemo(
    () =>
      (enrollmentsQuery.data ?? [])
        .filter((enrollment) => enrollment.studentId && !linkedIds.has(enrollment.studentId))
        .map((enrollment) => ({ value: enrollment.studentId, label: enrollmentLabel(enrollment) })),
    [enrollmentsQuery.data, linkedIds],
  );

  const noneToLink = Boolean(sectionId) && !enrollmentsQuery.isFetching && studentOptions.length === 0;

  return (
    <Form<LinkFormValues>
      form={form}
      layout="vertical"
      requiredMark={false}
      initialValues={{ academicYearId: defaultYearId ?? null }}
      onValuesChange={(changed) => {
        // Each choice narrows the next one: clear what depends on it.
        if ("academicYearId" in changed || "classLevelId" in changed) {
          form.setFieldsValue({ sectionId: null, studentId: null });
        } else if ("sectionId" in changed) {
          form.setFieldValue("studentId", null);
        }
      }}
      onFinish={async (values) => {
        if (!values.studentId) return;
        try {
          await linkStudent.mutateAsync({ userId, studentId: values.studentId });
          toast.success("Child linked.");
          form.setFieldsValue({ classLevelId: null, sectionId: null, studentId: null });
          void qc.invalidateQueries({ queryKey: userKeys.detail(userId) });
        } catch (error) {
          toast.error(getApiErrorMessage(error, "Could not link the child."));
        }
      }}
    >
      <h3 className="ui-modal-subhead">Link another child</h3>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Form.Item
          name="academicYearId"
          label="Academic year"
          rules={[{ required: true, message: "Choose the academic year" }]}
        >
          <FormSelect options={yearOptions} placeholder="Choose a year" />
        </Form.Item>
        <Form.Item name="classLevelId" label="Grade" rules={[{ required: true, message: "Choose the grade" }]}>
          <FormSelect
            options={levelOptions}
            placeholder={levelsQuery.isPending ? "Loading grades…" : "Choose a grade"}
          />
        </Form.Item>
        <Form.Item name="sectionId" label="Section" rules={[{ required: true, message: "Choose the section" }]}>
          <FormSelect
            options={sectionOptions}
            disabled={!classLevelId}
            placeholder={classLevelId ? "Choose a section" : "Choose a grade first"}
          />
        </Form.Item>
        <Form.Item
          name="studentId"
          label="Student"
          rules={[{ required: true, message: "Choose the student" }]}
          extra={noneToLink ? "Everyone in this section is already linked, or the section is empty." : undefined}
        >
          <FormSelect
            options={studentOptions}
            disabled={!sectionId || studentOptions.length === 0}
            placeholder={
              !sectionId
                ? "Choose a section first"
                : enrollmentsQuery.isFetching
                  ? "Loading students…"
                  : studentOptions.length
                    ? "Choose a student"
                    : "No students to link"
            }
          />
        </Form.Item>
      </div>
      <div className="ui-modal-foot">
        <Button variant="primary" type="submit" disabled={linkStudent.isPending || noneToLink}>
          <PlusOutlined aria-hidden="true" />
          {linkStudent.isPending ? "Linking…" : "Link child"}
        </Button>
      </div>
    </Form>
  );
}

/** The children linked to a parent account: see them, unlink one, or link another. */
export function ParentChildrenModal({
  userId,
  parentName,
  open,
  onClose,
}: {
  userId?: string;
  parentName?: string;
  open: boolean;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [canManage, setCanManage] = useState(false);
  const unlinkStudent = useUnlinkParentStudent();

  useEffect(() => {
    const user = getSessionUser();
    startTransition(() => {
      setCanManage(Boolean(user?.permissions?.includes(PERMISSIONS.APPROVE_USERS)));
    });
  }, []);

  const userQuery = useQuery({
    ...userDetailQueryOptions(userId ?? ""),
    enabled: open && Boolean(userId),
  });
  const yearsQuery = useQuery({ ...academicYearsQueryOptions(), enabled: open && canManage });

  const user = userQuery.data as UserDetail | undefined;
  const linked = useMemo(() => user?.parentProfile?.students ?? [], [user]);
  const linkedIds = useMemo(() => new Set(linked.map((student) => student.id)), [linked]);

  const years = useMemo(() => yearsQuery.data ?? [], [yearsQuery.data]);
  const defaultYearId = years.find((year) => year.isCurrent)?.id ?? years[0]?.id;
  const yearOptions = useMemo(
    () => years.map((year) => ({ value: year.id, label: year.isCurrent ? `${year.name} (current)` : year.name })),
    [years],
  );

  const askUnlink = (student: LinkedStudent) =>
    void confirm({
      title: `Unlink ${studentName(student)}?`,
      description: `${parentName ?? "This parent"} will no longer see this child's attendance, results or report cards.`,
      confirmLabel: "Unlink",
      pendingLabel: "Unlinking…",
      danger: true,
      action: async () => {
        if (!userId) return;
        try {
          await unlinkStudent.mutateAsync({ userId, studentId: student.id });
          toast.success(`${studentName(student)} unlinked.`);
          void qc.invalidateQueries({ queryKey: userKeys.detail(userId) });
        } catch (error) {
          throw new Error(getApiErrorMessage(error, "Could not unlink the child."));
        }
      },
    });

  const isParent = user?.profileType === "PARENT";

  return (
    <Modal
      title={parentName ? `Children of ${parentName}` : "Linked children"}
      description="Link more children to this parent without a new invite."
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      size="lg"
    >
      {userQuery.isError ? (
        <Notice tone="danger">{getApiErrorMessage(userQuery.error, "Could not load this account.")}</Notice>
      ) : user && !isParent ? (
        <Notice tone="info">This account isn&apos;t a parent account.</Notice>
      ) : (
        <>
          <DataTable<LinkedStudent>
            framed
            size="small"
            rowKey="id"
            loading={userQuery.isPending}
            dataSource={linked}
            emptyText="No children linked yet."
            columns={[
              { title: "Student", key: "name", render: (_, student) => <strong>{studentName(student)}</strong> },
              {
                title: "Admission no.",
                dataIndex: "admissionNumber",
                render: (value?: string) => (value ? <code className="ui-code">{value}</code> : "—"),
              },
              ...(canManage
                ? [
                    {
                      title: <span className="sr-only">Actions</span>,
                      key: "actions",
                      align: "right" as const,
                      render: (_: unknown, student: LinkedStudent) => (
                        <Button
                          size="sm"
                          variant="quiet"
                          className="ui-danger-text"
                          aria-label={`Unlink ${studentName(student)}`}
                          disabled={linked.length <= 1}
                          onClick={() => askUnlink(student)}
                        >
                          Unlink
                        </Button>
                      ),
                    },
                  ]
                : []),
            ]}
          />
          {canManage && linked.length === 1 ? (
            <p className="mt-2 mb-0 text-[length:var(--type-sm)] text-[var(--muted)]">A parent keeps at least one linked child, so the last one can&apos;t be unlinked.</p>
          ) : null}

          {canManage && userId && isParent && yearsQuery.isSuccess ? (
            <div className="mt-5">
              <LinkChildForm
                userId={userId}
                linkedIds={linkedIds}
                defaultYearId={defaultYearId}
                yearOptions={yearOptions}
              />
            </div>
          ) : null}
        </>
      )}
    </Modal>
  );
}
