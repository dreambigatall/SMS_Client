import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Form } from "antd";
import { useState, type ComponentProps } from "react";
import { describe, expect, test, vi } from "vitest";
import {
  Avatar,
  DateRangeField,
  FormPassword,
  initialsOf,
  Pager,
  Panel,
  QuickLinks,
  Segmented,
  type DateRange,
} from ".";

vi.mock("next/link", () => ({
  default: ({ href, ...props }: ComponentProps<"a"> & { href: string }) => <a href={href} {...props} />,
}));

describe("Panel", () => {
  test("with a title it is a region named by its h2, with actions in the header", () => {
    render(
      <Panel title="Daily records" description="Newest first." actions={<button type="button">Export</button>}>
        <p>Rows</p>
      </Panel>,
    );
    const region = screen.getByRole("region", { name: "Daily records" });
    expect(within(region).getByRole("heading", { level: 2, name: "Daily records" })).toBeInTheDocument();
    expect(within(region).getByText("Newest first.")).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: "Export" })).toBeInTheDocument();
    expect(within(region).getByText("Rows")).toBeInTheDocument();
  });

  test("without a title it is a plain box, not a region", () => {
    render(<Panel>Just text</Panel>);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });
});

describe("Pager", () => {
  test("shows the range and moves between pages", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [page, setPage] = useState(1);
      return <Pager label="Pending users pages" noun="pending users" page={page} pageSize={10} total={34} onPageChange={setPage} />;
    }
    render(<Harness />);
    const nav = screen.getByRole("navigation", { name: "Pending users pages" });
    expect(screen.getByText("1–10 of 34 pending users")).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page");
    await user.click(within(nav).getByRole("button", { name: "Next page" }));
    expect(screen.getByText("11–20 of 34 pending users")).toBeInTheDocument();
    await user.click(within(nav).getByRole("button", { name: "4" }));
    expect(screen.getByText("31–34 of 34 pending users")).toBeInTheDocument();
  });

  test("is left out when everything fits on one page", () => {
    render(<Pager label="Pages" page={1} pageSize={10} total={7} onPageChange={() => {}} />);
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });
});

describe("Segmented", () => {
  test("a named group of choices; picking one reports its value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Segmented
        label="Show"
        value="all"
        onValueChange={onValueChange}
        options={[
          { value: "all", label: "All alerts" },
          { value: "unread", label: "Unread (2)" },
        ]}
      />,
    );
    const group = screen.getByRole("radiogroup", { name: "Show" });
    expect(within(group).getByRole("radio", { name: "All alerts" })).toBeChecked();
    await user.click(within(group).getByRole("radio", { name: "Unread (2)" }));
    expect(onValueChange).toHaveBeenCalledWith("unread");
  });
});

describe("FormPassword", () => {
  test("is labelled by its Form.Item, can be shown, and turns invalid on a failed rule", async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <Form.Item label="New password" name="pw" rules={[{ required: true, message: "Enter a new password" }]}>
          <FormPassword autoComplete="new-password" toggleLabel="Show new password" />
        </Form.Item>
        <button type="submit">Save</button>
      </Form>,
    );
    const box = screen.getByLabelText("New password");
    expect(box).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Enter a new password")).toBeInTheDocument();
    expect(box).toHaveAttribute("aria-invalid", "true");
    await user.type(box, "maple42");
    await user.click(screen.getByRole("button", { name: "Show new password" }));
    expect(screen.getByLabelText("New password")).toHaveAttribute("type", "text");
    expect(screen.getByLabelText("New password")).toHaveValue("maple42");
  });
});

describe("Avatar and QuickLinks", () => {
  test("initials come from the first and last names", () => {
    expect(initialsOf("Hana Bekele")).toBe("HB");
    expect(initialsOf("Liya Tesfaye Alemu")).toBe("LA");
    expect(initialsOf("  ")).toBe("?");
    render(<Avatar name="Hana Bekele" />);
    expect(screen.getByText("HB").closest(".ui-avatar")).toHaveAttribute("aria-hidden", "true");
  });

  test("quick links are links named by label and description, icons hidden", () => {
    render(
      <QuickLinks
        label="Go to"
        links={[
          { href: "/dashboard/parent/alerts", label: "Absence alerts", description: "See absences.", icon: <svg data-testid="i" /> },
        ]}
      />,
    );
    const list = screen.getByRole("list", { name: "Go to" });
    const link = within(list).getByRole("link", { name: /Absence alerts/ });
    expect(link).toHaveAttribute("href", "/dashboard/parent/alerts");
    expect(screen.getByTestId("i").parentElement).toHaveAttribute("aria-hidden", "true");
  });
});

describe("DateRangeField", () => {
  test("a named group with a From and a To date", () => {
    function Harness() {
      const [range, setRange] = useState<DateRange>(["2026-12-01", "2026-12-07"]);
      return <DateRangeField label="Dates" value={range} onValueChange={setRange} />;
    }
    render(<Harness />);
    const group = screen.getByRole("group", { name: "Dates" });
    expect(within(group).getByRole("textbox", { name: "From" })).toBeInTheDocument();
    expect(within(group).getByRole("textbox", { name: "To" })).toBeInTheDocument();
    expect(within(group).getByRole("button", { name: "Choose dates" })).toBeInTheDocument();
  });
});
