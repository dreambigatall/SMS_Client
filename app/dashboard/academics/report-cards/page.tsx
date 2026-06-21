"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { getApiErrorMessage } from "@/lib/api-error";
import { PERMISSIONS } from "@/lib/constants";
import {
  useBulkPublishReportCards,
  useLockPublishedReportCard,
  usePublishReportCard,
} from "@/store/serverstate/server/academics/mutation";
import {
  academicTermsQueryOptions,
  academicYearsQueryOptions,
  publishedReportCardQueryOptions,
  reportCardPreviewQueryOptions,
  sectionsQueryOptions,
} from "@/store/serverstate/server/academics/queries";
import type {
  AttendanceTotals,
  ReportCardPreview,
  ReportCardSubjectPreview,
} from "@/store/serverstate/server/academics/types";
import { studentsListQueryOptions } from "@/store/serverstate/server/students/queries";
import { getSessionUser } from "@/store/uistate/user-session";
import { FileTextOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import {
  App,
  Alert,
  Button,
  Card,
  Empty,
  Popconfirm,
  Progress,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from "antd";
import dayjs from "dayjs";
import { startTransition, useEffect, useMemo, useState } from "react";

type StudentOption = {
  id?: string;
  firstName?: string;
  lastName?: string;
  admissionNumber?: string;
};

function studentLabel(student: StudentOption) {
  return (
    `${student.firstName ?? ""} ${student.lastName ?? ""}`.trim() ||
    student.admissionNumber ||
    student.id ||
    "Student"
  );
}

function numberValue(value?: number | null) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function formatScore(value?: number | null) {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toFixed(1)
    : "-";
}

function attendanceTotal(totals: AttendanceTotals) {
  return totals.PRESENT + totals.ABSENT + totals.LATE + totals.EXCUSED;
}

export default function ReportCardsPage() {
  const { message } = App.useApp();
  const [selectedStudentId, setSelectedStudentId] = useState<string>();
  const [selectedYearId, setSelectedYearId] = useState<string>();
  const [selectedTermId, setSelectedTermId] = useState<string>();
  const [bulkSectionId, setBulkSectionId] = useState<string>();
  const [viewMode, setViewMode] = useState<"preview" | "published">("preview");
  const sessionUser = getSessionUser();
  const canPublish = Boolean(
    sessionUser?.permissions?.includes(PERMISSIONS.MANAGE_RESULT_RULES) ||
    sessionUser?.permissions?.includes(PERMISSIONS.MANAGE_GRADEBOOK) ||
    sessionUser?.permissions?.includes(PERMISSIONS.MANAGE_EXAMS),
  );

  const yearsQuery = useQuery(academicYearsQueryOptions());
  const sectionsQuery = useQuery(sectionsQueryOptions());
  const termsQuery = useQuery(academicTermsQueryOptions(selectedYearId));
  const studentsQuery = useQuery(
    studentsListQueryOptions({ page: 1, limit: 100 }),
  );
  const students = useMemo(
    () => (studentsQuery.data?.data ?? []) as StudentOption[],
    [studentsQuery.data],
  );

  useEffect(() => {
    if (selectedYearId || !yearsQuery.data?.length) return;
    const current = yearsQuery.data.find((year) => year.isCurrent);
    startTransition(() => {
      setSelectedYearId((current ?? yearsQuery.data[0]).id);
    });
  }, [selectedYearId, yearsQuery.data]);

  useEffect(() => {
    if (selectedTermId || !selectedYearId || !termsQuery.data?.length) return;
    const current = termsQuery.data.find((term) => term.isCurrent);
    startTransition(() => {
      setSelectedTermId((current ?? termsQuery.data[0]).id);
    });
  }, [selectedTermId, selectedYearId, termsQuery.data]);

  const previewQuery = useQuery(
    reportCardPreviewQueryOptions(
      selectedStudentId && selectedYearId
        ? {
            studentId: selectedStudentId,
            academicYearId: selectedYearId,
            academicTermId: selectedTermId ?? undefined,
          }
        : undefined,
    ),
  );
  const publishedQuery = useQuery(
    publishedReportCardQueryOptions(
      selectedStudentId && selectedYearId
        ? {
            studentId: selectedStudentId,
            academicYearId: selectedYearId,
            academicTermId: selectedTermId ?? undefined,
          }
        : undefined,
    ),
  );
  const publishReport = usePublishReportCard();
  const bulkPublish = useBulkPublishReportCards();
  const lockReport = useLockPublishedReportCard();
  const publishedReport = publishedQuery.data;
  const activeReport: ReportCardPreview | undefined =
    viewMode === "published" && publishedReport
      ? publishedReport.snapshot
      : previewQuery.data;
  const attendance = activeReport?.attendance;
  const attendanceCount = attendance ? attendanceTotal(attendance.totals) : 0;
  const publish = async () => {
    if (!selectedStudentId || !selectedYearId) return;
    try {
      await publishReport.mutateAsync({
        studentId: selectedStudentId,
        academicYearId: selectedYearId,
        academicTermId: selectedTermId ?? undefined,
      });
      message.success("Report card published.");
      startTransition(() => setViewMode("published"));
    } catch (error) {
      message.error(
        getApiErrorMessage(error, "Could not publish report card."),
      );
    }
  };

  const lock = async () => {
    if (!publishedReport) return;
    try {
      await lockReport.mutateAsync(publishedReport.id);
      message.success("Report card locked.");
    } catch (error) {
      message.error(getApiErrorMessage(error, "Could not lock report card."));
    }
  };

  const publishSection = async () => {
    if (!bulkSectionId || !selectedYearId) return;
    try {
      const result = await bulkPublish.mutateAsync({
        sectionId: bulkSectionId,
        academicYearId: selectedYearId,
        academicTermId: selectedTermId ?? undefined,
        skipIncomplete: true,
      });
      message.success(
        `Published ${result.summary.publishedCount} report cards. Skipped ${result.summary.skippedIncompleteCount} incomplete.`,
      );
    } catch (error) {
      message.error(
        getApiErrorMessage(error, "Could not bulk publish report cards."),
      );
    }
  };

  const sectionOptions = (sectionsQuery.data ?? []).map((section) => ({
    value: section.id,
    label: [
      section.classLevel?.name,
      section.stream?.name,
      section.name,
    ]
      .filter(Boolean)
      .join(" - "),
  }));

  return (
    <div>
      <DashboardPageHeader
        icon={<FileTextOutlined />}
        title="Report card preview"
        description="Preview calculated student results using configured grading scales, result formulas, gradebook scores, formal exams, and attendance."
        extra={
          <Space wrap>
            <Select
              size="large"
              value={viewMode}
              onChange={(value) =>
                startTransition(() =>
                  setViewMode(value as "preview" | "published"),
                )
              }
              options={[
                { value: "preview", label: "Live preview" },
                { value: "published", label: "Published snapshot" },
              ]}
            />
            {canPublish ? (
              <Popconfirm
                title="Publish this report card?"
                description="This stores the current complete preview as the official snapshot."
                onConfirm={publish}
              >
                <Button
                  type="primary"
                  disabled={
                    !selectedStudentId ||
                    !selectedYearId ||
                    !previewQuery.data?.summary.isComplete ||
                    publishedReport?.reportStatus === "LOCKED"
                  }
                  loading={publishReport.isPending}
                >
                  Publish
                </Button>
              </Popconfirm>
            ) : null}
            {canPublish && publishedReport ? (
              <Popconfirm
                title="Lock this published report?"
                description="Locked reports cannot be republished."
                onConfirm={lock}
              >
                <Button
                  disabled={publishedReport.reportStatus === "LOCKED"}
                  loading={lockReport.isPending}
                >
                  Lock
                </Button>
              </Popconfirm>
            ) : null}
          </Space>
        }
      />

      <Card
        variant="outlined"
        className="mb-4 border-teal-900/10 bg-white/90 shadow-sm shadow-teal-900/5"
      >
        <div className="grid gap-3 md:grid-cols-3">
          <Select
            size="large"
            showSearch
            loading={studentsQuery.isFetching}
            placeholder="Select student"
            value={selectedStudentId}
            optionFilterProp="label"
            onChange={(value) => {
              startTransition(() => setSelectedStudentId(value));
            }}
            options={students
              .filter((student) => student.id)
              .map((student) => ({
                value: student.id,
                label: `${studentLabel(student)}${
                  student.admissionNumber ? ` - ${student.admissionNumber}` : ""
                }`,
              }))}
          />
          <Select
            size="large"
            loading={yearsQuery.isFetching}
            placeholder="Academic year"
            value={selectedYearId}
            onChange={(value) => {
              startTransition(() => {
                setSelectedYearId(value);
                setSelectedTermId(undefined);
              });
            }}
            options={(yearsQuery.data ?? []).map((year) => ({
              value: year.id,
              label: year.name,
            }))}
          />
          <Select
            size="large"
            allowClear
            loading={termsQuery.isFetching}
            placeholder="Academic term"
            value={selectedTermId}
            onChange={(value) => {
              startTransition(() => setSelectedTermId(value));
            }}
            options={(termsQuery.data ?? []).map((term) => ({
              value: term.id,
              label: term.name,
            }))}
          />
        </div>
      </Card>

      {canPublish ? (
        <Card
          variant="outlined"
          title="Bulk publish by section"
          className="mb-4 border-teal-900/10 bg-white/90 shadow-sm shadow-teal-900/5"
        >
          <Typography.Paragraph type="secondary" className="!mb-3">
            Publish complete report cards for every enrolled student in a
            section. Incomplete previews are skipped automatically.
          </Typography.Paragraph>
          <Space wrap>
            <Select
              size="large"
              showSearch
              loading={sectionsQuery.isFetching}
              placeholder="Select section"
              value={bulkSectionId}
              optionFilterProp="label"
              onChange={(value) => {
                startTransition(() => setBulkSectionId(value));
              }}
              options={sectionOptions}
              className="min-w-[240px]"
            />
            <Popconfirm
              title="Publish report cards for this section?"
              description="Only students with complete previews will be published."
              onConfirm={publishSection}
            >
              <Button
                type="primary"
                disabled={!bulkSectionId || !selectedYearId}
                loading={bulkPublish.isPending}
              >
                Bulk publish section
              </Button>
            </Popconfirm>
          </Space>
        </Card>
      ) : null}

      {previewQuery.isError ? (
        <Alert
          type="error"
          showIcon
          className="mb-4"
          message={getApiErrorMessage(
            previewQuery.error,
            "Could not load report card preview.",
          )}
        />
      ) : null}

      {viewMode === "published" && publishedQuery.isError ? (
        <Alert
          type="warning"
          showIcon
          className="mb-4"
          message="No published report card found for this student and period."
        />
      ) : null}

      {publishedReport ? (
        <Alert
          type={publishedReport.reportStatus === "LOCKED" ? "success" : "info"}
          showIcon
          className="mb-4"
          message={`Published report: ${publishedReport.reportStatus}`}
          description={`Published ${dayjs(publishedReport.publishedAt).format(
            "MMM D, YYYY h:mm A",
          )}${
            publishedReport.lockedAt
              ? `, locked ${dayjs(publishedReport.lockedAt).format(
                  "MMM D, YYYY h:mm A",
                )}`
              : ""
          }`}
        />
      ) : null}

      <div className="mb-4 grid gap-3 md:grid-cols-4">
        <Card variant="outlined" className="border-teal-900/10">
          <Statistic
            title="Average"
            value={numberValue(activeReport?.summary.averageScore)}
            precision={1}
            suffix="%"
          />
        </Card>
        <Card variant="outlined" className="border-teal-900/10">
          <Statistic
            title="Complete subjects"
            value={activeReport?.summary.completeSubjectCount ?? 0}
            suffix={`/ ${activeReport?.summary.subjectCount ?? 0}`}
          />
        </Card>
        <Card variant="outlined" className="border-teal-900/10">
          <Statistic title="Attendance records" value={attendanceCount} />
        </Card>
        <Card variant="outlined" className="border-teal-900/10">
          <Statistic
            title="Status"
            value={activeReport?.summary.isComplete ? "Complete" : "Draft"}
            valueRender={() => (
              <Tag
                color={activeReport?.summary.isComplete ? "green" : "orange"}
              >
                {activeReport?.summary.isComplete
                  ? "Complete"
                  : "Draft preview"}
              </Tag>
            )}
          />
        </Card>
      </div>

      {activeReport ? (
        <Card
          variant="outlined"
          className="mb-4 border-teal-900/10 bg-white/90 shadow-sm shadow-teal-900/5"
        >
          <Space wrap size="large">
            <div>
              <Typography.Text type="secondary">Student</Typography.Text>
              <br />
              <Typography.Text strong>
                {studentLabel(activeReport.student)}
              </Typography.Text>
            </div>
            <div>
              <Typography.Text type="secondary">Admission</Typography.Text>
              <br />
              <Typography.Text strong>
                {activeReport.student.admissionNumber ?? "-"}
              </Typography.Text>
            </div>
            <div>
              <Typography.Text type="secondary">Section</Typography.Text>
              <br />
              <Typography.Text strong>
                {[
                  activeReport.enrollment.section?.classLevel?.name,
                  activeReport.enrollment.section?.stream?.name,
                  activeReport.enrollment.section?.name,
                ]
                  .filter(Boolean)
                  .join(" - ") || "-"}
              </Typography.Text>
            </div>
            <div>
              <Typography.Text type="secondary">Attendance</Typography.Text>
              <br />
              <Space wrap>
                <Tag color="green">P {attendance?.totals.PRESENT ?? 0}</Tag>
                <Tag color="red">A {attendance?.totals.ABSENT ?? 0}</Tag>
                <Tag color="orange">L {attendance?.totals.LATE ?? 0}</Tag>
                <Tag color="blue">E {attendance?.totals.EXCUSED ?? 0}</Tag>
              </Space>
            </div>
          </Space>
        </Card>
      ) : null}

      <Card
        variant="outlined"
        className="overflow-hidden border-teal-900/10 bg-white/90 shadow-md shadow-teal-900/5"
        styles={{ body: { padding: 0 } }}
      >
        <Table<ReportCardSubjectPreview>
          rowKey={(row) => row.subject.id}
          loading={
            viewMode === "published"
              ? publishedQuery.isFetching
              : previewQuery.isFetching
          }
          dataSource={activeReport?.subjects ?? []}
          pagination={false}
          scroll={{ x: "max-content" }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  selectedStudentId && selectedYearId
                    ? "No report subjects found"
                    : "Select a student and academic year to preview report card"
                }
              />
            ),
          }}
          expandable={{
            expandedRowRender: (row) => (
              <div className="space-y-3">
                {(row.components ?? []).map((component) => (
                  <Card
                    key={`${component.componentType}-${component.label}`}
                    size="small"
                    variant="outlined"
                  >
                    <div className="grid gap-3 md:grid-cols-[1fr_160px_160px]">
                      <div>
                        <Typography.Text strong>
                          {component.label}
                        </Typography.Text>
                        <br />
                        <Typography.Text type="secondary">
                          Weight {component.weightPercent}%
                        </Typography.Text>
                      </div>
                      <Statistic
                        title="Component score"
                        value={numberValue(component.scorePercent)}
                        precision={1}
                        suffix="%"
                      />
                      <Progress
                        percent={numberValue(component.scorePercent)}
                        size="small"
                      />
                    </div>
                  </Card>
                ))}
              </div>
            ),
          }}
          columns={[
            {
              title: "Subject",
              render: (_, row) => (
                <div>
                  <Typography.Text strong>{row.subject.name}</Typography.Text>
                  <br />
                  <Typography.Text type="secondary" className="text-[13px]">
                    {row.formula?.name ?? row.message ?? "No formula"}
                  </Typography.Text>
                </div>
              ),
            },
            {
              title: "Score",
              render: (_, row) => `${formatScore(row.finalScore)}%`,
            },
            {
              title: "Grade",
              render: (_, row) =>
                row.grade ? (
                  <Tag color="green">{row.grade.label}</Tag>
                ) : (
                  <Tag color="orange">Incomplete</Tag>
                ),
            },
            {
              title: "Remark",
              render: (_, row) => row.grade?.remark ?? row.message ?? "-",
            },
            {
              title: "Completion",
              render: (_, row) => (
                <Tag color={row.isComplete ? "green" : "orange"}>
                  {row.isComplete ? "Complete" : "Draft"}
                </Tag>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
