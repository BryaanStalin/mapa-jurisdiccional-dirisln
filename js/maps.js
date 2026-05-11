// ─── Configuración inicial ───────────────────────────────────────────
const CENTRO_LIMA_NORTE = [-11.97, -77.06];
const ZOOM_INICIAL = 12;

const COLORES_CATEGORIA = {
  'I-2':  '#2196F3',
  'I-3':  '#FF9800',
  'I-4':  '#F44336',
  'II-1': '#9C27B0',
  'II-2': '#E91E63',
  'III-1': '#348141',
  'Hogar Protegido': '#a59b9b',
};

const COLORES_DISTRITO = {
  'INDEPENDENCIA':    '#b7ddf8',
  'LOS OLIVOS':       '#aceeb1',
  'SAN MARTIN DE PORRES': '#f5d9ac',
  'COMAS':            '#f3b0c7',
  'CARABAYLLO':       '#e9aaf3',
  'PUENTE PIEDRA':    '#abe3eb',
  'SANTA ROSA':       '#abe3eb',
  'ANCON':            '#abe3eb',
  'RIMAC':       '#acb6f0',
};

// ─── Variables globales ──────────────────────────────────────────────
let map, geojsonLayer, markersLayer;
let todosLosEstablecimientos = [];

// ─── 1. Inicializar mapa ─────────────────────────────────────────────
function initMap() {
    map = L.map('map', {
        center: CENTRO_LIMA_NORTE,
        zoom: ZOOM_INICIAL,
        zoomControl: true,
        minZoom: 11,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
    }).addTo(map);

    L.Control.Recenter = L.Control.extend({
        onAdd: () => {
            const btn = L.DomUtil.create('button', 'leaflet-bar leaflet-control recenter-btn');
            L.DomUtil.create('i', 'fa-solid fa-location-crosshairs', btn);
            btn.title = 'Recentrar mapa';
            btn.onclick = () => {
                map.invalidateSize();                
                map.flyTo(CENTRO_LIMA_NORTE, 11),{duration: 1.5,easeLinearity: 0.25};
                geojsonLayer.eachLayer(l => {
                    const dist = l.feature?.properties?.DISTRITO?.toUpperCase();
                    l.setStyle({
                    fillColor: COLORES_DISTRITO[dist] || '#f0f0f0',
                    fillOpacity: 0.45,
                    weight: 2,
                    color: '#546E7A',
                    });
                });
                document.getElementById('filter-ris').value = '';
                document.getElementById('filter-categoria').value = '';
                renderMarcadores(todosLosEstablecimientos);
            };
            return btn;
        }
    });

    new L.Control.Recenter({ position: 'topleft' }).addTo(map);
}

// ─── 2. Cargar distritos GeoJSON ─────────────────────────────────────
async function loadGeoJSON() {
  const res = await fetch('data/lima_norte.json');
  const data = await res.json();

  geojsonLayer = L.geoJSON(data, {
    style: (feature) => ({
      fillColor: COLORES_DISTRITO[feature.properties.DISTRITO?.toUpperCase()] || '#f0f0f0',
      fillOpacity: 0.45,
      color: '#546E7A',
      weight: 2,
      dashArray: '4 2',
    }),
    onEachFeature: (feature, layer) => {
      const nombre = feature.properties.DISTRITO || feature.properties.nombre || '';
      layer.bindTooltip(nombre, {
        permanent: true,
        direction: 'center',
        className: 'distrito-label',
      });
      layer.on('mouseover', () => layer.setStyle({ fillOpacity: 0.65 }));
      layer.on('mouseout',  () => layer.setStyle({ fillOpacity: 0.45 }));

      layer.on('click', () => {
        const distrito = feature.properties.DISTRITO;

        map.fitBounds(layer.getBounds(), { padding: [40, 40], maxZoom: 14 });

        const filtraods = todosLosEstablecimientos.filter(e => e.DISTRITO.toUpperCase() === distrito.toUpperCase());
        renderMarcadores(filtraods);

        geojsonLayer.eachLayer(l => {
            if (l === layer) {
                l.setStyle({ fillOpacity: 0.65, weight: 3, color: '#1a3a5c' });
            } else {
                l.setStyle({ fillOpacity: 0.2, weight: 1, color: '#546E7A' });
            }
        });
      });
    },
  }).addTo(map);

  map.fitBounds(geojsonLayer.getBounds());
}

// ─── 3. Cargar establecimientos ──────────────────────────────────────
async function loadEstablecimientos() {
  const res = await fetch('data/ipress_dirisln.json');
  todosLosEstablecimientos = await res.json();

  poblarFiltros(todosLosEstablecimientos);
  renderMarcadores(todosLosEstablecimientos);
}

// ─── 4. Crear ícono por categoría ────────────────────────────────────
function crearIcono(categoria) {
    
    categoria = (categoria === 'Hogar Protegido') ? 'HP' : categoria;

    const color = COLORES_CATEGORIA[categoria] || '#888';
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="26" height="34" viewBox="0 0 26 34">
        <path d="M13 0C5.82 0 0 5.82 0 13c0 9 13 21 13 21s13-12 13-21C26 5.82 20.18 0 13 0z"
                fill="${color}" stroke="#fff" stroke-width="1.5"/>
        <text x="13" y="16" text-anchor="middle" fill="#fff"
                font-size="8" font-weight="bold" font-family="sans-serif">${categoria}</text>
        </svg>`;
    return L.divIcon({
        html: svg,
        className: '',
        iconSize: [26, 34],
        iconAnchor: [13, 34],
        popupAnchor: [0, -34],
    });
}

// ─── 5. Renderizar marcadores ─────────────────────────────────────────
function renderMarcadores(establecimientos) {
  if (markersLayer) markersLayer.clearLayers();
  markersLayer = L.layerGroup().addTo(map);

  establecimientos.forEach(e => {
    const lat = parseFloat(e.LATITUD);
    const lng = parseFloat(e.LONGITUD);
    if (isNaN(lat) || isNaN(lng)) return;

    const marker = L.marker([lat, lng], { icon: crearIcono(e.CATEGORIA) });

    marker.bindPopup(`
      <div class="popup-ipress">
        <h3>${e.IPRESS}</h3>
        <table>
          <tr><td>Categoría</td><td><b>${e.CATEGORIA}</b></td></tr>
          <tr><td>Distrito</td><td>${e.DISTRITO}</td></tr>
          <tr><td>RIS</td><td>${e.RIS}</td></tr>
          <tr><td>Cód. RENIPRESS</td><td>${parseInt(e.CODIGO_RENIPRESS)}</td></tr>
          <tr><td>Población asignada</td><td>${Number(e.NRO_POBLACION_ASIGNADA).toLocaleString()}</td></tr>
          <tr><td>Familias</td><td>${Number(e.NRO_FAMILIAS).toLocaleString()}</td></tr>
        </table>
      </div>
    `);

    marker.on('click', () => mostrarPanel(e));
    markersLayer.addLayer(marker);
  });
}

// ─── 6. Panel lateral ────────────────────────────────────────────────
function mostrarPanel(e) {
  document.getElementById('panel-lateral').innerHTML = `
    <div class="panel-card">
      <span class="badge cat${e.CATEGORIA.replace('-', '')}">${e.CATEGORIA}</span>
      <br><br><p class="panel-distrito">Establecimiento: </p>
      <h2>${e.IPRESS}</h2>
      <hr>
      <dl>
        <dt>Distrito</dt><dd>${e.DISTRITO}</dd>
        <dt>RIS</dt><dd>${e.RIS}</dd>
        <dt>Código RENIPRESS</dt><dd>${parseInt(e.CODIGO_RENIPRESS)}</dd>
        <dt>Población asignada</dt><dd>${Number(e.NRO_POBLACION_ASIGNADA).toLocaleString()} hab.</dd>
        <dt>N° Familias</dt><dd>${Number(e.NRO_FAMILIAS).toLocaleString()}</dd>
        <dt>DIRIS</dt><dd>${e.DIRIS}</dd>
      </dl>
    </div>`;
}

// ─── 7. Cargar y manejar filtros ──────────────────────────────────────
function poblarFiltros(data) {
  const ris = [...new Set(data.map(e => e.RIS))].sort();
  const cats = [...new Set(data.map(e => e.CATEGORIA))].sort();

  const selRis = document.getElementById('filter-ris');
  ris.forEach(r => selRis.innerHTML += `<option value="${r}">${r}</option>`);

  const selCat = document.getElementById('filter-categoria');
  cats.forEach(c => selCat.innerHTML += `<option value="${c}">${c}</option>`);

  selRis.addEventListener('change', aplicarFiltros);
  selCat.addEventListener('change', aplicarFiltros);
}

function aplicarFiltros() {
  const ris = document.getElementById('filter-ris').value;
  const cat = document.getElementById('filter-categoria').value;

  const filtrados = todosLosEstablecimientos.filter(e =>
    (!ris || e.RIS === ris) &&
    (!cat || e.CATEGORIA === cat)
  );

  renderMarcadores(filtrados);
  zoomADistrito(ris);

  // Si se limpia el filtro vuelve a la vista general
  if (!ris && !cat) {
    map.fitBounds(geojsonLayer.getBounds(), { padding: [20, 20] });
  }
}

function initLeyenda() {
  const leyenda = L.control({ position: 'bottomleft' });
  leyenda.onAdd = () => {
    const div = L.DomUtil.create('div', 'leyenda-mapa');
    div.innerHTML = `
      <h4>Categoría IPRESS</h4>
      ${Object.entries(COLORES_CATEGORIA).map(([cat, color]) => `
        <div class="leyenda-item">
          <span class="leyenda-dot" style="background:${color}"></span>
          ${cat}
        </div>
      `).join('')}
    `;
    return div;
  };
  leyenda.addTo(map);
}

// ─── 8. Zoom automático al distrito filtrado ─────────────────────────
function zoomADistrito(ris) {
  if (!ris || !geojsonLayer) return;

  const bounds = [];

  geojsonLayer.eachLayer(layer => {
    const distrito = layer.feature?.properties?.DISTRITO?.toUpperCase();
    const risBuscada = ris.toUpperCase();

    const match = todosLosEstablecimientos.find(
      e => e.RIS === ris && e.DISTRITO.toUpperCase() === distrito
    );

    if (match) {
      bounds.push(layer.getBounds());
    }
  });

  if (bounds.length === 0) return;

  const boundsCombinados = bounds.reduce(
    (acc, b) => acc.extend(b),
    L.latLngBounds(bounds[0].getSouthWest(), bounds[0].getNorthEast())
  );

  map.fitBounds(boundsCombinados);
}

// ─── Iniciar aplicación ───────────────────────────────────────────────
(async () => {
  initMap();
  await loadGeoJSON();
  await loadEstablecimientos();
  initLeyenda();
})();