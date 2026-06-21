"use client";

import { toApiDate } from "@/lib/date";
import { getApiErrorMessage } from "@/lib/api-error";
import { BRAND_NAME, PERMISSIONS } from "@/lib/constants";
import {
  onboardingFromChecklist,
  type OnboardingStepKey,
} from "@/lib/onboarding";
import {
  useCreateAcademicTerm,
  useCreateAcademicYear,
  useCreateClassLevel,
} from "@/store/serverstate/server/academics/mutation";
import { useUpdateAdmissionNumberSettings } from "@/store/serverstate/server/students/mutation";
import {
  academicTermsQueryOptions,
  academicYearsQueryOptions,
  classLevelsQueryOptions,
  onboardingChecklistQueryOptions,
} from "@/store/serverstate/server/academics/queries";
import { admissionNumberSettingsQueryOptions } from "@/store/serverstate/server/students/queries";
import type { AcademicYear } from "@/store/serverstate/server/academics/types";
import { setOnboarding } from "@/store/uistate/onboarding-session";
import { getSessionUser } from "@/store/uistate/user-session";
import { CheckCircleOutlined, RocketOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  App,
  Button,
  Card,
  Checkbox,
  DatePicker,
  Empty,
  Form,
  Input,
  InputNumber,
  Result,
  Select,
  Spin,
  Steps,
  Table,
  Typography,
} from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";

const TERM_TYPES = ["SEMESTER", "TRIMESTER", "QUARTER", "CUSTOM"];
const TERM_TYPE_COUNTS: Record<string, number> = {
  SEMESTER: 2,
  TRIMESTER: 3,
  QUARTER: 4,
  CUSTOM: 1,
};
const TERM_TYPE_LABELS: Record<string, string> = {
  SEMESTER: "Semester",
  TRIMESTER: "Trimester",
  QUARTER: "Quarter",
  CUSTOM: "Term",
};

const STEP_ORDER: OnboardingStepKey[] = [
  "academic_year",
  "academic_term",
  "class_levels",
  "admission_number",
];

function useHasPermission(permission: string) {
  const user = getSessionUser();
  return Boolean(user?.permissions?.includes(permission));
}

function stepIndex(key: OnboardingStepKey | null | undefined) {
  if (!key) return STEP_ORDER.length;
  const index = STEP_ORDER.indexOf(key);
  return index === -1 ? 0 : index;
}

function buildGeneratedTerms(year: AcademicYear, type: string) {
  const count = TERM_TYPE_COUNTS[type] ?? 1;
  const label = TERM_TYPE_LABELS[type] ?? "Term";
  const start = dayjs(year.startDate);
  const end = dayjs(year.endDate);
  const totalDays = end.diff(start, "day") + 1;
  const baseDays = Math.floor(totalDays / count);
  const remainderDays = totalDays % count;
  let cursor = start;

  return Array.from({ length: count }, (_, index) => {
    const days = baseDays + (index < remainderDays ? 1 : 0);
    const termStart = cursor;
    const termEnd = cursor.add(days - 1, "day");
    cursor = termEnd.add(1, "day");

    return {
      name: `${label} ${index + 1}`,
      code: `${label.charAt(0).toUpperCase()}${index + 1}`,
      sortOrder: index + 1,
      startDate: termStart,
      endDate: termEnd,
      isCurrent: index === 0,
    };
  });
}

export function OnboardingWizard() {
  const { message } = App.useApp();
  const router = useRouter();
  const [admissionForm] = Form.useForm();
  const [yearForm] = Form.useForm();
  const [termForm] = Form.useForm();
  const [levelForm] = Form.useForm();

  const canCreateStudents = useHasPermission(PERMISSIONS.CREATE_STUDENT);
  const canManageYears = useHasPermission(PERMISSIONS.MANAGE_ACADEMIC_YEARS);
  const canManageLevels = useHasPermission(PERMISSIONS.MANAGE_CLASS_LEVELS);

  const checklistQuery = useQuery(onboardingChecklistQueryOptions());
  const admissionSettingsQuery = useQuery(admissionNumberSettingsQueryOptions());
  const yearsQuery = useQuery(academicYearsQueryOptions());
  const levelsQuery = useQuery(classLevelsQueryOptions());

  const updateAdmissionSettings = useUpdateAdmissionNumberSettings();
  const createYear = useCreateAcademicYear();
  const createTerm = useCreateAcademicTerm();
  const createLevel = useCreateClassLevel();

  const activeStepKey =
    checklistQuery.data?.nextStep?.key ??
    (checklistQuery.data?.complete ? null : "academic_year");

  const selectedYearId = Form.useWatch("academicYearId", termForm) as
    | string
    | undefined;
  const yearStartDate = Form.useWatch("startDate", yearForm) as
    | Dayjs
    | undefined;
  const yearEndDate = Form.useWatch("endDate", yearForm) as Dayjs | undefined;

  const years = useMemo(() => yearsQuery.data ?? [], [yearsQuery.data]);
  const levels = useMemo(() => levelsQuery.data ?? [], [levelsQuery.data]);

  const effectiveYearId = useMemo(() => {
    if (selectedYearId) return selectedYearId;
    const current = years.find((year) => year.isCurrent);
    return current?.id ?? years[0]?.id;
  }, [selectedYearId, years]);

  const termsQuery = useQuery({
    ...academicTermsQueryOptions(effectiveYearId),
    enabled: Boolean(effectiveYearId),
  });
  const terms = termsQuery.data ?? [];

  const yearOptions = useMemo(
    () => years.map((year) => ({ value: year.id, label: year.name })),
    [years],
  );

  useEffect(() => {
    if (!checklistQuery.data) return;
    setOnboarding(onboardingFromChecklist(checklistQuery.data));
    if (checklistQuery.data.complete) {
      router.replace("/dashboard");
    }
  }, [checklistQuery.data, router]);

  useEffect(() => {
    if (!effectiveYearId || activeStepKey !== "academic_term") return;
    termForm.setFieldsValue({ academicYearId: effectiveYearId });
  }, [activeStepKey, effectiveYearId, termForm]);

  useEffect(() => {
    const settings = admissionSettingsQuery.data;
    if (!settings || activeStepKey !== "admission_number") return;
    admissionForm.setFieldsValue({
      prefix: settings.prefix,
      separator: settings.separator,
      yearMode: settings.yearMode,
      sequencePadding: settings.sequencePadding,
      resetPolicy: settings.resetPolicy,
      nextSequence: settings.nextSequence,
    });
  }, [activeStepKey, admissionForm, admissionSettingsQuery.data]);

  const onError = (error: unknown) => {
    message.error(getApiErrorMessage(error, "Something went wrong."));
  };

  const stepsItems = useMemo(() => {
    const steps = checklistQuery.data?.steps ?? [];
    return STEP_ORDER.map((key) => {
      const step = steps.find((item) => item.key === key);
      return {
        title: step?.label ?? key,
        description:
          step && step.count > 0 ? `${step.count} created` : undefined,
        status: step?.complete
          ? ("finish" as const)
          : key === activeStepKey
            ? ("process" as const)
            : ("wait" as const),
      };
    });
  }, [activeStepKey, checklistQuery.data?.steps]);

  if (checklistQuery.isPending) {
    return (
      <div className="flex min-h-[420px] items-center justify-center">
        <Spin size="large" tip="Loading setup checklist…" />
      </div>
    );
  }

  if (checklistQuery.isError) {
    return (
      <Result
        status="error"
        title="Could not load setup checklist"
        subTitle={getApiErrorMessage(
          checklistQuery.error,
          "Please try again.",
        )}
        extra={
          <Button type="primary" onClick={() => checklistQuery.refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  if (checklistQuery.data?.complete) {
    return (
      <div className="flex min-h-[420px] items-center justify-center">
        <Spin size="large" tip="Opening dashboard…" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-teal-100 text-teal-700">
          <RocketOutlined className="text-2xl" />
        </div>
        <Typography.Title level={2} className="!mb-2">
          Set up {BRAND_NAME}
        </Typography.Title>
        <Typography.Paragraph type="secondary" className="!mb-0">
          Complete these setup steps before using the rest of the system.
        </Typography.Paragraph>
      </div>

      <Steps
        current={stepIndex(activeStepKey)}
        items={stepsItems}
        className="mb-8"
        responsive
      />

      {activeStepKey === "admission_number" && (
        <Card title="Configure admission numbers" variant="borderless">
          {!canCreateStudents && !canManageYears ? (
            <Alert
              type="warning"
              showIcon
              message="You need student creation or academic setup permission to complete this step."
            />
          ) : (
            <Form
              form={admissionForm}
              layout="vertical"
              initialValues={{
                prefix: "ADM",
                separator: "-",
                yearMode: "CALENDAR_YEAR",
                sequencePadding: 4,
                resetPolicy: "CALENDAR_YEAR",
                nextSequence: 1,
              }}
              onFinish={async (values) => {
                try {
                  await updateAdmissionSettings.mutateAsync({
                    prefix: values.prefix,
                    separator: values.separator ?? "",
                    yearMode: values.yearMode,
                    sequencePadding: values.sequencePadding,
                    resetPolicy: values.resetPolicy,
                    nextSequence: values.nextSequence,
                  });
                  message.success("Admission number format saved.");
                } catch (error) {
                  onError(error);
                }
              }}
            >
              <Alert
                className="mb-4"
                type="info"
                showIcon
                message={`Preview: ${
                  admissionSettingsQuery.data?.preview ?? "ADM-2026-0001"
                }`}
                description="Registrars can still type an existing admission number manually, but the Generate button will follow this format."
              />
              <div className="grid grid-cols-2 gap-3">
                <Form.Item
                  name="prefix"
                  label="Prefix"
                  rules={[{ required: true }]}
                >
                  <Input placeholder="ADM" maxLength={20} />
                </Form.Item>
                <Form.Item name="separator" label="Separator">
                  <Input placeholder="-" maxLength={3} />
                </Form.Item>
              </div>
              <Form.Item
                name="yearMode"
                label="Year part"
                rules={[{ required: true }]}
              >
                <Select
                  options={[
                    { value: "CALENDAR_YEAR", label: "Calendar year" },
                    { value: "ACADEMIC_YEAR", label: "Academic year" },
                    { value: "NONE", label: "No year" },
                  ]}
                />
              </Form.Item>
              <div className="grid grid-cols-2 gap-3">
                <Form.Item
                  name="sequencePadding"
                  label="Sequence digits"
                  rules={[{ required: true }]}
                >
                  <InputNumber className="w-full" min={1} max={10} />
                </Form.Item>
                <Form.Item
                  name="nextSequence"
                  label="Next sequence"
                  rules={[{ required: true }]}
                >
                  <InputNumber className="w-full" min={1} />
                </Form.Item>
              </div>
              <Form.Item
                name="resetPolicy"
                label="Reset sequence"
                rules={[{ required: true }]}
              >
                <Select
                  options={[
                    { value: "CALENDAR_YEAR", label: "Every calendar year" },
                    { value: "ACADEMIC_YEAR", label: "Every academic year" },
                    { value: "NEVER", label: "Never" },
                  ]}
                />
              </Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                loading={updateAdmissionSettings.isPending}
                block
                size="large"
              >
                Save admission format
              </Button>
            </Form>
          )}
        </Card>
      )}

      {activeStepKey === "academic_year" && (
        <Card title="Create academic year" variant="borderless">
          {!canManageYears ? (
            <Alert
              type="warning"
              showIcon
              message="You need the manage_academic_years permission to complete this step."
            />
          ) : (
            <Form
              form={yearForm}
              layout="vertical"
              initialValues={{ isCurrent: true }}
              onFinish={async (values) => {
                try {
                  const startDate = values.startDate as Dayjs | undefined;
                  const endDate = values.endDate as Dayjs | undefined;
                  if (!startDate || !endDate) {
                    message.error("Start and end dates are required.");
                    return;
                  }
                  if (endDate.isBefore(startDate, "day")) {
                    message.error("End date cannot be before start date.");
                    return;
                  }
                  await createYear.mutateAsync({
                    name: values.name,
                    isCurrent: values.isCurrent,
                    startDate: toApiDate(startDate),
                    endDate: toApiDate(endDate),
                  });
                  yearForm.resetFields();
                  yearForm.setFieldsValue({ isCurrent: true });
                  message.success("Academic year created.");
                } catch (error) {
                  onError(error);
                }
              }}
            >
              <Form.Item
                name="name"
                label="Year name"
                rules={[{ required: true }]}
              >
                <Input placeholder="2025-2026" />
              </Form.Item>
              <Form.Item
                name="startDate"
                label="Start date"
                rules={[{ required: true }]}
              >
                <DatePicker
                  className="w-full"
                  format="YYYY-MM-DD"
                  disabledDate={(current) =>
                    Boolean(
                      yearEndDate &&
                        (current.isAfter(yearEndDate, "day") ||
                          current.isBefore(
                            yearEndDate.subtract(1, "year"),
                            "day",
                          )),
                    )
                  }
                />
              </Form.Item>
              <Form.Item
                name="endDate"
                label="End date"
                rules={[{ required: true }]}
              >
                <DatePicker
                  className="w-full"
                  format="YYYY-MM-DD"
                  disabledDate={(current) =>
                    Boolean(
                      yearStartDate &&
                        (current.isBefore(yearStartDate, "day") ||
                          current.isAfter(
                            yearStartDate.add(1, "year"),
                            "day",
                          )),
                    )
                  }
                />
              </Form.Item>
              <Form.Item name="isCurrent" valuePropName="checked">
                <Checkbox>Make this the active academic year</Checkbox>
              </Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                loading={createYear.isPending}
                block
                size="large"
              >
                Create academic year
              </Button>
            </Form>
          )}

          {years.length > 0 && (
            <div className="mt-6">
              <Typography.Text type="secondary">
                Existing years
              </Typography.Text>
              <Table<AcademicYear>
                className="mt-2"
                size="small"
                rowKey="id"
                pagination={false}
                dataSource={years}
                columns={[
                  { title: "Name", dataIndex: "name" },
                  { title: "Start", dataIndex: "startDate" },
                  { title: "End", dataIndex: "endDate" },
                  {
                    title: "Current",
                    dataIndex: "isCurrent",
                    render: (value: boolean) =>
                      value ? (
                        <CheckCircleOutlined className="text-teal-600" />
                      ) : null,
                  },
                ]}
              />
            </div>
          )}
        </Card>
      )}

      {activeStepKey === "academic_term" && (
        <Card title="Create academic term" variant="borderless">
          {!canManageYears ? (
            <Alert
              type="warning"
              showIcon
              message="You need the manage_academic_years permission to create terms."
            />
          ) : years.length === 0 ? (
            <Empty description="Create an academic year first." />
          ) : (
            <Form
              form={termForm}
              layout="vertical"
              initialValues={{
                academicYearId: effectiveYearId,
                type: "SEMESTER",
              }}
              onFinish={async (values) => {
                try {
                  const year = years.find(
                    (item) => item.id === values.academicYearId,
                  );
                  if (!year) {
                    message.error("Academic year is required.");
                    return;
                  }
                  if (terms.length > 0) {
                    message.error(
                      "This academic year already has terms. Remove or manage them from Academics Calendar.",
                    );
                    return;
                  }

                  const generatedTerms = buildGeneratedTerms(
                    year,
                    values.type,
                  );
                  for (const term of generatedTerms) {
                    await createTerm.mutateAsync({
                      academicYearId: values.academicYearId,
                      name: term.name,
                      type: values.type,
                      code: term.code,
                      sortOrder: term.sortOrder,
                      isCurrent: term.isCurrent,
                      startDate: toApiDate(term.startDate),
                      endDate: toApiDate(term.endDate),
                    });
                  }
                  termForm.resetFields();
                  termForm.setFieldsValue({
                    academicYearId: effectiveYearId,
                    type: "SEMESTER",
                  });
                  message.success(`${generatedTerms.length} terms created.`);
                } catch (error) {
                  onError(error);
                }
              }}
            >
              <Form.Item
                name="academicYearId"
                label="Academic year"
                rules={[{ required: true }]}
              >
                <Select options={yearOptions} />
              </Form.Item>
              <Form.Item
                name="type"
                label="Term structure"
                rules={[{ required: true }]}
                extra="The system will split the academic year into the selected number of terms."
              >
                <Select
                  options={TERM_TYPES.map((value) => ({
                    value,
                    label:
                      value === "SEMESTER"
                        ? "Semester - 2 terms"
                        : value === "TRIMESTER"
                          ? "Trimester - 3 terms"
                          : value === "QUARTER"
                            ? "Quarter - 4 terms"
                            : "Custom - 1 term",
                  }))}
                />
              </Form.Item>
              <Alert
                className="mb-4"
                type="info"
                showIcon
                message="Terms are generated automatically"
                description="For example, Semester creates Semester 1 and Semester 2. Trimester creates three terms. Quarter creates four terms. The first generated term is marked current."
              />
              <Button
                type="primary"
                htmlType="submit"
                loading={createTerm.isPending}
                block
                size="large"
              >
                Generate terms
              </Button>
            </Form>
          )}

          {terms.length > 0 && (
            <div className="mt-6">
              <Typography.Text type="secondary">Terms added</Typography.Text>
              <Table
                className="mt-2"
                size="small"
                rowKey="id"
                pagination={false}
                dataSource={terms}
                columns={[
                  { title: "Name", dataIndex: "name" },
                  { title: "Type", dataIndex: "type" },
                  { title: "Start", dataIndex: "startDate" },
                  { title: "End", dataIndex: "endDate" },
                ]}
              />
            </div>
          )}
        </Card>
      )}

      {activeStepKey === "class_levels" && (
        <Card title="Create class levels" variant="borderless">
          {!canManageLevels ? (
            <Alert
              type="warning"
              showIcon
              message="You need the manage_class_levels permission to complete this step."
            />
          ) : (
            <Form
              form={levelForm}
              layout="vertical"
              onFinish={async (values) => {
                try {
                  await createLevel.mutateAsync(values);
                  levelForm.resetFields();
                  message.success("Class level created.");
                } catch (error) {
                  onError(error);
                }
              }}
            >
              <Form.Item
                name="name"
                label="Class level name"
                rules={[{ required: true }]}
              >
                <Input placeholder="Grade 1" maxLength={50} />
              </Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                loading={createLevel.isPending}
                block
                size="large"
              >
                Add class level
              </Button>
            </Form>
          )}

          {levels.length > 0 && (
            <div className="mt-6">
              <Typography.Text type="secondary">
                Class levels added
              </Typography.Text>
              <Table
                className="mt-2"
                size="small"
                rowKey="id"
                pagination={false}
                dataSource={levels}
                columns={[{ title: "Name", dataIndex: "name" }]}
              />
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
