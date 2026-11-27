import type { Story } from "@ladle/react";
import { Provider } from "jotai";
import TrafficLight from ".";

export const Default: Story = () => (
  <Provider>
    <TrafficLight />
  </Provider>
);
