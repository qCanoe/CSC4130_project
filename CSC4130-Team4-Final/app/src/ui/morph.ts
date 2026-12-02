/* DOM morph.
   Renders patch the live DOM instead of replacing it, so elements that stay keep their
   focus, scroll and running transitions, and entrance animations play only for what is new.
   Elements carrying data-k (or data-fid) are matched by key; others by position and tag. */

const keyOf = (n: Node): string | null =>
  n.nodeType === 1 ? ((n as Element).getAttribute('data-k') || (n as Element).getAttribute('data-fid')) : null;
const sameKind = (a: Node, b: Node): boolean => a.nodeType === b.nodeType && a.nodeName === b.nodeName;

export function morph(el: Element, html: string): void {
  const t = document.createElement('template');
  t.innerHTML = html;
  patchKids(el, t.content);
}

function patchKids(a: Node, b: Node): void {
  const olds = [...a.childNodes], news = [...b.childNodes], keyed = new Map<string, Node>(), used = new Set<Node>();
  let p = 0;
  olds.forEach(n => { const k = keyOf(n); if (k) keyed.set(k, n); });
  news.forEach((nn, i) => {
    const k = keyOf(nn);
    let m: Node | null = null;
    if (k) {
      m = keyed.get(k) || null;
      if (m && (used.has(m) || !sameKind(m, nn))) m = null;
    } else {
      while (p < olds.length && (used.has(olds[p]) || keyOf(olds[p]))) p++;
      if (p < olds.length && sameKind(olds[p], nn)) { m = olds[p]; p++; }
    }
    const ref = a.childNodes[i] || null;
    if (m) { used.add(m); patchNode(m, nn); if (m !== ref) a.insertBefore(m, ref); }
    else a.insertBefore(nn, ref);
  });
  while (a.childNodes.length > news.length) a.removeChild(a.lastChild!);
}

function patchNode(a: Node, b: Node): void {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  const ae = a as Element, be = b as Element;
  for (const at of [...ae.attributes]) if (!be.hasAttribute(at.name)) ae.removeAttribute(at.name);
  for (const at of [...be.attributes]) if (ae.getAttribute(at.name) !== at.value) ae.setAttribute(at.name, at.value);
  if (ae instanceof HTMLInputElement) {
    if (ae.type === 'checkbox') ae.checked = be.hasAttribute('checked');
    else if (document.activeElement !== ae) ae.value = be.getAttribute('value') || '';
  }
  patchKids(a, b);
}
