"use client";

import { Button, Modal, SelectField, TagInput, toast } from "@/components/ui";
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
import { useId, useState } from "react";
import {
  blankQuestion,
  QuestionBuilder,
  questionProblems,
} from "../online-exams/question-builder";
import { useAuthorSubjects } from "./use-author-subjects";

/** A select can't hold "no value" as a choice, so this stands for it. */
const NONE = "none";

const DIFFICULTY_OPTIONS = [
  { value: NONE, label: "Not set" },
  ...(Object.keys(DIFFICULTY_LABELS) as QuestionDifficulty[]).map((d) => ({
    value: d,
    label: DIFFICULTY_LABELS[d],
  })),
];

const TYPE_OPTIONS = (Object.keys(QUESTION_TYPE_LABELS) as OnlineQuestionType[]).map((t) => ({
  value: t,
  label: QUESTION_TYPE_LABELS[t],
}));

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
  const subjects = useAuthorSubjects();
  const levelsQuery = useQuery({ ...classLevelsQueryOptions(), enabled: open });
  const save = useSaveBankQuestion();
  const tagsId = useId();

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

  const submit = async () => {
    if (!subjectId || !question) return;
    try {
      await save.mutateAsync({
        id: item?.id,
        subjectId,
        question: {
          ...question,
          classLevelId: classLevelId ?? null,
          difficulty: difficulty ?? null,
          tags,
        },
      });
      toast.success(item ? "Question updated." : "Question added to the bank.");
      onClose();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save the question."));
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={(next) => (next ? null : onClose())}
      title={item ? "Edit bank question" : "New bank question"}
      size="lg"
      footer={
        <>
          <Button variant="quiet" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!subjectId || problems.length > 0 || save.isPending}
            onClick={submit}
          >
            {save.isPending ? "Saving…" : "Save to bank"}
          </Button>
        </>
      }
    >
      <div className="qb-form">
        <div className="qb-form-grid">
          <SelectField
            label="Subject"
            placeholder={subjects.loading ? "Loading subjects…" : "Choose a subject"}
            options={subjects.options}
            value={subjectId ?? null}
            onValueChange={(next) => setSubjectId(next ?? undefined)}
            disabled={Boolean(item)}
          />
          <SelectField
            label="Grade (optional)"
            options={[
              { value: NONE, label: "Any grade" },
              ...(levelsQuery.data ?? []).map((l) => ({ value: l.id, label: l.name })),
            ]}
            value={classLevelId ?? NONE}
            onValueChange={(next) => setClassLevelId(next && next !== NONE ? next : undefined)}
          />
          <SelectField
            label="Difficulty (optional)"
            options={DIFFICULTY_OPTIONS}
            value={difficulty ?? NONE}
            onValueChange={(next) =>
              setDifficulty(next && next !== NONE ? (next as QuestionDifficulty) : undefined)
            }
          />
          {item ? null : (
            <SelectField
              label="Question type"
              options={TYPE_OPTIONS}
              value={question?.type ?? null}
              onValueChange={(next) => {
                if (next) setQuestions([blankQuestion(next as OnlineQuestionType)]);
              }}
            />
          )}
        </div>
        <div className="qb-form-tags">
          <label htmlFor={tagsId}>Tags (optional)</label>
          <TagInput
            id={tagsId}
            placeholder="A topic or unit, e.g. fractions, then Enter"
            splitOnComma
            max={10}
            value={tags}
            onChange={setTags}
            suggestions={tagsQuery.data}
          />
        </div>
        <QuestionBuilder single questions={questions} onChange={setQuestions} />
      </div>
    </Modal>
  );
}
