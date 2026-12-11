
import type { Nuclide } from "../types/nuclide.js";

import type {
  DecayColorResult,
  DecayColorStatus,
  DecayColorSegmentCategory,
} from "./getDecayColorSegments.js";

import { formatDecayModes } from "./formatDecayModes.js";
import { formatHalfLife } from "./formatHalfLife.js";

// Descriptions of decay color statuses

const statusDescriptions: Record<DecayColorStatus, string> = {
  stable: "Stable nuclide",
  proportional: "Complete decay proportions",
  "reported-single": "Single reported decay channel",
  "reported-proportional": "Reported decay proportions",
  "partial-proportional": "Partially known decay proportions",
  unavailable: "Decay proportions unavailable",
};

// Human-readable color category labels

const categoryLabels: Record<DecayColorSegmentCategory, string> = {
  alpha: "α",
  "beta-minus": "β⁻",
  "beta-plus": "β⁺",
  "electron-capture": "EC",
  "double-beta-minus": "2β⁻",
  "double-beta-plus": "2β⁺",
  "double-electron-capture": "2EC",
  "double-beta-plus-family": "2β⁺ family",
  "electron-capture-beta-plus": "EC+β⁺",
  "electron-capture-beta-plus-combined": "EC/β⁺",
  "proton-emission": "p / 2p",
  "neutron-emission": "n / 2n",
  "beta-delayed-neutron": "β⁻n / β⁻2n",
  "beta-delayed-proton": "β⁺p",
  "electron-capture-delayed-proton": "ECp",
  "isomeric-transition": "IT",
  "spontaneous-fission": "SF",
  "cluster-decay": "CD",
  unknown: "Unknown",
  unallocated: "Unallocated probability",
};

// Format the decay color tooltip

export function formatDecayColorTooltip(
  nuclide: Nuclide,
  result: DecayColorResult,
): string {
  const lines: string[] = [];

  lines.push(
    `A = ${nuclide.massNumber}, Z = ${nuclide.atomicNumber}`,
  );

  
  // Identify the nuclear state

  if (nuclide.stateIndex === 0) {
    lines.push("Nuclear state: Ground state");
  } else {
    lines.push(
      `Nuclear state: Isomer (state index ${nuclide.stateIndex})`,
    );

    // Display excitation energy

    const energy = nuclide.excitationEnergyKeV;

    if (energy !== undefined) {
      const qualifiers = {
        approximate: "≈",
        "greater-than": ">",
        "less-than": "<",
        "greater-than-or-equal": "≥",
        "less-than-or-equal": "≤",
      };

      const qualifier = energy.qualifier
        ? qualifiers[energy.qualifier]
        : "";

      const estimated = energy.estimated
        ? " (estimated)"
        : "";

      lines.push(
        `Excitation energy: ${qualifier}${energy.value} keV${estimated}`,
      );
    } else {
      lines.push("Excitation energy: Unavailable");
    }
  }

  lines.push(`Half-life: ${formatHalfLife(nuclide)}`);

  lines.push("");

  lines.push(statusDescriptions[result.status]);

  lines.push(`Decay modes: ${formatDecayModes(nuclide)}`);

  if (result.segments.length > 0) {
    lines.push("");
    lines.push("Color proportions:");

    const hasDelayedNeutron = result.segments.some(
      segment => segment.category === "beta-delayed-neutron",
    );

    for (const segment of result.segments) {
      let label = categoryLabels[segment.category];

      if (
        segment.category === "beta-minus" &&
        hasDelayedNeutron
      ) {
        label = "β⁻ without delayed neutron";
      }

      if (segment.category === "beta-delayed-neutron") {
        const modes = nuclide.decays ?? [];

        const hasOneNeutron = modes.some(
          decay => decay.mode === "beta-delayed-neutron",
        );

        const hasTwoNeutrons = modes.some(
          decay => decay.mode === "beta-delayed-two-neutrons",
        );

        if (hasOneNeutron && !hasTwoNeutrons) {
          label = "β⁻n";
        } else if (hasTwoNeutrons && !hasOneNeutron) {
          label = "β⁻2n";
        }
      }

      const percentage = Number(
        (segment.ratio * 100).toPrecision(6),
      );

      lines.push(`${label}: ${percentage}%`);
    }
  }

  if (
    nuclide.stability !== "stable" &&
    nuclide.decayCoverage !== "complete"
  ) {
    lines.push("");
    lines.push("Decay data completeness not confirmed.");
  }

  return lines.join("\n");
}