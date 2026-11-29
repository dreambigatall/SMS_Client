"use client";

import { Button, Result } from "antd";
import Link from "next/link";

/**
 * Configure this page as the exam's Quit URL in the SEB Config Tool:
 * Safe Exam Browser closes itself when it navigates here.
 */
export default function SebFinishedPage() {
  return (
    <Result
      status="success"
      title="You're done"
      subTitle="Safe Exam Browser will close now. If it doesn't, ask your invigilator."
      extra={
        <Link href="/seb/start">
          <Button>Back to exam list</Button>
        </Link>
      }
    />
  );
}
