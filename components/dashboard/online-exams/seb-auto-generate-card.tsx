"use client";

import {
  Badge,
  Button,
  CopyButton,
  Facts,
  FormCheckbox,
  Notice,
  Panel,
  toast,
} from "@/components/ui";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  downloadSebConfig,
  useGenerateSebConfig,
} from "@/store/serverstate/server/online-exams/mutation";
import type {
  SebGeneratorOptions,
  SebSettings,
} from "@/store/serverstate/server/online-exams/types";
import { DownloadOutlined, ThunderboltOutlined } from "@ant-design/icons";
import { useState } from "react";

/**
 * One-click setup: the server writes the .seb file and computes its Config
 * Key, so teachers don't need the SEB Config Tool.
 */
export function SebAutoGenerateCard({ seb, locked }: { seb: SebSettings; locked: boolean }) {
  const generate = useGenerateSebConfig();
  const previous = seb.configFile?.generatorOptions;
  const [options, setOptions] = useState<SebGeneratorOptions>({
    restrictUrls: previous?.restrictUrls ?? false,
    allowSpellCheck: previous?.allowSpellCheck ?? false,
    allowReload: previous?.allowReload ?? true,
  });
  const [requireSeb, setRequireSeb] = useState(true);
  const file = seb.configFile;
  const generated = file?.generated;
  const missingAppUrl = !seb.examStartUrl || !seb.quitUrl;

  const toggle = (key: keyof SebGeneratorOptions) => (checked: boolean) =>
    setOptions((o) => ({ ...o, [key]: checked }));

  const create = async () => {
    try {
      await generate.mutateAsync({
        examId: seb.examId,
        options,
        requireSeb: !seb.sebRequired && requireSeb,
      });
      toast.success(generated ? "New .seb file created." : ".seb file created.");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not create the file."));
    }
  };

  const download = async () => {
    if (!file) return;
    try {
      await downloadSebConfig(seb.examId, file.fileName);
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Download failed."));
    }
  };

  return (
    <Panel
      title="Create the .seb file automatically"
      icon={<ThunderboltOutlined />}
      actions={<Badge tone="success">Recommended</Badge>}
    >
      <div className="ox-stack">
        <p className="ox-text">
          The server writes this exam&apos;s Safe Exam Browser file and works out its Config Key for
          you. You don&apos;t need the SEB Config Tool. Students get a locked-down browser that opens
          this exam and closes itself after they submit.
        </p>

        {missingAppUrl ? (
          <Notice tone="warning">
            The API doesn&apos;t know the app&apos;s address. Ask your administrator to set
            PUBLIC_APP_URL on the API server.
          </Notice>
        ) : null}

        <div className="ox-checks">
          <FormCheckbox
            checked={options.restrictUrls}
            onChange={toggle("restrictUrls")}
            disabled={locked}
          >
            <span>
              Only allow the school app and API to load{" "}
              <span className="ui-cell-note">Stricter. Do a test run first.</span>
            </span>
          </FormCheckbox>
          <FormCheckbox
            checked={options.allowSpellCheck}
            onChange={toggle("allowSpellCheck")}
            disabled={locked}
          >
            Allow spell check
          </FormCheckbox>
          <FormCheckbox
            checked={options.allowReload}
            onChange={toggle("allowReload")}
            disabled={locked}
          >
            <span>
              Allow reloading the page <span className="ui-cell-note">Helps after a network hiccup.</span>
            </span>
          </FormCheckbox>
          {seb.sebRequired ? null : (
            <FormCheckbox checked={requireSeb} onChange={setRequireSeb} disabled={locked}>
              Require Safe Exam Browser for this exam right away
            </FormCheckbox>
          )}
        </div>

        <div className="ox-badges">
          <Button
            variant="primary"
            disabled={locked || missingAppUrl || generate.isPending}
            onClick={create}
          >
            {generate.isPending
              ? "Creating…"
              : generated
                ? "Create again with these options"
                : "Create .seb file"}
          </Button>
          {file ? (
            <Button onClick={download}>
              <DownloadOutlined aria-hidden="true" /> Download file
            </Button>
          ) : null}
        </div>

        {generated && file ? (
          <>
            <Facts
              items={[
                { label: "File", value: file.fileName },
                {
                  label: "Config Key",
                  value: file.configKey ? (
                    <span className="ox-copy">
                      <span className="ui-code">{file.configKey}</span>
                      <CopyButton
                        text={file.configKey}
                        label="Copy the Config Key"
                        variant="quiet"
                        className="ox-icon"
                      />
                    </span>
                  ) : (
                    "—"
                  ),
                },
                { label: "Opens", value: <span className="ui-code">{seb.examStartUrl}</span> },
              ]}
            />
            <Notice tone="info">
              One-time check before the first real exam: download the file and open it in SEB Config
              Tool. The Config Key on its Exam tab should match the key above. If it doesn&apos;t, tell
              your administrator and use the manual setup below for now.
            </Notice>
          </>
        ) : null}
      </div>
    </Panel>
  );
}
