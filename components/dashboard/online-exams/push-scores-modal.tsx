"use client";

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
import {
  Alert,
  App,
  Form,
  List,
  Modal,
  Radio,
  Result,
  Select,
  Space,
  Typography,
} from "antd";
import dayjs from "dayjs";
import { useMemo, useState } from "react";

type Values = {
  target: ScoreTargetType;
  examPeriodId?: string;
  attemptPolicy: AttemptPolicy;
  missingAs: "SKIP" | "ZERO";
};

function sectionName(exam: OnlineExamSummary, sectionId: string) {
  const s = exam.sections.find((x) => x.id === sectionId);
  return s ? [s.classLevel, s.stream, s.name].filter(Boolean).join(" ") : sectionId;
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
  const { message } = App.useApp();
  const [form] = Form.useForm<Values>();
  const target = Form.useWatch("target", form);
  const [result, setResult] = useState<PushScoresResult | null>(null);
  const pushScores = usePushScores();
  const periodsQuery = useQuery({
    ...examPeriodsQueryOptions(exam.academicYear.id),
    enabled: open && target === "EXAM_PERIOD",
  });
  const linksQuery = useQuery({
    ...onlineExamScoreLinksQueryOptions(exam.id),
    enabled: open,
  });

  const periodOptions = useMemo(
    () =>
      (periodsQuery.data ?? []).map((p) => ({
        value: p.id,
        label: `${p.name} (out of ${Number(p.maxScore)})`,
        disabled: p.examStatus === "LOCKED" || p.examStatus === "PUBLISHED",
      })),
    [periodsQuery.data],
  );

  const lastPush = linksQuery.data?.[0];
  const close = () => {
    setResult(null);
    onClose();
  };

  return (
    <Modal
      open={open}
      title="Send scores to the gradebook"
      onCancel={close}
      okText={result ? "Done" : "Send scores"}
      onOk={() => (result ? close() : form.submit())}
      okButtonProps={{ loading: pushScores.isPending }}
      cancelButtonProps={{ style: result ? { display: "none" } : undefined }}
      width={640}
      destroyOnHidden
    >
      {result ? (
        <>
          <Result
            status={result.sections.some((s) => s.error) ? "warning" : "success"}
            title={`${result.pushed} score(s) recorded`}
            subTitle={
              result.target === "ASSESSMENT"
                ? "Saved as a quiz in each class's gradebook."
                : "Saved in the exam period, scaled to its maximum score."
            }
          />
          {result.sections.some((s) => s.error) ? (
            <Alert
              type="error"
              showIcon
              className="mb-3"
              message="Some classes were not saved"
              description={result.sections
                .filter((s) => s.error)
                .map((s) => `${sectionName(exam, s.sectionId)}: ${s.error}`)
                .join(" · ")}
            />
          ) : null}
          {result.skipped.length ? (
            <Alert
              type="info"
              showIcon
              message={`${result.skipped.length} student(s) skipped`}
              description={Object.entries(
                result.skipped.reduce<Record<string, number>>((acc, s) => {
                  acc[s.reason] = (acc[s.reason] ?? 0) + 1;
                  return acc;
                }, {}),
              )
                .map(([reason, n]) => `${n} ${SKIP_REASON_LABELS[reason] ?? reason}`)
                .join(", ")}
            />
          ) : null}
        </>
      ) : (
        <Form<Values>
          form={form}
          layout="vertical"
          initialValues={{
            target: "ASSESSMENT",
            attemptPolicy: "BEST",
            missingAs: "SKIP",
          }}
          onFinish={async (values) => {
            try {
              const data = await pushScores.mutateAsync({
                examId: exam.id,
                body: values,
              });
              setResult(data);
            } catch (e) {
              message.error(getApiErrorMessage(e, "Could not send scores."));
            }
          }}
        >
          {lastPush ? (
            <Alert
              className="mb-4"
              type="info"
              showIcon
              message={`Last sent ${dayjs(lastPush.pushedAt).format("MMM D, HH:mm")}`}
              description="Sending again updates the same gradebook entries. Every change is kept in the score history."
            />
          ) : null}
          <Form.Item name="target" label="Record scores as">
            <Radio.Group>
              <Space direction="vertical">
                <Radio value="ASSESSMENT">
                  A gradebook quiz in each class{" "}
                  <Typography.Text type="secondary">
                    (out of {exam.totalPoints} points, created automatically)
                  </Typography.Text>
                </Radio>
                <Radio value="EXAM_PERIOD">
                  Scores in a formal exam period{" "}
                  <Typography.Text type="secondary">
                    (scaled to the period&apos;s maximum)
                  </Typography.Text>
                </Radio>
              </Space>
            </Radio.Group>
          </Form.Item>
          {target === "EXAM_PERIOD" ? (
            <Form.Item
              name="examPeriodId"
              label="Exam period"
              rules={[{ required: true, message: "Choose an exam period" }]}
              extra="Locked or published periods can't receive scores."
            >
              <Select
                options={periodOptions}
                loading={periodsQuery.isFetching}
                placeholder="Select exam period"
              />
            </Form.Item>
          ) : null}
          <Form.Item name="attemptPolicy" label="If a student took it more than once">
            <Radio.Group
              options={[
                { value: "BEST", label: "Use the best attempt" },
                { value: "LATEST", label: "Use the latest attempt" },
              ]}
            />
          </Form.Item>
          <Form.Item name="missingAs" label="Students who didn't take it">
            <Radio.Group
              options={[
                { value: "SKIP", label: "Leave blank" },
                { value: "ZERO", label: "Record 0" },
              ]}
            />
          </Form.Item>
          <Typography.Text type="secondary" className="text-xs">
            Attempts that still need marking are skipped. Mark them first, then
            send again.
          </Typography.Text>
          {linksQuery.data?.length ? (
            <List
              className="mt-3"
              size="small"
              header="Previously sent"
              dataSource={linksQuery.data}
              renderItem={(l) => (
                <List.Item>
                  {sectionName(exam, l.sectionId)} →{" "}
                  {l.targetType === "ASSESSMENT" ? "gradebook quiz" : "exam period"}{" "}
                  · {l.pushedCount} score(s) ·{" "}
                  {dayjs(l.pushedAt).format("MMM D, HH:mm")}
                </List.Item>
              )}
            />
          ) : null}
        </Form>
      )}
    </Modal>
  );
}
