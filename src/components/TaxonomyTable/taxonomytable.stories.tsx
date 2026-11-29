import type { Story } from "@ladle/react";
import { CARS, SPEED } from "src/lib/taxonomy";
import TaxonomyTable from ".";

/** The cars axis */
export const Cars: Story = () => <TaxonomyTable axis={CARS} />;

/** The speed axis */
export const Speed: Story = () => <TaxonomyTable axis={SPEED} />;
