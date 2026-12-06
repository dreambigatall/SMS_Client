import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Form } from "antd";
import { describe, expect, test, vi } from "vitest";
import {
  AppOverlays,
  Badge,
  Button,
  CheckboxField,
  confirm,
  FormCheckbox,
  FormInput,
  FormNumberInput,
  FormSelect,
  FormSwitch,
  Notice,
  SelectField,
  TextField,
} from ".";

const CLASSES = [
  { value: "g7a", label: "Grade 7 A" },
  { value: "g7b", label: "Grade 7 B" },
];

describe("Button", () => {
  test("maps variant and size to the attributes components.css styles", () => {
    render(
      <>
        <Button>Cancel</Button>
        <Button variant="primary" size="lg">
          Save
        </Button>
        <Button variant="quiet" size="sm">
          Edit
        </Button>
        <Button variant="danger">Delete</Button>
      </>,
    );
    const cancel = screen.getByRole("button", { name: "Cancel" });
    expect(cancel).not.toHaveAttribute("data-variant");
    expect(cancel).not.toHaveAttribute("data-size");
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("data-variant", "solid");
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("data-size", "lg");
    expect(screen.getByRole("button", { name: "Edit" })).toHaveAttribute("data-variant", "quiet");
    expect(screen.getByRole("button", { name: "Edit" })).toHaveAttribute("data-size", "sm");
    expect(screen.getByRole("button", { name: "Delete" })).toHaveAttribute("data-variant", "destructive");
  });
});

describe("labelled fields", () => {
  test("a text field is named by its label and shows its error", () => {
    render(<TextField label="Email" error="Enter a valid email address." />);
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Enter a valid email address.")).toBeInTheDocument();
  });

  test("a field without an error is not marked invalid", () => {
    render(<TextField label="Student name" hint="As on the report card." />);
    expect(screen.getByRole("textbox", { name: "Student name" })).not.toHaveAttribute("aria-invalid");
    expect(screen.getByText("As on the report card.")).toBeInTheDocument();
  });

  test("a select field picks an option", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<SelectField label="Class" options={CLASSES} onValueChange={onValueChange} />);
    await user.click(screen.getByRole("combobox", { name: "Class" }));
    await user.click(await screen.findByRole("option", { name: "Grade 7 B" }));
    expect(onValueChange).toHaveBeenLastCalledWith("g7b", expect.anything());
  });

  test("a checkbox field toggles with Space", async () => {
    const user = userEvent.setup();
    render(<CheckboxField label="Email parents" />);
    const box = screen.getByRole("checkbox", { name: "Email parents" });
    box.focus();
    await user.keyboard(" ");
    expect(box).toBeChecked();
  });
});

type Values = { fullName: string; classId: string | null; seats: number | null; notify: boolean; active: boolean };

function ClassForm({ onFinish }: { onFinish: (values: Values) => void }) {
  return (
    <Form<Values>
      layout="vertical"
      initialValues={{ fullName: "", classId: null, seats: 30, notify: false, active: true }}
      onFinish={onFinish}
    >
      <Form.Item label="Full name" name="fullName" rules={[{ required: true, message: "Enter the student's name" }]}>
        <FormInput />
      </Form.Item>
      <Form.Item label="Class" name="classId" rules={[{ required: true, message: "Choose a class" }]}>
        <FormSelect options={CLASSES} placeholder="Pick one" />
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
      <Button variant="primary" type="submit">
        Save
      </Button>
    </Form>
  );
}

describe("ui-sdk controls inside an Ant Design Form.Item", () => {
  test("the item's label names each control", () => {
    render(<ClassForm onFinish={() => {}} />);
    expect(screen.getByRole("textbox", { name: "Full name" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Class" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Seats" })).toHaveValue("30");
    expect(screen.getByRole("checkbox", { name: "Email parents" })).not.toBeChecked();
    expect(screen.getByRole("switch", { name: "Active" })).toBeChecked();
  });

  test("sending it empty shows the rules' messages and marks the controls invalid", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<ClassForm onFinish={onFinish} />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Enter the student's name")).toBeInTheDocument();
    expect(screen.getByText("Choose a class")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Full name" })).toHaveAttribute("aria-invalid", "true"));
    expect(screen.getByRole("combobox", { name: "Class" })).toHaveAttribute("aria-invalid", "true");
    expect(onFinish).not.toHaveBeenCalled();
  });

  test("the form receives each control's value", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<ClassForm onFinish={onFinish} />);
    await user.type(screen.getByRole("textbox", { name: "Full name" }), "Abebe Kebede");
    await user.click(screen.getByRole("combobox", { name: "Class" }));
    await user.click(await screen.findByRole("option", { name: "Grade 7 A" }));
    const seats = screen.getByRole("textbox", { name: "Seats" });
    await user.clear(seats);
    await user.type(seats, "28");
    await user.tab();
    screen.getByRole("checkbox", { name: "Email parents" }).focus();
    await user.keyboard(" ");
    screen.getByRole("switch", { name: "Active" }).focus();
    await user.keyboard(" ");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onFinish).toHaveBeenCalledWith({
        fullName: "Abebe Kebede",
        classId: "g7a",
        seats: 28,
        notify: true,
        active: false,
      }),
    );
  });
});

describe("feedback", () => {
  test("badges carry their tone; danger notices are alerts, others are status", () => {
    render(
      <>
        <Badge tone="success">Present</Badge>
        <Notice tone="danger">Could not save.</Notice>
        <Notice tone="success">Saved.</Notice>
      </>,
    );
    expect(screen.getByText("Present")).toHaveAttribute("data-tone", "success");
    expect(screen.getByRole("alert")).toHaveTextContent("Could not save.");
    expect(screen.getByRole("status")).toHaveTextContent("Saved.");
  });

  test("confirm() resolves true for the confirming button and false for Cancel", async () => {
    const user = userEvent.setup();
    render(<AppOverlays />);

    let answer: Promise<boolean> | undefined;
    act(() => {
      answer = confirm({ title: "Delete Grade 7 B?", confirmLabel: "Delete", danger: true });
    });
    await screen.findByRole("alertdialog", { name: "Delete Grade 7 B?" });
    expect(screen.getByRole("button", { name: "Delete" })).toHaveAttribute("data-variant", "destructive");
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await expect(answer).resolves.toBe(true);

    act(() => {
      answer = confirm({ title: "Archive Grade 7 A?", confirmLabel: "Archive" });
    });
    await screen.findByRole("alertdialog", { name: "Archive Grade 7 A?" });
    expect(screen.getByRole("button", { name: "Archive" })).toHaveAttribute("data-variant", "solid");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await expect(answer).resolves.toBe(false);
  });
});
