"use client";

import { AppFrame } from "@/components/dashboard/app-frame";
import { SAMPLE_PARENT, SAMPLE_STAFF, SAMPLE_STUDENT } from "@/components/dashboard/sample-users";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { Notice, toast } from "@/components/ui";
import { CheckSquareOutlined } from "@ant-design/icons";
import { Card, Table } from "antd";

const USERS = { staff: SAMPLE_STAFF, parent: SAMPLE_PARENT, student: SAMPLE_STUDENT };

const ROWS = [
  { key: "1", name: "Abel Alemu", status: "Present" },
  { key: "2", name: "Liya Bekele", status: "Late" },
  { key: "3", name: "Samuel Tesfaye", status: "Absent" },
];

export function ShellPreview({ as, path }: { as: string; path: string }) {
  const user = USERS[as as keyof typeof USERS] ?? SAMPLE_STAFF;
  return (
    <AppFrame user={user} pathname={path} onSignOut={() => toast("Signed out (preview)")}>
      <DashboardPageHeader icon={<CheckSquareOutlined />} title="Attendance" description="Sample page content inside the new frame." />
      <Notice tone="info">This is the design-system preview of the app frame, with a made-up account.</Notice>
      <Card title="Grade 7 A — today" className="mt-4">
        <Table
          size="middle"
          pagination={false}
          dataSource={ROWS}
          columns={[
            { title: "Student", dataIndex: "name" },
            { title: "Status", dataIndex: "status" },
          ]}
        />
      </Card>
    </AppFrame>
  );
}
