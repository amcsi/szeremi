// Removes EXIF, XMP, ICC, IPTC and comment segments from JPEGs without re-encoding the image data.
// Usage: node scripts/strip-jpeg-metadata.mjs <file.jpg>...  (rewrites each file in place)
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const SOI = 0xd8;
const SOS = 0xda;
const APP0 = 0xe0;
const COM = 0xfe;

/** The marker segments before the scan data, as { marker, start, end } byte ranges. */
export function jpegSegments(buf) {
  if (buf[0] !== 0xff || buf[1] !== SOI) throw new Error('not a JPEG (no SOI marker)');
  const segments = [];
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) throw new Error(`expected a marker at byte ${i}`);
    while (buf[i] === 0xff) i++; // fill bytes
    const marker = buf[i];
    const start = i - 1;
    if (marker === SOS) return { segments, scanStart: start };
    const end = i + 1 + buf.readUInt16BE(i + 1);
    segments.push({ marker, start, end });
    i = end;
  }
  throw new Error('no SOS marker');
}

/** APP1..APP15 (EXIF, XMP, ICC, IPTC, ...) and COM segments carry metadata, not pixels. */
const isMetadata = (marker) => (marker > APP0 && marker <= 0xef) || marker === COM;

export function stripJpegMetadata(buf) {
  const { segments, scanStart } = jpegSegments(buf);
  const kept = segments.filter((s) => !isMetadata(s.marker)).map((s) => buf.subarray(s.start, s.end));
  return Buffer.concat([buf.subarray(0, 2), ...kept, buf.subarray(scanStart)]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const file of process.argv.slice(2)) {
    const before = readFileSync(file);
    const after = stripJpegMetadata(before);
    writeFileSync(file, after);
    console.log(`${file}: ${before.length} -> ${after.length} bytes`);
  }
}
