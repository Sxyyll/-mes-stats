import { render, screen, fireEvent } from "@testing-library/react";
import DateRange from "./DateRange.jsx";

const value = { from: "2025-03-01", to: "2025-04-15" };
function setup() {
  const onChange = vi.fn();
  render(<DateRange value={value} min="2018-07-28" max="2026-12-03" onChange={onChange} />);
  return { onChange, du: screen.getByLabelText("Du"), au: screen.getByLabelText("Au") };
}

test("two date fields open the phone calendar, from the first listen to today", () => {
  const { du, au } = setup();
  for (const field of [du, au]) {
    expect(field).toHaveAttribute("type", "date");
    expect(field).toHaveAttribute("min", "2018-07-28");
    expect(field).toHaveAttribute("max", "2026-12-03");
  }
  expect(du).toHaveValue("2025-03-01");
  expect(au).toHaveValue("2025-04-15");
});

test("each field changes its own end of the period", () => {
  const { onChange, du, au } = setup();
  fireEvent.change(du, { target: { value: "2025-03-10" } });
  expect(onChange).toHaveBeenLastCalledWith({ from: "2025-03-10", to: "2025-04-15" });
  fireEvent.change(au, { target: { value: "2025-05-01" } });
  expect(onChange).toHaveBeenLastCalledWith({ from: "2025-03-01", to: "2025-05-01" });
});

test("a start after the end, or an end before the start, moves the other date along", () => {
  const { onChange, du, au } = setup();
  fireEvent.change(du, { target: { value: "2025-06-01" } });
  expect(onChange).toHaveBeenLastCalledWith({ from: "2025-06-01", to: "2025-06-01" });
  fireEvent.change(au, { target: { value: "2025-02-01" } });
  expect(onChange).toHaveBeenLastCalledWith({ from: "2025-02-01", to: "2025-02-01" });
});

test("a cleared field keeps the date it had", () => {
  const { onChange, du } = setup();
  fireEvent.change(du, { target: { value: "" } });
  expect(onChange).not.toHaveBeenCalled();
});
