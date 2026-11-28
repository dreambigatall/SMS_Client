"use client";

import {
  QUESTION_TYPE_LABELS,
  type OnlineExamQuestion,
  type OnlineQuestionType,
} from "@/store/serverstate/server/online-exams/types";
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  DeleteOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Dropdown,
  Empty,
  Input,
  InputNumber,
  Radio,
  Select,
  Space,
  Tag,
  Typography,
} from "antd";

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

const TYPE_MENU = (Object.keys(QUESTION_TYPE_LABELS) as OnlineQuestionType[]).map(
  (type) => ({ key: type, label: QUESTION_TYPE_LABELS[type] }),
);

export function QuestionBuilder({
  questions,
  onChange,
  readOnly,
}: {
  questions: OnlineExamQuestion[];
  onChange: (next: OnlineExamQuestion[]) => void;
  readOnly?: boolean;
}) {
  const update = (index: number, patch: Partial<OnlineExamQuestion>) =>
    onChange(questions.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  const remove = (index: number) =>
    onChange(questions.filter((_, i) => i !== index));
  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= questions.length) return;
    const next = [...questions];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const addButton = (
    <Dropdown
      menu={{
        items: TYPE_MENU,
        onClick: ({ key }) =>
          onChange([...questions, blankQuestion(key as OnlineQuestionType)]),
      }}
    >
      <Button type="dashed" icon={<PlusOutlined />} block size="large">
        Add question
      </Button>
    </Dropdown>
  );

  if (!questions.length) {
    return (
      <div className="space-y-4">
        <Empty description="No questions yet" />
        {!readOnly ? addButton : null}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {questions.map((q, index) => {
        const problems = readOnly ? [] : questionProblems(q);
        const isChoice =
          q.type === "SINGLE_CHOICE" || q.type === "MULTIPLE_CHOICE";
        return (
          <Card
            key={q.id ?? `new-${index}`}
            size="small"
            title={
              <Space>
                <span>Question {index + 1}</span>
                <Tag>{QUESTION_TYPE_LABELS[q.type]}</Tag>
              </Space>
            }
            extra={
              readOnly ? (
                <Tag color="blue">{q.points} pts</Tag>
              ) : (
                <Space>
                  <InputNumber
                    min={0.5}
                    max={1000}
                    step={0.5}
                    value={q.points}
                    onChange={(v) => update(index, { points: Number(v ?? 0) })}
                    addonAfter="pts"
                    style={{ width: 120 }}
                  />
                  <Button
                    size="small"
                    icon={<ArrowUpOutlined />}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                    aria-label="Move up"
                  />
                  <Button
                    size="small"
                    icon={<ArrowDownOutlined />}
                    disabled={index === questions.length - 1}
                    onClick={() => move(index, 1)}
                    aria-label="Move down"
                  />
                  <Button
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => remove(index)}
                    aria-label="Delete question"
                  />
                </Space>
              )
            }
          >
            {readOnly ? (
              <Typography.Paragraph className="whitespace-pre-wrap">
                {q.prompt}
              </Typography.Paragraph>
            ) : (
              <Input.TextArea
                className="mb-3"
                autoSize={{ minRows: 2, maxRows: 8 }}
                placeholder="Type the question"
                value={q.prompt}
                maxLength={5000}
                onChange={(e) => update(index, { prompt: e.target.value })}
              />
            )}

            {q.type === "TRUE_FALSE" ? (
              <Radio.Group
                disabled={readOnly}
                value={q.correctOptionIds[0]}
                onChange={(e) =>
                  update(index, { correctOptionIds: [e.target.value] })
                }
              >
                <Radio value="true">True</Radio>
                <Radio value="false">False</Radio>
              </Radio.Group>
            ) : null}

            {isChoice ? (
              <div className="space-y-2">
                <Typography.Text type="secondary" className="text-xs">
                  {q.type === "SINGLE_CHOICE"
                    ? "Select the one correct option."
                    : "Tick every correct option. Students must choose exactly these."}
                </Typography.Text>
                {q.options.map((option, oi) => {
                  const correct = q.correctOptionIds.includes(option.id);
                  const toggle = () => {
                    if (readOnly) return;
                    if (q.type === "SINGLE_CHOICE") {
                      update(index, { correctOptionIds: [option.id] });
                    } else {
                      update(index, {
                        correctOptionIds: correct
                          ? q.correctOptionIds.filter((id) => id !== option.id)
                          : [...q.correctOptionIds, option.id],
                      });
                    }
                  };
                  return (
                    <div key={option.id} className="flex items-center gap-2">
                      {q.type === "SINGLE_CHOICE" ? (
                        <Radio
                          checked={correct}
                          onChange={toggle}
                          disabled={readOnly}
                        />
                      ) : (
                        <Checkbox
                          checked={correct}
                          onChange={toggle}
                          disabled={readOnly}
                        />
                      )}
                      <Input
                        value={option.text}
                        readOnly={readOnly}
                        maxLength={1000}
                        placeholder={`Option ${oi + 1}`}
                        onChange={(e) =>
                          update(index, {
                            options: q.options.map((o) =>
                              o.id === option.id
                                ? { ...o, text: e.target.value }
                                : o,
                            ),
                          })
                        }
                      />
                      {!readOnly ? (
                        <Button
                          type="text"
                          danger
                          icon={<DeleteOutlined />}
                          disabled={q.options.length <= 2}
                          onClick={() =>
                            update(index, {
                              options: q.options.filter(
                                (o) => o.id !== option.id,
                              ),
                              correctOptionIds: q.correctOptionIds.filter(
                                (id) => id !== option.id,
                              ),
                            })
                          }
                          aria-label="Remove option"
                        />
                      ) : null}
                    </div>
                  );
                })}
                {!readOnly && q.options.length < 10 ? (
                  <Button
                    type="link"
                    icon={<PlusOutlined />}
                    className="!px-0"
                    onClick={() =>
                      update(index, {
                        options: [...q.options, { id: newOptionId(), text: "" }],
                      })
                    }
                  >
                    Add option
                  </Button>
                ) : null}
              </div>
            ) : null}

            {q.type === "SHORT_ANSWER" ? (
              <div>
                <Typography.Text type="secondary" className="text-xs">
                  Accepted answers (case and spacing are ignored). Leave empty
                  to mark this question by hand.
                </Typography.Text>
                <Select
                  mode="tags"
                  className="mt-1 w-full"
                  disabled={readOnly}
                  value={q.acceptedAnswers}
                  onChange={(values: string[]) =>
                    update(index, { acceptedAnswers: values })
                  }
                  placeholder="Type an answer and press Enter"
                  open={false}
                />
              </div>
            ) : null}

            {!readOnly || q.explanation ? (
              <Input.TextArea
                className="mt-3"
                autoSize={{ minRows: 1, maxRows: 4 }}
                placeholder="Explanation shown to students after the exam closes (optional)"
                value={q.explanation ?? ""}
                readOnly={readOnly}
                onChange={(e) => update(index, { explanation: e.target.value })}
              />
            ) : null}

            {problems.length ? (
              <Alert
                className="mt-3"
                type="warning"
                showIcon
                message={problems.join(" ")}
              />
            ) : null}
          </Card>
        );
      })}
      {!readOnly ? addButton : null}
    </div>
  );
}
