"use client";

import {
  Button,
  DataTable,
  LoadError,
  Modal,
  Pager,
  SelectField,
  TextField,
  toast,
} from "@/components/ui";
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
import { useState } from "react";
import { BankQuestionSummary } from "./question-bank-workspace";

const PAGE_SIZE = 10;
/** A select can't hold "no value" as a choice, so "any" stands for it. */
const ANY = "any";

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
  const [query, setQuery] = useState<BankQuery>({ subjectId, page: 1, limit: PAGE_SIZE });
  const [searchText, setSearchText] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const listQuery = useQuery({ ...questionBankQueryOptions(query), enabled: open });
  const tagsQuery = useQuery({
    ...questionBankTagsQueryOptions(subjectId),
    enabled: open,
  });
  const importQuestions = useImportBankQuestions();

  const update = (patch: Partial<BankQuery>) =>
    setQuery((q) => ({ ...q, ...patch, page: patch.page ?? 1 }));

  const submit = async () => {
    try {
      await importQuestions.mutateAsync({ examId, bankItemIds: selected });
      toast.success(
        `${selected.length} ${selected.length === 1 ? "question" : "questions"} added to the exam.`,
      );
      setSelected([]);
      onClose();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not add the questions."));
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={(next) => (next ? null : onClose())}
      title={subjectName ? `Add questions from the ${subjectName} bank` : "Add questions from the bank"}
      description="The exam gets its own copy, so later changes in the bank don't touch it."
      size="lg"
      footer={
        <>
          <Button variant="quiet" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!selected.length || importQuestions.isPending}
            onClick={submit}
          >
            {importQuestions.isPending
              ? "Adding…"
              : selected.length
                ? `Add ${selected.length} ${selected.length === 1 ? "question" : "questions"}`
                : "Add questions"}
          </Button>
        </>
      }
    >
      <div className="qb-form">
        <form
          className="qb-form-grid"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            update({ search: searchText.trim() || undefined });
          }}
        >
          <div className="qb-search">
            <TextField
              label="Search"
              placeholder="Words in the question"
              value={searchText}
              onValueChange={(next) => {
                setSearchText(next);
                if (!next && query.search) update({ search: undefined });
              }}
            />
            <Button type="submit">Search</Button>
          </div>
          <SelectField
            label="Type"
            options={[
              { value: ANY, label: "Any type" },
              ...(Object.keys(QUESTION_TYPE_LABELS) as OnlineQuestionType[]).map((t) => ({
                value: t,
                label: QUESTION_TYPE_LABELS[t],
              })),
            ]}
            value={query.type ?? ANY}
            onValueChange={(next) =>
              update({ type: next && next !== ANY ? (next as OnlineQuestionType) : undefined })
            }
          />
          <SelectField
            label="Tag"
            options={[
              { value: ANY, label: "Any tag" },
              ...(tagsQuery.data ?? []).map((t) => ({ value: t, label: t })),
            ]}
            value={query.tag ?? ANY}
            onValueChange={(next) => update({ tag: next && next !== ANY ? next : undefined })}
          />
        </form>
        {listQuery.isError ? (
          <LoadError
            message={getApiErrorMessage(listQuery.error, "The questions could not be loaded.")}
            onRetry={listQuery.refetch}
          />
        ) : (
          <DataTable<BankQuestion>
            framed
            rowKey="id"
            loading={listQuery.isFetching}
            dataSource={listQuery.data?.data ?? []}
            emptyText="No questions match."
            rowSelection={{
              selectedRowKeys: selected,
              preserveSelectedRowKeys: true,
              onChange: (keys) => setSelected(keys as string[]),
              getCheckboxProps: (item) => ({ disabled: false, "aria-label": `Pick: ${item.prompt.slice(0, 80)}` }),
            }}
            columns={[
              {
                title: selected.length
                  ? `${selected.length} picked (kept when you change page)`
                  : "Question",
                key: "q",
                render: (_, item) => <BankQuestionSummary item={item} />,
              },
            ]}
          />
        )}
        <Pager
          page={query.page ?? 1}
          pageSize={PAGE_SIZE}
          total={listQuery.data?.meta.total ?? 0}
          onPageChange={(page) => update({ page })}
          label="Bank question pages"
          noun="questions"
        />
      </div>
    </Modal>
  );
}
