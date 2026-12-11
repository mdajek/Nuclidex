
import type {
  NuclearDataset,
  DataSource,
} from "../types/dataset.js";

import type {
  NuclideIndex,
} from "../types/nuclideIndex.js";

// Update footer text

function setFooterText(
  id: string,
  value: string,
): void {
  const element = document.getElementById(id);

  if (element) {
    element.textContent = value;
  }
}

// Format dataset generation date

function formatDate(
  value: string | undefined,
): string {
  if (!value) {
    return "Unavailable";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return date.toISOString().slice(0, 10);
}

// Render application footer

export function renderFooter(
  appVersion: string,
  dataset: NuclearDataset,
  index: NuclideIndex,
): void {

  // Display application version

  setFooterText(
    "app-version",
    `Version ${appVersion}`,
  );

  // Display dataset metadata

  setFooterText(
    "footer-dataset-generated",
    `Dataset generated (UTC): ${formatDate(dataset.generatedAt)}`,
  );

  setFooterText(
    "footer-index-generated",
    `Nuclide index generated (UTC): ${formatDate(index.generatedAt)}`,
  );

  setFooterText(
    "footer-dataset-schema",
    `Dataset schema: ${dataset.schemaVersion}`,
  );

  // Retrieve data source container

  const container =
    document.getElementById("footer-data-sources");

  if (!container) {
    return;
  }

  container.replaceChildren();

  // Collect unique data sources

  const sources = new Map<string, DataSource>();

  for (const source of [
    ...index.sources,
    ...dataset.sources,
  ]) {
    const key =
      `${source.id}:${source.version ?? ""}:${source.url}`;

    sources.set(key, source);
  }

  // Render data source entries

  for (const source of sources.values()) {
    const item = document.createElement("li");

    item.className = "footer-source";

    const link = document.createElement("a");

    link.href = source.url;
    link.textContent = source.name;

    link.target = "_blank";
    link.rel = "noopener noreferrer";

    item.appendChild(link);

    // Display source version

    if (source.version) {
      const version = document.createElement("span");

      version.textContent =
        `Version: ${source.version}`;

      item.appendChild(version);
    }

    // Display extraction date

    if (source.extractionDate) {
      const extractionDate =
        document.createElement("span");

      extractionDate.textContent =
        `Extracted: ${source.extractionDate}`;

      item.appendChild(extractionDate);
    }

    container.appendChild(item);
  }
}
