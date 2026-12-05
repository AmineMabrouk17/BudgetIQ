import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import SegmentedControl from "./SegmentedControl";

describe("SegmentedControl", () => {
  it("marks the active option pressed and reports changes", () => {
    const onChange = vi.fn();

    render(
      <SegmentedControl
        options={[
          { value: "split", label: "Split" },
          { value: "net", label: "Net" },
        ]}
        value="split"
        onChange={onChange}
        ariaLabel="Cash flow view"
      />
    );

    expect(screen.getByRole("button", { name: "Split" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: "Net" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );

    fireEvent.click(screen.getByRole("button", { name: "Net" }));
    expect(onChange).toHaveBeenCalledWith("net");
  });
});
