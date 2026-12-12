import { changelog } from "./changelogData.js";
import type { ChangelogRelease } from "./changelogTypes.js";

function renderRelease(
  release: ChangelogRelease,
  currentVersion: string,
): HTMLElement {
  const section = document.createElement("section");
  section.className = "changelog-release";

  // Version header

  const header = document.createElement("div");
  header.className = "changelog-release-header";

  const version = document.createElement("h3");
  version.className = "changelog-version";
  version.textContent = release.version;

  header.appendChild(version);

  // Current version indicator

  if (release.version === currentVersion) {
    const badge = document.createElement("span");
    badge.className = "changelog-current-version";
    badge.textContent = "Current version";

    header.appendChild(badge);
  }

  section.appendChild(header);

  // Release title

  const title = document.createElement("h4");
  title.className = "changelog-release-title";
  title.textContent = release.title;

  section.appendChild(title);

  // Release date

  if (release.releaseDate) {
    const date = document.createElement("time");
    date.className = "changelog-release-date";
    date.dateTime = release.releaseDate;
    date.textContent = release.releaseDate;

    section.appendChild(date);
  }

  // Change categories

  for (const change of release.changes) {
    const group = document.createElement("div");
    group.className = "changelog-change-group";

    const heading = document.createElement("h5");

    heading.className = `changelog-category changelog-category--${change.category.toLowerCase()}`;

    heading.textContent = change.category;

    group.appendChild(heading);

    // Change list

    const list = document.createElement("ul");
    list.className = "changelog-change-list";

    for (const item of change.items) {
      const listItem = document.createElement("li");
      listItem.textContent = item;

      list.appendChild(listItem);
    }

    group.appendChild(list);
    section.appendChild(group);
  }

  return section;
}

export function initializeChangelog(currentVersion: string): void {
  const dialog = document.querySelector<HTMLDialogElement>("#changelog-dialog");

  const content = document.querySelector<HTMLDivElement>("#changelog-content");

  const openButton =
    document.querySelector<HTMLButtonElement>("#changelog-open");

  const closeButton =
    document.querySelector<HTMLButtonElement>("#changelog-close");

  const closeBottomButton = document.querySelector<HTMLButtonElement>(
    "#changelog-close-bottom",
  );

  // Verify required HTML elements

  if (
    !dialog ||
    !content ||
    !openButton ||
    !closeButton ||
    !closeBottomButton
  ) {
    console.warn("Changelog elements were not found.");
    return;
  }

  // Render version history

  content.replaceChildren();

  for (const release of [...changelog].reverse()) {
    content.appendChild(renderRelease(release, currentVersion));
  }

  // Open dialog

  openButton.addEventListener("click", () => {
    dialog.showModal();
    content.scrollTop = 0;
  });

  // Close dialog

  closeButton.addEventListener("click", () => {
    dialog.close();
  });

  closeBottomButton.addEventListener("click", () => {
    dialog.close();
  });
}
