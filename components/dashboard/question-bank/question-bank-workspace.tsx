"use client";

import { PageHeader, toast } from "@/components/ui";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  DIFFICULTY_LABELS,
  questionBankQueryOptions,
  questionBankTagsQueryOptions,
  useDeleteBankQuestion,
  type BankQuery,
  type BankQuestion,
  type QuestionDifficulty,
} from "@/store/serverstate/server/question-bank/api";
import {
  QUESTION_TYPE_LABELS,
  type OnlineQuestionType,
} from "@/store/serverstate/server/online-exams/types";
import {
  DatabaseOutlined,
  FileExcelOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import {
  Button,
  Card,
  Empty,
  Input,
  List,
  Pagination,
  Popconfirm,
  Select,
  Space,
  Switch,
  Tag,
  Typography,
} from "antd";
import { useState } from "react";
import { BankQuestionModal } from "./bank-question-modal";
import { ImportExcelModal } from "./import-excel-modal";
import { useAuthorSubjects } from "./use-author-subjects";

const DIFFICULTY_COLORS: Record<QuestionDifficulty, string> = {
  EASY: "green",
  MEDIUM: "gold",
  HARD: "red",
};

export function BankQuestionSummary({ item }: { item: BankQuestion }) {
  const correct = new Set(item.correctOptionIds);
  return (
    <div className="min-w-0">
      <Typography.Paragraph
        className="!mb-1 whitespace-pre-wrap"
        ellipsis={{ rows: 3, expandable: true, symbol: "more" }}
      >
        {item.prompt}
      </Typography.Paragraph>
      {item.type === "SHORT_ANSWER" ? (
        <Typography.Text type="secondary" className="text-xs">
          {item.acceptedAnswers.length
            ? `Accepted: ${item.acceptedAnswers.join(" / ")}`
            : "Marked by hand"}
        </Typography.Text>
      ) : (
        <div className="flex flex-wrap gap-1">
          {item.options.map((o) => (
            <Tag key={o.id} color={correct.has(o.id) ? "green" : undefined}>
              {o.text}
            </Tag>
          ))}
        </div>
      )}
      <div className="mt-1 flex flex-wrap items-center gap-1">
        <Tag>{QUESTION_TYPE_LABELS[item.type]}</Tag>
        <Tag color="blue">{item.points} pts</Tag>
        {item.difficulty ? (
          <Tag color={DIFFICULTY_COLORS[item.difficulty]}>
            {DIFFICULTY_LABELS[item.difficulty]}
          </Tag>
        ) : null}
        {item.classLevel ? <Tag>{item.classLevel.name}</Tag> : null}
        {item.tags.map((t) => (
          <Tag key={t} color="purple">
            #{t}
          </Tag>
        ))}
        <Typography.Text type="secondary" className="text-xs">
          {item.subject.name} · used {item.usageCount}×
        </Typography.Text>
      </div>
    </div>
  );
}

export function QuestionBankWorkspace() {
  const subjects = useAuthorSubjects();
  const [query, setQuery] = useState<BankQuery>({ page: 1, limit: 20 });
  const [editing, setEditing] = useState<BankQuestion | null>(null);
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const listQuery = useQuery(questionBankQueryOptions(query));
  const tagsQuery = useQuery(questionBankTagsQueryOptions(query.subjectId));
  const deleteItem = useDeleteBankQuestion();

  const update = (patch: Partial<BankQuery>) =>
    setQuery((q) => ({ ...q, ...patch, page: patch.page ?? 1 }));

  return (
    <div>
      <PageHeader
        icon={<DatabaseOutlined />}
        title="Question bank"
        description="Reusable questions shared by the teachers of each subject. Add them to any draft online exam, or save an exam's questions here."
        actions={
          <Space wrap>
            <Button
              size="large"
              icon={<FileExcelOutlined />}
              onClick={() => setImporting(true)}
            >
              Import from Excel
            </Button>
            <Button
              type="primary"
              size="large"
              icon={<PlusOutlined />}
              onClick={() => setCreating(true)}
            >
              New question
            </Button>
          </Space>
        }
      />

      <Card
        variant="outlined"
        title={
          <Space wrap>
            <Select
              allowClear
              placeholder="All my subjects"
              style={{ minWidth: 170 }}
              options={subjects.options}
              loading={subjects.loading}
              value={query.subjectId}
              onChange={(subjectId) => update({ subjectId, tag: undefined })}
            />
            <Select
              allowClear
              placeholder="Any type"
              style={{ minWidth: 150 }}
              value={query.type}
              onChange={(type: OnlineQuestionType | undefined) => update({ type })}
              options={(Object.keys(QUESTION_TYPE_LABELS) as OnlineQuestionType[]).map(
                (t) => ({ value: t, label: QUESTION_TYPE_LABELS[t] }),
              )}
            />
            <Select
              allowClear
              placeholder="Any difficulty"
              style={{ minWidth: 140 }}
              value={query.difficulty}
              onChange={(difficulty: QuestionDifficulty | undefined) =>
                update({ difficulty })
              }
              options={(Object.keys(DIFFICULTY_LABELS) as QuestionDifficulty[]).map(
                (d) => ({ value: d, label: DIFFICULTY_LABELS[d] }),
              )}
            />
            <Select
              allowClear
              showSearch
              placeholder="Any tag"
              style={{ minWidth: 140 }}
              value={query.tag}
              onChange={(tag) => update({ tag })}
              options={(tagsQuery.data ?? []).map((t) => ({ value: t, label: t }))}
            />
            <Input.Search
              allowClear
              placeholder="Search question text"
              style={{ width: 220 }}
              onSearch={(search) => update({ search: search || undefined })}
            />
            <Space size={4}>
              <Switch
                size="small"
                checked={query.mine === "true"}
                onChange={(on) => update({ mine: on ? "true" : undefined })}
              />
              <Typography.Text>Only mine</Typography.Text>
            </Space>
          </Space>
        }
      >
        <List<BankQuestion>
          loading={listQuery.isPending}
          dataSource={listQuery.data?.data ?? []}
          locale={{
            emptyText: (
              <Empty description="No questions yet. Add one, or save an exam's questions to the bank." />
            ),
          }}
          renderItem={(item) => (
            <List.Item
              actions={
                item.canEdit
                  ? [
                      <Button key="edit" type="link" onClick={() => setEditing(item)}>
                        Edit
                      </Button>,
                      <Popconfirm
                        key="delete"
                        title="Delete this question from the bank?"
                        description="Exams that already use it keep their copy."
                        onConfirm={async () => {
                          try {
                            await deleteItem.mutateAsync(item.id);
                            toast.success("Deleted.");
                          } catch (e) {
                            toast.error(getApiErrorMessage(e, "Could not delete."));
                          }
                        }}
                      >
                        <Button type="link" danger>
                          Delete
                        </Button>
                      </Popconfirm>,
                    ]
                  : undefined
              }
            >
              <BankQuestionSummary item={item} />
            </List.Item>
          )}
        />
        {listQuery.data && listQuery.data.meta.total > (query.limit ?? 20) ? (
          <div className="mt-4 flex justify-end">
            <Pagination
              current={query.page}
              pageSize={query.limit}
              total={listQuery.data.meta.total}
              onChange={(page) => setQuery((q) => ({ ...q, page }))}
              showSizeChanger={false}
            />
          </div>
        ) : null}
      </Card>

      <ImportExcelModal
        open={importing}
        defaultSubjectId={query.subjectId}
        onClose={() => setImporting(false)}
      />

      {creating || editing ? (
        <BankQuestionModal
          open
          item={editing}
          defaultSubjectId={query.subjectId}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
        />
      ) : null}
    </div>
  );
}
