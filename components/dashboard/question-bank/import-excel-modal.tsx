"use client";

import {
  Badge,
  Button,
  DataTable,
  Modal,
  Notice,
  SelectField,
  toast,
} from "@/components/ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { classLevelsQueryOptions } from "@/store/serverstate/server/academics/queries";
import {
  DIFFICULTY_LABELS,
  downloadQuestionTemplate,
  useImportQuestions,
  usePreviewQuestionImport,
  type ImportPreview,
  type ImportPreviewRow,
} from "@/store/serverstate/server/question-bank/api";
import { QUESTION_TYPE_LABELS } from "@/store/serverstate/server/online-exams/types";
import { DownloadOutlined, FileExcelOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useAuthorSubjects } from "./use-author-subjects";

const NO_GRADE = "none";
const MAX_FILE_BYTES = 2 * 1024 * 1024;

type Props = {
  open: boolean;
  onClose: () => void;
  defaultSubjectId?: string;
};

/**
 * Excel import for the question bank. Step 1: pick the subject and an .xlsx
 * file (made from the template). Step 2: the server's preview shows every row
 * with its problems; the teacher picks which questions to add, then imports.
 * Nothing is saved before the last button.
 */
export function ImportExcelModal({ open, onClose, defaultSubjectId }: Props) {
  return (
    <Modal
      open={open}
      onOpenChange={(next) => (next ? null : onClose())}
      title="Import questions from Excel"
      description="Fill in the template, upload it, check the preview, then add the questions to the bank."
      size="lg"
    >
      {open ? <ImportSteps onClose={onClose} defaultSubjectId={defaultSubjectId} /> : null}
    </Modal>
  );
}

function ImportSteps({
  onClose,
  defaultSubjectId,
}: {
  onClose: () => void;
  defaultSubjectId?: string;
}) {
  const subjects = useAuthorSubjects();
  const levelsQuery = useQuery(classLevelsQueryOptions());
  const previewImport = usePreviewQuestionImport();
  const importQuestions = useImportQuestions();
  const fileInput = useRef<HTMLInputElement>(null);

  const [subjectId, setSubjectId] = useState<string | null>(defaultSubjectId ?? null);
  const [classLevelId, setClassLevelId] = useState<string>(NO_GRADE);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [downloading, setDownloading] = useState(false);

  const subjectName = subjects.options.find((s) => s.value === subjectId)?.label;
  const gradeName =
    classLevelId === NO_GRADE
      ? null
      : levelsQuery.data?.find((l) => l.id === classLevelId)?.name;

  const chooseFile = (picked: File | undefined) => {
    setFileError(null);
    if (!picked) return;
    if (!/\.xlsx$/i.test(picked.name)) {
      setFile(null);
      setFileError("Choose an Excel workbook (.xlsx). In Excel: File → Save As → Excel Workbook.");
      return;
    }
    if (picked.size > MAX_FILE_BYTES) {
      setFile(null);
      setFileError("The file is larger than 2 MB. Split it into smaller files.");
      return;
    }
    setFile(picked);
  };

  const checkFile = async () => {
    if (!file || !subjectId) return;
    try {
      const result = await previewImport.mutateAsync({ file, subjectId });
      setPreview(result);
      setSelected(
        result.rows.filter((r) => r.question && !r.duplicate).map((r) => r.row),
      );
    } catch (e) {
      setFileError(getApiErrorMessage(e, "This file could not be read."));
    }
  };

  const runImport = async () => {
    if (!preview || !subjectId) return;
    const questions = preview.rows
      .filter((r) => selected.includes(r.row) && r.question)
      .map((r) => r.question!);
    try {
      const result = await importQuestions.mutateAsync({
        subjectId,
        classLevelId: classLevelId === NO_GRADE ? undefined : classLevelId,
        questions,
      });
      toast.success(
        result.duplicates
          ? `Added ${result.saved} questions. ${result.duplicates} were already in the bank.`
          : `Added ${result.saved} questions to the bank.`,
      );
      onClose();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not import the questions."));
    }
  };

  const getTemplate = async () => {
    setDownloading(true);
    try {
      await downloadQuestionTemplate();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not download the template."));
    } finally {
      setDownloading(false);
    }
  };

  // ---- step 2: review

  if (preview) {
    const { summary } = preview;
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{preview.fileName}</span>
          <span className="text-[color:var(--muted)]">
            → {subjectName}
            {gradeName ? ` · ${gradeName}` : ""}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone="info">{summary.total} rows</Badge>
          <Badge tone="success">{summary.ready} ready</Badge>
          {summary.withErrors ? (
            <Badge tone="danger">{summary.withErrors} with problems</Badge>
          ) : null}
          {summary.duplicates ? (
            <Badge tone="warning">{summary.duplicates} duplicates</Badge>
          ) : null}
        </div>
        {summary.withErrors ? (
          <Notice tone="warning">
            Rows with problems can&apos;t be imported. Fix them in Excel and upload
            the file again, or import the ready rows now and add the rest later.
          </Notice>
        ) : null}

        <DataTable<ImportPreviewRow>
          framed
          rowKey="row"
          size="small"
          dataSource={preview.rows}
          scroll={{ y: 360 }}
          rowSelection={{
            selectedRowKeys: selected,
            onChange: (keys) => setSelected(keys as number[]),
            getCheckboxProps: (r) => ({
              disabled: !r.question || r.duplicate === "IN_BANK",
              "aria-label": `Import row ${r.row}`,
            }),
          }}
          columns={[
            { title: "Row", dataIndex: "row", width: 64 },
            {
              title: "Question",
              key: "question",
              render: (_, r) => <PreviewQuestion row={r} />,
            },
            {
              title: "Status",
              key: "status",
              width: 150,
              render: (_, r) =>
                r.errors.length ? (
                  <Badge tone="danger">Needs fixing</Badge>
                ) : r.duplicate === "IN_BANK" ? (
                  <Badge tone="warning">Already in bank</Badge>
                ) : r.duplicate === "IN_FILE" ? (
                  <Badge tone="warning">Repeated in file</Badge>
                ) : (
                  <Badge tone="success">Ready</Badge>
                ),
            },
          ]}
        />

        <div className="ui-modal-foot">
          <Button
            variant="quiet"
            onClick={() => {
              setPreview(null);
              setSelected([]);
            }}
          >
            Back
          </Button>
          <Button
            variant="primary"
            disabled={!selected.length || importQuestions.isPending}
            onClick={runImport}
          >
            {importQuestions.isPending
              ? "Importing…"
              : `Import ${selected.length} question${selected.length === 1 ? "" : "s"}`}
          </Button>
        </div>
      </div>
    );
  }

  // ---- step 1: subject and file

  return (
    <div className="flex flex-col gap-4">
      <Notice tone="info">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>
            Start from the template: one question per row, with examples and help
            for every column.
          </span>
          <Button size="sm" onClick={getTemplate} disabled={downloading}>
            <DownloadOutlined /> {downloading ? "Downloading…" : "Download template"}
          </Button>
        </div>
      </Notice>

      <div className="ui-toolbar">
        <SelectField
          label="Subject"
          placeholder={subjects.loading ? "Loading subjects…" : "Choose a subject"}
          options={subjects.options}
          value={subjectId}
          onValueChange={(next) => setSubjectId(next)}
        />
        <SelectField
          label="Grade (optional)"
          options={[
            { value: NO_GRADE, label: "Any grade" },
            ...(levelsQuery.data ?? []).map((l) => ({ value: l.id, label: l.name })),
          ]}
          value={classLevelId}
          onValueChange={(next) => setClassLevelId(next ?? NO_GRADE)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileInput}
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="sr-only"
          aria-label="Excel file"
          onChange={(e) => {
            chooseFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <Button onClick={() => fileInput.current?.click()}>
          <FileExcelOutlined /> {file ? "Choose another file" : "Choose Excel file"}
        </Button>
        <span className={file ? "font-semibold" : "text-[color:var(--muted)]"}>
          {file ? file.name : "No file chosen (.xlsx, up to 2 MB, 200 questions)"}
        </span>
      </div>
      {fileError ? <Notice tone="danger">{fileError}</Notice> : null}

      <div className="ui-modal-foot">
        <Button variant="quiet" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="primary"
          disabled={!file || !subjectId || previewImport.isPending}
          onClick={checkFile}
        >
          {previewImport.isPending ? "Checking…" : "Check file"}
        </Button>
      </div>
    </div>
  );
}

function PreviewQuestion({ row }: { row: ImportPreviewRow }) {
  const q = row.question;
  if (!q) {
    return (
      <ul className="m-0 list-disc pl-5 text-[color:var(--error)]">
        {row.errors.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>
    );
  }
  const correct = new Set(q.correctOptionIds ?? []);
  const answer =
    q.type === "SHORT_ANSWER"
      ? q.acceptedAnswers?.length
        ? `Accepted: ${q.acceptedAnswers.join(" / ")}`
        : "Marked by hand"
      : q.type === "TRUE_FALSE"
        ? `Answer: ${correct.has("true") ? "True" : "False"}`
        : `Answer: ${(q.options ?? [])
            .filter((o) => correct.has(o.id))
            .map((o) => `${o.id.toUpperCase()}) ${o.text}`)
            .join(", ")}`;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="whitespace-pre-wrap">{q.prompt}</span>
      <span className="text-xs text-[color:var(--muted)]">
        {QUESTION_TYPE_LABELS[q.type]} · {q.points} pts
        {q.difficulty ? ` · ${DIFFICULTY_LABELS[q.difficulty]}` : ""} · {answer}
        {q.tags?.length ? ` · #${q.tags.join(" #")}` : ""}
      </span>
    </div>
  );
}
