import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import Outlook from "./Outlook";

vi.mock("./charts", () => ({ ForecastChart: () => <div data-testid="chart" /> }));
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ user: { currency: "USD" } }) }));

const pt = (value) => ({ value, low: value - 10, high: value + 10 });

test("explains how much history is missing instead of showing a forecast", () => {
  render(<Outlook data={{ sufficient: false, monthsOfHistory: 1, minMonths: 3 }} />);
  expect(screen.getByText(/Not enough history/i)).toBeInTheDocument();
  expect(screen.getByText(/at least 3 full months.*You have 1/i)).toBeInTheDocument();
  expect(screen.queryByTestId("chart")).not.toBeInTheDocument();
});

test("shows projected months, top categories and the method note", () => {
  const data = {
    sufficient: true,
    method: "average",
    history: [],
    forecast: [{ month: "2026-12", income: pt(3000), expenses: pt(1400), net: pt(1600) }],
    categories: [{ category: "Housing", value: 1000 }, { category: "Gone", value: 0 }],
  };
  render(<Outlook data={data} />);
  expect(screen.getByTestId("chart")).toBeInTheDocument();
  expect(screen.getByText(/\$1,600/)).toBeInTheDocument();
  expect(screen.getByText(/Housing/)).toBeInTheDocument();
  expect(screen.queryByText(/Gone/)).not.toBeInTheDocument();
  expect(screen.getByText(/average of your last 3 months/i)).toBeInTheDocument();
});

test("renders nothing while data is loading", () => {
  const { container } = render(<Outlook data={null} />);
  expect(container).toBeEmptyDOMElement();
});
