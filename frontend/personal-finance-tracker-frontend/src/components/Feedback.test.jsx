import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { EmptyState, ErrorAlert } from "./Feedback";
import StatCard from "./StatCard";

test("ErrorAlert shows the message and retries", async () => {
  const retry = vi.fn();
  render(<ErrorAlert error="Boom" onRetry={retry} />);
  expect(screen.getByText("Boom")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: /retry/i }));
  expect(retry).toHaveBeenCalled();
});

test("ErrorAlert renders nothing without an error", () => {
  const { container } = render(<ErrorAlert error={null} />);
  expect(container).toBeEmptyDOMElement();
});

test("EmptyState renders title and body", () => {
  render(<EmptyState title="Nothing here">Add one</EmptyState>);
  expect(screen.getByRole("heading", { name: "Nothing here" })).toBeInTheDocument();
});

test("StatCard flags a rising expense as bad and a rising income as good", () => {
  const { rerender } = render(<StatCard label="Expenses" value="10" icon="x" change={12} invert />);
  expect(screen.getByText(/12%/).className).toMatch(/danger/);
  rerender(<StatCard label="Income" value="10" icon="x" change={12} />);
  expect(screen.getByText(/12%/).className).toMatch(/success/);
});
