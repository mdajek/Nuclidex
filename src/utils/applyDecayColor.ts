import type { Nuclide } from "../types/nuclide.js";

import { formatDecayColorTooltip } from "./formatDecayColorTooltip.js";
import { getDecayColorSegments } from "./getDecayColorSegments.js";

// Apply decay colors to a nuclide tile

export function applyDecayColor(tile: HTMLDivElement, nuclide: Nuclide): void {
  const result = getDecayColorSegments(nuclide);

  // Store the decay color status

  tile.dataset.decayColorStatus = result.status;

  // Store the color categories used by the tile

  tile.dataset.decayColorCategories = result.segments
    .map((segment) => segment.category)
    .join(" ");

  // Create the decay color tooltip

tile.dataset.tooltip = formatDecayColorTooltip(nuclide, result);

  // Clear the previous background image

  tile.style.backgroundImage = "";

  // Stable nuclides and unavailable proportions

  if (result.status === "stable" || result.status === "unavailable") {
    return;
  }

  // Generate individual gradient color stops

  const colorStops = result.segments.map((segment) => {
    const color = `var(--decay-color-${segment.category})`;

    return (
      `${color} ${segment.startPercent}%, ` + `${color} ${segment.endPercent}%`
    );
  });

  // Apply the generated background gradient

  tile.style.backgroundImage = `linear-gradient(to right, ${colorStops.join(", ")})`;
}
