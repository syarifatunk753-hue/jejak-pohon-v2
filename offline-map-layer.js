import L from 'leaflet';

const BANDUNG_CENTER = { lat: -6.9015, lng: 107.6135 };

const PARKS = [
  { name: 'Taman Ganesha', lat: -6.8898, lng: 107.6108, meters: 190, color: '#C4D8B2' },
  { name: 'Babakan Siliwangi', lat: -6.8836, lng: 107.6077, meters: 250, color: '#B8D0A8' },
  { name: 'Taman Lansia', lat: -6.9008, lng: 107.6189, meters: 140, color: '#C9DCB8' },
  { name: 'Taman Tegallega', lat: -6.9266, lng: 107.6078, meters: 250, color: '#BFD5AE' },
  { name: 'Alun-alun Bandung', label: 'Alun-alun', lat: -6.9213, lng: 107.6073, meters: 150, color: '#C7DAB5', plaza: true },
  { name: 'Taman Cilaki', lat: -6.8752, lng: 107.6064, meters: 120, color: '#C9DCB8' },
  { name: 'Taman Pramuka', lat: -6.9128, lng: 107.6305, meters: 160, color: '#C4D8B2' },
  { name: 'Lapangan Gasibu', label: 'Gasibu', lat: -6.8906, lng: 107.6206, meters: 165, color: '#D2DFC0' },
  { name: 'Taman Balai Kota', label: 'Balai Kota', lat: -6.9124, lng: 107.6106, meters: 85, color: '#C9DCB8' },
];

const ROADS = [
  {
    name: 'Jl. Ir. H. Juanda',
    kind: 'main',
    label: { lat: -6.8942, lng: 107.6158, minZoom: 15 },
    points: [
      [-6.8735, 107.6118],
      [-6.881, 107.6132],
      [-6.889, 107.6145],
      [-6.896, 107.6154],
      [-6.9025, 107.6165],
      [-6.9075, 107.6182],
    ],
  },
  {
    name: 'Jl. Setiabudi',
    kind: 'main',
    label: { lat: -6.8818, lng: 107.5988, minZoom: 15 },
    points: [
      [-6.869, 107.5938],
      [-6.877, 107.597],
      [-6.885, 107.6002],
      [-6.892, 107.6028],
      [-6.8975, 107.6048],
      [-6.902, 107.6062],
    ],
  },
  {
    name: 'Jl. Cihampelas',
    kind: 'main',
    label: { lat: -6.8978, lng: 107.6046, minZoom: 16 },
    points: [
      [-6.891, 107.604],
      [-6.896, 107.6038],
      [-6.901, 107.6048],
      [-6.906, 107.6068],
    ],
  },
  {
    name: 'Jl. Siliwangi',
    kind: 'secondary',
    points: [
      [-6.8852, 107.6028],
      [-6.888, 107.6068],
      [-6.8898, 107.6106],
      [-6.8898, 107.6142],
    ],
  },
  {
    name: 'Jl. Asia Afrika',
    kind: 'main',
    label: { lat: -6.9222, lng: 107.6142, minZoom: 15 },
    points: [
      [-6.9206, 107.6028],
      [-6.9214, 107.6088],
      [-6.9222, 107.6142],
      [-6.9238, 107.6198],
      [-6.9256, 107.6255],
    ],
  },
  {
    name: 'Jl. Jend. Sudirman',
    kind: 'main',
    label: { lat: -6.8955, lng: 107.5912, minZoom: 15 },
    points: [
      [-6.8868, 107.5808],
      [-6.8918, 107.5868],
      [-6.897, 107.5928],
      [-6.9008, 107.5988],
      [-6.902, 107.6045],
    ],
  },
  {
    name: 'Jl. Gatot Subroto',
    kind: 'main',
    label: { lat: -6.9215, lng: 107.6298, minZoom: 15 },
    points: [
      [-6.9048, 107.6265],
      [-6.9125, 107.6274],
      [-6.9205, 107.6288],
      [-6.9278, 107.6312],
      [-6.934, 107.6352],
    ],
  },
  {
    name: 'Jl. Soekarno-Hatta',
    kind: 'main',
    label: { lat: -6.9412, lng: 107.638, minZoom: 15 },
    points: [
      [-6.9384, 107.6195],
      [-6.94, 107.63],
      [-6.9415, 107.641],
      [-6.9432, 107.653],
    ],
  },
  {
    name: 'Jl. PHH. Mustofa',
    kind: 'main',
    label: { lat: -6.9028, lng: 107.6412, minZoom: 15 },
    points: [
      [-6.8962, 107.6325],
      [-6.901, 107.6388],
      [-6.9065, 107.644],
      [-6.912, 107.6488],
    ],
  },
  {
    name: 'Jl. Braga',
    kind: 'secondary',
    label: { lat: -6.916, lng: 107.6092, minZoom: 16 },
    points: [
      [-6.9108, 107.6078],
      [-6.915, 107.6088],
      [-6.9188, 107.6096],
      [-6.9212, 107.6102],
    ],
  },
  {
    name: 'Jl. Merdeka',
    kind: 'secondary',
    label: { lat: -6.916, lng: 107.6132, minZoom: 16 },
    points: [
      [-6.9166, 107.6045],
      [-6.9162, 107.61],
      [-6.9157, 107.616],
      [-6.9152, 107.621],
    ],
  },
  {
    name: 'Jl. Dipatiukur',
    kind: 'secondary',
    label: { lat: -6.8988, lng: 107.6255, minZoom: 15 },
    points: [
      [-6.8928, 107.6178],
      [-6.8962, 107.6218],
      [-6.9, 107.6265],
      [-6.9038, 107.6315],
    ],
  },
  {
    name: 'Jl. Cikapayang',
    kind: 'secondary',
    label: { lat: -6.9005, lng: 107.63, minZoom: 16 },
    points: [
      [-6.8948, 107.6168],
      [-6.8978, 107.6198],
      [-6.901, 107.6226],
      [-6.9052, 107.624],
    ],
  },
  {
    name: 'Jl. Terusan Jakarta',
    kind: 'secondary',
    label: { lat: -6.912, lng: 107.648, minZoom: 16 },
    points: [
      [-6.9078, 107.6378],
      [-6.9115, 107.6448],
      [-6.9152, 107.6525],
    ],
  },
  {
    name: 'Jl. Sunda',
    kind: 'secondary',
    points: [
      [-6.9068, 107.6068],
      [-6.9112, 107.6085],
      [-6.9152, 107.6102],
    ],
  },
];

const RIVER = [
  [-6.868, 107.625],
  [-6.876, 107.6208],
  [-6.883, 107.6182],
  [-6.89, 107.6188],
  [-6.897, 107.6212],
  [-6.9045, 107.6198],
  [-6.912, 107.6162],
  [-6.92, 107.6136],
  [-6.9285, 107.6158],
  [-6.937, 107.6215],
];

const METERS_PER_PIXEL_AT_EQUATOR = 156543.03392;

function roundedRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function traceSmoothLine(context, points) {
  if (points.length === 0) return;
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  if (points.length === 1) return;
  if (points.length === 2) {
    context.lineTo(points[1][0], points[1][1]);
    return;
  }
  for (let index = 1; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    const midX = (current[0] + next[0]) / 2;
    const midY = (current[1] + next[1]) / 2;
    context.quadraticCurveTo(current[0], current[1], midX, midY);
  }
  const last = points[points.length - 1];
  context.lineTo(last[0], last[1]);
}

function drawLabel(context, text, x, y, { fontSize = 10, color = '#625746', weight = 700, uppercase = false } = {}) {
  const label = uppercase ? text.toUpperCase() : text;
  context.save();
  context.font = `${weight} ${fontSize}px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const metrics = context.measureText(label);
  const paddingX = 5;
  const height = fontSize + 7;
  const width = metrics.width + paddingX * 2;
  roundedRect(context, x - width / 2, y - height / 2, width, height, height / 2);
  context.fillStyle = 'rgba(248, 243, 232, 0.84)';
  context.fill();
  context.fillStyle = color;
  context.fillText(label, x, y + 0.5);
  context.restore();
}

function drawParks(context, coords, zoom, toPoint, metersPerPixel) {
  PARKS.forEach((park, parkIndex) => {
    const [x, y] = toPoint(park.lat, park.lng);
    const radius = Math.min(72, Math.max(5, park.meters / metersPerPixel));
    if (x + radius * 2 < -30 || x - radius * 2 > 286 || y + radius * 2 < -30 || y - radius * 2 > 286) {
      return;
    }

    context.save();
    context.fillStyle = park.color;
    context.beginPath();
    context.arc(x, y, radius * 0.78, 0, Math.PI * 2);
    for (let lobe = 0; lobe < 6; lobe += 1) {
      const angle = (Math.PI * 2 * lobe) / 6 + parkIndex * 0.7;
      const distance = radius * 0.54;
      context.moveTo(x + Math.cos(angle) * distance + radius * 0.5, y + Math.sin(angle) * distance);
      context.arc(
        x + Math.cos(angle) * distance,
        y + Math.sin(angle) * distance,
        radius * 0.5,
        0,
        Math.PI * 2,
      );
    }
    context.fill();

    if (park.plaza && radius > 9) {
      context.fillStyle = '#EBE1CC';
      roundedRect(context, x - radius * 0.42, y - radius * 0.3, radius * 0.84, radius * 0.6, radius * 0.08);
      context.fill();
      context.strokeStyle = 'rgba(160, 140, 104, 0.5)';
      context.lineWidth = 1;
      context.stroke();
    }

    if (radius > 9) {
      context.fillStyle = 'rgba(47, 92, 62, 0.3)';
      const dotCount = radius > 26 ? 11 : 6;
      for (let dot = 0; dot < dotCount; dot += 1) {
        const angle = dot * 2.399 + parkIndex;
        const distance = radius * (0.25 + ((dot * 37) % 50) / 100);
        const dotX = x + Math.cos(angle) * distance;
        const dotY = y + Math.sin(angle) * distance;
        context.beginPath();
        context.arc(dotX, dotY, Math.max(1.2, radius * 0.055), 0, Math.PI * 2);
        context.fill();
      }
    }
    context.restore();

    if (zoom >= 14 && radius > 7) {
      drawLabel(context, park.label ?? park.name, x, y, {
        fontSize: zoom >= 16 ? 11 : 9.5,
        color: '#3F6349',
      });
    }
  });
}

function drawRiver(context, zoom, toPoint) {
  const points = RIVER.map(([lat, lng]) => toPoint(lat, lng));
  const width = Math.max(3, 4.6 * Math.min(1.9, 0.72 + (zoom - 13) * 0.24));

  context.save();
  context.lineCap = 'round';
  context.lineJoin = 'round';
  traceSmoothLine(context, points);
  context.strokeStyle = 'rgba(151, 190, 191, 0.9)';
  context.lineWidth = width + 2.4;
  context.stroke();
  traceSmoothLine(context, points);
  context.strokeStyle = '#C3DDDC';
  context.lineWidth = width;
  context.stroke();
  context.restore();
}

function drawRoads(context, zoom, toPoint) {
  const scale = Math.min(2.1, Math.max(0.62, 0.86 + (zoom - 13) * 0.26));
  const secondaryRoads = ROADS.filter((road) => road.kind === 'secondary');
  const mainRoads = ROADS.filter((road) => road.kind === 'main');

  const strokeRoad = (road) => {
    const points = road.points.map(([lat, lng]) => toPoint(lat, lng));
    const width = (road.kind === 'main' ? 6.4 : 4.2) * scale;

    traceSmoothLine(context, points);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = road.kind === 'main' ? '#D2C5AD' : '#D9CEB9';
    context.lineWidth = width + 3;
    context.stroke();

    traceSmoothLine(context, points);
    context.strokeStyle = road.kind === 'main' ? '#FFFDF7' : '#FBF7EE';
    context.lineWidth = width;
    context.stroke();

    if (road.kind === 'main' && zoom >= 15) {
      traceSmoothLine(context, points);
      context.setLineDash([width * 0.9, width * 1.2]);
      context.strokeStyle = 'rgba(211, 192, 158, 0.85)';
      context.lineWidth = Math.max(1, width * 0.14);
      context.stroke();
      context.setLineDash([]);
    }
  };

  secondaryRoads.forEach(strokeRoad);
  mainRoads.forEach(strokeRoad);

  if (zoom >= 15) {
    ROADS.forEach((road) => {
      if (!road.label || zoom < road.label.minZoom) return;
      const [x, y] = toPoint(road.label.lat, road.label.lng);
      if (x < -90 || x > 346 || y < -20 || y > 276) return;
      drawLabel(context, road.name, x, y, {
        fontSize: zoom >= 16 ? 10 : 9.5,
        color: '#75654F',
        weight: 600,
      });
    });
  }
}

function drawTile(context, coords) {
  const zoom = coords.z;
  const tileSize = 256;
  const originX = coords.x * tileSize;
  const originY = coords.y * tileSize;
  const crs = L.CRS.EPSG3857;

  const toPoint = (lat, lng) => {
    const point = crs.latLngToPoint(L.latLng(lat, lng), zoom);
    return [point.x - originX, point.y - originY];
  };

  const metersPerPixel =
    (METERS_PER_PIXEL_AT_EQUATOR * Math.cos((BANDUNG_CENTER.lat * Math.PI) / 180)) /
    Math.pow(2, zoom);

  context.fillStyle = '#F2ECDF';
  context.fillRect(0, 0, tileSize, tileSize);

  // Grid halus yang konsisten antar-tile.
  context.save();
  context.strokeStyle = 'rgba(125, 110, 86, 0.055)';
  context.lineWidth = 1;
  for (let offset = 0; offset <= tileSize; offset += 64) {
    context.beginPath();
    context.moveTo(offset + 0.5, 0);
    context.lineTo(offset + 0.5, tileSize);
    context.moveTo(0, offset + 0.5);
    context.lineTo(tileSize, offset + 0.5);
    context.stroke();
  }
  context.restore();

  if (zoom <= 12) {
    const [cityX, cityY] = toPoint(BANDUNG_CENTER.lat, BANDUNG_CENTER.lng);
    if (cityX > -220 && cityX < 476 && cityY > -40 && cityY < 296) {
      drawLabel(context, 'Kota Bandung', cityX, cityY, {
        fontSize: zoom <= 11 ? 15 : 18,
        color: '#4F7459',
        weight: 800,
        uppercase: true,
      });
    }
  }

  drawParks(context, coords, zoom, toPoint, metersPerPixel);
  drawRiver(context, zoom, toPoint);
  drawRoads(context, zoom, toPoint);
}

/**
 * Layer peta ilustrasi yang digambar di canvas lokal. Berfungsi sebagai
 * layer peta digital alternatif tanpa jaringan (dan fallback tile online).
 */
export function createOfflineIllustrationLayer(options = {}) {
  const IllustrationLayer = L.GridLayer.extend({
    createTile(coords, done) {
      const tile = L.DomUtil.create('canvas', 'leaflet-tile');
      const pixelRatio = 2;
      const size = 256;
      tile.width = size * pixelRatio;
      tile.height = size * pixelRatio;

      const context = tile.getContext('2d');
      if (!context) {
        window.setTimeout(() => done(null, tile), 0);
        return tile;
      }

      context.scale(pixelRatio, pixelRatio);
      try {
        drawTile(context, coords);
      } catch (error) {
        console.error('Gagal menggambar tile ilustrasi:', error);
      }

      window.setTimeout(() => done(null, tile), 0);
      return tile;
    },
  });

  return new IllustrationLayer({
    minZoom: 11,
    maxZoom: 19,
    attribution:
      'Ilustrasi peta lokal Jejak Pohon &middot; jalan, taman, dan sungai digambar secara ilustratif',
    ...options,
  });
}
