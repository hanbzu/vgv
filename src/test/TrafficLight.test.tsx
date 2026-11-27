import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "jotai";
import TrafficLight from "src/components/TrafficLight";

describe("TrafficLight", () => {
  it("advances on click", async () => {
    render(
      <Provider>
        <TrafficLight />
      </Provider>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button")).toHaveAccessibleName("Semàfor: green");
  });
});
