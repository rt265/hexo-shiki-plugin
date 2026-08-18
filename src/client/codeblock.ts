import "../styles/codeblock.css";

declare global {
  interface Window {
    CODE_CONFIG?: {
      beautify?: boolean;
      highlightCopy?: boolean;
      highlightLang?: boolean;
      highlightHeightLimit?: number;
      isHighlightShrink?: boolean;
      copy: {
        success: string;
        error: string;
        noSupport: string;
      };
    };
  }
}

function addHighlightTool(): void {
  const runtimeConfig = window.CODE_CONFIG;

  if (!runtimeConfig?.beautify) {
    return;
  }

  const isHidden = (element: HTMLElement): boolean =>
    element.offsetHeight === 0 && element.offsetWidth === 0;
  const { highlightCopy, highlightLang, highlightHeightLimit } = runtimeConfig;
  const isHighlightShrink = runtimeConfig.isHighlightShrink;
  const isShowTool =
    highlightCopy || highlightLang || isHighlightShrink !== undefined;
  const highlightedFigures =
    document.querySelectorAll<HTMLElement>("figure.shiki");
  const hasMeta = Array.from(highlightedFigures).some(
    (item) => item.dataset.meta,
  );

  if (
    !(
      (isShowTool || hasMeta || highlightHeightLimit) &&
      highlightedFigures.length
    )
  ) {
    return;
  }

  const highlightShrinkClass = isHighlightShrink === true ? "closed" : "";
  const highlightShrinkElement =
    isHighlightShrink !== undefined
      ? `<span class="expand ${highlightShrinkClass}"><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 24 24"><!-- Icon from Solar by 480 Design - https://creativecommons.org/licenses/by/4.0/ --><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="m19 9l-7 6l-7-6"/></svg></span>`
      : "";
  const highlightCopyElement = highlightCopy
    ? '<div class="copy-notice"></div><span class="copy-button" title="Copy Code"><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 24 24"><!-- Icon from Tabler Icons by Paweł Kuna - https://github.com/tabler/tabler-icons/blob/master/LICENSE --><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3m9-9V7a2 2 0 0 0-2-2h-2m-2 12v-1a1 1 0 0 1 1-1h1m3 0h1a1 1 0 0 1 1 1v1m0 3v1a1 1 0 0 1-1 1h-1m-3 0h-1a1 1 0 0 1-1-1v-1"/><path d="M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2"/></g></svg></span>'
    : "";

  const copy = async (text: string, context: HTMLElement): Promise<void> => {
    const showMessage = (message: string): void => {
      const previousElement =
        context.previousElementSibling as HTMLElement | null;

      if (!previousElement) {
        return;
      }

      previousElement.textContent = message;
      previousElement.style.opacity = "1";
      window.setTimeout(() => {
        previousElement.style.opacity = "0";
      }, 700);
    };

    if (
      document.queryCommandSupported &&
      document.queryCommandSupported("copy")
    ) {
      document.execCommand("copy");
      showMessage(runtimeConfig.copy.success);
      return;
    }

    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        showMessage(runtimeConfig.copy.success);
      } catch {
        showMessage(runtimeConfig.copy.error);
      }
      return;
    }

    showMessage(runtimeConfig.copy.noSupport);
  };

  const highlightCopyHandler = (element: HTMLElement): void => {
    const buttonParent = element.parentNode as HTMLElement | null;

    if (!buttonParent) {
      return;
    }

    buttonParent.classList.add("copy-true");
    const selection = window.getSelection();
    const range = document.createRange();
    const codeElement = buttonParent.querySelector("div.codeblock .code pre");

    if (!selection || !codeElement) {
      buttonParent.classList.remove("copy-true");
      return;
    }

    range.selectNodeContents(codeElement);
    selection.removeAllRanges();
    selection.addRange(range);
    const text = selection.toString();
    const lastChild = element.lastElementChild as HTMLElement | null;

    if (lastChild) {
      void copy(text, lastChild);
    }

    selection.removeAllRanges();
    buttonParent.classList.remove("copy-true");
  };

  const highlightShrinkHandler = (element: HTMLElement): void => {
    const parent = element.parentNode as HTMLElement | null;

    if (!parent) {
      return;
    }

    const nextElements = Array.from(parent.children).slice(1) as HTMLElement[];
    element.firstElementChild?.classList.toggle("closed");

    if (nextElements.length === 0) {
      return;
    }

    const shouldExpand = isHidden(nextElements[nextElements.length - 1]);

    nextElements.forEach((nextElement) => {
      nextElement.style.display = shouldExpand ? "flex" : "none";
    });
  };

  const highlightToolsHandler = function (
    this: HTMLElement,
    event: Event,
  ): void {
    const target = event.target as HTMLElement | null;

    if (!target) {
      return;
    }

    if (target.closest(".expand")) {
      highlightShrinkHandler(this);
      return;
    }

    if (target.closest(".copy-button")) {
      highlightCopyHandler(this);
    }
  };

  const expandCode = function (this: HTMLElement): void {
    this.classList.toggle("expand-done");
  };

  function createElements(languageMarkup: string, item: HTMLElement): void {
    const fragment = document.createDocumentFragment();
    const meta = item.dataset.meta;

    if (isShowTool || meta) {
      const highlightTools = document.createElement("div");
      highlightTools.className = `shiki-tools ${highlightShrinkClass}`;
      highlightTools.innerHTML =
        highlightShrinkElement + languageMarkup + highlightCopyElement;

      if (meta) {
        const metaElement = document.createElement("div");
        metaElement.className = "code-meta";
        metaElement.textContent = meta;
        const languageElement = highlightTools.querySelector(".code-lang");
        const copyNotice = highlightTools.querySelector(".copy-notice");

        if (languageElement) {
          languageElement.insertAdjacentElement("afterend", metaElement);
        } else if (copyNotice) {
          highlightTools.insertBefore(metaElement, copyNotice);
        } else {
          highlightTools.appendChild(metaElement);
        }
      }

      highlightTools.addEventListener("click", highlightToolsHandler);
      fragment.appendChild(highlightTools);
    }

    if (highlightHeightLimit && item.offsetHeight > highlightHeightLimit + 30) {
      const expandButton = document.createElement("div");
      expandButton.className = "code-expand-btn";
      expandButton.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 24 24"><!-- Icon from Solar by 480 Design - https://creativecommons.org/licenses/by/4.0/ --><path fill="currentColor" fill-rule="evenodd" d="M4.43 6.512a.75.75 0 0 1 1.058-.081L12 12.012l6.512-5.581a.75.75 0 0 1 .976 1.138l-7 6a.75.75 0 0 1-.976 0l-7-6a.75.75 0 0 1-.081-1.057m0 4a.75.75 0 0 1 1.058-.081L12 16.012l6.512-5.581a.75.75 0 1 1 .976 1.139l-7 6a.75.75 0 0 1-.976 0l-7-6a.75.75 0 0 1-.081-1.058" clip-rule="evenodd"/></svg>';
      expandButton.addEventListener("click", expandCode);
      fragment.appendChild(expandButton);
    }

    item.insertBefore(fragment, item.firstChild);
  }

  highlightedFigures.forEach((item) => {
    if (highlightLang) {
      let languageName = item.className.split(" ")[1];

      if (languageName === "plain" || languageName === undefined) {
        languageName = "PlainText";
      }

      createElements(`<div class="code-lang">${languageName}</div>`, item);
      return;
    }

    createElements("", item);
  });
}

document.addEventListener("pjax:success", addHighlightTool);
document.addEventListener("DOMContentLoaded", addHighlightTool);
