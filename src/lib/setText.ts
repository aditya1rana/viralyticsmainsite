/**
 * Changes an element's text by editing the text already there. Setting `textContent` swaps in a new piece of
 * page each time, which makes the browser re-check page-wide style rules: too much for numbers that tick.
 */
export function setText(el: Element | null, text: string) {
  const node = el?.firstChild;
  if (node instanceof Text && !node.nextSibling) {
    if (node.data !== text) node.data = text;
  } else if (el) el.textContent = text;
}
