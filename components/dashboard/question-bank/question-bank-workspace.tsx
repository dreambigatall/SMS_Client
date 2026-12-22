"use client";

import {
  Badge,
  Button,
  confirm,
  Empty,
  LoadError,
  PageHeader,
  Pager,
  Panel,
  SelectField,
  Skeleton,
  SwitchField,
  TextField,
  toast,
  type Tone,
} from "@/components/ui";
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
  CheckOutlined,
  DatabaseOutlined,
  FileExcelOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { BankQuestionModal } from "./bank-question-modal";
import { ImportExcelModal } from "./import-excel-modal";
import "./question-bank.css";
import { useAuthorSubjects } from "./use-author-subjects";

const PAGE_SIZE = 20;
/** A select can't hold "no value" as a choice, so "any" stands for it. */
const ANY = "any";
/** Longer questions start folded, so one of them can't push the rest off the screen. */
const LONG_PROMPT = 280;

const DIFFICULTY_TONES: Record<QuestionDifficulty, Tone> = {
  EASY: "success",
  MEDIUM: "warning",
  HARD: "danger",
};

const TYPE_OPTIONS = [
  { value: ANY, label: "Any type" },
  ...(Object.keys(QUESTION_TYPE_LABELS) as OnlineQuestionType[]).map((t) => ({
    value: t,
    label: QUESTION_TYPE_LABELS[t],
  })),
];

const DIFFICULTY_OPTIONS = [
  { value: ANY, label: "Any difficulty" },
  ...(Object.keys(DIFFICULTY_LABELS) as QuestionDifficulty[]).map((d) => ({
    value: d,
    label: DIFFICULTY_LABELS[d],
  })),
];

/** The picked value, or undefined for "any". */
function picked<T extends string>(value: string | null): T | undefined {
  return value && value !== ANY ? (value as T) : undefined;
}

function Prompt({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > LONG_PROMPT;
  return (
    <div>
      <p className="qb-prompt" data-folded={long && !open ? "" : undefined}>
        {text}
      </p>
      {long ? (
        <button
          type="button"
          className="qb-more"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Show less" : "Show more"}
        </button>
      ) : null}
    </div>
  );
}

/** One bank question: the text, its answers and its labels. Also used when picking questions for an exam. */
export function BankQuestionSummary({ item }: { item: BankQuestion }) {
  const correct = new Set(item.correctOptionIds);
  return (
    <div className="qb-summary">
      <Prompt text={item.prompt} />
      {item.type === "SHORT_ANSWER" ? (
        <p className="qb-accepted">
          {item.acceptedAnswers.length
            ? `Accepted: ${item.acceptedAnswers.join(" / ")}`
            : "Marked by hand"}
        </p>
      ) : (
        <ul className="qb-options">
          {item.options.map((o) => (
            <li key={o.id} className="qb-option" data-correct={correct.has(o.id) ? "" : undefined}>
              {correct.has(o.id) ? <CheckOutlined aria-hidden="true" /> : null}
              {o.text}
              {correct.has(o.id) ? <span className="sr-only"> (correct answer)</span> : null}
            </li>
          ))}
        </ul>
      )}
      <div className="qb-meta">
        <Badge tone="info">{QUESTION_TYPE_LABELS[item.type]}</Badge>
        <Badge>{item.points === 1 ? "1 point" : `${item.points} points`}</Badge>
        {item.difficulty ? (
          <Badge tone={DIFFICULTY_TONES[item.difficulty]}>
            {DIFFICULTY_LABELS[item.difficulty]}
          </Badge>
        ) : null}
        {item.classLevel ? <Badge>{item.classLevel.name}</Badge> : null}
        <span className="qb-facts">
          {[
            item.subject.name,
            item.usageCount
              ? `used ${item.usageCount} ${item.usageCount === 1 ? "time" : "times"}`
              : "not used yet",
            ...item.tags.map((t) => `#${t}`),
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </div>
    </div>
  );
}

export function QuestionBankWorkspace() {
  const subjects = useAuthorSubjects();
  const [query, setQuery] = useState<BankQuery>({ page: 1, limit: PAGE_SIZE });
  const [searchText, setSearchText] = useState("");
  const [editing, setEditing] = useState<BankQuestion | null>(null);
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const listQuery = useQuery(questionBankQueryOptions(query));
  const tagsQuery = useQuery(questionBankTagsQueryOptions(query.subjectId));
  const deleteItem = useDeleteBankQuestion();

  const update = (patch: Partial<BankQuery>) =>
    setQuery((q) => ({ ...q, ...patch, page: patch.page ?? 1 }));

  const filtered = Boolean(
    query.subjectId || query.type || query.difficulty || query.tag || query.search || query.mine,
  );
  const clearFilters = () => {
    setSearchText("");
    setQuery({ page: 1, limit: PAGE_SIZE });
  };

  const items = listQuery.data?.data ?? [];
  const total = listQuery.data?.meta.total ?? 0;

  const removeItem = (item: BankQuestion) =>
    confirm({
      title: "Delete this question from the bank?",
      description: "Exams that already use it keep their copy.",
      confirmLabel: "Delete",
      pendingLabel: "Deleting…",
      danger: true,
      action: async () => {
        try {
          await deleteItem.mutateAsync(item.id);
        } catch (e) {
          throw new Error(getApiErrorMessage(e, "Could not delete."));
        }
        toast.success("Question deleted.");
      },
    });

  return (
    <div>
      <PageHeader
        icon={<DatabaseOutlined />}
        title="Question bank"
        description="Reusable questions shared by the teachers of each subject. Add them to any draft online exam, or save an exam's questions here."
        actions={
          <>
            <Button onClick={() => setImporting(true)}>
              <FileExcelOutlined /> Import from Excel
            </Button>
            <Button variant="primary" onClick={() => setCreating(true)}>
              <PlusOutlined /> New question
            </Button>
          </>
        }
      />

      <Panel>
        <form
          className="qb-filters"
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
                // Emptying the box shows everything again without a second step.
                if (!next && query.search) update({ search: undefined });
              }}
            />
            <Button type="submit">Search</Button>
          </div>
          <SelectField
            label="Subject"
            options={[{ value: ANY, label: "All my subjects" }, ...subjects.options]}
            value={query.subjectId ?? ANY}
            onValueChange={(next) => update({ subjectId: picked(next), tag: undefined })}
          />
          <SelectField
            label="Type"
            options={TYPE_OPTIONS}
            value={query.type ?? ANY}
            onValueChange={(next) => update({ type: picked<OnlineQuestionType>(next) })}
          />
          <SelectField
            label="Difficulty"
            options={DIFFICULTY_OPTIONS}
            value={query.difficulty ?? ANY}
            onValueChange={(next) => update({ difficulty: picked<QuestionDifficulty>(next) })}
          />
          <SelectField
            label="Tag"
            options={[
              { value: ANY, label: "Any tag" },
              ...(tagsQuery.data ?? []).map((t) => ({ value: t, label: t })),
            ]}
            value={query.tag ?? ANY}
            onValueChange={(next) => update({ tag: picked(next) })}
          />
        </form>
        <div className="qb-filter-foot">
          <SwitchField
            label="Only my questions"
            checked={query.mine === "true"}
            onCheckedChange={(on) => update({ mine: on ? "true" : undefined })}
          />
          {filtered ? (
            <Button variant="quiet" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : null}
        </div>
      </Panel>

      <Panel
        title="Questions"
        description={
          // The old rows stay up while new ones load; their count would be wrong for the new filters.
          listQuery.isPlaceholderData
            ? "Loading…"
            : listQuery.data
              ? `${total} ${total === 1 ? "question" : "questions"}${filtered ? " found" : ""}`
              : undefined
        }
        flush
      >
        {listQuery.isPending ? (
          <div className="qb-state">
            <Skeleton active paragraph={{ rows: 6 }} />
          </div>
        ) : listQuery.isError ? (
          <div className="qb-state">
            <LoadError
              message={getApiErrorMessage(listQuery.error, "The questions could not be loaded.")}
              onRetry={listQuery.refetch}
            />
          </div>
        ) : items.length === 0 ? (
          <div className="qb-state">
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                filtered
                  ? "No questions match these filters."
                  : "No questions yet. Add one, import them from Excel, or save an exam's questions here."
              }
            />
          </div>
        ) : (
          <ul className="qb-list" aria-busy={listQuery.isPlaceholderData}>
            {items.map((item) => (
              <li key={item.id} className="qb-row">
                <BankQuestionSummary item={item} />
                {item.canEdit ? (
                  <div className="ui-row-actions">
                    <Button
                      variant="quiet"
                      size="sm"
                      aria-label={`Edit: ${item.prompt.slice(0, 80)}`}
                      onClick={() => setEditing(item)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="quiet"
                      size="sm"
                      className="ui-danger-text"
                      aria-label={`Delete: ${item.prompt.slice(0, 80)}`}
                      onClick={() => void removeItem(item)}
                    >
                      Delete
                    </Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Pager
        page={query.page ?? 1}
        pageSize={PAGE_SIZE}
        total={total}
        onPageChange={(page) => update({ page })}
        label="Question bank pages"
        noun="questions"
      />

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
