"use client";

import {
  Avatar,
  Badge,
  Button,
  CheckboxField,
  confirm,
  DataTable,
  DateRangeField,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  FormCheckbox,
  FormInput,
  FormNumberInput,
  FormPassword,
  FormSelect,
  FormSwitch,
  MetricCard,
  MetricGrid,
  Notice,
  PageHeader,
  Pager,
  Panel,
  PasswordField,
  QuickLinks,
  Segmented,
  SelectField,
  SwitchField,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
  TextareaField,
  TextField,
  toast,
  type ButtonVariant,
  type DateRange,
  type Tone,
} from "@/components/ui";
import {
  ApartmentOutlined,
  AuditOutlined,
  BookOutlined,
  FormOutlined,
  IdcardOutlined,
} from "@ant-design/icons";
import { Button as AntButton, Form, Input as AntInput, Select as AntSelect } from "antd";
import { useState } from "react";
import "./preview.css";

const COLORS = [
  { token: "--primary", use: "Main buttons, links" },
  { token: "--primary-strong", use: "Hover on primary" },
  { token: "--secondary", use: "Focus ring, icons" },
  { token: "--tertiary", use: "Decoration only" },
  { token: "--light", use: "Selected items" },
  { token: "--subtle", use: "Hover fills, info" },
  { token: "--sidebar", use: "Sidebar" },
  { token: "--page", use: "Page background" },
  { token: "--text", use: "Text" },
  { token: "--muted", use: "Secondary text" },
  { token: "--line", use: "Dividers, card edges" },
  { token: "--line-strong", use: "Control edges" },
  { token: "--success", use: "Done, present" },
  { token: "--warning", use: "Needs attention" },
  { token: "--error", use: "Errors, delete" },
];

const TYPE_SCALE = [
  { token: "--type-4xl", px: 40, use: "Hero" },
  { token: "--type-3xl", px: 33, use: "Big numbers" },
  { token: "--type-2xl", px: 28, use: "Key numbers" },
  { token: "--type-xl", px: 23, use: "Page titles" },
  { token: "--type-lg", px: 19, use: "Section titles" },
  { token: "--type-base", px: 16, use: "Body, tables, buttons" },
  { token: "--type-sm", px: 13, use: "Labels, hints, badges" },
  { token: "--type-xs", px: 11, use: "Sidebar headings only" },
];

const VARIANTS: ButtonVariant[] = ["primary", "secondary", "quiet", "danger"];
const TONES: Tone[] = ["neutral", "info", "success", "warning", "danger"];

const CLASS_OPTIONS = [
  { value: "g7a", label: "Grade 7 A" },
  { value: "g7b", label: "Grade 7 B" },
  { value: "g8a", label: "Grade 8 A" },
];

type SubjectRow = { id: string; name: string; code: string; periods: number; status: "Active" | "Draft" };

const SUBJECTS: SubjectRow[] = [
  { id: "1", name: "Mathematics", code: "MAT", periods: 6, status: "Active" },
  { id: "2", name: "English", code: "ENG", periods: 5, status: "Active" },
  { id: "3", name: "Biology", code: "BIO", periods: 4, status: "Active" },
  { id: "4", name: "Amharic", code: "AMH", periods: 4, status: "Draft" },
];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type SampleForm = {
  fullName: string;
  classId: string | null;
  seats: number | null;
  notify: boolean;
  active: boolean;
};

function ScreenPiecesSample() {
  const [page, setPage] = useState(2);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [range, setRange] = useState<DateRange>(["2026-12-01", "2026-12-07"]);
  return (
    <div className="dsp-stack">
      <Panel
        title="Absence alerts"
        icon={<AuditOutlined />}
        description="A titled panel with actions in its header."
        actions={
          <Segmented
            label="Show"
            value={filter}
            onValueChange={setFilter}
            options={[
              { value: "all", label: "All alerts" },
              { value: "unread", label: "Unread (2)" },
            ]}
          />
        }
      >
        <div className="ui-toolbar">
          <DateRangeField label="Dates" value={range} onValueChange={setRange} />
        </div>
        <Pager label="Alert pages" noun="alerts" page={page} pageSize={10} total={74} onPageChange={setPage} />
      </Panel>
      <Panel title="Go to">
        <QuickLinks
          links={[
            {
              href: "/design-system",
              label: "Absence alerts",
              description: "See when your child was marked absent.",
              icon: <AuditOutlined />,
              badge: <Badge tone="warning">2 new</Badge>,
            },
            { href: "/design-system", label: "Report cards", description: "Print or save as PDF.", icon: <BookOutlined /> },
          ]}
        />
      </Panel>
      <Panel>
        <div className="dsp-row">
          <Avatar name="Hana Bekele" size="sm" />
          <Avatar name="Hana Bekele" />
          <Avatar name="Liya Tesfaye" size="lg" />
        </div>
      </Panel>
    </div>
  );
}

function AntdFormSample() {
  const [form] = Form.useForm<SampleForm>();
  return (
    <Form
      form={form}
      layout="vertical"
      requiredMark={false}
      initialValues={{ fullName: "", classId: null, seats: 30, notify: true, active: false }}
      onFinish={(values) => toast.success("Form sent", { description: JSON.stringify(values) })}
      className="dsp-form"
    >
      <Form.Item label="Full name" name="fullName" rules={[{ required: true, message: "Enter the student's name" }]}>
        <FormInput placeholder="e.g. Abebe Kebede" />
      </Form.Item>
      <Form.Item label="Class" name="classId" rules={[{ required: true, message: "Choose a class" }]}>
        <FormSelect options={CLASS_OPTIONS} placeholder="Choose a class" />
      </Form.Item>
      <Form.Item label="Password" name="password" rules={[{ required: true, message: "Enter a password" }]}>
        <FormPassword autoComplete="new-password" toggleLabel="Show password" />
      </Form.Item>
      <Form.Item label="Seats" name="seats">
        <FormNumberInput min={1} max={60} />
      </Form.Item>
      <Form.Item name="notify" valuePropName="checked">
        <FormCheckbox>Email parents</FormCheckbox>
      </Form.Item>
      <Form.Item name="active" valuePropName="checked">
        <FormSwitch>Active</FormSwitch>
      </Form.Item>
      <div className="dsp-row">
        <Button variant="primary" type="submit">
          Save
        </Button>
        <Button type="button" onClick={() => form.resetFields()}>
          Reset
        </Button>
      </div>
    </Form>
  );
}

export function DesignSystemPreview() {
  return (
    <main className="dsp">
      <header className="dsp-head">
        <h1>SchoolHub design system</h1>
        <p>
          Shared pieces from <code>components/ui</code>, styled by <code>design/tokens.css</code> and{" "}
          <code>design/components.css</code>. Only shown while developing.
        </p>
      </header>

      <section className="dsp-section" aria-labelledby="dsp-colours">
        <h2 id="dsp-colours">Colours</h2>
        <ul className="dsp-swatches">
          {COLORS.map((color) => (
            <li key={color.token}>
              <span className="dsp-swatch" data-token={color.token.slice(2)} />
              <code>{color.token}</code>
              <span>{color.use}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="dsp-section" aria-labelledby="dsp-type">
        <h2 id="dsp-type">Type scale (16px × 1.2ⁿ)</h2>
        <ul className="dsp-type">
          {TYPE_SCALE.map((step) => (
            <li key={step.token}>
              <span className="dsp-type-sample" data-token={step.token.slice(2)}>
                Grade 7 report cards
              </span>
              <code>
                {step.token} · {step.px}px
              </code>
              <span>{step.use}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="dsp-section" aria-labelledby="dsp-buttons">
        <h2 id="dsp-buttons">Buttons</h2>
        {(["sm", "md", "lg"] as const).map((size) => (
          <div className="dsp-row" key={size}>
            {VARIANTS.map((variant) => (
              <Button key={variant} variant={variant} size={size}>
                {variant[0].toUpperCase() + variant.slice(1)} {size}
              </Button>
            ))}
            <Button size={size} disabled>
              Disabled
            </Button>
          </div>
        ))}
        <p className="dsp-note">Ant Design buttons, still used on screens not yet moved, for comparison:</p>
        <div className="dsp-row">
          <AntButton type="primary">Primary</AntButton>
          <AntButton>Default</AntButton>
          <AntButton type="text">Text</AntButton>
          <AntButton danger>Danger</AntButton>
        </div>
      </section>

      <section className="dsp-section" aria-labelledby="dsp-fields">
        <h2 id="dsp-fields">Fields</h2>
        <div className="dsp-grid">
          <TextField label="Student name" placeholder="e.g. Abebe Kebede" hint="As it appears on the report card." />
          <TextField label="Email" type="email" defaultValue="not-an-email" error="Enter a valid email address." />
          <PasswordField label="Password" autoComplete="new-password" />
          <SelectField label="Class" options={CLASS_OPTIONS} placeholder="Choose a class" />
          <TextareaField label="Comment" placeholder="A note for the parents" />
          <div className="dsp-stack">
            <CheckboxField label="Email parents" defaultChecked />
            <SwitchField label="Active" />
          </div>
        </div>
        <p className="dsp-note">Ant Design fields, for comparison:</p>
        <div className="dsp-row">
          <div className="dsp-ant">
            <AntInput placeholder="Ant Design input" />
          </div>
          <div className="dsp-ant">
            <AntSelect options={CLASS_OPTIONS} placeholder="Ant Design select" className="dsp-fill" />
          </div>
        </div>
      </section>

      <section className="dsp-section" aria-labelledby="dsp-form">
        <h2 id="dsp-form">Inside an Ant Design Form</h2>
        <p className="dsp-note">
          Form.Item keeps the label, rules and errors; the controls are ui-sdk. Send it empty to see the errors.
        </p>
        <AntdFormSample />
      </section>

      <section className="dsp-section" aria-labelledby="dsp-feedback">
        <h2 id="dsp-feedback">Badges and notices</h2>
        <div className="dsp-row">
          {TONES.map((tone) => (
            <Badge key={tone} tone={tone}>
              {tone}
            </Badge>
          ))}
        </div>
        <div className="dsp-stack">
          <Notice tone="info">Term 2 starts on 6 January.</Notice>
          <Notice tone="success">Attendance for Grade 7 A is saved.</Notice>
          <Notice tone="warning">3 students have no parent contact.</Notice>
          <Notice tone="danger">The report cards could not be generated.</Notice>
        </div>
      </section>

      <section className="dsp-section" aria-labelledby="dsp-page-header">
        <h2 id="dsp-page-header">Page header</h2>
        <div className="dsp-stack">
          <PageHeader
            icon={<BookOutlined />}
            title="Subjects"
            description="What each class level is taught, and how many periods a week."
            actions={
              <>
                <Button>Import</Button>
                <Button variant="primary">Add subject</Button>
              </>
            }
          />
          <PageHeader
            backHref="/design-system"
            backLabel="Back to online exams"
            title="Term 1 biology quiz"
            description="With a back link and no icon."
          />
        </div>
      </section>

      <section className="dsp-section" aria-labelledby="dsp-metrics">
        <h2 id="dsp-metrics">Metric cards</h2>
        <MetricGrid label="Key numbers">
          <MetricCard label="Students" value={412} hint="In your school's directory" icon={<IdcardOutlined />} tone="blue" href="/design-system" />
          <MetricCard label="Classes" value={18} hint="Sections across all grades" icon={<ApartmentOutlined />} tone="green" />
          <MetricCard label="Published online exams" value={3} hint="Visible to students now" icon={<FormOutlined />} tone="violet" />
          <MetricCard label="Waiting for approval" hint="New staff and parent sign-ups" icon={<AuditOutlined />} tone="amber" loading />
        </MetricGrid>
      </section>

      <section className="dsp-section" aria-labelledby="dsp-table">
        <h2 id="dsp-table">Data table (Ant Design Table, themed)</h2>
        <div className="dsp-stack">
          <DataTable<SubjectRow>
            framed
            rowKey="id"
            dataSource={SUBJECTS}
            columns={[
              { title: "Subject", dataIndex: "name", key: "name" },
              { title: "Code", dataIndex: "code", key: "code" },
              { title: "Periods a week", dataIndex: "periods", key: "periods", align: "right" },
              {
                title: "Status",
                dataIndex: "status",
                key: "status",
                render: (status: SubjectRow["status"]) => (
                  <Badge tone={status === "Active" ? "success" : "neutral"}>{status}</Badge>
                ),
              },
            ]}
          />
          <DataTable<SubjectRow>
            framed
            rowKey="id"
            dataSource={[]}
            emptyText="No subjects yet."
            columns={[{ title: "Subject", dataIndex: "name", key: "name" }]}
          />
        </div>
      </section>

      <section className="dsp-section" aria-labelledby="dsp-screen-pieces">
        <h2 id="dsp-screen-pieces">Panels, filters and paging</h2>
        <ScreenPiecesSample />
      </section>

      <section className="dsp-section" aria-labelledby="dsp-overlays">
        <h2 id="dsp-overlays">Toasts, confirm and dialogs</h2>
        <div className="dsp-row">
          <Button onClick={() => toast.success("Marks saved")}>Success toast</Button>
          <Button onClick={() => toast.error("Could not save the marks", { description: "Check your connection." })}>
            Error toast
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              const yes = await confirm({
                title: "Delete Grade 7 B?",
                description: "Its 32 students move to Unassigned.",
                confirmLabel: "Delete",
                danger: true,
              });
              toast(yes ? "Deleted" : "Kept Grade 7 B");
            }}
          >
            Confirm
          </Button>
          <Button
            variant="danger"
            onClick={() =>
              void confirm({
                title: "Delete Biology?",
                description: "The first try fails, so you can see the error and Try again.",
                confirmLabel: "Delete",
                pendingLabel: "Deleting…",
                danger: true,
                action: (() => {
                  let tries = 0;
                  return async () => {
                    await wait(1200);
                    if (tries++ === 0) throw new Error("Biology is used by a result formula.");
                    toast.success("Biology deleted");
                  };
                })(),
              })
            }
          >
            Confirm with work
          </Button>
          <Dialog>
            <DialogTrigger>Open dialog</DialogTrigger>
            <DialogBackdrop />
            <DialogContent className="dsp-dialog">
              <DialogTitle>Add a subject</DialogTitle>
              <DialogDescription>It is added to every class in the grade.</DialogDescription>
              <TextField label="Subject name" />
              <div className="dsp-row">
                <DialogClose>Cancel</DialogClose>
                <DialogClose data-variant="solid">Add subject</DialogClose>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </section>

      <section className="dsp-section" aria-labelledby="dsp-tabs">
        <h2 id="dsp-tabs">Tabs</h2>
        <Tabs defaultValue="questions">
          <TabsList>
            <TabsTab value="questions">Questions</TabsTab>
            <TabsTab value="roster">Roster</TabsTab>
            <TabsTab value="results">Results</TabsTab>
          </TabsList>
          <TabsPanel value="questions">12 questions, 40 marks.</TabsPanel>
          <TabsPanel value="roster">32 students.</TabsPanel>
          <TabsPanel value="results">Not published yet.</TabsPanel>
        </Tabs>
      </section>
    </main>
  );
}
