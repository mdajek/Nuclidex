
import type {
  DecayColorSegmentCategory,
} from "./getDecayColorSegments.js";

// Human-readable legend labels

const legendLabels: Record<DecayColorSegmentCategory, string> = {
  alpha: "α — Alpha decay",
  "beta-minus": "β⁻ — Beta-minus decay",
  "beta-plus": "β⁺ — Positron emission",
  "electron-capture": "EC — Electron capture",

  "double-beta-minus": "2β⁻ — Double beta-minus decay",
  "double-beta-plus": "2β⁺ — Double beta-plus decay",
  "double-electron-capture": "2EC — Double electron capture",
  "double-beta-plus-family": "2β⁺ — Decay family",

  "electron-capture-beta-plus":
    "EC + β⁺ — Source-reported combined rate",

  "electron-capture-beta-plus-combined":
    "EC / β⁺ — Combined color category",

  "proton-emission": "p / 2p — Proton emission",
  "neutron-emission": "n / 2n — Neutron emission",

  "beta-delayed-neutron":
    "β⁻n / β⁻2n — Beta-delayed neutron emission",

  "beta-delayed-proton":
    "β⁺p — Beta-delayed proton emission",

  "electron-capture-delayed-proton":
    "ECp — Electron-capture-delayed proton emission",

  "isomeric-transition": "IT — Isomeric transition",
  "spontaneous-fission": "SF — Spontaneous fission",
  "cluster-decay": "CD — Cluster decay",

  unknown: "Unknown decay mode",
  unallocated: "Unallocated probability",
};

// Create an individual legend item

function createLegendItem(
  key: string,
  label: string,
  color: string,
  dashed: boolean = false,
): HTMLLIElement {
  const item = document.createElement("li");

  item.className = "decay-legend-item";
  item.dataset.legendKey = key;

  // Create the color swatch

  const swatch = document.createElement("span");

  swatch.className = "decay-legend-swatch";
  swatch.style.backgroundColor = color;

  swatch.setAttribute("aria-hidden", "true");

  if (dashed) {
    swatch.classList.add(
      "decay-legend-swatch--dashed",
    );
  }

  // Create the text label

  const text = document.createElement("span");

  text.className = "decay-legend-label";
  text.textContent = label;

  item.append(swatch, text);

  return item;
}

// Generate the decay mode legend

export function renderDecayLegend(): void {
  const chart =
    document.getElementById("nuclide-chart");

  const legend =
    document.getElementById("decay-legend-items");

  if (!chart || !legend) {
    throw new Error(
      "Chart or decay legend container not found.",
    );
  }

  // Collect color categories and statuses

  const usedCategories = new Set<string>();
  const usedStatuses = new Set<string>();

  const nuclearStates =
    chart.querySelectorAll<HTMLDivElement>(
      ".nuclide-tile--detailed, .nuclide-isomer",
    );

  nuclearStates.forEach(tile => {
    const categories =
      tile.dataset.decayColorCategories ?? "";

    for (const category of categories.split(" ")) {
      if (category !== "") {
        usedCategories.add(category);
      }
    }

    const status =
      tile.dataset.decayColorStatus;

    if (status !== undefined) {
      usedStatuses.add(status);
    }
  });

  // Create a document fragment

  const fragment =
    document.createDocumentFragment();

  // Generate all supported decay color entries

  for (const [category, label] of Object.entries(legendLabels)) {
    if (
      (category === "unknown" ||
        category === "unallocated") &&
      !usedCategories.has(category)
    ) {
      continue;
    }

    const item = createLegendItem(
      category,
      label,
      `var(--decay-color-${category})`,
    );

    fragment.appendChild(item);
  }

  // Stable nuclides

  if (usedStatuses.has("stable")) {
    fragment.appendChild(
      createLegendItem(
        "stable",
        "Stable nuclide",
        "var(--decay-color-stable)",
      ),
    );
  }

  // Unavailable decay proportions

  if (usedStatuses.has("unavailable")) {
    fragment.appendChild(
      createLegendItem(
        "unavailable",
        "Decay proportions unavailable",
        "var(--decay-color-unavailable)",
      ),
    );
  }

  // Reported or incomplete proportions

  if (
    usedStatuses.has("reported-single") ||
    usedStatuses.has("reported-proportional") ||
    usedStatuses.has("partial-proportional")
  ) {
    fragment.appendChild(
      createLegendItem(
        "reported",
        "Reported or incomplete decay proportions",
        "var(--color-surface)",
        true,
      ),
    );
  }

  // Basic nuclides without detailed data

  if (chart.querySelector(".nuclide-tile--basic")) {
    fragment.appendChild(
      createLegendItem(
        "basic",
        "Detailed data not loaded",
        "var(--color-surface)",
      ),
    );
  }

  // Insert the legend items

  legend.replaceChildren(fragment);

  console.log(
    "Decay legend entries:",
    legend.children.length,
  );
}
