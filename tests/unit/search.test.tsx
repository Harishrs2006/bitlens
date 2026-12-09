// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
import { SearchBox } from "@/components/search/SearchBox";

const TX = "f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16";
afterEach(() => { cleanup(); push.mockClear(); });

describe("SearchBox", () => {
  it("shows an error for empty and invalid input and does not navigate", () => {
    render(<SearchBox />);
    fireEvent.click(screen.getByRole("button", { name: "Analyze" }));
    expect(screen.getByRole("alert").textContent).toMatch(/Paste a transaction ID/);
    fireEvent.change(screen.getByLabelText("Bitcoin transaction ID"), { target: { value: "xyz" } });
    fireEvent.submit(screen.getByRole("search"));
    expect(screen.getByRole("alert").textContent).toMatch(/64 hexadecimal/);
    expect(push).not.toHaveBeenCalled();
  });
  it("navigates with a normalized TXID on submit", () => {
    render(<SearchBox />);
    fireEvent.change(screen.getByLabelText("Bitcoin transaction ID"), { target: { value: `  ${TX.toUpperCase()} ` } });
    fireEvent.submit(screen.getByRole("search"));
    expect(push).toHaveBeenCalledWith(`/tx/${TX}`);
  });
});
