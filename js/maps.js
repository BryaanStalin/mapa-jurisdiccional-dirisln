// ─── Configuración inicial ───────────────────────────────────────────
const CENTRO_LIMA_NORTE = [-11.97, -77.06];
const ZOOM_INICIAL = 12;

const COLORES_CATEGORIA = {
  'I-2':  '#1565c0',
  'I-3':  '#2e7d32',
  'I-4':  '#d03b9e',
  'II-1': '#b71c1c',
  'II-2': '#b71c1c',
  'III-1': '#b71c1c',
  'Hogar Protegido': '#a59b9b',
};

const COLORES_LEYENDA = {
  'Puestos de Salud': '#1565c0',
  'Centros de Salud': '#2e7d32',
  'Centro Materno Infantil': '#d03b9e',
  'Hospitales': '#b71c1c',
  'Hogar Protegido': '#a59b9b',
};

const formas = {
  pin: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z",
  circulo: "M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z",
  triangulo: "M4.2433 17.6513L10.5859 5.67095C11.0445 4.80456 11.2739 4.37136 11.5798 4.22973C11.8463 4.10637 12.1535 4.10637 12.42 4.22973C12.726 4.37136 12.9553 4.80456 13.414 5.67094L19.7565 17.6513C20.1668 18.4263 20.372 18.8138 20.3305 19.13C20.2943 19.4059 20.1448 19.6543 19.9179 19.8154C19.6579 19.9999 19.2194 19.9999 18.3425 19.9999H5.65737C4.78044 19.9999 4.34198 19.9999 4.08198 19.8154C3.85505 19.6543 3.70551 19.4059 3.66932 19.13C3.62785 18.8138 3.833 18.4263 4.2433 17.6513Z",
  cruz: "M 7 1 V 7 H 1 V 13 H 7 V 19 H 13 V 13 H 19 V 7 H 13 V 1 H 7 z",
  pentagono: "M10.1192 4.09438C10.7952 3.60324 11.1332 3.35767 11.5027 3.26278C11.829 3.17901 12.1712 3.17901 12.4975 3.26278C12.867 3.35767 13.205 3.60324 13.881 4.09438L19.6298 8.27108C20.3058 8.76222 20.6437 9.0078 20.8482 9.32992C21.0287 9.61436 21.1344 9.93978 21.1556 10.276C21.1795 10.6568 21.0504 11.0541 20.7922 11.8488L18.5964 18.6068C18.3382 19.4015 18.2091 19.7989 17.9659 20.0928C17.7512 20.3524 17.4743 20.5535 17.1611 20.6775C16.8064 20.818 16.3886 20.818 15.553 20.818H8.44718C7.6116 20.818 7.19381 20.818 6.83908 20.6775C6.52586 20.5535 6.24904 20.3524 6.0343 20.0928C5.79111 19.7989 5.66201 19.4015 5.4038 18.6068L3.20798 11.8488C2.94977 11.0541 2.82066 10.6568 2.84462 10.276C2.86577 9.93978 2.97151 9.61436 3.15202 9.32992C3.35645 9.0078 3.69445 8.76222 4.37045 8.27108L10.1192 4.09438Z",
};

const COLORES_DISTRITO = {
  'INDEPENDENCIA':    '#a5f6dc',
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

    L.tileLayer('', {
        maxZoom: 18,
    }).addTo(map);

    L.Control.Recenter = L.Control.extend({
        onAdd: () => {
            const btn = L.DomUtil.create('button', 'leaflet-bar leaflet-control recenter-btn');
            L.DomUtil.create('i', 'fa-solid fa-location-crosshairs', btn);
            btn.title = 'Recentrar mapa';
            btn.onclick = () => {
                map.invalidateSize();
                map.fitBounds(geojsonLayer.getBounds(), { padding: [20, 20] });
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
                document.getElementById('dropdown-categorias').value = '';
                limpiarMarcadores();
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
  generarDatosResumidos(todosLosEstablecimientos);
}

// ─── 4. Crear ícono por categoría ────────────────────────────────────
function crearIcono(categoria) {
    
    categoria = (categoria === 'Hogar Protegido') ? 'HP' : categoria;

    const color = COLORES_CATEGORIA[categoria] || '#888';

    const mapaFormas = {
      'I-2': formas.circulo,
      'I-3': formas.triangulo,
      'I-4': formas.pentagono,
      'II-1': formas.cruz,
      'II-2': formas.cruz,
      'III-1': formas.cruz,
      'HP': formas.pin
    };

    const dibujo = mapaFormas[categoria] || formas.pin;

    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="26" height="34" viewBox="0 0 26 34">
        <path d="${dibujo}" fill="${color}" stroke="#fff" stroke-width="1"/>
        </svg>`;
    
    return L.divIcon({
        html: svg,
        className: '',
        iconSize: [26, 34],
        iconAnchor: [13, 34],
        popupAnchor: [0, -34],
    });
}

function limpiarMarcadores() {
  if (markersLayer) {
    markersLayer.clearLayers();
  }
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
          <tr><td>Población asignada</td><td>${Number(e.NRO_POBLACION_ASIGNADA).toLocaleString()} hab.</td></tr>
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
  const ris = document.getElementById('filter-ris').value;
  const cat = getCategoriasSeleccionadas();

  // Reconstruye la data filtrada actual para el botón volver
  const porRis = todosLosEstablecimientos.filter(e => !ris || e.RIS === ris);
  const filtradosActuales = porRis.filter(e => cat.length === 0 || cat.includes(e.CATEGORIA));

  const categoria = (e.CATEGORIA === 'HP') ? 'Hogar Protegido' : e.CATEGORIA;
  document.getElementById('panel-detalle').innerHTML = '';
  document.getElementById('panel-detalle').innerHTML += `
    <div class="panel-card">
      <button class="btn-volver" id="btn-volver">
        <i class="fa-solid fa-arrow-left"></i> Volver al listado
      </button>
      <hr>
      <h2>Detalle del EESS</h2>
      <br><p class="panel-distrito">Establecimiento: </p>
      <h2>${e.IPRESS}</h2>
      <p class="panel-distrito">Nivel de Atención: </p>
      <span class="badge cat${e.CATEGORIA.replace('-', '')}">${categoria}</span>
      <hr>
      <dl>
        <dt>Distrito</dt><dd>${e.DISTRITO}</dd>
        <dt>RIS</dt><dd>${e.RIS}</dd>
        <dt>Código RENIPRESS</dt><dd>${parseInt(e.CODIGO_RENIPRESS)}</dd>
        <dt>Población asignada</dt><dd>${Number(e.NRO_POBLACION_ASIGNADA).toLocaleString()} hab.</dd>
        <dt>N° Familias</dt><dd>${Number(e.NRO_FAMILIAS).toLocaleString()}</dd>
        <dt>DIRIS</dt><dd>${e.DIRIS}</dd>
      </dl><hr></div>`;
  
  document.getElementById('btn-volver').addEventListener('click', () => {
    mostrarListadoEstablecimientos(filtradosActuales);
    map.fitBounds(geojsonLayer.getBounds(), { padding: [20, 20] });
  });
}

function mostrarDatosResumidos(totalEstablecimientos, totalPoblacion) {
  document.getElementById('panel-datos-resumidos').innerHTML = '';
  document.getElementById('panel-datos-resumidos').innerHTML += `
    <div class="panel-card">
      <h2>Datos Generales</h2>
      <hr>
      <dl>
        <dt>Total de establecimientos</dt><dd>${totalEstablecimientos.toLocaleString()}</dd>
        <dt>Población total asignada DIRIS Lima Norte</dt><dd>${totalPoblacion.toLocaleString()} hab.</dd>
      </dl>
    </div>`;
}

// ─── 7. Cargar y manejar filtros ──────────────────────────────────────
function poblarFiltros(data) {

  cargarSelectCategoria(data);

  const ris = [...new Set(data.map(e => e.RIS))].sort();
  const selRis = document.getElementById('filter-ris');
  ris.forEach(r => selRis.innerHTML += `<option value="${r}">${r}</option>`);

  selRis.addEventListener('change', aplicarFiltros);
  //document.getElementById('filter-categoria').addEventListener('change', aplicarFiltros);
}

function cargarSelectCategoria(data) {
  const cats = [...new Set(data.map(e => e.CATEGORIA))].sort();
  const seleccionadas = getCategoriasSeleccionadas(); // conserva selección activa
  const menu = document.getElementById('menu-categorias');

  menu.innerHTML = `
    <label class="dropdown-item dropdown-item--all">
      <input type="checkbox" id="check-all-cat" />
      <span>Todas las categorías</span>
    </label>
    <hr class="dropdown-divider">
    ${cats.map(c => {
      const count = data.filter(e => e.CATEGORIA === c).length;
      const checked = seleccionadas.includes(c) ? 'checked' : '';
      const color = COLORES_CATEGORIA[c] || '#888';
      return `
        <label class="dropdown-item">
          <input type="checkbox" value="${c}" ${checked} />
          <span class="dot-cat" style="background:${color}"></span>
          <span>${c}</span>
          <span class="dropdown-count">${count}</span>
        </label>`;
    }).join('')}
  `;

  actualizarTriggerLabel();

  // Evento "Todas"
  document.getElementById('check-all-cat').addEventListener('change', (ev) => {
    menu.querySelectorAll('input[type=checkbox][value]')
        .forEach(cb => cb.checked = ev.target.checked);
    aplicarFiltros();
    actualizarTriggerLabel();
  });

  // Evento individual
  menu.querySelectorAll('input[type=checkbox][value]').forEach(cb => {
    cb.addEventListener('change', () => {
      aplicarFiltros();
      actualizarTriggerLabel();
    });
  });
}

function getCategoriasSeleccionadas() {
  return [...document.querySelectorAll('#menu-categorias input[type=checkbox][value]:checked')]
    .map(cb => cb.value);
}

// ─── Actualizar label del botón trigger ──────────────────────────
function actualizarTriggerLabel() {
  const seleccionadas = getCategoriasSeleccionadas();
  const trigger = document.getElementById('trigger-categorias');
  const allCats = [...document.querySelectorAll('#menu-categorias input[value]')];

  if (seleccionadas.length === 0 || seleccionadas.length === allCats.length) {
    trigger.innerHTML = `Todas las categorías <i class="fa-solid fa-chevron-down"></i>`;
    const checkAll = document.getElementById('check-all-cat');
    if (checkAll) checkAll.checked = seleccionadas.length === allCats.length;
  } else {
    trigger.innerHTML = `
      ${seleccionadas.map(c => `<span class="tag-cat">${c}</span>`).join('')}
      <i class="fa-solid fa-chevron-down"></i>`;
  }
}

function aplicarFiltros() {
  const ris = document.getElementById('filter-ris').value;
  const cat = getCategoriasSeleccionadas();

  const porRis = todosLosEstablecimientos.filter(e => !ris || e.RIS === ris);
  cargarSelectCategoria(porRis);
  
  //const filtrados = porRis.filter(e => !cat || e.CATEGORIA === cat);
  const filtrados = porRis.filter(e => cat.length === 0 || cat.includes(e.CATEGORIA));

  let dataUnica;

  if((ris === '' && cat === '') || (ris === '' && cat !== '') || (ris == '' && cat === 'III-1')) {
    dataUnica = deduplicar(filtrados);
  } else {
    dataUnica = filtrados;
  }

  renderMarcadores(dataUnica);
  zoomADistrito(ris);
  generarDatosResumidos(dataUnica);
  mostrarListadoEstablecimientos(dataUnica);

  // Se limpia el filtro y vuelve a la vista general
  if (!ris && !cat) {
    map.fitBounds(geojsonLayer.getBounds(), { padding: [20, 20] });
  }
}

function initDropdowns() {
  const trigger = document.getElementById('trigger-categorias');
  const menu = document.getElementById('menu-categorias');

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    menu.classList.toggle('dropdown-menu--open');
    trigger.classList.toggle('dropdown-trigger--open');
  });

  // Cierra al hacer clic fuera
  document.addEventListener('click', () => {
    menu.classList.remove('dropdown-menu--open');
    trigger.classList.remove('dropdown-trigger--open');
  });

  menu.addEventListener('click', e => e.stopPropagation());
}

function initLeyenda() {
  const leyendaFormas = {
    'Puestos de Salud': formas.circulo,
    'Centros de Salud': formas.triangulo,
    'Centro Materno Infantil': formas.pentagono,
    'Hospitales': formas.cruz,
    'Hogar Protegido': formas.pin
  };

  const leyenda = L.control({ position: 'bottomleft' });

  leyenda.onAdd = () => {
    const div = L.DomUtil.create('div', 'leyenda-mapa');
    div.innerHTML = `
      <h4>Leyenda</h4>
      ${Object.entries(COLORES_LEYENDA).map(([cat, color]) => {

        const dibujo = leyendaFormas[cat] || formas.pin;

        return `<div class="leyenda-item">
          <svg xmlns="http://www.w3.org/2000/svg" width="25" height="25" viewBox="0 0 25 25">
          <path d="${dibujo}" fill="${color}" stroke="#fff" stroke-width="0.5"/>
          </svg>
          
          ${cat}
        </div>
      `}).join('')}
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

  map.fitBounds(boundsCombinados, { padding: [20, 20] });
}

// ─── 9. Mostrar datos resumidos
function generarDatosResumidos(data) {
  const totalEstablecimientos = [...new Set(data.map(e => e.CODIGO_RENIPRESS))].length;
  const totalPoblacion = data.reduce((sum, e) => sum + Number(e.NRO_POBLACION_ASIGNADA), 0);

  mostrarDatosResumidos(totalEstablecimientos, totalPoblacion);
}

function mostrarListadoEstablecimientos(data) {
  const panel = document.getElementById('panel-detalle');

  if (data.length === 0) {
    panel.innerHTML = `
      <div class="panel-card">
        <h2>Detalle del EESS</h2>
        <p class="panel-placeholder">No se encontraron establecimientos con los filtros seleccionados.</p>
      </div>`;
    limpiarMarcadores();
    return;
  }

  const establecimientoDistrito = data.reduce((acc, e) => {
    const distrito = e.DISTRITO;
    if (!acc[distrito]) acc[distrito] = [];
    acc[distrito].push(e);
    return acc;
  }, {});

  let html = `<div class="panel-card">
    <h2>Establecimientos <span class="badge-count">${data.length}</span></h2>
    <hr>`;
  
  Object.entries(establecimientoDistrito).sort(([a],[b]) => a.localeCompare(b)).forEach(([distrito, eess]) => {
    html += `
      <div class="listado-distrito">
        <p class="listado-distrito-nombre">${distrito} <span class="badge-count">${eess.length}</span></p>
        ${eess.sort((a,b) => a.IPRESS.localeCompare(b.IPRESS)).map(e => `
          <div class="listado-item" data-codigo="${e.CODIGO_RENIPRESS}">
            <span class="badge cat${e.CATEGORIA.replace('-','')} badge-sm">${e.CATEGORIA}</span>
            <span class="listado-nombre">${e.IPRESS}</span>
          </div>
        `).join('')}
      </div>`;
  });

  html += `</div>`;
  panel.innerHTML = html;

  panel.querySelectorAll('.listado-item').forEach(item => {
    item.addEventListener('click', () => {
      const codigo = item.dataset.codigo;
      const eess = data.find(e => e.CODIGO_RENIPRESS === codigo);
      if (!eess) return;

      const lat = parseFloat(eess.LATITUD);
      const lng = parseFloat(eess.LONGITUD);
      map.setView([lat, lng], 15);

      // Renderizar solo este establecimiento como marker
      limpiarMarcadores();
      renderMarcadores([eess]);

      // Busca el marker y abre su popup
      markersLayer.eachLayer(marker => {
        const pos = marker.getLatLng();
        if (Math.abs(pos.lat - lat) < 0.0001 && Math.abs(pos.lng - lng) < 0.0001) {
          marker.openPopup();
        }
      });

      mostrarPanel(eess);

      // Resalta el item seleccionado
      panel.querySelectorAll('.listado-item').forEach(i => i.classList.remove('listado-item--activo'));
      item.classList.add('listado-item--activo');
    });
  });
}

function deduplicar(data) {
  const vistos = new Set();
  return data.filter(e => {
    if (vistos.has(e.CODIGO_RENIPRESS)) return false;
    vistos.add(e.CODIGO_RENIPRESS);
    return true;
  });
}

// ─── Iniciar aplicación ───────────────────────────────────────────────
(async () => {
  initMap();
  initDropdowns();
  await loadGeoJSON();
  await loadEstablecimientos();
  initLeyenda();
  const dataUnica = deduplicar(todosLosEstablecimientos);
  mostrarListadoEstablecimientos(dataUnica);
})();