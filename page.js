let dark = window.abTheme ? abTheme.dark() : matchMedia('(prefers-color-scheme: dark)').matches;
  addEventListener('themechange', (e) => { dark = e.detail === 'dark'; }); addEventListener('themechange', () => setTimeout(() => { try { drawLegend(); } catch {} }));
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const roman = (n) => [['XX', 20], ['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]].reduce((s, [r, v]) => { while (n >= v) { s += r; n -= v; } return s; }, '');
const fromRoman = (s) => { const v = { I: 1, V: 5, X: 10 }; return [...s].reduce((n, c, i, a) => v[c] < (v[a[i + 1]] ?? 0) ? n - v[c] : n + v[c], 0); };
const centuryOf = (a) => {
  const y = a.born ?? (a.died != null ? a.died - 40 : null);
  if (y != null) return Math.floor((y - 1) / 100) + 1;
  const m = a.period?.match(/\b[IVX]+\b/);
  return m ? fromRoman(m[0]) : null;
};
// One language at a time: ?lang=, else the visitor's last choice on azadbilik.org, else Azerbaijani
const LANGS = ['az', 'ru', 'en'];
let lang = (() => {
  const q = new URLSearchParams(location.search).get('lang');
  if (LANGS.includes(q)) return q;
  try { const s = localStorage.getItem('lang'); if (LANGS.includes(s)) return s; } catch {}
  return 'az';
})();
const T = {
  az: { doc: 'Azərbaycan yazıçı və şairlərinin xəritəsi · Azad Bilik', title: 'Ədəbiyyat xəritəsi', sub: 'Azərbaycan yazıçılarının doğulduğu və vəfat etdiyi yerlər', map: 'Xəritə', place: 'Yer', born: 'Doğulduğu yer', died: 'Vəfat etdiyi yer', century: 'Əsr', all: 'Hamısı', gallery: 'Qalereya', maps: 'Xəritələr', library: 'Kitabxana', allPlaces: 'Bütün yerlər',
    cent: (c) => `${roman(c)} əsr`, authors: (n) => `${n} müəllif`, places: (n) => `${n} yer`, works: (n) => `${n} əsər kitabxana.az-da`,
    origin: { name: 'adından', mumtaz: 'S. Mümtaza görə', source: 'əslən buradan' }, wrong: 'Səhv tapdınız?', alsoMusic: 'Musiqi xəritəsində də var',
    note: (n, t) => `${n} müəllif, saytdakı ${t} müəllifdən. Yerlər Wikidata-dandır; doğulduğu yeri bilinməyən el şairlərinin bir qismi gəldiyi yerdə göstərilir: adından (Şəkili, Dərbəndli) və ya Salman Mümtazın «El şairləri»ndəki qeydinə görə. Yalnız ləqəbi ilə tanınanların çoxunun yeri məlum deyil.` },
  ru: { doc: 'Карта азербайджанских писателей и поэтов · Azad Bilik', title: 'Литературная карта', sub: 'Где родились и умерли азербайджанские писатели', map: 'Карта', place: 'Место', born: 'Место рождения', died: 'Место смерти', century: 'Век', all: 'Все', gallery: 'Галерея', maps: 'Карты', library: 'Библиотека', allPlaces: 'Все места',
    cent: (c) => `${roman(c)} век`, authors: (n) => `${n} ${plural(n, 'автор', 'автора', 'авторов')}`, places: (n) => `${n} ${plural(n, 'место', 'места', 'мест')}`, works: (n) => `${n} ${plural(n, 'произведение', 'произведения', 'произведений')} на kitabxana.az`,
    origin: { name: 'по имени', mumtaz: 'по С. Мумтазу', source: 'родом отсюда' }, wrong: 'Нашли ошибку?', alsoMusic: 'Есть и на музыкальной карте',
    note: (n, t) => `${n} из ${t} авторов сайта. Места взяты из Викиданных; часть народных поэтов, чьё место рождения неизвестно, показана там, откуда они родом: по имени (Шекили — «из Шеки») или по заметке Салмана Мумтаза в «Эл шаирлери». У большинства известных лишь по прозвищу место неизвестно.` },
  en: { doc: 'A map of Azerbaijani writers and poets · Azad Bilik', title: 'Literary map', sub: 'Where Azerbaijani writers were born and died', map: 'Map', place: 'Place', born: 'Born', died: 'Died', century: 'Century', all: 'All', gallery: 'Gallery', maps: 'Maps', library: 'Library', allPlaces: 'All places',
    cent: (c) => `${c}${[, 'st', 'nd', 'rd'][c % 10 * (c % 100 > 3 && c % 100 < 21 ? 0 : 1)] ?? 'th'} century`, authors: (n) => `${n} author${n === 1 ? '' : 's'}`, places: (n) => `${n} place${n === 1 ? '' : 's'}`, works: (n) => `${n} work${n === 1 ? '' : 's'} on kitabxana.az`,
    origin: { name: 'by name', mumtaz: 'per S. Mümtaz', source: 'family origin' }, wrong: 'Found a mistake?', alsoMusic: 'Also on the music map',
    note: (n, t) => `${n} of the site's ${t} authors. Places are from Wikidata; folk poets with no recorded birthplace are shown where they came from, by their name (Şəkili, “of Shaki”) or Salman Mümtaz's note in «El şairləri». Most of those known by a single name have no known place.` },
};
const t = (k) => T[lang][k];
const LEGEND = {
  az: { size: 'Dairə: müəllif sayı', birth: 'seçilmiş yerdən vəfat etdikləri yerə', death: 'seçilmiş yerdən doğulduqları yerə' },
  ru: { size: 'Круг: число авторов', birth: 'от выбранного места к месту смерти', death: 'от выбранного места к месту рождения' },
  en: { size: 'Circle: number of authors', birth: 'from the chosen place to where they died', death: 'from the chosen place to where they were born' },
};
// Circle sizes as the map draws them (radius by the square root of the count)
function drawLegend() {
  const r = (n) => { const q = Math.sqrt(n); return q <= 3 ? 4 + (q - 1) / 2 * 5 : 9 + (q - 3) / 6 * 15; };
  const L = LEGEND[lang];
  document.getElementById('legend').innerHTML = `<span>${L.size}</span><div class="sizes">${[1, 5, 25].map((n) => `<span><i style="width:${2 * r(n)}px;height:${2 * r(n)}px"></i>${n}</span>`).join('')}</div><div class="line"><b></b>${L[mode]}</div>`;
}
function plural(n, one, few, many) { const r = new Intl.PluralRules('ru').select(n); return r === 'one' ? one : r === 'few' ? few : many; }
const kitabxana = (path = '') => `https://kitabxana.az${lang === 'az' ? '' : '/' + lang}${path}`;
const label = (p) => p[lang] || p.az || p.en || p.ru;
const nameOf = (a) => a[lang] || a.az;
const years = (a) => a.born || a.died ? `${a.born ?? '?'}–${a.died ?? ''}` : (a.period ?? '');
// A folk poet placed by where they came from, not by a recorded birthplace
const origin = (a) => t('origin')[a.birth?.from] ?? '';
const meta = (...xs) => xs.filter(Boolean).join(' · ');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const TOTAL = 472;
let musicians = new Set(); // Wikidata ids on the music map (azadbilik.org/musiqi/), for the cross-link on a card
let authors = [], mode = 'birth', century = null, place = null;
// ?author=<slug> (linked from kitabxana.az): open on that author's place, their name marked
let focus = new URLSearchParams(location.search).get('author');

const map = new maplibregl.Map({
  container: 'map',
  style: `https://tiles.openfreemap.org/styles/${dark ? 'dark' : 'positron'}`,
  bounds: [[43.6, 36.4], [50.6, 42.4]], minZoom: 2, maxZoom: 12,
  attributionControl: { compact: true, customAttribution: '<a href="https://www.wikidata.org">Wikidata</a> · <a href="https://kitabxana.az">kitabxana.az</a>' },
});
map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
const tip = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 10 });

const phone = () => matchMedia('(max-width: 48rem)').matches;
const pad = () => phone() ? { top: 16, right: 16, left: 16, bottom: document.querySelector('.panel').offsetHeight + 16 } : { top: 32, right: 48, bottom: 32, left: 23 * 16 + 48 };
map.once('load', () => {
  map.fitBounds([[43.6, 36.4], [50.6, 42.4]], { padding: pad(), duration: 0 });
  document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
});
map.on('style.load', () => {
  // Quiet the base map: paper land, muted water, place names in Azerbaijani where the tiles have them
  for (const l of map.getStyle().layers) {
    if (l.type === 'background') map.setPaintProperty(l.id, 'background-color', css('--land'));
    if (l.type === 'fill' && /water|ocean|lake/.test(l.id)) map.setPaintProperty(l.id, 'fill-color', css('--water'));
    if (l.type === 'symbol' && l.layout?.['text-field'])
      map.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', `name:${lang}`], ['get', lang === 'ru' ? 'name' : 'name:latin'], ['get', 'name']]);
  }
});

function applyLang() {
  document.documentElement.lang = lang;
  document.title = t('doc');
  document.querySelectorAll('[data-i18n]').forEach((el) => el.textContent = t(el.dataset.i18n));
  document.querySelectorAll('[data-i18n-label]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nLabel)));
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  drawLegend();
  document.querySelector('[data-lang-href]').href = `/qalereya/${lang === 'az' ? '' : '?lang=' + lang}`;
  document.querySelector('[data-maps-href]').href = `/xeriteler/${lang === 'az' ? '' : '?lang=' + lang}`;
  document.getElementById('kx').href = kitabxana();
}
applyLang();
document.querySelectorAll('[data-lang]').forEach((b) => b.onclick = () => {
  lang = b.dataset.lang;
  try { localStorage.setItem('lang', lang); } catch {}
  const u = new URL(location.href);
  if (lang === 'az') u.searchParams.delete('lang'); else u.searchParams.set('lang', lang);
  history.replaceState(null, '', u);
  applyLang();
  if (!authors.length) return;
  for (const l of map.getStyle().layers)
    if (l.type === 'symbol' && l.layout?.['text-field'] && l.source !== 'places')
      map.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', `name:${lang}`], ['get', lang === 'ru' ? 'name' : 'name:latin'], ['get', 'name']]);
  drawHistogram(); render();
  if (focus && card.isOpen()) openCard(focus);
});

map.on('load', async () => {
  fetch('/musiqi/data/musicians.json').then((r) => r.json()).then((xs) => {
    musicians = new Set(xs.map((x) => x.qid));
    if (focus && card.isOpen()) openCard(focus);
  }).catch(() => {});
  authors = await fetch('data/authors.json').then((r) => r.json());
  for (const a of authors) a.century = centuryOf(a);
  map.addSource('places', { type: 'geojson', data: empty() });
  map.addSource('paths', { type: 'geojson', data: empty() });
  map.addLayer({ id: 'paths', type: 'line', source: 'paths', paint: { 'line-color': css('--accent'), 'line-width': 1, 'line-opacity': .55 } });
  map.addLayer({ id: 'places', type: 'circle', source: 'places', paint: {
    'circle-radius': ['interpolate', ['linear'], ['sqrt', ['get', 'n']], 1, 4, 3, 9, 9, 24],
    'circle-color': css('--accent'),
    'circle-opacity': ['case', ['get', 'dim'], .25, .8],
    'circle-stroke-color': css('--paper'), 'circle-stroke-width': ['case', ['get', 'sel'], 2.5, 1],
  } });

  map.on('mousemove', 'places', (e) => {
    map.getCanvas().style.cursor = 'pointer';
    const p = e.features[0].properties;
    tip.setLngLat(e.features[0].geometry.coordinates).setHTML(`<strong>${esc(p.name)}</strong> · ${p.n}`).addTo(map);
  });
  map.on('mouseleave', 'places', () => { map.getCanvas().style.cursor = ''; tip.remove(); });
  map.on('click', 'places', (e) => select(e.features[0].properties.id));
  map.on('click', (e) => {
    if (map.queryRenderedFeatures(e.point, { layers: ['places'] }).length) return;
    if (card.isOpen()) card.remove(); else if (place) select(null);
  });

  const a = focus && authors.find((x) => x.slug === focus);
  if (!a) focus = null;
  else {
    mode = a.birth ? 'birth' : 'death';
    drawLegend();
    document.querySelectorAll('.seg button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.mode === mode));
  }
  drawHistogram();
  if (a) { select(a[mode].id); openCard(a.slug); } else render();
});

function empty() { return { type: 'FeatureCollection', features: [] }; }
function visible() { return authors.filter((a) => a[mode] && (century == null || a.century === century)); }

function groups() {
  const g = new Map();
  for (const a of visible()) {
    const p = a[mode];
    if (!g.has(p.id)) g.set(p.id, { id: p.id, name: label(p), lng: p.lng, lat: p.lat, authors: [] });
    g.get(p.id).authors.push(a);
  }
  return [...g.values()].sort((x, y) => y.authors.length - x.authors.length);
}

function render() {
  const gs = groups();
  if (place && !gs.some((g) => g.id === place)) place = null;
  map.getSource('places').setData({ type: 'FeatureCollection', features: gs.map((g) => ({
    type: 'Feature', geometry: { type: 'Point', coordinates: [g.lng, g.lat] },
    properties: { id: g.id, name: g.name, n: g.authors.length, sel: g.id === place, dim: place != null && g.id !== place },
  })) });
  // From a chosen place, a line to where each of its authors died (or was born)
  const other = mode === 'birth' ? 'death' : 'birth';
  const sel = gs.find((g) => g.id === place);
  map.getSource('paths').setData({ type: 'FeatureCollection', features: (sel?.authors ?? [])
    .filter((a) => a[other] && a[other].id !== place)
    .map((a) => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: [[sel.lng, sel.lat], [a[other].lng, a[other].lat]] }, properties: { slug: a.slug } })) });
  renderList(gs, sel);
  showLine(focus);
  document.getElementById('all').hidden = century == null;
}

function renderList(gs, sel) {
  const el = document.getElementById('list');
  const n = gs.reduce((s, g) => s + g.authors.length, 0);
  if (sel) {
    const other = mode === 'birth' ? 'death' : 'birth';
    el.innerHTML = `<button type="button" class="back" id="back">← ${t('allPlaces')}</button>
      <h2>${esc(sel.name)} <small>${t('authors')(sel.authors.length)}</small></h2>
      <ol>${sel.authors.sort((a, b) => (a.born ?? a.died ?? 9999) - (b.born ?? b.died ?? 9999)).map((a) => `<li${a.slug === focus ? ' class="focus"' : ''}><button type="button" data-slug="${a.slug}" aria-pressed="${a.slug === focus}">
        <span class="name">${esc(nameOf(a))}</span>
        <span class="meta">${meta(esc(years(a)), a[other] && a[other].id !== sel.id && `${other === 'death' ? '†' : '*'} ${esc(label(a[other]))}`, origin(a))}</span></button></li>`).join('')}</ol>`;
    document.getElementById('back').onclick = () => select(null);
    el.querySelectorAll('button[data-slug]').forEach((b) => {
      b.onmouseenter = b.onfocus = () => showLine(b.dataset.slug);
      b.onmouseleave = b.onblur = () => showLine(focus);
      b.onclick = () => openCard(b.dataset.slug);
    });
    return;
  }
  el.innerHTML = `<h2>${century ? t('cent')(century) : t('allPlaces')} <small>${t('authors')(n)} · ${t('places')(gs.length)}</small></h2>
    <ol>${gs.slice(0, 60).map((g) => `<li><button type="button" data-id="${g.id}"><span class="name">${esc(g.name)}</span><span class="num">${g.authors.length}</span></button>
      <span class="names">${g.authors.slice(0, 3).map((a) => `<button type="button" data-place="${g.id}" data-author="${a.slug}">${esc(nameOf(a))}</button>`).join(', ')}${g.authors.length > 3 ? '…' : ''}</span></li>`).join('')}</ol>
    <p class="note">${t('note')(authors.length, TOTAL)} <a href="https://github.com/azadbilik/xerite/issues">${t('wrong')}</a></p>`;
  el.querySelectorAll('button[data-id]').forEach((b) => b.onclick = () => select(b.dataset.id));
  el.querySelectorAll('button[data-author]').forEach((b) => b.onclick = () => { select(b.dataset.place); openCard(b.dataset.author); });
}

// Only one author's line while their row is hovered or their card is open; all of the place's otherwise
function showLine(slug) {
  if (map.getLayer('paths')) map.setFilter('paths', slug ? ['==', ['get', 'slug'], slug] : null);
}

// A card on the map for one author: years, places, works, and the way to kitabxana.az
const card = new maplibregl.Popup({ closeButton: true, closeOnClick: false, focusAfterOpen: false, className: 'card', maxWidth: '17rem', offset: 12 });
card.on('close', () => { focus = null; markFocus(); showLine(null); });
function markFocus() {
  document.querySelectorAll('#list li:has(> button[data-slug])').forEach((li) => {
    const on = li.firstElementChild.dataset.slug === focus;
    li.classList.toggle('focus', on);
    li.firstElementChild.setAttribute('aria-pressed', on);
  });
}
function openCard(slug) {
  const a = authors.find((x) => x.slug === slug);
  if (!a) return;
  focus = slug;
  markFocus();
  showLine(slug);
  const other = mode === 'birth' ? 'death' : 'birth';
  const at = a[other] && a[other].id !== place ? a[other] : a[mode];
  const where = [a.birth && `<li>* ${esc(label(a.birth))}${a.birth.from ? ` <small>${origin(a)}</small>` : ''}</li>`, a.death && `<li>† ${esc(label(a.death))}</li>`].filter(Boolean).join('');
  card.setLngLat([at.lng, at.lat]).setHTML(`<p class="card-name">${esc(nameOf(a))}</p>
    ${years(a) ? `<p class="card-years">${esc(years(a))}</p>` : ''}<ul class="card-places">${where}</ul>
    <a class="card-link" href="${kitabxana('/authors/' + a.slug)}">${t('works')(a.works)} <span aria-hidden="true">→</span></a>${a.wikidata && musicians.has(a.wikidata) ? `
    <a class="card-link card-link-alt" href="/musiqi/?tab=people&person=${a.wikidata}${lang === 'az' ? '' : '&lang=' + lang}">${t('alsoMusic')} <span aria-hidden="true">→</span></a>` : ''}`).addTo(map);
  // Both ends in view when the card sits far from the chosen place
  const g = groups().find((x) => x.id === place);
  if (g && !map.getBounds().contains([at.lng, at.lat]))
    map.fitBounds([[Math.min(g.lng, at.lng), Math.min(g.lat, at.lat)], [Math.max(g.lng, at.lng), Math.max(g.lat, at.lat)]], { padding: pad(), maxZoom: map.getZoom(), duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 600 });
}

function select(id) {
  if (card.isOpen()) card.remove();
  place = id;
  render();
  const g = groups().find((x) => x.id === id);
  if (g) map.easeTo({ center: [g.lng, g.lat], zoom: Math.max(map.getZoom(), 6), padding: pad(), duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 600 });
  const list = document.getElementById('list');
  list.scrollTop = 0;
  list.querySelector('li.focus')?.scrollIntoView({ block: 'nearest' });
}

function drawHistogram() {
  const cs = authors.map((a) => a.century).filter(Boolean);
  const lo = Math.min(...cs), hi = Math.max(...cs);
  const range = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const count = (c) => authors.filter((a) => a.century === c && a[mode]).length;
  const max = Math.max(...range.map(count));
  const hist = document.getElementById('hist');
  hist.innerHTML = range.map((c) => `<button type="button" data-c="${c}" aria-pressed="${century === c}" aria-label="${t('cent')(c)}: ${count(c)}" title="${t('cent')(c)} · ${count(c)}"><span class="bar" style="height:${Math.sqrt(count(c) / max) * 100}%"></span></button>`).join('');
  document.getElementById('axis').innerHTML = range.map((c) => `<span>${c % 2 === 0 || range.length < 9 ? roman(c) : ''}</span>`).join('');
  hist.querySelectorAll('button').forEach((b) => b.onclick = () => { const c = +b.dataset.c; century = century === c ? null : c; place = null; drawHistogram(); render(); });
}

document.getElementById('all').onclick = () => { century = null; drawHistogram(); render(); };
document.querySelectorAll('.seg button').forEach((b) => b.onclick = () => {
  mode = b.dataset.mode; place = null;
  drawLegend();
  document.querySelectorAll('.seg button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  drawHistogram(); render();
});
