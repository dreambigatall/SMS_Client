"use client";

import {
  Button,
  confirm,
  CopyButton,
  Facts,
  FormSwitch,
  LoadError,
  Notice,
  Panel,
  Skeleton,
  TextareaField,
  toast,
} from "@/components/ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { SEB_DOWNLOAD_URL } from "@/lib/seb";
import {
  useRemoveSebConfig,
  useUpdateSebSettings,
  useUploadSebConfig,
} from "@/store/serverstate/server/online-exams/mutation";
import { onlineExamSebQueryOptions } from "@/store/serverstate/server/online-exams/queries";
import type { OnlineExamStatus } from "@/store/serverstate/server/online-exams/types";
import { SafetyCertificateOutlined, UploadOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useRef, useState } from "react";
import { SebAutoGenerateCard } from "./seb-auto-generate-card";

const KEY_PATTERN = /^[a-f0-9]{64}$/;

function parseKeys(text: string): string[] {
  return [
    ...new Set(
      text
        .split(/[\s,;]+/)
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
}

function CopyValue({ value, name }: { value: string | null; name: string }) {
  return value ? (
    <span className="ox-copy">
      <span className="ui-code">{value}</span>
      <CopyButton text={value} label={`Copy ${name}`} variant="quiet" className="ox-icon" />
    </span>
  ) : (
    <span className="ox-warn">Set PUBLIC_APP_URL (or CORS_ORIGINS) on the API to see this URL</span>
  );
}

/** Teacher-facing setup for requiring Safe Exam Browser on one exam. */
export function SebSettingsPanel({
  examId,
  status,
}: {
  examId: string;
  status: OnlineExamStatus;
}) {
  const sebQuery = useQuery(onlineExamSebQueryOptions(examId));
  const updateSeb = useUpdateSebSettings();
  const uploadSeb = useUploadSebConfig();
  const removeSeb = useRemoveSebConfig();
  const fileInput = useRef<HTMLInputElement>(null);
  const [configKeysText, setConfigKeysText] = useState<string | null>(null);
  const [bekText, setBekText] = useState<string | null>(null);

  const seb = sebQuery.data;
  if (sebQuery.isError) {
    return (
      <LoadError
        message={getApiErrorMessage(sebQuery.error, "The Safe Exam Browser settings could not be loaded.")}
        onRetry={sebQuery.refetch}
      />
    );
  }
  if (!seb) return <Skeleton active />;

  const locked = status === "CLOSED" || status === "ARCHIVED";
  const configKeysValue = configKeysText ?? seb.configKeys.join("\n");
  const bekValue = bekText ?? seb.browserExamKeys.join("\n");
  const configKeys = parseKeys(configKeysValue);
  const beks = parseKeys(bekValue);
  const badKeys = (keys: string[]) => {
    const bad = keys.filter((k) => !KEY_PATTERN.test(k)).length;
    return bad
      ? `${bad} ${bad === 1 ? "key is" : "keys are"} not 64 hexadecimal characters.`
      : undefined;
  };
  const configKeysError = badKeys(configKeys);
  const beksError = badKeys(beks);
  const keysDirty = configKeysText !== null || bekText !== null;
  const ready =
    Boolean(seb.configFile) && seb.configKeys.length + seb.browserExamKeys.length > 0;
  // Someone who uploaded their own file works in the manual part: show it open.
  const manual = Boolean(seb.configFile && !seb.configFile.generated);

  const save = async (
    body: Parameters<typeof updateSeb.mutateAsync>[0]["body"],
    done: string,
  ) => {
    try {
      await updateSeb.mutateAsync({ examId, body });
      setConfigKeysText(null);
      setBekText(null);
      toast.success(done);
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save Safe Exam Browser settings."));
    }
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    try {
      await uploadSeb.mutateAsync({ examId, file });
      toast.success("Configuration uploaded.");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Upload failed."));
    }
  };

  const removeFile = () =>
    void confirm({
      title: "Remove the configuration file?",
      confirmLabel: "Remove",
      pendingLabel: "Removing…",
      danger: true,
      action: async () => {
        try {
          await removeSeb.mutateAsync(examId);
        } catch (e) {
          throw new Error(getApiErrorMessage(e, "Could not remove the file."));
        }
        toast.success("Removed.");
      },
    });

  return (
    <div className="ox-stack ox-narrow">
      <Panel>
        <div className="ox-stack">
          <div className="ox-switch-row">
            <div>
              <h2 className="ui-panel-title">
                <span className="ui-panel-icon" aria-hidden="true">
                  <SafetyCertificateOutlined />
                </span>
                Require Safe Exam Browser
              </h2>
              <p className="ui-panel-note">
                Students can then only start, answer and submit this exam inside Safe Exam Browser
                running your configuration. Other browsers are refused by the server, and every
                refusal is logged.
              </p>
            </div>
            <FormSwitch
              checked={seb.sebRequired}
              disabled={locked || updateSeb.isPending || (!seb.sebRequired && !ready)}
              onChange={(checked) =>
                void save(
                  { sebRequired: checked },
                  checked
                    ? "Safe Exam Browser is now required."
                    : "Safe Exam Browser is no longer required.",
                )
              }
            >
              {seb.sebRequired ? "On" : "Off"}
              <span className="sr-only">: require Safe Exam Browser</span>
            </FormSwitch>
          </div>
          {!ready && !seb.sebRequired ? (
            <Notice tone="info">
              Create the .seb file automatically below (or upload your own and paste its Config Key)
              to turn this on.
            </Notice>
          ) : null}
          {locked ? (
            <Notice tone="info">This exam is closed; SEB settings are read-only.</Notice>
          ) : null}
        </div>
      </Panel>

      <SebAutoGenerateCard seb={seb} locked={locked} />

      <details className="ox-manual" open={manual || undefined}>
        <summary>
          <span className="ox-manual-title">Or set it up by hand with SEB Config Tool</span>
          <span className="ox-manual-note">
            For settings the automatic file doesn&apos;t offer, such as a quit password or an
            encrypted file.
          </span>
        </summary>

        <section>
          <h3>1. Create the configuration in SEB Config Tool</h3>
          <ol className="ox-steps">
            <li>
              <p className="ox-step-title">Install Safe Exam Browser and open the SEB Config Tool</p>
              <a href={SEB_DOWNLOAD_URL} target="_blank" rel="noreferrer" className="ui-text-link">
                safeexambrowser.org
              </a>
            </li>
            <li>
              <p className="ox-step-title">General → Start URL</p>
              <CopyValue value={seb.startUrl} name="the start URL" />
              <p className="ox-hint">
                Opens the student exam list inside SEB. To open this exam directly use:
              </p>
              <CopyValue value={seb.examStartUrl} name="this exam's URL" />
            </li>
            <li>
              <p className="ox-step-title">Exam → Quit / Unlock URL (link to quit SEB after exam)</p>
              <CopyValue value={seb.quitUrl} name="the quit URL" />
            </li>
            <li>
              <p className="ox-step-title">
                Exam → tick &quot;Use Browser Exam Key and Config Key (send in HTTP header)&quot;
              </p>
              <p className="ox-hint">Without this SEB sends no proof and every request is refused.</p>
            </li>
            <li>
              <p className="ox-step-title">Network → URL filter</p>
              <p className="ox-hint">
                Allow only the app and API addresses:{" "}
                {seb.appOrigins.length ? seb.appOrigins.join(", ") : "your app URL"} plus your API
                URL.
              </p>
            </li>
            <li>
              <p className="ox-step-title">
                Save as &quot;Starting an exam&quot;, then copy the Config Key
              </p>
              <p className="ox-hint">
                The Config Key is shown on the Exam tab after saving. Re-copy it whenever you change
                and re-save the file.
              </p>
            </li>
          </ol>
        </section>

        <section>
          <h3>2. Upload the .seb file</h3>
          {seb.configFile ? (
            <Facts
              items={[
                { label: "File", value: seb.configFile.fileName },
                { label: "Size", value: `${(seb.configFile.sizeBytes / 1024).toFixed(1)} KB` },
                {
                  label: "Uploaded",
                  value: dayjs(seb.configFile.updatedAt).format("MMM D, YYYY HH:mm"),
                },
              ]}
            />
          ) : (
            <p className="ox-text">
              Students&apos; SEB downloads this file through a short-lived signed link when they press
              &quot;Open in Safe Exam Browser&quot;.
            </p>
          )}
          <div className="ox-badges">
            <input
              ref={fileInput}
              type="file"
              accept=".seb"
              className="sr-only"
              tabIndex={-1}
              aria-label="Safe Exam Browser file"
              onChange={(e) => {
                void upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <Button
              disabled={locked || uploadSeb.isPending}
              onClick={() => fileInput.current?.click()}
            >
              <UploadOutlined aria-hidden="true" />{" "}
              {uploadSeb.isPending
                ? "Uploading…"
                : seb.configFile
                  ? "Replace .seb file"
                  : "Upload .seb file"}
            </Button>
            {seb.configFile ? (
              <Button
                variant="quiet"
                className="ui-danger-text"
                disabled={locked}
                onClick={removeFile}
              >
                Remove
              </Button>
            ) : null}
          </div>
        </section>

        <section>
          <h3>3. Keys the server accepts</h3>
          <TextareaField
            label="Config Keys"
            hint="One per line. The Config Key stays the same across SEB versions, so this is usually all you need."
            error={configKeysError}
            rows={3}
            className="ox-keys"
            disabled={locked}
            value={configKeysValue}
            onValueChange={setConfigKeysText}
            placeholder="64 hexadecimal characters"
          />
          <TextareaField
            label="Browser Exam Keys (optional)"
            hint="Stricter: also pins the SEB version and platform. Add one key per allowed SEB version; they change whenever SEB is updated."
            error={beksError}
            rows={2}
            className="ox-keys"
            disabled={locked}
            value={bekValue}
            onValueChange={setBekText}
            placeholder="Leave empty to accept any SEB version"
          />
          <div>
            <Button
              variant="primary"
              disabled={
                locked ||
                !keysDirty ||
                Boolean(configKeysError || beksError) ||
                updateSeb.isPending
              }
              onClick={() => void save({ configKeys, browserExamKeys: beks }, "Keys saved.")}
            >
              Save keys
            </Button>
          </div>
        </section>
      </details>

      <Notice tone="warning">
        Before the real exam, do a test run: publish a short practice exam with the same .seb file,
        open it from a student account and check that it starts. If students see “must be taken in
        Safe Exam Browser” while inside SEB, the Config Key or the API&apos;s PUBLIC_API_URL
        doesn&apos;t match.
      </Notice>
    </div>
  );
}
