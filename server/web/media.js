// =====================================================================
//  Zdjęcia dodawane w panelu admina (np. galeria realizacji).
//  Pliki leżą w MongoDB GridFS (trwałe także na Railway), a opis każdego
//  pliku w kolekcji `media`. Publiczny adres: /media/<nazwa-pliku>.
// =====================================================================
import crypto from 'node:crypto';
import { insert, findOne, findAll, remove, saveFile, deleteFile, readFileStream, nowIso } from '../db/index.js';

export const MEDIA_MAX_BYTES = 8 * 1024 * 1024;
export const MEDIA_SRC_RE = /^\/media\/[a-z0-9-]+\.(jpg|png|webp)$/;
const NAME_RE = /^[a-z0-9-]+\.(jpg|png|webp)$/;

/** Rozpoznaje typ obrazu po zawartości pliku (nie po rozszerzeniu podanym przez przeglądarkę). */
export function sniffImage(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', mime: 'image/png' };
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  return null;
}

/** Zapisuje obraz i zwraca { id, src }. Rzuca Error z .status przy złych danych. */
export async function saveImage(buf, originalName = '') {
  const bad = (status, message) => Object.assign(new Error(message), { status });
  if (!buf.length) throw bad(422, 'Plik jest pusty.');
  if (buf.length > MEDIA_MAX_BYTES) throw bad(413, 'Zdjęcie jest za duże (maks. 8 MB).');
  const kind = sniffImage(buf);
  if (!kind) throw bad(422, 'Dozwolone są tylko zdjęcia JPG, PNG lub WebP.');
  const stored = `${crypto.randomUUID()}.${kind.ext}`;
  await saveFile(`media/${stored}`, buf, kind.mime);
  const row = await insert('media', { stored_as: stored, mime: kind.mime, size: buf.length, name: String(originalName).slice(0, 180), created_at: nowIso() });
  return { id: row.id, src: `/media/${stored}` };
}

/** Usuwa pliki, do których nie odwołuje się już żaden wpis (np. po usunięciu zdjęcia z realizacji). */
export async function releaseImages(srcs, stillUsed) {
  for (const src of new Set(srcs)) {
    if (!MEDIA_SRC_RE.test(src) || stillUsed.has(src)) continue;
    const stored = src.slice('/media/'.length);
    await deleteFile(`media/${stored}`).catch(() => {});
    await remove('media', { stored_as: stored });
  }
}

/** Wysyła obraz z GridFS. Zwraca false, gdy pliku nie ma (serwer odda wtedy 404). */
export async function streamImage(req, res, name) {
  if (!NAME_RE.test(name)) return false;
  const m = await findOne('media', { stored_as: name });
  if (!m) return false;
  const etag = `"${name}"`;
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, { ETag: etag }); res.end(); return true; }
  return new Promise((resolve) => {
    const stream = readFileStream(`media/${name}`);
    stream.once('error', () => { if (!res.headersSent) resolve(false); else { res.destroy(); resolve(true); } });
    stream.once('data', (chunk) => {
      res.writeHead(200, { 'Content-Type': m.mime, 'Content-Length': m.size, 'Cache-Control': 'public, max-age=31536000, immutable', ETag: etag });
      if (req.method === 'HEAD') { stream.destroy(); res.end(); resolve(true); return; }
      res.write(chunk);
      stream.pipe(res);
      stream.once('end', () => resolve(true));
    });
  });
}

export const allMedia = () => findAll('media');
