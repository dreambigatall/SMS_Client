"use client";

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
import {
  Alert,
  App,
  Button,
  Card,
  Descriptions,
  Input,
  Popconfirm,
  Skeleton,
  Space,
  Steps,
  Switch,
  Typography,
  Upload,
} from "antd";
import dayjs from "dayjs";
import { useState } from "react";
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

function CopyValue({ value }: { value: string | null }) {
  return value ? (
    <Typography.Text code copyable>
      {value}
    </Typography.Text>
  ) : (
    <Typography.Text type="warning">
      Set PUBLIC_APP_URL (or CORS_ORIGINS) on the API to see this URL
    </Typography.Text>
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
  const { message } = App.useApp();
  const sebQuery = useQuery(onlineExamSebQueryOptions(examId));
  const updateSeb = useUpdateSebSettings();
  const uploadSeb = useUploadSebConfig();
  const removeSeb = useRemoveSebConfig();
  const [configKeysText, setConfigKeysText] = useState<string | null>(null);
  const [bekText, setBekText] = useState<string | null>(null);

  const seb = sebQuery.data;
  if (sebQuery.isPending || !seb) return <Skeleton active />;

  const locked = status === "CLOSED" || status === "ARCHIVED";
  const configKeysValue = configKeysText ?? seb.configKeys.join("\n");
  const bekValue = bekText ?? seb.browserExamKeys.join("\n");
  const configKeys = parseKeys(configKeysValue);
  const beks = parseKeys(bekValue);
  const invalid = [...configKeys, ...beks].filter((k) => !KEY_PATTERN.test(k));
  const keysDirty = configKeysText !== null || bekText !== null;
  const ready = Boolean(seb.configFile) && seb.configKeys.length + seb.browserExamKeys.length > 0;

  const save = async (body: Parameters<typeof updateSeb.mutateAsync>[0]["body"], done: string) => {
    try {
      await updateSeb.mutateAsync({ examId, body });
      setConfigKeysText(null);
      setBekText(null);
      message.success(done);
    } catch (e) {
      message.error(getApiErrorMessage(e, "Could not save Safe Exam Browser settings."));
    }
  };

  return (
    <div className="max-w-3xl space-y-4">
      <Card>
        <div className="flex items-start justify-between gap-4">
          <div>
            <Typography.Title level={5} className="!mb-1">
              <SafetyCertificateOutlined /> Require Safe Exam Browser
            </Typography.Title>
            <Typography.Paragraph type="secondary" className="!mb-0">
              Students can then only start, answer and submit this exam inside
              Safe Exam Browser running your configuration. Other browsers are
              refused by the server, and every refusal is logged.
            </Typography.Paragraph>
          </div>
          <Switch
            checked={seb.sebRequired}
            disabled={locked || (!seb.sebRequired && !ready)}
            loading={updateSeb.isPending}
            onChange={(checked) =>
              save(
                { sebRequired: checked },
                checked ? "Safe Exam Browser is now required." : "Safe Exam Browser is no longer required.",
              )
            }
          />
        </div>
        {!ready && !seb.sebRequired ? (
          <Alert
            className="mt-3"
            type="info"
            showIcon
            message="Create the .seb file automatically below (or upload your own and paste its Config Key) to turn this on."
          />
        ) : null}
        {locked ? (
          <Alert className="mt-3" type="info" showIcon message="This exam is closed; SEB settings are read-only." />
        ) : null}
      </Card>

      <SebAutoGenerateCard seb={seb} locked={locked} />

      <Typography.Title level={5} className="!mb-0 !mt-6">
        Or set it up manually with SEB Config Tool
      </Typography.Title>
      <Typography.Paragraph type="secondary" className="!mb-0">
        Use this if you need settings the automatic file doesn&apos;t offer,
        such as a quit password or an encrypted file.
      </Typography.Paragraph>

      <Card title="1. Create the configuration in SEB Config Tool">
        <Steps
          direction="vertical"
          size="small"
          current={-1}
          items={[
            {
              title: "Install Safe Exam Browser and open the SEB Config Tool",
              description: (
                <a href={SEB_DOWNLOAD_URL} target="_blank" rel="noreferrer">
                  safeexambrowser.org
                </a>
              ),
            },
            {
              title: "General → Start URL",
              description: (
                <Space direction="vertical" size={0}>
                  <CopyValue value={seb.startUrl} />
                  <Typography.Text type="secondary" className="text-xs">
                    Opens the student exam list inside SEB. To open this exam
                    directly use <CopyValue value={seb.examStartUrl} />
                  </Typography.Text>
                </Space>
              ),
            },
            {
              title: "Exam → Quit / Unlock URL (link to quit SEB after exam)",
              description: <CopyValue value={seb.quitUrl} />,
            },
            {
              title:
                'Exam → tick "Use Browser Exam Key and Config Key (send in HTTP header)"',
              description:
                "Without this SEB sends no proof and every request is refused.",
            },
            {
              title: "Network → URL filter",
              description: (
                <span>
                  Allow only the app and API addresses:{" "}
                  {seb.appOrigins.length
                    ? seb.appOrigins.map((o) => (
                        <Typography.Text key={o} code>
                          {o}
                        </Typography.Text>
                      ))
                    : "your app URL"}{" "}
                  plus your API URL.
                </span>
              ),
            },
            {
              title: 'Save as "Starting an exam", then copy the Config Key',
              description:
                "The Config Key is shown on the Exam tab after saving. Re-copy it whenever you change and re-save the file.",
            },
          ]}
        />
      </Card>

      <Card title="2. Upload the .seb file">
        {seb.configFile ? (
          <Descriptions size="small" column={1} bordered className="mb-3">
            <Descriptions.Item label="File">{seb.configFile.fileName}</Descriptions.Item>
            <Descriptions.Item label="Size">
              {(seb.configFile.sizeBytes / 1024).toFixed(1)} KB
            </Descriptions.Item>
            <Descriptions.Item label="Uploaded">
              {dayjs(seb.configFile.updatedAt).format("MMM D, YYYY HH:mm")}
            </Descriptions.Item>
          </Descriptions>
        ) : (
          <Typography.Paragraph type="secondary">
            Students&apos; SEB downloads this file through a short-lived signed link
            when they press &quot;Open in Safe Exam Browser&quot;.
          </Typography.Paragraph>
        )}
        <Space>
          <Upload
            accept=".seb"
            maxCount={1}
            showUploadList={false}
            disabled={locked}
            beforeUpload={(file) => {
              void (async () => {
                try {
                  await uploadSeb.mutateAsync({ examId, file });
                  message.success("Configuration uploaded.");
                } catch (e) {
                  message.error(getApiErrorMessage(e, "Upload failed."));
                }
              })();
              return false;
            }}
          >
            <Button icon={<UploadOutlined />} loading={uploadSeb.isPending} disabled={locked}>
              {seb.configFile ? "Replace .seb file" : "Upload .seb file"}
            </Button>
          </Upload>
          {seb.configFile ? (
            <Popconfirm
              title="Remove the configuration file?"
              onConfirm={async () => {
                try {
                  await removeSeb.mutateAsync(examId);
                  message.success("Removed.");
                } catch (e) {
                  message.error(getApiErrorMessage(e, "Could not remove the file."));
                }
              }}
            >
              <Button danger loading={removeSeb.isPending} disabled={locked}>
                Remove
              </Button>
            </Popconfirm>
          ) : null}
        </Space>
      </Card>

      <Card title="3. Keys the server accepts">
        <Typography.Text strong>Config Keys</Typography.Text>
        <Typography.Paragraph type="secondary" className="!mb-1 text-xs">
          One per line. The Config Key stays the same across SEB versions, so
          this is usually all you need.
        </Typography.Paragraph>
        <Input.TextArea
          rows={3}
          className="font-mono"
          disabled={locked}
          value={configKeysValue}
          onChange={(e) => setConfigKeysText(e.target.value)}
          placeholder="64 hexadecimal characters"
        />
        <Typography.Text strong className="mt-4 block">
          Browser Exam Keys (optional)
        </Typography.Text>
        <Typography.Paragraph type="secondary" className="!mb-1 text-xs">
          Stricter: also pins the SEB version and platform. Add one key per
          allowed SEB version; they change whenever SEB is updated.
        </Typography.Paragraph>
        <Input.TextArea
          rows={2}
          className="font-mono"
          disabled={locked}
          value={bekValue}
          onChange={(e) => setBekText(e.target.value)}
          placeholder="Leave empty to accept any SEB version"
        />
        {invalid.length ? (
          <Alert
            className="mt-3"
            type="error"
            showIcon
            message={`${invalid.length} key(s) are not 64 hexadecimal characters.`}
          />
        ) : null}
        <Button
          className="mt-3"
          type="primary"
          disabled={locked || !keysDirty || invalid.length > 0}
          loading={updateSeb.isPending}
          onClick={() =>
            save({ configKeys, browserExamKeys: beks }, "Keys saved.")
          }
        >
          Save keys
        </Button>
      </Card>

      <Alert
        type="warning"
        showIcon
        message="Before the real exam"
        description="Do a test run: publish a short practice exam with the same .seb file, open it from a student account and check that it starts. If students see “must be taken in Safe Exam Browser” while inside SEB, the Config Key or the API's PUBLIC_API_URL doesn't match."
      />
    </div>
  );
}
