// Petit utilitaire de construction DOM (pas d'innerHTML, compatible avec la CSP).

/**
 * @param {string} tag
 * @param {Record<string, unknown>} [attributes] `text` = textContent, `style` = styles CSSOM
 * @param {Array<Node|string>} [children]
 * @returns {HTMLElement}
 */
export function el(tag, attributes = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attributes)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'text') node.textContent = String(value);
    else if (key === 'style') Object.assign(node.style, value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children) node.append(child);
  return node;
}
