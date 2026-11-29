"use client";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import {
  childDisplayName,
  ParentChildPicker,
  useSelectedChild,
} from "@/components/dashboard/parent/parent-child-picker";
import {
  printReportCard,
  ReportCardPrintView,
} from "@/components/dashboard/parent/report-card-print-view";
import {
  parentPublishedReportCardQueryOptions,
  parentReportCardsQueryOptions,
} from "@/store/serverstate/server/parent-portal/queries";
import { FileTextOutlined, PrinterOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import {
  Button,
  Card,
  Descriptions,
  Empty,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import {
  formatGradeLabel,
  formatScore,
  subjectRowKey,
  type ReportCardSubjectRow,
} from "@/components/dashboard/parent/report-card-utils";
import dayjs from "dayjs";
import { useMemo, useState } from "react";

export function ParentReportCardsWorkspace() {
  const { selectedChild, selectedChildId, selectChild } = useSelectedChild();
  const [selectedReportId, setSelectedReportId] = useState<string>();

  const reportCardsQuery = useQuery(
    parentReportCardsQueryOptions({
      studentId: selectedChildId ?? "",
    }),
  );

  const reports = reportCardsQuery.data ?? [];

  const selectedReport = useMemo(() => {
    if (selectedReportId) {
      return reports.find((report) => report.id === selectedReportId);
    }
    return reports[0];
  }, [reports, selectedReportId]);

  const publishedQuery = useQuery(
    parentPublishedReportCardQueryOptions({
      studentId: selectedChildId ?? "",
      academicYearId: selectedReport?.academicYear?.id ?? "",
      academicTermId: selectedReport?.academicTerm?.id ?? null,
    }),
  );

  const snapshot = publishedQuery.data?.snapshot as
    | {
        subjects?: ReportCardSubjectRow[];
        attendance?: { totals?: Record<string, number> };
      }
    | undefined;

  return (
    <div>
      <DashboardPageHeader
        icon={<FileTextOutlined />}
        title="Report cards"
        description={`Published report cards for ${childDisplayName(selectedChild)}.`}
        extra={
          <ParentChildPicker
            value={selectedChildId}
            onChange={selectChild}
          />
        }
      />

      {!selectedChildId ? (
        <Empty description="Select a child to view report cards." />
      ) : reports.length === 0 && !reportCardsQuery.isPending ? (
        <Card>
          <Empty description="No published report cards yet for this child." />
        </Card>
      ) : (
        <>
          <Card className="mb-4 no-print">
            <Space wrap>
              <Select
                placeholder="Choose report card"
                style={{ minWidth: 280 }}
                loading={reportCardsQuery.isPending}
                value={selectedReport?.id}
                options={reports.map((report) => ({
                  value: report.id,
                  label: [
                    report.academicYear?.name,
                    report.academicTerm?.name,
                  ]
                    .filter(Boolean)
                    .join(" · "),
                }))}
                onChange={setSelectedReportId}
              />
              {selectedReport ? (
                <Tag color="blue">{selectedReport.reportStatus}</Tag>
              ) : null}
              {publishedQuery.data ? (
                <Button
                  icon={<PrinterOutlined />}
                  onClick={printReportCard}
                >
                  Print / Save as PDF
                </Button>
              ) : null}
            </Space>
          </Card>

          {selectedReport && publishedQuery.data ? (
            <>
              <Card loading={publishedQuery.isPending} className="no-print mb-4 print:hidden">
                <Descriptions bordered size="small" column={1} className="mb-4">
                  <Descriptions.Item label="Average score">
                    {publishedQuery.data?.averageScore ?? "—"}
                  </Descriptions.Item>
                  <Descriptions.Item label="Published">
                    {selectedReport.publishedAt
                      ? dayjs(selectedReport.publishedAt).format("MMM D, YYYY")
                      : "—"}
                  </Descriptions.Item>
                  <Descriptions.Item label="Section">
                    {selectedReport.section?.name ?? "—"}
                  </Descriptions.Item>
                </Descriptions>

                <Typography.Title level={5}>Subjects</Typography.Title>
                <Table<ReportCardSubjectRow>
                  rowKey={subjectRowKey}
                  pagination={false}
                  dataSource={snapshot?.subjects ?? []}
                  columns={[
                    {
                      title: "Subject",
                      key: "subject",
                      render: (_, row) => row.subject?.name ?? "Subject",
                    },
                    {
                      title: "Score",
                      key: "score",
                      render: (_, row) => formatScore(row.finalScore),
                    },
                    {
                      title: "Grade",
                      key: "grade",
                      render: (_, row) => formatGradeLabel(row.grade),
                    },
                  ]}
                />
              </Card>

              <div className="report-card-print-only">
                <ReportCardPrintView report={publishedQuery.data} />
              </div>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
