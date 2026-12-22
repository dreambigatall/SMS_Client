import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, test, vi } from "vitest";
import { MenuButton, PointsInput, RadioList, TagInput, type TagInputProps } from ".";

function Tags({ start = [], ...props }: Omit<TagInputProps, "value" | "onChange"> & { start?: string[] }) {
  const [value, setValue] = useState(start);
  return (
    <>
      <TagInput aria-label="Entries" value={value} onChange={setValue} {...props} />
      <output>{JSON.stringify(value)}</output>
    </>
  );
}

const shown = () => JSON.parse(screen.getByRole("status").textContent ?? "null") as unknown;

describe("TagInput", () => {
  test("Enter and leaving the box both add what is typed, once each", async () => {
    const user = userEvent.setup();
    render(<Tags />);
    const box = screen.getByRole("textbox", { name: "Entries" });
    await user.type(box, " 1,000 {Enter}Paris");
    expect(shown()).toEqual(["1,000"]);
    await user.tab();
    expect(shown()).toEqual(["1,000", "Paris"]);
    await user.type(box, "Paris{Enter}");
    expect(shown()).toEqual(["1,000", "Paris"]);
  });

  test("splits on commas when asked, stops at the limit, and removes entries", async () => {
    const user = userEvent.setup();
    render(<Tags splitOnComma max={2} />);
    await user.click(screen.getByRole("textbox", { name: "Entries" }));
    await user.paste("algebra, unit 3, extra");
    expect(shown()).toEqual(["algebra", "unit 3"]);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove tag algebra" }));
    expect(shown()).toEqual(["unit 3"]);
  });

  test("offers earlier entries that aren't added yet; Backspace takes the last one away", async () => {
    const user = userEvent.setup();
    render(<Tags start={["algebra"]} suggestions={["algebra", "shapes"]} />);
    expect(screen.queryByRole("button", { name: "algebra" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "shapes" }));
    expect(shown()).toEqual(["algebra", "shapes"]);
    await user.type(screen.getByRole("textbox", { name: "Entries" }), "{Backspace}");
    expect(shown()).toEqual(["algebra"]);
  });
});

describe("PointsInput", () => {
  function Points({ start, min, max }: { start: number | null; min?: number; max?: number }) {
    const [value, setValue] = useState(start);
    return (
      <>
        <PointsInput label="Points" value={value} onValueChange={setValue} min={min} max={max} />
        <output>{JSON.stringify(value)}</output>
      </>
    );
  }

  test("keeps quarter marks, reads a comma as the decimal point and ignores letters", async () => {
    const user = userEvent.setup();
    render(<Points start={null} max={5} />);
    const box = screen.getByRole("textbox", { name: "Points" });
    await user.type(box, "1,2x5");
    await user.tab();
    expect(shown()).toBe(1.25);
    expect(box).toHaveValue("1.25");
  });

  test("brings a mark over the maximum or under the minimum back into range", async () => {
    const user = userEvent.setup();
    render(<Points start={1} min={0.5} max={5} />);
    const box = screen.getByRole("textbox", { name: "Points" });
    await user.clear(box);
    await user.type(box, "9");
    await user.tab();
    expect(shown()).toBe(5);
    await user.clear(box);
    await user.type(box, "0");
    await user.tab();
    expect(shown()).toBe(0.5);
    await user.type(box, "{ArrowUp}");
    expect(shown()).toBe(1);
  });
});

test("RadioList picks one choice", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(
    <RadioList
      label="Missing students"
      value="SKIP"
      onChange={onChange}
      options={[
        { value: "SKIP", label: "Leave blank" },
        { value: "ZERO", label: "Record 0", description: "Counts in the average" },
      ]}
    />,
  );
  expect(screen.getByRole("radiogroup", { name: "Missing students" })).toBeInTheDocument();
  expect(screen.getByRole("radio", { name: "Leave blank" })).toBeChecked();
  await user.click(screen.getByText("Record 0"));
  expect(onChange).toHaveBeenCalledWith("ZERO");
});

test("MenuButton runs the picked choice", async () => {
  const user = userEvent.setup();
  const onChoose = vi.fn();
  render(
    <MenuButton choices={[{ value: "a", label: "Short answer" }, { value: "b", label: "True / False" }]} onChoose={onChoose}>
      Add question
    </MenuButton>,
  );
  await user.click(screen.getByRole("button", { name: "Add question" }));
  await user.click(await screen.findByRole("menuitem", { name: "True / False" }));
  expect(onChoose).toHaveBeenCalledWith("b");
});
