"use client";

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
import {
  Alert,
  App,
  Button,
  Card,
  Checkbox,
  Descriptions,
  Space,
  Tag,
  Typography,
} from "antd";
import { useState } from "react";

/**
 * One-click setup: the server writes the .seb file and computes its Config
 * Key, so teachers don't need the SEB Config Tool.
 */
export function SebAutoGenerateCard({
  seb,
  locked,
}: {
  seb: SebSettings;
  locked: boolean;
}) {
  const { message } = App.useApp();
  const generate = useGenerateSebConfig();
  const previous = seb.configFile?.generatorOptions;
  const [options, setOptions] = useState<SebGeneratorOptions>({
    restrictUrls: previous?.restrictUrls ?? false,
    allowSpellCheck: previous?.allowSpellCheck ?? false,
    allowReload: previous?.allowReload ?? true,
  });
  const [requireSeb, setRequireSeb] = useState(true);
  const generated = seb.configFile?.generated;
  const missingAppUrl = !seb.examStartUrl || !seb.quitUrl;

  const toggle = (key: keyof SebGeneratorOptions) => (checked: boolean) =>
    setOptions((o) => ({ ...o, [key]: checked }));

  return (
    <Card
      title={
        <Space>
          <ThunderboltOutlined /> Create the .seb file automatically
          <Tag color="green">Recommended</Tag>
        </Space>
      }
    >
      <Typography.Paragraph type="secondary">
        The server writes this exam&apos;s Safe Exam Browser file and works out
        its Config Key for you. You don&apos;t need the SEB Config Tool.
        Students get a locked-down browser that opens this exam and closes
        itself after they submit.
      </Typography.Paragraph>

      {missingAppUrl ? (
        <Alert
          className="mb-3"
          type="warning"
          showIcon
          message="The API doesn't know the app's address"
          description="Ask your administrator to set PUBLIC_APP_URL on the API server."
        />
      ) : null}

      <Space direction="vertical" className="mb-3">
        <Checkbox
          checked={options.restrictUrls}
          onChange={(e) => toggle("restrictUrls")(e.target.checked)}
          disabled={locked}
        >
          Only allow the school app and API to load{" "}
          <Typography.Text type="secondary" className="text-xs">
            (stricter; do a test run first)
          </Typography.Text>
        </Checkbox>
        <Checkbox
          checked={options.allowSpellCheck}
          onChange={(e) => toggle("allowSpellCheck")(e.target.checked)}
          disabled={locked}
        >
          Allow spell check
        </Checkbox>
        <Checkbox
          checked={options.allowReload}
          onChange={(e) => toggle("allowReload")(e.target.checked)}
          disabled={locked}
        >
          Allow reloading the page{" "}
          <Typography.Text type="secondary" className="text-xs">
            (helps after a network hiccup)
          </Typography.Text>
        </Checkbox>
        {!seb.sebRequired ? (
          <Checkbox
            checked={requireSeb}
            onChange={(e) => setRequireSeb(e.target.checked)}
            disabled={locked}
          >
            Require Safe Exam Browser for this exam right away
          </Checkbox>
        ) : null}
      </Space>

      <Space wrap>
        <Button
          type="primary"
          icon={<ThunderboltOutlined />}
          loading={generate.isPending}
          disabled={locked || missingAppUrl}
          onClick={async () => {
            try {
              await generate.mutateAsync({
                examId: seb.examId,
                options,
                requireSeb: !seb.sebRequired && requireSeb,
              });
              message.success(
                generated ? "New .seb file created." : ".seb file created.",
              );
            } catch (e) {
              message.error(getApiErrorMessage(e, "Could not create the file."));
            }
          }}
        >
          {generated ? "Create again with these options" : "Create .seb file"}
        </Button>
        {seb.configFile ? (
          <Button
            icon={<DownloadOutlined />}
            onClick={() =>
              void downloadSebConfig(seb.examId, seb.configFile!.fileName).catch(
                (e: unknown) =>
                  message.error(getApiErrorMessage(e, "Download failed.")),
              )
            }
          >
            Download file
          </Button>
        ) : null}
      </Space>

      {generated && seb.configFile ? (
        <>
          <Descriptions size="small" column={1} bordered className="mt-4">
            <Descriptions.Item label="File">
              {seb.configFile.fileName} <Tag color="blue">created by the server</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Config Key">
              <Typography.Text code copyable className="break-all">
                {seb.configFile.configKey}
              </Typography.Text>
            </Descriptions.Item>
            <Descriptions.Item label="Opens">
              <Typography.Text code>{seb.examStartUrl}</Typography.Text>
            </Descriptions.Item>
          </Descriptions>
          <Alert
            className="mt-3"
            type="info"
            showIcon
            message="One-time check before the first real exam"
            description="Download the file and open it in SEB Config Tool. The Config Key on its Exam tab should match the key above. If it doesn't, tell your administrator and use the manual setup below for now."
          />
        </>
      ) : null}
    </Card>
  );
}
