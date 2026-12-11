
import type { Nuclide } from "../types/nuclide.js";

import { applyDecayColor } from "./applyDecayColor.js";

// Create the isomer strip

export function createIsomerStrip(
  isomers: readonly Nuclide[],
): HTMLDivElement {
  const strip = document.createElement("div");

  strip.className = "nuclide-isomer-strip";

  // Create individual isomer elements

  for (const isomer of isomers) {
    const item = document.createElement("div");

    item.className = "nuclide-isomer";

    item.dataset.atomicNumber = String(isomer.atomicNumber);
    item.dataset.massNumber = String(isomer.massNumber);
    item.dataset.stateIndex = String(isomer.stateIndex);

    // Create the isomer label

    const label = document.createElement("span");

    label.className = "nuclide-isomer-label";

    label.textContent =
      isomers.length === 1 && isomer.stateIndex === 1
        ? "m"
        : `m${isomer.stateIndex}`;

    item.appendChild(label);

    // Apply individual decay colors

    applyDecayColor(item, isomer);

    strip.appendChild(item);
  }

  return strip;
}
