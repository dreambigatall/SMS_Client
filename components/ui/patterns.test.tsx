import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, test, vi } from "vitest";
import { AppOverlays, confirm, DataTable, MetricCard, MetricGrid, PageHeader } from ".";

vi.mock("next/link", () => ({
  default: ({ href, ...props }: ComponentProps<"a"> & { href: string }) => <a href={href} {...props} />,
}));

describe("PageHeader", () => {
  test("gives the page one h1, its note, actions and a named back link", () => {
    render(
      <PageHeader
        icon={<svg data-testid="icon" />}
        title="Subjects"
        description="What each class level is taught."
        backHref="/dashboard/academics"
        backLabel="Back to academics"
        actions={<button type="button">Add subject</button>}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Subjects" })).toBeInTheDocument();
    expect(screen.getByText("What each class level is taught.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to academics" })).toHaveAttribute("href", "/dashboard/academics");
    expect(screen.getByRole("button", { name: "Add subject" })).toBeInTheDocument();
    expect(screen.getByTestId("icon").parentElement).toHaveAttribute("aria-hidden", "true");
  });

  test("leaves out what isn't given", () => {
    render(<PageHeader title="Dashboard" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(document.querySelector(".ui-page-actions, .ui-page-note, .ui-page-icon")).toBeNull();
  });
});

describe("MetricCard", () => {
  test("a named list of cards; a card with href is one link named by its text", () => {
    render(
      <MetricGrid label="Key numbers">
        <MetricCard label="Students" value={412} hint="In your directory" href="/dashboard/students" tone="blue" />
        <MetricCard label="Classes" value={undefined} />
      </MetricGrid>,
    );
    const list = screen.getByRole("list", { name: "Key numbers" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveAttribute("data-tone", "blue");
    const link = within(items[0]).getByRole("link");
    expect(link).toHaveAttribute("href", "/dashboard/students");
    expect(link).toHaveTextContent("Students412In your directory");
    expect(within(items[1]).queryByRole("link")).not.toBeInTheDocument();
    expect(items[1]).toHaveTextContent("Classes—");
    expect(items[1]).toHaveAttribute("data-tone", "calm");
  });

  test("while loading it says so instead of showing a number", () => {
    render(
      <MetricGrid label="Key numbers">
        <MetricCard label="Students" value={412} loading />
      </MetricGrid>,
    );
    const item = screen.getByRole("listitem");
    expect(item).toHaveAttribute("aria-busy", "true");
    expect(item).toHaveTextContent("Loading");
    expect(item).not.toHaveTextContent("412");
  });
});

describe("DataTable", () => {
  type Row = { id: string; name: string };
  const columns = [{ title: "Subject", dataIndex: "name", key: "name" }];

  test("renders rows without pagination by default", () => {
    const rows = Array.from({ length: 12 }, (_, i) => ({ id: String(i), name: `Subject ${i + 1}` }));
    render(<DataTable<Row> rowKey="id" columns={columns} dataSource={rows} />);
    expect(screen.getByRole("columnheader", { name: "Subject" })).toBeInTheDocument();
    expect(screen.getByText("Subject 12")).toBeInTheDocument();
    expect(document.querySelector(".ant-pagination")).toBeNull();
    expect(document.querySelector(".ui-table")).not.toHaveClass("ui-table-framed");
  });

  test("says what an empty table means, and can be framed", () => {
    render(<DataTable<Row> rowKey="id" columns={columns} dataSource={[]} emptyText="No subjects yet." framed />);
    expect(screen.getByText("No subjects yet.")).toBeInTheDocument();
    expect(document.querySelector(".ui-table")).toHaveClass("ui-table-framed");
  });
});

describe("confirm() with an action", () => {
  test("keeps the dialog open and busy while the action runs, then resolves true", async () => {
    const user = userEvent.setup();
    render(<AppOverlays />);
    let finish!: () => void;
    const action = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));

    let answer: Promise<boolean> | undefined;
    act(() => {
      answer = confirm({ title: "Delete Maths?", confirmLabel: "Delete", pendingLabel: "Deleting…", danger: true, action });
    });
    const dialog = await screen.findByRole("alertdialog", { name: "Delete Maths?" });
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));
    expect(action).toHaveBeenCalledOnce();
    const busy = within(dialog).getByRole("button", { name: "Deleting…" });
    expect(busy).toHaveAttribute("aria-busy", "true");

    // Cancel can't close it while the work runs.
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();

    await act(async () => finish());
    await expect(answer).resolves.toBe(true);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  });

  test("a failed action shows its error and offers to try again", async () => {
    const user = userEvent.setup();
    render(<AppOverlays />);
    const action = vi
      .fn()
      .mockRejectedValueOnce(new Error("Maths is used by a result formula."))
      .mockResolvedValueOnce(undefined);

    let answer: Promise<boolean> | undefined;
    act(() => {
      answer = confirm({ title: "Delete Maths?", confirmLabel: "Delete", action });
    });
    const dialog = await screen.findByRole("alertdialog", { name: "Delete Maths?" });
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Maths is used by a result formula.");

    await user.click(within(dialog).getByRole("button", { name: "Try again" }));
    await expect(answer).resolves.toBe(true);
    expect(action).toHaveBeenCalledTimes(2);
  });
});
