// Genera imágenes provisionales (degradado ámbar) con los nombres finales de assets/images.
// Reemplazalas por las ilustraciones reales generadas con los prompts de docs/PROMPTS-IMAGENES.md.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mezcla = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

function png(ancho, alto, pixel) {
  const crudo = Buffer.alloc((ancho * 4 + 1) * alto);
  for (let y = 0; y < alto; y++) {
    const base = y * (ancho * 4 + 1);
    for (let x = 0; x < ancho; x++) {
      const [r, g, b] = pixel(x / ancho, y / alto);
      crudo.set([r, g, b, 255], base + 1 + x * 4);
    }
  }
  const chunk = (tipo, datos) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(datos.length);
    const cuerpo = Buffer.concat([Buffer.from(tipo), datos]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(cuerpo) >>> 0);
    return Buffer.concat([len, cuerpo, crc]);
  };
  const cab = Buffer.alloc(13);
  cab.writeUInt32BE(ancho, 0);
  cab.writeUInt32BE(alto, 4);
  cab.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', cab),
    chunk('IDAT', zlib.deflateSync(crudo)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const OSCURO = hex('#b45309');
const PRIMARIO = hex('#f59e0b');
const CLARO = hex('#fde68a');
const FONDO = hex('#f8fafc');

const hero = (x, y) => {
  const diagonal = (x * 0.35 + y * 0.65);
  const base = diagonal < 0.5 ? mezcla(OSCURO, PRIMARIO, diagonal / 0.5) : mezcla(PRIMARIO, CLARO, (diagonal - 0.5) / 0.5);
  const desvanece = Math.max(0, (y - 0.8) / 0.2);
  return mezcla(base, FONDO, desvanece);
};

const salida = path.join(__dirname, '..', 'assets', 'images');
const archivos = {
  'login-hero.png': [540, 450, hero],
  'home-hero.png': [540, 310, hero],
};
for (const [nombre, [w, h, f]] of Object.entries(archivos)) {
  fs.writeFileSync(path.join(salida, nombre), png(w, h, f));
  console.log('creado', nombre);
}
