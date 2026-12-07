"use client";

import "./parent.css";
import {
  Badge,
  Button,
  DataTable,
  Descriptions,
  Empty,
  PageHeader,
  Panel,
  SelectField,
  Skeleton,
} from "@/components/ui";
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
  formatGradeLabel,
  formatScore,
  subjectRowKey,
  type ReportCardSubjectRow,
} from "@/components/dashboard/parent/report-card-utils";
import dayjs from "dayjs";
import { useMemo, useState } from "react";

function statusLabel(status: string) {
  const lower = status.toLowerCase().replace(/_/g, " ");
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export function ParentReportCardsWorkspace() {
  const { selectedChild, selectedChildId, selectChild } = useSelectedChild();
  const [selectedReportId, setSelectedReportId] = useState<string>();

  const reportCardsQuery = useQuery(
    parentReportCardsQueryOptions({
      studentId: selectedChildId ?? "",
    }),
  );

  const reports = useMemo(() => reportCardsQuery.data ?? [], [reportCardsQuery.data]);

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
      <PageHeader
        icon={<FileTextOutlined />}
        title="Report cards"
        description={`Published report cards for ${childDisplayName(selectedChild)}.`}
        actions={
          <ParentChildPicker
            value={selectedChildId}
            onChange={selectChild}
          />
        }
      />

      {!selectedChildId ? (
        <Panel>
          <Empty description="Choose a child to see their report cards." />
        </Panel>
      ) : reports.length === 0 && !reportCardsQuery.isPending ? (
        <Panel>
          <Empty description="No report cards have been published for this child yet." />
        </Panel>
      ) : (
        <>
          <Panel className="mb-4 no-print">
            <div className="ui-toolbar">
              <SelectField
                label="Report card"
                placeholder={reportCardsQuery.isPending ? "Loading report cards…" : "Choose a report card"}
                value={selectedReport?.id ?? null}
                options={reports.map((report) => ({
                  value: report.id,
                  label:
                    [report.academicYear?.name, report.academicTerm?.name].filter(Boolean).join(" · ") ||
                    "Report card",
                }))}
                onValueChange={(next) => setSelectedReportId(next ?? undefined)}
              />
              {selectedReport ? <Badge tone="info">{statusLabel(selectedReport.reportStatus)}</Badge> : null}
              {publishedQuery.data ? (
                <Button onClick={printReportCard}>
                  <PrinterOutlined aria-hidden="true" />
                  Print or save as PDF
                </Button>
              ) : null}
            </div>
          </Panel>

          {selectedReport && publishedQuery.isPending ? (
            <Panel className="no-print">
              <Skeleton active paragraph={{ rows: 4 }} />
            </Panel>
          ) : null}

          {selectedReport && publishedQuery.data ? (
            <>
              <Panel title="Summary" className="no-print mb-4">
                <Descriptions
                  bordered
                  size="small"
                  column={1}
                  items={[
                    {
                      key: "average",
                      label: "Average score",
                      children: publishedQuery.data.averageScore ?? "—",
                    },
                    {
                      key: "published",
                      label: "Published",
                      children: selectedReport.publishedAt
                        ? dayjs(selectedReport.publishedAt).format("MMM D, YYYY")
                        : "—",
                    },
                    { key: "section", label: "Section", children: selectedReport.section?.name ?? "—" },
                  ]}
                />
              </Panel>

              <Panel title="Subjects" flush className="no-print">
                <DataTable<ReportCardSubjectRow>
                  rowKey={subjectRowKey}
                  dataSource={snapshot?.subjects ?? []}
                  emptyText="No subject scores on this report card."
                  columns={[
                    {
                      title: "Subject",
                      key: "subject",
                      render: (_, row) => row.subject?.name ?? "Subject",
                    },
                    {
                      title: "Score",
                      key: "score",
                      align: "right",
                      render: (_, row) => formatScore(row.finalScore),
                    },
                    {
                      title: "Grade",
                      key: "grade",
                      render: (_, row) => formatGradeLabel(row.grade),
                    },
                  ]}
                />
              </Panel>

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
