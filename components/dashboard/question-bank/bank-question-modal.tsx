"use client";

import { getApiErrorMessage } from "@/lib/api-error";
import { classLevelsQueryOptions } from "@/store/serverstate/server/academics/queries";
import {
  DIFFICULTY_LABELS,
  questionBankTagsQueryOptions,
  useSaveBankQuestion,
  type BankQuestion,
  type QuestionDifficulty,
} from "@/store/serverstate/server/question-bank/api";
import {
  QUESTION_TYPE_LABELS,
  type OnlineExamQuestion,
  type OnlineQuestionType,
} from "@/store/serverstate/server/online-exams/types";
import { useQuery } from "@tanstack/react-query";
import { Alert, App, Form, Modal, Select } from "antd";
import { useState } from "react";
import {
  blankQuestion,
  QuestionBuilder,
  questionProblems,
} from "../online-exams/question-builder";
import { useAuthorSubjects } from "./use-author-subjects";

function fromBank(item: BankQuestion): OnlineExamQuestion {
  return {
    type: item.type,
    prompt: item.prompt,
    options: item.options,
    correctOptionIds: item.correctOptionIds,
    acceptedAnswers: item.acceptedAnswers,
    points: item.points,
    explanation: item.explanation,
  };
}

/** Create or edit one bank question. `item` null + open = create. */
export function BankQuestionModal({
  open,
  item,
  defaultSubjectId,
  onClose,
}: {
  open: boolean;
  item: BankQuestion | null;
  defaultSubjectId?: string;
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const subjects = useAuthorSubjects();
  const levelsQuery = useQuery({ ...classLevelsQueryOptions(), enabled: open });
  const save = useSaveBankQuestion();

  const [subjectId, setSubjectId] = useState<string | undefined>(
    item?.subject.id ?? defaultSubjectId,
  );
  const [classLevelId, setClassLevelId] = useState<string | undefined>(
    item?.classLevel?.id,
  );
  const [difficulty, setDifficulty] = useState<QuestionDifficulty | undefined>(
    item?.difficulty ?? undefined,
  );
  const [tags, setTags] = useState<string[]>(item?.tags ?? []);
  const [questions, setQuestions] = useState<OnlineExamQuestion[]>(() =>
    item ? [fromBank(item)] : [blankQuestion("SINGLE_CHOICE")],
  );
  const tagsQuery = useQuery({
    ...questionBankTagsQueryOptions(subjectId),
    enabled: open,
  });

  const question = questions[0];
  const problems = question ? questionProblems(question) : ["Add a question."];
  const tooMany = questions.length > 1;

  return (
    <Modal
      open={open}
      title={item ? "Edit bank question" : "New bank question"}
      onCancel={onClose}
      okText="Save to bank"
      width={760}
      okButtonProps={{
        loading: save.isPending,
        disabled: !subjectId || problems.length > 0 || tooMany,
      }}
      onOk={async () => {
        if (!subjectId || !question) return;
        try {
          await save.mutateAsync({
            id: item?.id,
            subjectId,
            question: { ...question, classLevelId: classLevelId ?? null, difficulty: difficulty ?? null, tags },
          });
          message.success(item ? "Question updated." : "Question added to the bank.");
          onClose();
        } catch (e) {
          message.error(getApiErrorMessage(e, "Could not save the question."));
        }
      }}
      destroyOnHidden
    >
      <Form layout="vertical">
        <div className="grid grid-cols-1 gap-x-3 md:grid-cols-2">
          <Form.Item label="Subject" required>
            <Select
              value={subjectId}
              onChange={setSubjectId}
              options={subjects.options}
              loading={subjects.loading}
              disabled={Boolean(item)}
              showSearch
              optionFilterProp="label"
              placeholder="Select subject"
            />
          </Form.Item>
          <Form.Item label="Grade (optional)">
            <Select
              allowClear
              value={classLevelId}
              onChange={setClassLevelId}
              options={(levelsQuery.data ?? []).map((l) => ({
                value: l.id,
                label: l.name,
              }))}
              loading={levelsQuery.isFetching}
            />
          </Form.Item>
          <Form.Item label="Difficulty (optional)">
            <Select
              allowClear
              value={difficulty}
              onChange={setDifficulty}
              options={(Object.keys(DIFFICULTY_LABELS) as QuestionDifficulty[]).map(
                (d) => ({ value: d, label: DIFFICULTY_LABELS[d] }),
              )}
            />
          </Form.Item>
          <Form.Item label="Tags" extra="Topics or units, e.g. fractions, unit 3">
            <Select
              mode="tags"
              value={tags}
              onChange={(v: string[]) => setTags(v.slice(0, 10))}
              options={(tagsQuery.data ?? []).map((t) => ({ value: t, label: t }))}
              tokenSeparators={[","]}
            />
          </Form.Item>
        </div>
        {!item ? (
          <Form.Item label="Question type">
            <Select<OnlineQuestionType>
              value={question?.type}
              onChange={(type) => setQuestions([blankQuestion(type)])}
              options={(Object.keys(QUESTION_TYPE_LABELS) as OnlineQuestionType[]).map(
                (t) => ({ value: t, label: QUESTION_TYPE_LABELS[t] }),
              )}
            />
          </Form.Item>
        ) : null}
      </Form>
      <QuestionBuilder questions={questions} onChange={setQuestions} />
      {tooMany ? (
        <Alert
          className="mt-3"
          type="warning"
          showIcon
          message="A bank entry holds one question. Remove the extra ones."
        />
      ) : null}
    </Modal>
  );
}
