"use client";

import { Badge, Button, Empty, FormInput, MenuButton, PointsInput, TagInput, TextareaField } from "@/components/ui";
import {
  QUESTION_TYPE_LABELS,
  type OnlineExamQuestion,
  type OnlineQuestionType,
} from "@/store/serverstate/server/online-exams/types";
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  CheckOutlined,
  DeleteOutlined,
  InfoCircleOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import { useId } from "react";
import "./online-exams.css";

let optionCounter = 0;
export function newOptionId() {
  optionCounter += 1;
  return `o${Date.now().toString(36)}${optionCounter}`;
}

export function blankQuestion(type: OnlineQuestionType): OnlineExamQuestion {
  if (type === "TRUE_FALSE") {
    return {
      type,
      prompt: "",
      options: [
        { id: "true", text: "True" },
        { id: "false", text: "False" },
      ],
      correctOptionIds: ["true"],
      acceptedAnswers: [],
      points: 1,
      explanation: null,
    };
  }
  if (type === "SHORT_ANSWER") {
    return {
      type,
      prompt: "",
      options: [],
      correctOptionIds: [],
      acceptedAnswers: [],
      points: 1,
      explanation: null,
    };
  }
  const a = newOptionId();
  return {
    type,
    prompt: "",
    options: [
      { id: a, text: "" },
      { id: newOptionId(), text: "" },
    ],
    correctOptionIds: [a],
    acceptedAnswers: [],
    points: 1,
    explanation: null,
  };
}

/** Client-side checks mirroring the server, so teachers see problems early. */
export function questionProblems(q: OnlineExamQuestion): string[] {
  const problems: string[] = [];
  if (!q.prompt.trim()) problems.push("Write the question.");
  if (!(q.points > 0)) problems.push("Points must be above zero.");
  if (q.type === "SINGLE_CHOICE" || q.type === "MULTIPLE_CHOICE") {
    if (q.options.length < 2) problems.push("Add at least two options.");
    if (q.options.some((o) => !o.text.trim())) {
      problems.push("Fill in every option.");
    }
  }
  if (q.type !== "SHORT_ANSWER" && !q.correctOptionIds.length) {
    problems.push("Mark the correct answer.");
  }
  return problems;
}

const TYPE_CHOICES = (Object.keys(QUESTION_TYPE_LABELS) as OnlineQuestionType[]).map((type) => ({
  value: type,
  label: QUESTION_TYPE_LABELS[type],
}));

const TRUE_FALSE_OPTIONS = [
  { id: "true", text: "True" },
  { id: "false", text: "False" },
];

/** The question as students' answers are judged against it, without boxes to type in. */
function QuestionPreview({ question }: { question: OnlineExamQuestion }) {
  const options = question.type === "TRUE_FALSE" ? TRUE_FALSE_OPTIONS : question.options;
  return (
    <>
      <p className="ox-prompt">{question.prompt}</p>
      {question.type === "SHORT_ANSWER" ? (
        <p className="ox-hint">
          {question.acceptedAnswers.length
            ? `Accepted: ${question.acceptedAnswers.join(" / ")}`
            : "Marked by hand"}
        </p>
      ) : (
        <ul className="ox-options">
          {options.map((option) => {
            const correct = question.correctOptionIds.includes(option.id);
            return (
              <li key={option.id} className="ox-option" data-correct={correct ? "" : undefined}>
                <span className="ox-option-text">{option.text}</span>
                {correct ? (
                  <span className="ox-correct">
                    <CheckOutlined aria-hidden="true" /> Correct
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      {question.explanation ? <p className="ox-hint">Explanation: {question.explanation}</p> : null}
    </>
  );
}

/** The boxes for one question's text, answers and explanation. */
function QuestionFields({
  question,
  name,
  onChange,
}: {
  question: OnlineExamQuestion;
  /** How messages and screen readers call it, e.g. "question 3". */
  name: string;
  onChange: (patch: Partial<OnlineExamQuestion>) => void;
}) {
  const groupName = useId();
  const answersId = useId();
  const several = question.type === "MULTIPLE_CHOICE";
  const fixed = question.type === "TRUE_FALSE";
  const options = fixed ? TRUE_FALSE_OPTIONS : question.options;

  const toggle = (id: string) => {
    if (!several) onChange({ correctOptionIds: [id] });
    else
      onChange({
        correctOptionIds: question.correctOptionIds.includes(id)
          ? question.correctOptionIds.filter((x) => x !== id)
          : [...question.correctOptionIds, id],
      });
  };

  return (
    <>
      <TextareaField
        label="Question"
        className="ox-grow"
        rows={2}
        placeholder="Type the question"
        maxLength={5000}
        value={question.prompt}
        onValueChange={(prompt) => onChange({ prompt })}
      />

      {question.type === "SHORT_ANSWER" ? (
        <div className="ox-group">
          <label htmlFor={answersId} className="ox-label">
            Accepted answers
          </label>
          <TagInput
            id={answersId}
            noun="answer"
            placeholder="Type an answer and press Enter"
            value={question.acceptedAnswers}
            onChange={(acceptedAnswers) => onChange({ acceptedAnswers })}
          />
          <p className="ox-hint">
            Capital letters and spacing don&apos;t matter. Leave empty to mark this question by hand.
          </p>
        </div>
      ) : (
        <fieldset className="ox-group">
          <legend className="ox-label">Answers</legend>
          <p className="ox-hint">
            {several
              ? "Tick every correct answer. Students must choose exactly these."
              : "Select the one correct answer."}
          </p>
          <ul className="ox-options">
            {options.map((option, index) => {
              const correct = question.correctOptionIds.includes(option.id);
              const label = option.text.trim() || `option ${index + 1}`;
              return (
                <li key={option.id} className="ox-option" data-correct={correct ? "" : undefined}>
                  <label className="ox-pick">
                    <input
                      type={several ? "checkbox" : "radio"}
                      name={groupName}
                      checked={correct}
                      onChange={() => toggle(option.id)}
                      aria-label={`${label} is correct`}
                    />
                  </label>
                  {fixed ? (
                    <span className="ox-option-text">{option.text}</span>
                  ) : (
                    <FormInput
                      aria-label={`Option ${index + 1} of ${name}`}
                      placeholder={`Option ${index + 1}`}
                      maxLength={1000}
                      value={option.text}
                      onChange={(text) =>
                        onChange({
                          options: question.options.map((o) =>
                            o.id === option.id ? { ...o, text } : o,
                          ),
                        })
                      }
                    />
                  )}
                  {correct ? (
                    <span className="ox-correct">
                      <CheckOutlined aria-hidden="true" /> Correct
                    </span>
                  ) : null}
                  {fixed ? null : (
                    <Button
                      type="button"
                      variant="quiet"
                      size="sm"
                      className="ui-danger-text ox-icon"
                      disabled={question.options.length <= 2}
                      aria-label={`Remove ${label}`}
                      onClick={() =>
                        onChange({
                          options: question.options.filter((o) => o.id !== option.id),
                          correctOptionIds: question.correctOptionIds.filter((id) => id !== option.id),
                        })
                      }
                    >
                      <DeleteOutlined aria-hidden="true" />
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
          {!fixed && question.options.length < 10 ? (
            <Button
              type="button"
              variant="quiet"
              size="sm"
              className="ox-add-option"
              onClick={() =>
                onChange({ options: [...question.options, { id: newOptionId(), text: "" }] })
              }
            >
              <PlusOutlined aria-hidden="true" /> Add option
            </Button>
          ) : null}
        </fieldset>
      )}

      <TextareaField
        label="Explanation (optional)"
        className="ox-grow"
        rows={1}
        placeholder="Students see this after the exam closes"
        value={question.explanation ?? ""}
        onValueChange={(explanation) => onChange({ explanation })}
      />
    </>
  );
}

export function QuestionBuilder({
  questions,
  onChange,
  readOnly,
  single,
}: {
  questions: OnlineExamQuestion[];
  onChange: (next: OnlineExamQuestion[]) => void;
  readOnly?: boolean;
  /** Edits exactly one question: no numbering, adding, moving or deleting. */
  single?: boolean;
}) {
  const update = (index: number, patch: Partial<OnlineExamQuestion>) =>
    onChange(questions.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  const remove = (index: number) => onChange(questions.filter((_, i) => i !== index));
  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= questions.length) return;
    const next = [...questions];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div className="ox-questions">
      {questions.length ? (
        <ol className="ox-question-list">
          {questions.map((q, index) => {
            const problems = readOnly ? [] : questionProblems(q);
            const name = single ? "the question" : `question ${index + 1}`;
            return (
              <li key={q.id ?? `new-${index}`} className="ox-question" data-single={single ? "" : undefined}>
                <div className="ox-question-head">
                  <div className="ox-badges">
                    {single ? null : <h3 className="ox-question-title">Question {index + 1}</h3>}
                    <Badge tone="info">{QUESTION_TYPE_LABELS[q.type]}</Badge>
                  </div>
                  <div className="ox-question-tools">
                    {readOnly ? (
                      <Badge>{q.points === 1 ? "1 point" : `${q.points} points`}</Badge>
                    ) : (
                      <PointsInput
                        label={`Points for ${name}`}
                        min={0.5}
                        value={q.points}
                        onValueChange={(points) => update(index, { points: points ?? 0 })}
                        suffix="points"
                      />
                    )}
                    {readOnly || single ? null : (
                      <span className="ox-question-buttons">
                        <Button
                          type="button"
                          variant="quiet"
                          size="sm"
                          className="ox-icon"
                          disabled={index === 0}
                          onClick={() => move(index, -1)}
                          aria-label={`Move question ${index + 1} up`}
                        >
                          <ArrowUpOutlined aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="quiet"
                          size="sm"
                          className="ox-icon"
                          disabled={index === questions.length - 1}
                          onClick={() => move(index, 1)}
                          aria-label={`Move question ${index + 1} down`}
                        >
                          <ArrowDownOutlined aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="quiet"
                          size="sm"
                          className="ui-danger-text ox-icon"
                          onClick={() => remove(index)}
                          aria-label={`Delete question ${index + 1}`}
                        >
                          <DeleteOutlined aria-hidden="true" />
                        </Button>
                      </span>
                    )}
                  </div>
                </div>
                {readOnly ? (
                  <QuestionPreview question={q} />
                ) : (
                  <QuestionFields question={q} name={name} onChange={(patch) => update(index, patch)} />
                )}
                {problems.length ? (
                  <p className="ox-problems">
                    <InfoCircleOutlined aria-hidden="true" /> {problems.join(" ")}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="ox-empty">
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No questions yet" />
        </div>
      )}
      {readOnly || single ? null : (
        <MenuButton
          className="ox-add-question"
          choices={TYPE_CHOICES}
          onChoose={(type) => onChange([...questions, blankQuestion(type)])}
        >
          <PlusOutlined aria-hidden="true" /> Add question
        </MenuButton>
      )}
    </div>
  );
}
