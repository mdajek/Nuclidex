
import { getTooltipDefinition } from "./tooltipDefinitions.js";

export function initializeTooltips(): void {
  const tooltip = document.createElement("div");

  tooltip.id = "app-tooltip";
  tooltip.className = "app-tooltip";
  tooltip.setAttribute("role", "tooltip");
  tooltip.hidden = true;

  document.body.appendChild(tooltip);

  const delay = 350;

  const tooltipToggle =
    document.querySelector<HTMLInputElement>("#show-tooltips");

  const selector = "[data-tooltip], [data-tooltip-key]";

  let timeoutId: number | undefined;
  let activeTarget: Element | null = null;

  function findTarget(target: EventTarget | null): Element | null {
    return target instanceof Element
      ? target.closest(selector)
      : null;
  }

  function hideTooltip(): void {
    window.clearTimeout(timeoutId);

    tooltip.hidden = true;

    if (activeTarget) {
      const descriptions = (
        activeTarget.getAttribute("aria-describedby") ?? ""
      )
        .split(/\s+/)
        .filter(id => id && id !== tooltip.id);

      if (descriptions.length > 0) {
        activeTarget.setAttribute(
          "aria-describedby",
          descriptions.join(" ")
        );
      } else {
        activeTarget.removeAttribute("aria-describedby");
      }
    }

    activeTarget = null;
  }

  function positionTooltip(target: Element): void {
    const targetRect = target.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();

    const gap = 8;
    const margin = 8;

    let x = targetRect.left;
    let y = targetRect.bottom + gap;

    if (x + tooltipRect.width > window.innerWidth - margin) {
      x = window.innerWidth - tooltipRect.width - margin;
    }

    if (y + tooltipRect.height > window.innerHeight - margin) {
      y = targetRect.top - tooltipRect.height - gap;
    }

    y = Math.min(
      y,
      window.innerHeight - tooltipRect.height - margin
    );

    tooltip.style.left = `${Math.max(margin, x)}px`;
    tooltip.style.top = `${Math.max(margin, y)}px`;
  }

  function showTooltip(target: Element): void {
    hideTooltip();

    if (tooltipToggle && !tooltipToggle.checked) {
      return;
    }

    const key = target.getAttribute("data-tooltip-key");

    const content = key
      ? getTooltipDefinition(key)
      : target.getAttribute("data-tooltip");

    if (!content) {
      return;
    }

    activeTarget = target;

    timeoutId = window.setTimeout(() => {
      if (!target.isConnected) {
        hideTooltip();
        return;
      }

      tooltip.textContent = content;
      tooltip.hidden = false;

      const previousDescription =
        target.getAttribute("aria-describedby") ?? "";

      target.setAttribute(
        "aria-describedby",
        `${previousDescription} ${tooltip.id}`.trim()
      );

      positionTooltip(target);
    }, delay);
  }

  document.addEventListener("pointerover", event => {
    if (event.buttons !== 0) {
      return;
    }

    const target = findTarget(event.target);

    if (target && target !== activeTarget) {
      showTooltip(target);
    }
  });

  document.addEventListener("pointerout", event => {
    const previous = findTarget(event.target);
    const next = findTarget(event.relatedTarget);

    if (previous !== activeTarget || previous === next) {
      return;
    }

    hideTooltip();

    if (next && event.buttons === 0) {
      showTooltip(next);
    }
  });

  document.addEventListener("pointerdown", hideTooltip);

  document.addEventListener("focusin", event => {
    const target = findTarget(event.target);

    if (target) {
      showTooltip(target);
    }
  });

  document.addEventListener("focusout", hideTooltip);

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      hideTooltip();
    }
  });

  tooltipToggle?.addEventListener("change", hideTooltip);

  window.addEventListener("resize", hideTooltip);

  document.addEventListener("scroll", hideTooltip, true);
}
