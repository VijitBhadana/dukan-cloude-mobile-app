// The Leaflet + OpenStreetMap page the map component shows (shared by the phone and web versions).

export type MapMarker = { id: string; lat: number; lng: number; title: string; subtitle?: string };
export type LatLng = { lat: number; lng: number };

export type MapData = { markers: MapMarker[]; me: LatLng | null; center: LatLng | null; zoom: number };

// India, when there's nothing else to centre on.
const INDIA: LatLng = { lat: 22.5, lng: 79 };

export function mapHtml(brand: string, data: MapData, interactive: boolean) {
  return `<!doctype html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html,body,#map{margin:0;padding:0;height:100%;width:100%;background:#e5e7eb}
  .pin{width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${brand};
       border:3px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.35)}
  .pin span{display:block;width:10px;height:10px;margin:7px;border-radius:50%;background:#fff}
  .me{width:16px;height:16px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 6px rgba(37,99,235,.25)}
  .leaflet-popup-content{margin:10px 12px;font:13px/1.35 -apple-system,Roboto,sans-serif}
  .leaflet-popup-content b{display:block;font-size:14px}
  .leaflet-popup-content a{display:inline-block;margin-top:6px;color:${brand};font-weight:600;text-decoration:none}
</style></head><body><div id="map"></div><script>
  var interactive = ${interactive};
  var map = L.map('map', { zoomControl: interactive, dragging: interactive, touchZoom: interactive,
    scrollWheelZoom: false, doubleClickZoom: interactive, boxZoom: false, keyboard: false, tap: interactive });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19,
    attribution: '&copy; OpenStreetMap' }).addTo(map);
  map.attributionControl.setPrefix(false);
  var layer = L.layerGroup().addTo(map);
  function post(m){ window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
  function esc(s){ return String(s||'').replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  window.dcSet = function(d){
    layer.clearLayers();
    var pts = [];
    d.markers.forEach(function(m){
      var mk = L.marker([m.lat, m.lng], { icon: L.divIcon({ className: '', html: '<div class="pin"><span></span></div>',
        iconSize: [30, 30], iconAnchor: [15, 30], popupAnchor: [0, -28] }) }).addTo(layer);
      if (interactive) {
        mk.bindPopup('<b>' + esc(m.title) + '</b>' + (m.subtitle ? esc(m.subtitle) : '') +
          '<br><a href="#" onclick="post({type:\\'open\\',id:\\'' + m.id + '\\'});return false;">Visit store →</a>');
      } else {
        mk.on('click', function(){ post({ type: 'open', id: m.id }); });
      }
      pts.push([m.lat, m.lng]);
    });
    if (d.me) { L.marker([d.me.lat, d.me.lng], { icon: L.divIcon({ className: '', html: '<div class="me"></div>',
      iconSize: [16, 16], iconAnchor: [8, 8] }), interactive: false }).addTo(layer); }
    if (d.center) map.setView([d.center.lat, d.center.lng], d.zoom);
    else if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40], maxZoom: 15 });
    else if (pts.length === 1) map.setView(pts[0], d.zoom);
    else if (d.me) map.setView([d.me.lat, d.me.lng], 12);
    else map.setView([${INDIA.lat}, ${INDIA.lng}], 4);
  };
  window.dcSet(${JSON.stringify(data)});
  // Pin-picking: the app draws a pin over the middle and reads the centre after each move.
  map.on('moveend', function(){ var c = map.getCenter(); post({ type: 'center', lat: c.lat, lng: c.lng }); });
  post({ type: 'ready' });
</script></body></html>`;
}
