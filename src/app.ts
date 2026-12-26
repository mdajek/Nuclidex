import { createPreviewLevelLoader } from "./data/previewLevelLoader.js";
import { initializeDecayChainWindow } from "./decayChain/ui/decayChainWindow.js";
import { initializeIsomericTransitions } from "./visualization/initializeIsomericTransitions.js";
import { loadNuclearData } from "./data/dataLoader.js";
import { NuclearDataRepository } from "./data/nuclearDataRepository.js";
import { renderNuclideChart } from "./chart.js";
import { renderDecayLegend } from "./utils/renderDecayLegend.js";
import { initializeChartPanning } from "./interaction/chartPanning.js";
import { initializeChartZoom } from "./interaction/chartZoom.js";
import { initializeChartInteraction } from "./interaction/chartInteraction.js";
import { initializeChartSelection } from "./interaction/chartSelection.js";
import { initializeNuclideSearch } from "./search/initializeNuclideSearch.js";
import { initializeNuclideDetails } from "./details/nuclideDetails.js";
import { renderFooter } from "./utils/renderFooter.js";
import { initializeTooltips } from "./tooltips/tooltipManager.js";
import { initializeChangelog } from "./changelog/initializeChangelog.js";

import {
    initializeDecayVisualization
} from "./visualization/initializeDecayVisualization.js";

const appName = "Nuclidex";
const appVersion = "0.6.1";

async function initializeApp(): Promise<void> {
  initializeTooltips();
  initializeChangelog(appVersion);

  console.log(`${appName} v${appVersion}`);

  console.log("Initializing application...");

  try {
    // Load nuclear data

    console.log("Loading nuclear data...");

    const previewMode =
      new URLSearchParams(window.location.search)
        .get("lazy-preview") === "1";

    const { index, dataset } = await loadNuclearData(
      previewMode
        ? "./data/raw/lazy-preview/nuclidex.json"
        : undefined
    );

    // Initialize the data repository

    const repository = new NuclearDataRepository(index, dataset);

    // Display dataset statistics

    console.table({
      basicNuclides: index.nuclides.length,
      detailedElements: dataset.elements.length,
      detailedNuclides: dataset.nuclides.length,
      energyLevels: dataset.energyLevels.length,
      dataSources: dataset.sources.length,
    });

    // Verify repository access

    console.log("Xe-135 ground state:", repository.getGroundState(54, 135));

    console.log("Xe-135 isomers:", repository.getIsomers(54, 135));

    console.log("Xe-135 energy levels:", repository.getEnergyLevels(54, 135));

    console.log("U-238 basic data:", repository.getBasicNuclide(92, 238));

    console.log("Xe-133n:", repository.getNuclide(54, 133, 2));

    // Render the nuclide chart

    renderNuclideChart(repository);

    // Render the decay mode legend

    renderDecayLegend();

    // Initialize chart interactions

    initializeChartPanning();
    initializeChartZoom();
    initializeChartSelection();
    initializeChartInteraction(repository);

    // Initialize nuclide search

    initializeNuclideSearch(repository);
    initializeNuclideDetails(
      repository,
      previewMode
        ? createPreviewLevelLoader(index, dataset)
        : undefined
    );
    initializeDecayVisualization(repository);
    initializeIsomericTransitions(repository);
    initializeDecayChainWindow(repository);

    // Render application footer

    renderFooter(appVersion, dataset, index);
    console.log("Application initialized successfully.");
  } catch (error) {
    console.error("Failed to initialize application:", error);
  }
}

void initializeApp();


