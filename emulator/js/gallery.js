// The window with all apps: in groups, with a search field.
import { appIcon } from './icon.js?v=fa18d77f';

const $ = (id) => document.getElementById(id);

function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

/**
 * apps: Map of app folder to its manifest, in the order to show
 * chosen(): the folder of the current app
 * onChoose(folder)
 */
export function createGallery({ apps, chosen, onChoose }) {
  function card(id, { name, description, icon, ai, group }) {
    const button = el('button', '');
    button.dataset.app = id;
    button.dataset.group = group;
    if (id === chosen()) button.setAttribute('aria-current', 'true');
    const tile = el('span', 'tile');
    tile.append(appIcon(icon));
    button.append(tile, el('strong', '', name), el('span', 'about', description));
    if (ai) button.append(el('span', 'badge', 'AI key'));
    button.addEventListener('click', () => { $('gallery').close(); onChoose(id); });
    return button;
  }

  function show() {
    const words = $('search').value.toLowerCase().split(/\s+/).filter(Boolean);
    const groups = new Map();
    for (const [id, app] of apps) {
      const text = [app.name, app.description, app.solves, app.note, app.group].join(' ').toLowerCase();
      if (!words.every((word) => text.includes(word))) continue;
      const group = app.group ?? 'Other';
      if (!groups.has(group)) {
        const section = document.createElement('section');
        section.append(el('h3', '', group), el('div', 'apps'));
        groups.set(group, section);
      }
      groups.get(group).lastChild.append(card(id, app));
    }
    $('gallery-list').replaceChildren(...groups.values());
    $('gallery-none').hidden = groups.size > 0;
  }

  $('search').addEventListener('input', show);
  $('search').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing || !$('search').value.trim()) return;
    e.preventDefault();
    $('gallery-list').querySelector('[data-app]')?.click();
  });

  return {
    open() {
      $('search').value = '';
      show();
      $('gallery').showModal();
      $('gallery').scrollTop = 0;
      if (window.matchMedia('(pointer: fine)').matches) $('search').focus(); // on a phone the keyboard would cover the apps
    },
  };
}
