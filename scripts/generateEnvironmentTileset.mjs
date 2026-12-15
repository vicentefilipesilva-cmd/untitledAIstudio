import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const mapPath = join(scriptDirectory, '..', 'src', 'game', 'maps', 'oakhaven.tiled.json');
const map = JSON.parse(readFileSync(mapPath, 'utf8'));
const tileset = map.tilesets[0];
const tileSize = map.tilewidth;
const width = tileset.columns * tileSize;
const height = Math.ceil(tileset.tilecount / tileset.columns) * tileSize;
const pixels = new Uint8Array(width * height * 4);

const colors = {
  grass: ['#5b9b3b', '#4b8733', '#79ad4e', '#376b2c'],
  soil: ['#b58953', '#986b3c', '#d2a66b', '#704a2a'],
  stone: ['#838c8c', '#697575', '#b0b4a8', '#4f5b5b'],
  water: ['#286da3', '#1d5689', '#77b9d1', '#123f6e'],
  bark: ['#75451f', '#4c2b16', '#a96b35', '#321d12'],
  wood: ['#a47b4b', '#805a35', '#d0aa70', '#50361f'],
  roof: ['#43556a', '#303f52', '#708196', '#202c3b'],
  wall: ['#d3c4a0', '#ad9c78', '#eee0bd', '#55452f'],
  red: ['#8e2931', '#661c27', '#c85c4a', '#3b1620'],
  gold: ['#d7ad50', '#a57b2c', '#f4d781', '#67461c'],
  leaf: ['#477d34', '#315d2b', '#77a94a', '#244522'],
  blue: ['#4f83a8', '#315f82', '#9ac2ce', '#203e59']
};

const parseColor = color => [
  Number.parseInt(color.slice(1, 3), 16),
  Number.parseInt(color.slice(3, 5), 16),
  Number.parseInt(color.slice(5, 7), 16),
  255
];

const setPixel = (tileX, tileY, x, y, color) => {
  if (x < 0 || y < 0 || x >= tileSize || y >= tileSize) return;
  const index = ((tileY * tileSize + y) * width + tileX * tileSize + x) * 4;
  pixels.set(parseColor(color), index);
};

const rect = (tileX, tileY, x, y, w, h, color) => {
  for (let py = y; py < y + h; py++) {
    for (let px = x; px < x + w; px++) setPixel(tileX, tileY, px, py, color);
  }
};

const line = (tileX, tileY, x1, y1, x2, y2, color) => {
  const length = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
  for (let step = 0; step <= length; step++) {
    const ratio = length === 0 ? 0 : step / length;
    setPixel(tileX, tileY, Math.round(x1 + (x2 - x1) * ratio), Math.round(y1 + (y2 - y1) * ratio), color);
  }
};

const fillGround = (tileX, tileY, palette) => rect(tileX, tileY, 0, 0, tileSize, tileSize, palette[0]);

const drawGrass = (tileX, tileY, variant = false) => {
  const palette = colors.grass;
  fillGround(tileX, tileY, palette);
  for (let y = 1; y < tileSize; y++) {
    for (let x = 1; x < tileSize; x++) {
      const seed = (x * 29 + y * 43 + tileX * 13 + tileY * 7) % (variant ? 17 : 23);
      if (seed === 0) setPixel(tileX, tileY, x, y, palette[2]);
      else if (seed === 1) setPixel(tileX, tileY, x, y, palette[1]);
    }
  }
  rect(tileX, tileY, 0, 0, tileSize, 1, palette[3]);
};

const drawFlower = (tileX, tileY, x, y, petal) => {
  setPixel(tileX, tileY, x, y - 1, petal);
  setPixel(tileX, tileY, x - 1, y, petal);
  setPixel(tileX, tileY, x, y, colors.gold[1]);
  setPixel(tileX, tileY, x + 1, y, petal);
  setPixel(tileX, tileY, x, y + 1, petal);
  setPixel(tileX, tileY, x, y + 2, colors.grass[3]);
};

const drawCobble = (tileX, tileY) => {
  fillGround(tileX, tileY, colors.stone);
  for (let row = 0; row < 2; row++) {
    const y = row * 8;
    const offset = row % 2 ? 4 : 0;
    for (let x = offset; x < tileSize; x += 8) {
      rect(tileX, tileY, x + 1, y + 1, 6, 6, colors.stone[0]);
      line(tileX, tileY, x + 2, y + 2, x + 5, y + 2, colors.stone[2]);
      rect(tileX, tileY, x, y, 1, 8, colors.stone[3]);
      rect(tileX, tileY, x, y, 8, 1, colors.stone[3]);
    }
  }
};

const drawWater = (tileX, tileY) => {
  fillGround(tileX, tileY, colors.water);
  for (let row = 2; row < tileSize; row += 5) {
    const start = (row * 3 + tileX) % 8;
    line(tileX, tileY, start, row, start + 5, row, colors.water[2]);
    setPixel(tileX, tileY, start + 7, row + 1, colors.water[1]);
  }
  rect(tileX, tileY, 0, 0, tileSize, 1, colors.water[3]);
};

const drawTreeTrunk = (tileX, tileY) => {
  rect(tileX, tileY, 5, 4, 7, 12, colors.bark[0]);
  rect(tileX, tileY, 6, 5, 2, 10, colors.bark[2]);
  rect(tileX, tileY, 10, 4, 2, 12, colors.bark[1]);
  line(tileX, tileY, 7, 8, 10, 6, colors.bark[3]);
  rect(tileX, tileY, 4, 14, 9, 2, colors.bark[1]);
};

const drawCanopy = (tileX, tileY) => {
  rect(tileX, tileY, 2, 1, 12, 12, colors.leaf[1]);
  rect(tileX, tileY, 4, 0, 8, 13, colors.leaf[0]);
  rect(tileX, tileY, 5, 2, 4, 2, colors.leaf[2]);
  rect(tileX, tileY, 10, 4, 3, 2, colors.leaf[2]);
  rect(tileX, tileY, 3, 6, 2, 3, colors.leaf[3]);
  rect(tileX, tileY, 6, 10, 5, 2, colors.leaf[1]);
};

const drawTile = (tileX, tileY, tile) => {
  const symbol = tile.properties.find(property => property.name === 'character')?.value;
  const sprite = tile.properties.find(property => property.name === 'sprite')?.value;

  if (symbol === '.' && sprite === 'tile_grass_alt') {
    drawGrass(tileX, tileY, true);
    rect(tileX, tileY, 3, 5, 1, 2, colors.grass[2]);
    rect(tileX, tileY, 11, 10, 2, 1, colors.grass[3]);
    return;
  }
  if (symbol === '.') return drawGrass(tileX, tileY);
  if (symbol === 'F') {
    drawGrass(tileX, tileY);
    drawFlower(tileX, tileY, 5, 6, '#f4df8a');
    drawFlower(tileX, tileY, 11, 11, '#f7f0d7');
    return;
  }
  if (symbol === 'D') {
    fillGround(tileX, tileY, colors.soil);
    for (let i = 0; i < 16; i++) {
      const x = (i * 7 + tileX * 3) % 16;
      const y = (i * 11 + tileY * 5) % 16;
      setPixel(tileX, tileY, x, y, i % 2 ? colors.soil[2] : colors.soil[1]);
    }
    return;
  }
  if (symbol === 'C') return drawCobble(tileX, tileY);
  if (symbol === 'W') return drawWater(tileX, tileY);
  if (typeof symbol === 'string' && /^W[0-2]$/.test(symbol)) {
    drawWater(tileX, tileY);
    const phase = Number(symbol[1]);
    const waveX = (tileX * 3 + phase * 5) % 10;
    line(tileX, tileY, waveX, 5 + phase, waveX + 4, 5 + phase, colors.water[2]);
    return;
  }
  if (symbol === 'O') {
    fillGround(tileX, tileY, colors.wood);
    for (let y = 0; y < 16; y += 4) line(tileX, tileY, 0, y, 15, y, colors.wood[3]);
    line(tileX, tileY, 7, 1, 7, 3, colors.wood[2]);
    line(tileX, tileY, 11, 5, 11, 7, colors.wood[1]);
    return;
  }
  if (symbol === 'V') {
    fillGround(tileX, tileY, colors.red);
    rect(tileX, tileY, 2, 0, 1, 16, colors.gold[1]);
    rect(tileX, tileY, 13, 0, 1, 16, colors.gold[1]);
    for (let y = 2; y < 16; y += 5) rect(tileX, tileY, 7, y, 2, 2, colors.red[2]);
    return;
  }
  if (symbol === '=') {
    fillGround(tileX, tileY, colors.wood);
    rect(tileX, tileY, 0, 0, 16, 3, colors.wood[3]);
    rect(tileX, tileY, 0, 13, 16, 3, colors.wood[3]);
    for (let x = 1; x < 16; x += 4) {
      rect(tileX, tileY, x, 3, 2, 10, colors.wood[1]);
      line(tileX, tileY, x + 1, 4, x + 1, 12, colors.wood[2]);
    }
    return;
  }
  if (symbol === '~') return drawCanopy(tileX, tileY);
  if (symbol === 'T') return drawTreeTrunk(tileX, tileY);
  if (symbol === 'H') {
    rect(tileX, tileY, 0, 4, 16, 2, colors.wood[1]);
    rect(tileX, tileY, 0, 10, 16, 2, colors.wood[1]);
    for (let x = 1; x < 16; x += 5) {
      rect(tileX, tileY, x, 2, 2, 12, colors.wood[0]);
      rect(tileX, tileY, x, 3, 1, 9, colors.wood[2]);
    }
    return;
  }
  if (symbol === 'R') {
    rect(tileX, tileY, 0, 0, 16, 16, colors.roof[0]);
    for (let y = 2; y < 16; y += 4) {
      line(tileX, tileY, 0, y, 15, y, colors.roof[1]);
      for (let x = y % 8; x < 16; x += 8) rect(tileX, tileY, x, y + 1, 5, 1, colors.roof[2]);
    }
    rect(tileX, tileY, 0, 0, 16, 1, colors.roof[3]);
    return;
  }
  if (symbol === 'L' || symbol === 'I') {
    rect(tileX, tileY, 0, 0, 16, 16, colors.wall[0]);
    rect(tileX, tileY, 1, 1, 14, 14, colors.wall[2]);
    for (let x = 2; x < 16; x += 6) rect(tileX, tileY, x, 0, 2, 16, colors.wood[1]);
    rect(tileX, tileY, 0, 13, 16, 3, colors.wall[1]);
    if (symbol === 'I') {
      rect(tileX, tileY, 4, 3, 8, 8, colors.blue[1]);
      rect(tileX, tileY, 5, 4, 6, 6, colors.blue[2]);
      rect(tileX, tileY, 7, 3, 2, 8, colors.wood[1]);
      rect(tileX, tileY, 4, 6, 8, 2, colors.wood[1]);
    }
    return;
  }
  if (symbol === 'E') {
    rect(tileX, tileY, 3, 1, 10, 15, colors.wood[1]);
    rect(tileX, tileY, 5, 3, 6, 13, colors.wood[0]);
    rect(tileX, tileY, 7, 4, 1, 10, colors.wood[2]);
    setPixel(tileX, tileY, 10, 9, colors.gold[2]);
    return;
  }
  if (symbol === 'M') {
    rect(tileX, tileY, 0, 0, 16, 16, colors.stone[1]);
    for (let y = 1; y < 16; y += 5) {
      line(tileX, tileY, 0, y, 15, y, colors.stone[3]);
      for (let x = (y % 2) * 5; x < 16; x += 10) line(tileX, tileY, x, y, x, Math.min(15, y + 4), colors.stone[3]);
    }
    rect(tileX, tileY, 2, 2, 4, 1, colors.stone[2]);
    return;
  }
  if (symbol === 'S') {
    rect(tileX, tileY, 7, 8, 2, 8, colors.wood[1]);
    rect(tileX, tileY, 2, 2, 12, 7, colors.wood[0]);
    rect(tileX, tileY, 3, 3, 10, 5, colors.gold[2]);
    line(tileX, tileY, 5, 5, 10, 5, colors.wood[3]);
    return;
  }
  if (symbol === 'N') {
    rect(tileX, tileY, 7, 0, 2, 15, colors.gold[1]);
    rect(tileX, tileY, 3, 2, 10, 9, colors.red[0]);
    rect(tileX, tileY, 5, 4, 6, 5, colors.blue[1]);
    return;
  }
  if (symbol === 'P') {
    rect(tileX, tileY, 2, 1, 12, 14, colors.wall[3]);
    rect(tileX, tileY, 4, 3, 8, 10, colors.blue[1]);
    rect(tileX, tileY, 7, 3, 2, 10, colors.gold[1]);
    rect(tileX, tileY, 4, 7, 8, 2, colors.gold[1]);
    return;
  }
  if (symbol === 'K') {
    rect(tileX, tileY, 3, 3, 10, 12, colors.red[0]);
    rect(tileX, tileY, 2, 2, 3, 3, colors.gold[1]);
    rect(tileX, tileY, 11, 2, 3, 3, colors.gold[1]);
    rect(tileX, tileY, 6, 5, 4, 7, colors.gold[0]);
    return;
  }
  if (symbol === 'Y') {
    rect(tileX, tileY, 7, 4, 3, 11, colors.wood[1]);
    rect(tileX, tileY, 3, 2, 10, 4, colors.stone[0]);
    rect(tileX, tileY, 5, 1, 6, 2, colors.stone[2]);
    return;
  }
  if (symbol === 'A') {
    rect(tileX, tileY, 2, 9, 12, 6, colors.stone[1]);
    rect(tileX, tileY, 4, 6, 8, 4, colors.stone[0]);
    rect(tileX, tileY, 7, 2, 2, 7, colors.gold[0]);
    rect(tileX, tileY, 5, 4, 6, 2, colors.gold[2]);
    return;
  }
  if (symbol === 'G') {
    drawGrass(tileX, tileY);
    for (let y = 1; y < 16; y += 4) {
      line(tileX, tileY, 3, y, 12, y - 2, colors.leaf[1]);
      setPixel(tileX, tileY, 5, y - 1, colors.leaf[2]);
      setPixel(tileX, tileY, 10, y - 2, colors.leaf[0]);
    }
    return;
  }
  if (symbol === 'X') {
    drawGrass(tileX, tileY);
    rect(tileX, tileY, 2, 4, 12, 9, colors.stone[1]);
    rect(tileX, tileY, 4, 6, 8, 5, colors.water[1]);
    rect(tileX, tileY, 5, 7, 6, 2, colors.water[2]);
    rect(tileX, tileY, 6, 2, 4, 4, colors.stone[2]);
    return;
  }
  if (symbol === 'Z') {
    rect(tileX, tileY, 4, 3, 8, 12, colors.stone[1]);
    rect(tileX, tileY, 6, 1, 5, 12, colors.stone[0]);
    rect(tileX, tileY, 7, 4, 1, 4, colors.leaf[2]);
    rect(tileX, tileY, 3, 14, 10, 2, colors.stone[3]);
    return;
  }
  if (symbol === '?') {
    rect(tileX, tileY, 4, 5, 8, 11, colors.wall[0]);
    rect(tileX, tileY, 3, 3, 10, 3, colors.red[0]);
    rect(tileX, tileY, 6, 0, 4, 4, colors.gold[2]);
    rect(tileX, tileY, 7, 7, 2, 5, colors.blue[1]);
    return;
  }
  if (symbol === 'J') {
    rect(tileX, tileY, 2, 6, 12, 8, colors.wood[0]);
    rect(tileX, tileY, 1, 3, 14, 4, colors.red[0]);
    for (let x = 3; x < 14; x += 4) rect(tileX, tileY, x, 3, 2, 4, colors.gold[2]);
    rect(tileX, tileY, 4, 8, 8, 4, colors.gold[1]);
    return;
  }
  if (symbol === '!') {
    rect(tileX, tileY, 4, 5, 8, 11, colors.stone[1]);
    rect(tileX, tileY, 3, 2, 10, 4, colors.roof[0]);
    rect(tileX, tileY, 6, 0, 4, 4, colors.roof[2]);
    rect(tileX, tileY, 7, 7, 2, 4, colors.gold[2]);
    return;
  }
  if (symbol === 'B') {
    rect(tileX, tileY, 2, 3, 12, 12, colors.wood[1]);
    rect(tileX, tileY, 3, 6, 10, 8, colors.red[0]);
    rect(tileX, tileY, 3, 4, 5, 4, colors.wall[2]);
    return;
  }
  if (symbol === 'U') {
    rect(tileX, tileY, 2, 1, 12, 14, colors.wood[1]);
    rect(tileX, tileY, 4, 3, 8, 10, colors.wood[0]);
    for (let y = 4; y < 13; y += 3) rect(tileX, tileY, 4, y, 8, 1, colors.wood[3]);
    return;
  }
  if (symbol === 'Q') {
    rect(tileX, tileY, 3, 4, 10, 7, colors.wood[0]);
    rect(tileX, tileY, 5, 10, 2, 5, colors.wood[1]);
    rect(tileX, tileY, 9, 10, 2, 5, colors.wood[1]);
    line(tileX, tileY, 4, 5, 11, 5, colors.wood[2]);
    return;
  }

  const seed = Number.parseInt(String(symbol).codePointAt(0)?.toString() || '0', 10);
  rect(tileX, tileY, 2, 2, 12, 12, colors.stone[1]);
  for (let i = 0; i < 8; i++) {
    setPixel(tileX, tileY, 3 + ((seed + i * 7) % 10), 3 + ((seed + i * 11) % 10), colors.stone[2]);
  }
};

for (const tile of tileset.tiles) drawTile(tile.id % tileset.columns, Math.floor(tile.id / tileset.columns), tile);

const crcTable = Array.from({ length: 256 }, (_, value) => {
  let crc = value;
  for (let bit = 0; bit < 8; bit++) crc = (crc & 1) ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  return crc >>> 0;
});

const crc32 = buffer => {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

const chunk = (type, data) => {
  const name = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, checksum]);
};

const scanlines = Buffer.alloc((width * 4 + 1) * height);
for (let row = 0; row < height; row++) {
  const destination = row * (width * 4 + 1);
  scanlines[destination] = 0;
  scanlines.set(pixels.subarray(row * width * 4, (row + 1) * width * 4), destination + 1);
}

const header = Buffer.alloc(13);
header.writeUInt32BE(width, 0);
header.writeUInt32BE(height, 4);
header[8] = 8;
header[9] = 6;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', header),
  chunk('IDAT', deflateSync(scanlines)),
  chunk('IEND', Buffer.alloc(0))
]);

const output = join(dirname(mapPath), 'oakhaven-tiles.png');
writeFileSync(output, png);
console.log(`Generated ${output} (${width}x${height}, ${tileset.tilecount} tiles).`);
