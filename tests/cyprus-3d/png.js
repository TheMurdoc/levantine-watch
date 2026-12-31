// Small pictures for the tests, written by hand as PNG files: `rgba` with a colour for each pixel, `table` with a colour table and its transparency, as NASA GIBS sends its snow tiles.
const zlib = require('zlib');
const CRC = Array.from({length: 256}, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const part = (type, body) => { const head = Buffer.alloc(8), tail = Buffer.alloc(4); head.writeUInt32BE(body.length); head.write(type, 4, 'latin1'); tail.writeUInt32BE(crc(Buffer.concat([head.subarray(4), body]))); return Buffer.concat([head, body, tail]); };
const file = (w, h, kind, parts, rows) => { const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = kind;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), ...parts, part('IDAT', zlib.deflateSync(rows)), part('IEND', Buffer.alloc(0))]); };
// at(x, y) gives [red, green, blue, opacity], each 0 to 255
exports.rgba = (w, h, at) => { const rows = Buffer.alloc(h * (w * 4 + 1)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) rows.set(at(x, y), y * (w * 4 + 1) + 1 + x * 4); return file(w, h, 6, [], rows); };
// colours: [[red, green, blue, opacity], ...], up to 256; at(x, y) gives the number of a colour. Every second row is written as the difference to its left neighbour, as real files often are
exports.table = (w, h, colours, at) => {
  const rows = Buffer.alloc(h * (w + 1));
  for (let y = 0; y < h; y++) { const sub = y % 2; rows[y * (w + 1)] = sub; let left = 0; for (let x = 0; x < w; x++) { const v = at(x, y); rows[y * (w + 1) + 1 + x] = sub ? (v - left) & 255 : v; left = v; } }
  return file(w, h, 3, [part('PLTE', Buffer.from(colours.flatMap(c => c.slice(0, 3)))), part('tRNS', Buffer.from(colours.map(c => c[3])))], rows);
};
