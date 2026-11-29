import type { Story } from "@ladle/react";
import { Provider, useAtomValue } from "jotai";
import { placeAtom } from "src/store";
import PlacePicker from ".";

/** Prints the atoms the picker writes to, so the story shows its effect */
function Readout() {
  const place = useAtomValue(placeAtom);
  return (
    <pre style={{ fontSize: 12 }}>
      {place.name} · {place.lat}, {place.lon}
    </pre>
  );
}

export const Default: Story = () => (
  <Provider>
    <PlacePicker />
    <Readout />
  </Provider>
);
