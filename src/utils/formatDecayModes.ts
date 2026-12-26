
import type {
    DecayMode
} from "../types/decay.js";

import type {
    Nuclide
} from "../types/nuclide.js";

// Decay mode symbols

const decayModeSymbols: Record<DecayMode, string> = {
    "alpha": "α",
    "beta-minus": "β⁻",
    "beta-plus": "β⁺",
    "electron-capture": "EC",
    "double-beta-minus": "2β⁻",
    "double-beta-plus": "2β⁺",
    "double-electron-capture": "2EC",
    "double-beta-plus-family": "2β⁺ family",
    "electron-capture-beta-plus": "EC+β⁺",
    "electron-capture-beta-plus-combined": "EC/β⁺",
    "proton-emission": "p",
    "neutron-emission": "n",
    "two-proton-emission": "2p",
    "two-neutron-emission": "2n",
    "beta-delayed-neutron": "β⁻n",
    "beta-delayed-two-neutrons": "β⁻2n",
    "beta-delayed-proton": "β⁺p",
    "electron-capture-delayed-proton": "ECp",
    "isomeric-transition": "IT",
    "spontaneous-fission": "SF",
    "cluster-decay": "CD",
    "unknown": "Unknown"
};

// Format nuclide decay modes

export function formatDecayModes(
    nuclide: Nuclide,
    compact = false
): string {

    if (nuclide.stability === "stable") {
        return "—";
    }

    if (!nuclide.decays || nuclide.decays.length === 0) {
        return compact ? "N/A" : "Unavailable";
    }

    const symbols = nuclide.decays.map(
        decay => decayModeSymbols[decay.mode]
    );

    const uniqueSymbols = [...new Set(symbols)];

    return uniqueSymbols.join(", ");
}