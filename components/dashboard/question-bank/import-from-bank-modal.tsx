"use client";

import { getApiErrorMessage } from "@/lib/api-error";
import {
  questionBankQueryOptions,
  questionBankTagsQueryOptions,
  useImportBankQuestions,
  type BankQuery,
  type BankQuestion,
} from "@/store/serverstate/server/question-bank/api";
import {
  QUESTION_TYPE_LABELS,
  type OnlineQuestionType,
} from "@/store/serverstate/server/online-exams/types";
import { useQuery } from "@tanstack/react-query";
import { App, Input, Modal, Select, Space, Table, Typography } from "antd";
import { useState } from "react";
import { BankQuestionSummary } from "./question-bank-workspace";

/** Pick bank questions of the exam's subject and append them to the draft. */
export function ImportFromBankModal({
  open,
  examId,
  subjectId,
  subjectName,
  onClose,
}: {
  open: boolean;
  examId: string;
  subjectId: string;
  subjectName: string | null;
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const [query, setQuery] = useState<BankQuery>({ subjectId, page: 1, limit: 10 });
  const [selected, setSelected] = useState<string[]>([]);
  const listQuery = useQuery({ ...questionBankQueryOptions(query), enabled: open });
  const tagsQuery = useQuery({
    ...questionBankTagsQueryOptions(subjectId),
    enabled: open,
  });
  const importQuestions = useImportBankQuestions();

  const update = (patch: Partial<BankQuery>) =>
    setQuery((q) => ({ ...q, ...patch, page: patch.page ?? 1 }));

  return (
    <Modal
      open={open}
      title={`Add questions from the ${subjectName ?? ""} bank`}
      onCancel={onClose}
      width={860}
      okText={selected.length ? `Add ${selected.length} question(s)` : "Add questions"}
      okButtonProps={{ disabled: !selected.length, loading: importQuestions.isPending }}
      onOk={async () => {
        try {
          await importQuestions.mutateAsync({ examId, bankItemIds: selected });
          message.success(`${selected.length} question(s) added to the exam.`);
          setSelected([]);
          onClose();
        } catch (e) {
          message.error(getApiErrorMessage(e, "Could not add the questions."));
        }
      }}
      destroyOnHidden
    >
      <Space wrap className="mb-3">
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
        <Typography.Text type="secondary">
          {selected.length} selected (kept across pages)
        </Typography.Text>
      </Space>
      <Table<BankQuestion>
        rowKey="id"
        size="small"
        loading={listQuery.isFetching}
        dataSource={listQuery.data?.data ?? []}
        rowSelection={{
          selectedRowKeys: selected,
          preserveSelectedRowKeys: true,
          onChange: (keys) => setSelected(keys as string[]),
        }}
        pagination={{
          current: query.page,
          pageSize: query.limit,
          total: listQuery.data?.meta.total ?? 0,
          onChange: (page) => setQuery((q) => ({ ...q, page })),
          showSizeChanger: false,
        }}
        columns={[
          {
            title: "Question",
            key: "q",
            render: (_, item) => <BankQuestionSummary item={item} />,
          },
        ]}
      />
    </Modal>
  );
}
