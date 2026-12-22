"use client";

import {
  Button,
  Form,
  FormSelect,
  Modal,
  Notice,
  RadioList,
  Result,
  toast,
} from "@/components/ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { examPeriodsQueryOptions } from "@/store/serverstate/server/academics/queries";
import { usePushScores } from "@/store/serverstate/server/online-exams/mutation";
import { onlineExamScoreLinksQueryOptions } from "@/store/serverstate/server/online-exams/queries";
import {
  SKIP_REASON_LABELS,
  type AttemptPolicy,
  type OnlineExamSummary,
  type PushScoresResult,
  type ScoreTargetType,
} from "@/store/serverstate/server/online-exams/types";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { count, sectionName } from "./exam-bits";

type Values = {
  target: ScoreTargetType;
  examPeriodId?: string;
  attemptPolicy: AttemptPolicy;
  missingAs: "SKIP" | "ZERO";
};

function PushForm({
  exam,
  onDone,
  onClose,
}: {
  exam: OnlineExamSummary;
  onDone: (result: PushScoresResult) => void;
  onClose: () => void;
}) {
  const [form] = Form.useForm<Values>();
  const target = Form.useWatch("target", form);
  const pushScores = usePushScores();
  const periodsQuery = useQuery({
    ...examPeriodsQueryOptions(exam.academicYear.id),
    enabled: target === "EXAM_PERIOD",
  });
  const linksQuery = useQuery(onlineExamScoreLinksQueryOptions(exam.id));
  const links = linksQuery.data ?? [];

  const periodOptions = useMemo(
    () =>
      (periodsQuery.data ?? []).map((p) => ({
        value: p.id,
        label: `${p.name} (out of ${Number(p.maxScore)})`,
        disabled: p.examStatus === "LOCKED" || p.examStatus === "PUBLISHED",
      })),
    [periodsQuery.data],
  );

  return (
    <Form<Values>
      form={form}
      layout="vertical"
      requiredMark={false}
      initialValues={{ target: "ASSESSMENT", attemptPolicy: "BEST", missingAs: "SKIP" }}
      onFinish={async (values) => {
        try {
          onDone(await pushScores.mutateAsync({ examId: exam.id, body: values }));
        } catch (e) {
          toast.error(getApiErrorMessage(e, "Could not send scores."));
        }
      }}
    >
      {links.length ? (
        <Notice tone="info" className="mb-5">
          Last sent {dayjs(links[0].pushedAt).format("MMM D, HH:mm")}. Sending again updates the same
          gradebook entries. Every change is kept in the score history.
        </Notice>
      ) : null}
      <Form.Item name="target" label="Record scores as">
        <RadioList<ScoreTargetType>
          label="Record scores as"
          options={[
            {
              value: "ASSESSMENT",
              label: "A gradebook quiz in each class",
              description: `Out of ${count(exam.totalPoints, "point")}, created automatically`,
            },
            {
              value: "EXAM_PERIOD",
              label: "Scores in a formal exam period",
              description: "Scaled to the period's maximum",
            },
          ]}
        />
      </Form.Item>
      {target === "EXAM_PERIOD" ? (
        <Form.Item
          name="examPeriodId"
          label="Exam period"
          rules={[{ required: true, message: "Choose an exam period" }]}
          extra="Locked or published periods can't receive scores."
        >
          <FormSelect
            options={periodOptions}
            placeholder={periodsQuery.isFetching ? "Loading…" : "Choose an exam period"}
          />
        </Form.Item>
      ) : null}
      <Form.Item name="attemptPolicy" label="If a student took it more than once">
        <RadioList<AttemptPolicy>
          label="If a student took it more than once"
          options={[
            { value: "BEST", label: "Use the best attempt" },
            { value: "LATEST", label: "Use the latest attempt" },
          ]}
        />
      </Form.Item>
      <Form.Item name="missingAs" label="Students who didn't take it">
        <RadioList<Values["missingAs"]>
          label="Students who didn't take it"
          options={[
            { value: "SKIP", label: "Leave blank" },
            { value: "ZERO", label: "Record 0" },
          ]}
        />
      </Form.Item>
      <p className="ox-hint">
        Attempts that still need marking are skipped. Mark them first, then send again.
      </p>
      {links.length ? (
        <div className="mt-5">
          <h3 className="ox-label mb-2">Sent before</h3>
          <ul className="ox-sent">
            {links.map((l) => (
              <li key={l.id}>
                {sectionName(exam, l.sectionId, "A class")} →{" "}
                {l.targetType === "ASSESSMENT" ? "gradebook quiz" : "exam period"} ·{" "}
                {count(l.pushedCount, "score")} · {dayjs(l.pushedAt).format("MMM D, HH:mm")}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="ui-modal-foot">
        <Button type="button" variant="quiet" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={pushScores.isPending}>
          {pushScores.isPending ? "Sending…" : "Send scores"}
        </Button>
      </div>
    </Form>
  );
}

function PushSummary({ exam, result }: { exam: OnlineExamSummary; result: PushScoresResult }) {
  const failed = result.sections.filter((s) => s.error);
  const skipped = Object.entries(
    result.skipped.reduce<Record<string, number>>((acc, s) => {
      acc[s.reason] = (acc[s.reason] ?? 0) + 1;
      return acc;
    }, {}),
  );
  return (
    <div className="ox-stack">
      <Result
        status={failed.length ? "warning" : "success"}
        title={`${count(result.pushed, "score")} recorded`}
        subTitle={
          result.target === "ASSESSMENT"
            ? "Saved as a quiz in each class's gradebook."
            : "Saved in the exam period, scaled to its maximum score."
        }
      />
      {failed.length ? (
        <Notice tone="danger">
          Some classes were not saved.{" "}
          {failed.map((s) => `${sectionName(exam, s.sectionId, "A class")}: ${s.error}`).join(" · ")}
        </Notice>
      ) : null}
      {skipped.length ? (
        <Notice tone="info">
          {count(result.skipped.length, "student")} skipped:{" "}
          {skipped.map(([reason, n]) => `${n} ${SKIP_REASON_LABELS[reason] ?? reason}`).join(", ")}.
        </Notice>
      ) : null}
    </div>
  );
}

/**
 * Copies online exam scores into the gradebook (a quiz per class) or an
 * existing formal exam period, so they count in results and report cards.
 */
export function PushScoresModal({
  exam,
  open,
  onClose,
}: {
  exam: OnlineExamSummary;
  open: boolean;
  onClose: () => void;
}) {
  const [result, setResult] = useState<PushScoresResult | null>(null);
  const close = () => {
    setResult(null);
    onClose();
  };

  return (
    <Modal
      open={open}
      onOpenChange={(next) => (next ? null : close())}
      title="Send scores to the gradebook"
      footer={
        result ? (
          <Button variant="primary" onClick={close}>
            Done
          </Button>
        ) : null
      }
    >
      {result ? (
        <PushSummary exam={exam} result={result} />
      ) : (
        <PushForm exam={exam} onDone={setResult} onClose={close} />
      )}
    </Modal>
  );
}
