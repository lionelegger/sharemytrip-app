import { MAP_ICONS_FONT_BASE64 } from '@/constants/map-icons-font';
import { FontFamily } from '@/constants/theme';

/** One event on the map: its icon, colour, and departure/arrival points. */
export type MapItem = {
  id: string;
  name: string;
  glyph: string;
  isLetter: boolean;
  color: string;
  start: { lat: number; lng: number; name: string } | null;
  end: { lat: number; lng: number; name: string } | null;
};

export type MapLabels = { open: string };

/**
 * A self-contained Leaflet page with OpenStreetMap tiles. Each event is its
 * original map-icon in the status colour at departure, a line to a dot at
 * arrival, and a popup with an "Open" button that asks the app to open it
 * (through ReactNativeWebView in the app, postMessage to the parent on the web).
 */
export function mapHtml(items: MapItem[], labels: MapLabels): string {
  // JSON in a <script>: escape "<" so names cannot close the tag.
  const data = JSON.stringify({ items, labels }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
  integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="">
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
  integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
<style>
  @font-face { font-family: 'map-icons'; src: url(data:font/ttf;base64,${MAP_ICONS_FONT_BASE64}) format('truetype'); }
  html, body, #map { height: 100%; margin: 0; background: #eeeeee; }
  body { font-family: '${FontFamily.light}', 'Open Sans Condensed', Arial, sans-serif; }
  .ico { width: 36px; height: 36px; border-radius: 6px; display: flex; align-items: center;
    justify-content: center; color: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.35); }
  .ico .glyph { font-family: 'map-icons'; font-size: 22px; line-height: 1; }
  .ico .letter { font-family: Arial, sans-serif; font-weight: bold; font-size: 22px; line-height: 1; }
  .popup b { display: block; font-size: 15px; margin-bottom: 2px; }
  .popup span { display: block; color: #777; font-size: 13px; }
  .popup button { margin-top: 6px; background: #337ab7; color: #fff; border: 0; border-radius: 4px;
    padding: 6px 12px; font-size: 14px; }
</style>
</head>
<body>
<div id="map"></div>
<script>
  var DATA = ${data};
  function send(id) {
    var msg = JSON.stringify({ open: id });
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(msg);
    else if (window.parent) window.parent.postMessage(msg, '*');
  }
  function popup(item) {
    var box = document.createElement('div');
    box.className = 'popup';
    var title = document.createElement('b');
    title.textContent = item.name;
    box.appendChild(title);
    var places = [item.start && item.start.name, item.end && item.end.name].filter(Boolean);
    if (places.length) {
      var where = document.createElement('span');
      where.textContent = places.join(' → ');
      box.appendChild(where);
    }
    var button = document.createElement('button');
    button.textContent = DATA.labels.open;
    button.onclick = function () { send(item.id); };
    box.appendChild(button);
    return box;
  }
  function icon(item) {
    var box = document.createElement('div');
    box.className = 'ico';
    box.style.background = item.color;
    var g = document.createElement('span');
    g.className = item.isLetter ? 'letter' : 'glyph';
    g.textContent = item.glyph;
    box.appendChild(g);
    return L.divIcon({ html: box.outerHTML, className: '', iconSize: [36, 36], iconAnchor: [18, 18], popupAnchor: [0, -18] });
  }

  var map = L.map('map', { zoomControl: true });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);

  var points = [];
  DATA.items.forEach(function (item) {
    var a = item.start || item.end;
    var b = item.start && item.end ? item.end : null;
    if (b) {
      L.polyline([[a.lat, a.lng], [b.lat, b.lng]], { color: item.color, weight: 3, opacity: 0.9 }).addTo(map);
      L.circleMarker([b.lat, b.lng], { radius: 6, color: item.color, weight: 2, fillColor: '#fff', fillOpacity: 1 })
        .bindPopup(popup(item)).addTo(map);
      points.push([b.lat, b.lng]);
    }
    L.marker([a.lat, a.lng], { icon: icon(item) }).bindPopup(popup(item)).addTo(map);
    points.push([a.lat, a.lng]);
  });
  if (points.length === 1) map.setView(points[0], 13);
  else map.fitBounds(points, { padding: [40, 40], maxZoom: 15 });
</script>
</body>
</html>`;
}
