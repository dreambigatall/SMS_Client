"use client";

import { Badge, DataTable, LoadError, toast } from "@/components/ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { useSetAccommodation } from "@/store/serverstate/server/online-exams/mutation";
import { onlineExamRosterQueryOptions } from "@/store/serverstate/server/online-exams/queries";
import type {
  OnlineExamSummary,
  RosterRow,
} from "@/store/serverstate/server/online-exams/types";
import { useQuery } from "@tanstack/react-query";
import { count, sectionName, studentName } from "./exam-bits";
import { ExtraMinutesPopover } from "./extra-minutes-popover";

function ExtraTimeEditor({ examId, row }: { examId: string; row: RosterRow }) {
  const setAccommodation = useSetAccommodation();
  const name = studentName(row.student);

  const save = async (extraMinutes: number, note: string) => {
    try {
      await setAccommodation.mutateAsync({
        examId,
        studentId: row.student.id,
        extraMinutes,
        note: note || undefined,
      });
      toast.success(extraMinutes ? "Extra time saved." : "Extra time removed.");
      return true;
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save extra time."));
      return false;
    }
  };

  return (
    <ExtraMinutesPopover
      trigger={row.extraMinutes ? `+${row.extraMinutes} min` : "Add extra time"}
      triggerLabel={
        row.extraMinutes
          ? `Change extra time for ${name}, now ${row.extraMinutes} minutes`
          : `Add extra time for ${name}`
      }
      quiet={!row.extraMinutes}
      title="Extra time for this exam"
      note={'Applies when the student starts. For someone already writing, use "Extend time" on the Results tab.'}
      reasonLabel="Reason (optional)"
      initialMinutes={row.extraMinutes || 15}
      initialReason={row.accommodationNote ?? ""}
      max={600}
      submitLabel="Save"
      pending={setAccommodation.isPending}
      onSubmit={save}
      onRemove={row.extraMinutes ? () => save(0, row.accommodationNote ?? "") : undefined}
    />
  );
}

/** Everyone assigned to the exam, with extra time and progress. */
export function ExamRosterPanel({ exam }: { exam: OnlineExamSummary }) {
  const rosterQuery = useQuery(onlineExamRosterQueryOptions(exam.id));
  const rows = rosterQuery.data ?? [];
  const notStarted = rows.filter((r) => r.attemptsUsed === 0).length;

  if (rosterQuery.isError) {
    return (
      <LoadError
        message={getApiErrorMessage(rosterQuery.error, "The students could not be loaded.")}
        onRetry={rosterQuery.refetch}
      />
    );
  }

  return (
    <div className="ox-stack">
      <p className="ox-text">
        {rosterQuery.data
          ? `${count(rows.length, "student")} assigned · ${notStarted} not started yet`
          : "Loading students…"}
      </p>
      <DataTable<RosterRow>
        framed
        rowKey={(r) => r.student.id}
        loading={rosterQuery.isPending}
        dataSource={rows}
        scroll={{ x: 760 }}
        pagination={{ pageSize: 20, hideOnSinglePage: true, showSizeChanger: false }}
        emptyText="No students are enrolled in these classes."
        columns={[
          {
            title: "Student",
            key: "student",
            render: (_, r) => (
              <>
                <strong>{studentName(r.student)}</strong>
                <span className="ui-cell-note">{r.student.admissionNumber}</span>
              </>
            ),
          },
          {
            title: "Class",
            dataIndex: "sectionId",
            render: (id: string) => sectionName(exam, id),
          },
          {
            title: "Progress",
            key: "progress",
            render: (_, r) =>
              r.inProgress ? (
                <Badge tone="info">Writing now</Badge>
              ) : r.attemptsUsed ? (
                <span className="ox-badges">
                  <Badge tone="success">{count(r.attemptsUsed, "attempt")}</Badge>
                  {r.needsManualGrading ? <Badge tone="warning">Needs marking</Badge> : null}
                </span>
              ) : (
                <Badge>Not started</Badge>
              ),
          },
          {
            title: "Best score",
            dataIndex: "bestScore",
            render: (v: number | null) => (v === null ? "—" : `${v} / ${exam.totalPoints}`),
          },
          {
            title: "Extra time",
            key: "extra",
            width: 170,
            render: (_, r) => (
              // A new key after saving, so the form opens with the saved minutes.
              <ExtraTimeEditor key={r.extraMinutes} examId={exam.id} row={r} />
            ),
          },
        ]}
      />
    </div>
  );
}
