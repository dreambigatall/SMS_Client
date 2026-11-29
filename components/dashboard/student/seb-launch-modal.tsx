"use client";

import { getApiErrorMessage } from "@/lib/api-error";
import { SEB_DOWNLOAD_URL } from "@/lib/seb";
import { requestSebLaunch } from "@/store/serverstate/server/online-exams/mutation";
import type { SebLaunch } from "@/store/serverstate/server/online-exams/types";
import { DownloadOutlined, SafetyCertificateOutlined } from "@ant-design/icons";
import { Alert, Button, Modal, Space, Spin, Steps, Typography } from "antd";
import { useEffect, useState } from "react";

/**
 * Explains and launches Safe Exam Browser for an exam that requires it.
 * The sebs:// link is short-lived, so it is requested when the dialog opens.
 */
export function SebLaunchModal({
  exam,
  onClose,
}: {
  exam: { id: string; title: string } | null;
  onClose: () => void;
}) {
  const [launch, setLaunch] = useState<SebLaunch | null>(null);
  const [error, setError] = useState<string | null>(null);
  const examId = exam?.id;

  useEffect(() => {
    if (!examId) return;
    let cancelled = false;
    requestSebLaunch(examId)
      .then((data) => {
        if (!cancelled) setLaunch(data);
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(getApiErrorMessage(e, "Could not prepare Safe Exam Browser."));
        }
      });
    return () => {
      cancelled = true;
      setLaunch(null);
      setError(null);
    };
  }, [examId]);

  return (
    <Modal
      open={Boolean(exam)}
      onCancel={onClose}
      title={
        <span>
          <SafetyCertificateOutlined /> {exam?.title}
        </span>
      }
      footer={[
        <Button key="close" onClick={onClose}>
          Close
        </Button>,
        <Button
          key="open"
          type="primary"
          href={launch?.sebUrl}
          disabled={!launch}
          icon={<SafetyCertificateOutlined />}
        >
          Open in Safe Exam Browser
        </Button>,
      ]}
    >
      <Typography.Paragraph>
        This exam must be taken in <b>Safe Exam Browser</b>. It locks your
        computer to the exam until you finish.
      </Typography.Paragraph>
      <Steps
        direction="vertical"
        size="small"
        current={-1}
        items={[
          {
            title: "Install Safe Exam Browser (first time only)",
            description: (
              <Button
                size="small"
                icon={<DownloadOutlined />}
                href={SEB_DOWNLOAD_URL}
                target="_blank"
                rel="noreferrer"
              >
                Download for Windows / macOS / iPad
              </Button>
            ),
          },
          {
            title: 'Click "Open in Safe Exam Browser"',
            description:
              "Allow your browser to open the app if it asks. SEB starts with your school's settings.",
          },
          {
            title: "Sign in again inside SEB",
            description:
              "Use the Student tab with your school code and admission number, then start the exam.",
          },
        ]}
      />
      {error ? <Alert type="error" showIcon message={error} /> : null}
      {!launch && !error ? (
        <Space>
          <Spin size="small" /> Preparing your exam link…
        </Space>
      ) : null}
      {launch ? (
        <Typography.Text type="secondary" className="text-xs">
          This link works until {new Date(launch.expiresAt).toLocaleTimeString()}.
          If it expires, close this window and press Start again. If nothing
          happens,{" "}
          <a href={launch.downloadUrl}>download the configuration file</a> and
          open it with Safe Exam Browser.
        </Typography.Text>
      ) : null}
    </Modal>
  );
}
