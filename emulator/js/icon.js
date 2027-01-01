// Pictures: the emulator's own come from the list in index.html, those of apps
// from the "icon" in their manifest.json (an SVG path on a 24 x 24 grid).
const SVG = 'http://www.w3.org/2000/svg';
const NO_ICON = 'M8 7l-5 5 5 5M16 7l5 5-5 5';

export function appIcon(path = NO_ICON) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'i');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS(SVG, 'path');
  line.setAttribute('d', path);
  svg.append(line);
  return svg;
}

/** Shows another picture in a button of the page. */
export const setIcon = (button, name) => button.querySelector('use').setAttribute('href', `#i-${name}`);
