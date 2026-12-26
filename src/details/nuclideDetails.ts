import type { EnergyLevel } from "../types/energyLevel.js";
import { isUnconfirmedDecay } from "../utils/formatBranchingRatio.js";
import { createDecayEquation } from "../visualization/createDecayEquation.js";
import type { NuclearDataRepository } from "../data/nuclearDataRepository.js";
import type { NuclideSelection } from "../types/nuclideSelection.js";

import { formatMeasurement } from "../utils/formatMeasurement.js";
import { formatHalfLife } from "../utils/formatHalfLife.js";
import { formatDecayModes } from "../utils/formatDecayModes.js";
import { applyDecayColor } from "../utils/applyDecayColor.js";

// Create a details section

function createSection(
  parent: HTMLElement,
  title: string,
  expanded: boolean = true,
): HTMLDetailsElement {
  const section = document.createElement("details");

  section.className = "nuclide-details-section";
  section.open = expanded;

  const summary = document.createElement("summary");

  summary.textContent = title;

  section.appendChild(summary);
  parent.appendChild(section);

  return section;
}

// Create a property table

function createPropertyTable(parent: HTMLElement): HTMLDListElement {
  const table = document.createElement("dl");

  table.className = "nuclide-property-table";

  parent.appendChild(table);

  return table;
}


// Tooltip keys for nuclear properties

const propertyTooltipKeys = new Map<string, string>([
  ["Symbol", "physics.symbol"],
  ["Atomic number (Z)", "physics.atomicNumber"],
  ["Neutron number (N)", "physics.neutronNumber"],
  ["Mass number (A)", "physics.massNumber"],
  ["Nuclear state index", "physics.stateIndex"],

  ["Stability", "physics.stability"],
  ["Half-life", "physics.halfLife"],
  ["Half-life (seconds)", "physics.halfLife"],
  ["Excitation energy", "physics.excitationEnergy"],
  ["Spin and parity", "physics.spinParity"],
  ["Isospin", "physics.isospin"],

  ["Decay modes", "physics.decayModes"],
  ["Data coverage", "physics.decayCoverage"],
  ["Reported branching ratio", "physics.branchingRatio"],
  ["Q-value", "physics.qValue"],
  ["Daughter nuclide", "physics.daughterNuclide"],
  ["Daughter state index", "physics.stateIndex"],

  ["Atomic mass", "physics.atomicMass"],
  ["Mass excess", "physics.massExcess"],
  ["Binding energy per nucleon", "physics.bindingEnergy"],
  ["Neutron separation energy", "physics.neutronSeparationEnergy"],
  ["Proton separation energy", "physics.protonSeparationEnergy"],

  ["Charge radius", "physics.chargeRadius"],
  ["Magnetic dipole moment", "physics.magneticMoment"],
  ["Electric quadrupole moment", "physics.quadrupoleMoment"],

  ["Natural abundance", "physics.naturalAbundance"],
  ["Discovery year", "physics.discoveryYear"],

  ["Level index", "physics.levelIndex"],

  ["Beta-minus decay", "physics.qValue"],
  ["Beta-delayed neutron emission", "physics.qValue"],
  ["Alpha decay", "physics.qValue"],
  ["Electron capture", "physics.qValue"],

  ["Source", "data.source"],
  ["Record ID", "data.recordId"],
  ["Extraction date", "data.extractionDate"],
  ["Version", "data.version"],
  ["Original report", "data.originalReport"]
]);

// Add an individual property

function addProperty(
  table: HTMLDListElement,
  label: string,
  value: string | number | undefined,
): void {
  const name = document.createElement("dt");
  const content = document.createElement("dd");

  name.textContent = label;
  content.textContent = String(value ?? "\u2014");

  // Assign the tooltip definition

  const tooltipKey = propertyTooltipKeys.get(label);

  if (tooltipKey !== undefined) {
    name.dataset.tooltipKey = tooltipKey;
  }

  table.append(name, content);
}

// Add an informational message

function addMessage(parent: HTMLElement, message: string): void {
  const paragraph = document.createElement("p");

  paragraph.className = "nuclide-details-message";
  paragraph.textContent = message;

  parent.appendChild(paragraph);
}

// Initialize nuclide details

export function initializeNuclideDetails(
  repository: NuclearDataRepository,
  loadEnergyLevels: (
    atomicNumber: number,
    massNumber: number
  ) => Promise<readonly EnergyLevel[]> = async (z, a) =>
    repository.getEnergyLevels(z, a),
): void {
  const chart = document.getElementById("nuclide-chart");

  const content = document.getElementById("nuclide-details-content");

  if (!chart || !content) {
    throw new Error("Nuclide details elements not found.");
  }

  // Clear the details panel

  function clearDetails(): void {
    content!.replaceChildren();

    addMessage(content!, "Select a nuclide on the chart or use the search.");
  }

  // Render the selected nuclear state

  function renderDetails(selection: NuclideSelection): void {
    const panel = content!;

    panel.replaceChildren();
    panel.scrollTop = 0;

    const state = selection.nuclearState;

    // Format the nuclide designation

    const isomers = repository.getIsomers(
      selection.atomicNumber,
      selection.massNumber,
    );

    const suffix =
      selection.stateIndex === 0
        ? ""
        : isomers.length === 1 && selection.stateIndex === 1
          ? "m"
          : `m${selection.stateIndex}`;

    const designation = `${selection.symbol}-${selection.massNumber}${suffix}`;

    // Nuclide header

    const header = document.createElement("div");

    header.className = "nuclide-details-header";

    const notation = document.createElement("div");

    notation.className = "nuclide-details-notation";

    const mass = document.createElement("sup");
    const atomic = document.createElement("sub");
    const symbol = document.createElement("span");

    mass.textContent = `${selection.massNumber}${suffix}`;

    atomic.textContent = String(selection.atomicNumber);

    symbol.textContent = selection.symbol;

    notation.append(mass, atomic, symbol);

    // Apply the selected nuclear state color

    if (state !== undefined) {
      applyDecayColor(notation, state);
    } else {
      notation.classList.add("nuclide-details-notation--basic");
    }

    const description = document.createElement("div");

    const heading = document.createElement("h3");

    heading.textContent = designation;

    const stateDescription = document.createElement("p");

    stateDescription.textContent =
      selection.stateIndex === 0 ? "Ground state" : "Isomeric state";

    description.append(heading, stateDescription);

    header.append(notation, description);

    panel.appendChild(header);

    // Identification

    const identification = createSection(panel, "Identification");

    const identityTable = createPropertyTable(identification);

    addProperty(identityTable, "Symbol", selection.symbol);

    addProperty(identityTable, "Atomic number (Z)", selection.atomicNumber);

    addProperty(identityTable, "Neutron number (N)", selection.neutronNumber);

    addProperty(identityTable, "Mass number (A)", selection.massNumber);

    addProperty(identityTable, "Nuclear state index", selection.stateIndex);

    // Handle unavailable detailed data

    if (state === undefined) {
      addMessage(
        panel,
        "Detailed nuclear data is not available for this nuclide.",
      );

      return;
    }

    // Nuclear structure and stability

    const structure = createSection(panel, "Nuclear structure");

    const structureTable = createPropertyTable(structure);

    addProperty(structureTable, "Stability", state.stability);

    addProperty(structureTable, "Half-life", formatHalfLife(state));

    addProperty(
      structureTable,
      "Half-life (seconds)",
      formatMeasurement(state.halfLifeSeconds, "s"),
    );

    addProperty(
      structureTable,
      "Excitation energy",
      formatMeasurement(state.excitationEnergyKeV, "keV"),
    );

    addProperty(
      structureTable,
      "Relative energy",
      formatMeasurement(state.relativeEnergyKeV, "keV"),
    );

    addProperty(structureTable, "Energy shift", state.energyShift);

    addProperty(structureTable, "Spin and parity", state.spinParity);

    addProperty(structureTable, "Isospin", state.isospin);

    // Decay properties

    const decaySection = createSection(panel, "Decay properties");

    const decayTable = createPropertyTable(decaySection);

    addProperty(decayTable, "Decay modes", formatDecayModes(state));

    addProperty(decayTable, "Data coverage", state.decayCoverage);

    for (const decay of state.decays ?? []) {
      const decayDetails = createSection(decaySection, decay.mode, false);

      decayDetails.appendChild(
        createDecayEquation(
          state,
          decay,
          repository
        )
      );

      const table = createPropertyTable(decayDetails);

      addProperty(table, "Source mode", decay.sourceMode);

      addProperty(
        table,
        "Reported branching ratio",
        formatMeasurement(decay.branchingRatio, "%", 100),
      );

      if (isUnconfirmedDecay(state, decay)) {
        addProperty(
          table,
          "Decay status",
          "Unconfirmed"
        );

        addMessage(
          decayDetails,
          "The source reports a branching ratio of 0% and a lower half-life limit. This does not establish a measured decay probability."
        );
      }

      addProperty(table, "Q-value", formatMeasurement(decay.qValueKeV, "keV"));

      if (decay.daughter) {
        const daughter = repository.getBasicNuclide(
          decay.daughter.atomicNumber,
          decay.daughter.massNumber,
        );

        addProperty(
          table,
          "Daughter nuclide",
          daughter
            ? `${daughter.symbol}-${daughter.massNumber}`
            : `Z=${decay.daughter.atomicNumber}, A=${decay.daughter.massNumber}`,
        );

        addProperty(table, "Daughter state index", decay.daughter.stateIndex);
      }
    }

    // Supplementary decay reports

    let supplementarySection: HTMLDetailsElement | undefined;

    for (const report of state.decayReports ?? []) {

      for (const entry of report.entries) {

        if (
          entry.kind !== "decay" ||
          entry.mode === undefined ||
          entry.mode === "unknown"
        ) {
          continue;
        }

        if (
          entry.status !== "reported" &&
          entry.status !== "unknown-intensity" &&
          entry.status !== "possible"
        ) {
          continue;
        }

        // Avoid duplicating primary decay channels

        if (
          state.decays?.some(
            decay => decay.mode === entry.mode
          )
        ) {
          continue;
        }

        if (supplementarySection === undefined) {

          supplementarySection = createSection(
            decaySection,
            "Supplementary decay reports",
            false
          );
        }

        const reportedDecay = {
          mode: entry.mode,
          sourceMode: entry.sourceMode,

          ...(entry.intensity !== undefined
            ? { branchingRatio: entry.intensity }
            : {})
        };

        const title =
          entry.status === "possible"
            ? `${entry.mode} (possible)`
            : entry.mode;

        const decayDetails = createSection(
          supplementarySection,
          title,
          false
        );

        decayDetails.appendChild(
          createDecayEquation(
            state,
            reportedDecay,
            repository
          )
        );

        const table = createPropertyTable(
          decayDetails
        );

        addProperty(
          table,
          "Source",
          report.sourceId
        );

        addProperty(
          table,
          "Record ID",
          report.recordId
        );

        addProperty(
          table,
          "Source mode",
          entry.sourceMode
        );

        addProperty(
          table,
          "Report status",
          entry.status
        );

        addProperty(
          table,
          "Reported branching ratio",
          formatMeasurement(
            entry.intensity,
            "%",
            100
          )
        );

        addProperty(
          table,
          "Original report",
          entry.raw
        );

        if (entry.status === "possible") {

          addMessage(
            decayDetails,
            "Possible decay channel. Experimental confirmation is not established by this report."
          );
        }
      }
    }

    // Mass and binding energy

    const massSection = createSection(panel, "Mass and binding energy", false);

    const massTable = createPropertyTable(massSection);

    addProperty(
      massTable,
      "Atomic mass",
      formatMeasurement(state.atomicMassU, "u"),
    );

    addProperty(
      massTable,
      "Mass excess",
      formatMeasurement(state.massExcessKeV, "keV"),
    );

    addProperty(
      massTable,
      "Binding energy per nucleon",
      formatMeasurement(state.bindingEnergyPerNucleonKeV, "keV"),
    );

    addProperty(
      massTable,
      "Neutron separation energy",
      formatMeasurement(state.neutronSeparationEnergyKeV, "keV"),
    );

    addProperty(
      massTable,
      "Proton separation energy",
      formatMeasurement(state.protonSeparationEnergyKeV, "keV"),
    );

    // Nuclear radius and moments

    const momentsSection = createSection(
      panel,
      "Nuclear radius and moments",
      false,
    );

    const momentsTable = createPropertyTable(momentsSection);

    addProperty(
      momentsTable,
      "Charge radius",
      formatMeasurement(state.chargeRadiusFm, "fm"),
    );

    addProperty(
      momentsTable,
      "Magnetic dipole moment",
      formatMeasurement(state.magneticDipoleMomentMuN, "µN"),
    );

    addProperty(
      momentsTable,
      "Electric quadrupole moment",
      formatMeasurement(state.electricQuadrupoleMomentBarn, "b"),
    );

    // Isotopic abundance and discovery

    const abundanceSection = createSection(
      panel,
      "Abundance and discovery",
      false,
    );

    const abundanceTable = createPropertyTable(abundanceSection);

    addProperty(
      abundanceTable,
      "Natural abundance",
      formatMeasurement(state.naturalAbundance, "%", 100),
    );

    addProperty(abundanceTable, "Discovery year", state.discoveryYear);

    // Q-values

    const qSection = createSection(panel, "Q-values", false);

    const qTable = createPropertyTable(qSection);

    addProperty(
      qTable,
      "Beta-minus decay",
      formatMeasurement(state.qValues?.betaMinusKeV, "keV"),
    );

    addProperty(
      qTable,
      "Beta-delayed neutron emission",
      formatMeasurement(state.qValues?.betaDelayedNeutronKeV, "keV"),
    );

    addProperty(
      qTable,
      "Alpha decay",
      formatMeasurement(state.qValues?.alphaKeV, "keV"),
    );

    addProperty(
      qTable,
      "Electron capture",
      formatMeasurement(state.qValues?.electronCaptureKeV, "keV"),
    );

    // Energy levels

    const levelsSection = createSection(
      panel,
      "Energy levels",
      false,
    );

    let levelsRendered = false;
    let loading = false;

    const status = document.createElement("p");

    status.className = "nuclide-details-message";
    status.setAttribute("role", "status");

    levelsSection.appendChild(status);

    levelsSection.addEventListener("toggle", async () => {
      if (!levelsSection.open || levelsRendered || loading) {
        return;
      }

      loading = true;
      status.textContent = "Loading energy levels...";

      try {
        const levels = await loadEnergyLevels(
          selection.atomicNumber,
          selection.massNumber
        );

        if (!levelsSection.isConnected) {
          return;
        }

        const summary = levelsSection.querySelector("summary");

        if (summary) {
          summary.textContent =
            "Energy levels (" + levels.length + ")";
        }

        if (levels.length === 0) {
          status.textContent =
            "Energy level data is unavailable.";

          levelsRendered = true;
          return;
        }

        const levelList = document.createElement("div");

        levelList.className = "nuclide-energy-level-list";

        const fragment = document.createDocumentFragment();

        for (const level of levels) {
          const table = document.createElement("dl");

          table.className = "nuclide-property-table";

          addProperty(table, "Level index", level.levelIndex);

          addProperty(
            table,
            "Excitation energy",
            formatMeasurement(level.excitationEnergyKeV, "keV"),
          );

          addProperty(table, "Spin and parity", level.spinParity);

          fragment.appendChild(table);
        }

        levelList.appendChild(fragment);
        levelsSection.appendChild(levelList);

        status.remove();
        levelsRendered = true;

      } catch (error) {
        status.textContent =
          "Unable to load energy levels. Close and reopen to retry.";

        console.error(error);
      } finally {
        loading = false;
      }
    });

    // Data sources

    const sourcesSection = createSection(panel, "Data sources", false);

    for (const source of state.sources ?? []) {
      const table = createPropertyTable(sourcesSection);

      addProperty(table, "Source", source.sourceId);

      addProperty(table, "Field group", source.fieldGroup);

      addProperty(table, "Record ID", source.recordId);

      addProperty(table, "Version", source.version);

      addProperty(table, "Extraction date", source.extractionDate);
    }

    if (!state.sources?.length) {
      addMessage(sourcesSection, "No record-level sources available.");
    }

    // Original decay reports

    if (state.decayReports?.length) {
      const reportsSection = createSection(
        panel,
        "Original decay reports",
        false,
      );

      for (const report of state.decayReports) {
        const table = createPropertyTable(reportsSection);

        addProperty(table, "Source", report.sourceId);

        addProperty(table, "Original report", report.raw);
      }
    }
  }

  // Listen for nuclear state selection

  chart.addEventListener("nuclide-selected", (event) => {
    renderDetails(event.detail);
  });

  // Listen for selection clearing

  chart.addEventListener("nuclide-selection-cleared", clearDetails);

  clearDetails();
}
