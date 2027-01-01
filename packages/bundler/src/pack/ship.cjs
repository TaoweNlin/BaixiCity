// Single-file offline HTML delivery for ArcForge 2.1.
// Packs CSS, HTML body, JS bundle, and deduplicated binary assets into one
// compressed program, optional stored media and bounded data pages, encoded
// as HTML-script-safe Base92 (13/14-bit variable packing) with integrity checksum
// and minimal-privilege Content Security Policy (zero network/CDN fetches).
'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const z = require('node:zlib');
const esbuild = require('esbuild');
const { expandLZ, checksum, MAX_PAYLOAD_BYTES } = require('./raw-lz.cjs');

// Every printable ASCII character except double quote (34), '<' (60), and
// backslash (92) is safe inside a double-quoted JS string inside <script>.
// Each pair encodes 13 bits; the 272 spare codes (92*92 - 8192) encode 14 bits.
const chars = Array.from({ length: 95 }, (_, j) => String.fromCharCode(j + 32))
  .filter(c => ![34, 60, 92].includes(c.charCodeAt(0)))
  .join('');
assert.equal(chars.length, 92);

function encode92(buf) {
  const out = Buffer.alloc(2 * Math.ceil((buf.length * 8) / 13));
  const table = Buffer.from(chars);
  let word = 0;
  let bits = 0;
  let j = 0;
  function write(code) {
    out[j++] = table[code % 92];
    out[j++] = table[(code / 92) | 0];
  }
  for (let i = 0; i < buf.length; i++) {
    word |= buf[i] << bits;
    bits += 8;
    if (bits >= 14) {
      const n = (word & 8191) < 272 ? 14 : 13;
      write(word & ((1 << n) - 1));
      bits -= n;
      word >>>= n;
    }
  }
  if (bits) write(word);
  return out.toString('ascii', 0, j);
}

function bytes92(s, table, size) {
  const out = new Uint8Array(size);
  const v = new Uint8Array(128);
  for (let k = 0; k < 92; k++) v[table.charCodeAt(k)] = k;
  let word = 0;
  let bits = 0;
  let j = 0;
  for (let i = 0; i < s.length; i += 2) {
    const code = v[s.charCodeAt(i)] + 92 * v[s.charCodeAt(i + 1)];
    word |= code << bits;
    bits += (code & 8191) < 272 ? 14 : 13;
    while (bits >= 8 && j < size) {
      out[j++] = word;
      bits -= 8;
      word >>>= 8;
    }
  }
  if (j !== size) throw Error('Truncated Base92 payload');
  return out;
}

async function inflateGzip(payload) {
  if (typeof DecompressionStream === 'undefined') {
    throw Error('DecompressionStream is required in this browser.');
  }
  const unzip = new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(unzip).arrayBuffer());
}

// Large code-generated archives are split into bounded, independent GZip
// members. Decode directly into the final ArrayBuffer. A corrupt member
// must not silently move an adjacent asset's boundary or the JS entry.
async function inflatePages(payload, table, size) {
  if (!Number.isSafeInteger(size) || size < 0 || size > 512 * 1024 * 1024 || !Array.isArray(table)) {
    throw Error('Invalid data member size');
  }
  let raw = 0, at = 0;
  for (const [n, bytes] of table) {
    if (!Number.isSafeInteger(n) || !Number.isSafeInteger(bytes) || n < 1 || bytes < 1 ||
        n > MAX_PAYLOAD_BYTES || bytes > MAX_PAYLOAD_BYTES + 65536) throw Error('Bad data member');
    raw += n;
    at += bytes;
  }
  if (at !== payload.length || raw !== size) throw Error('Truncated data members');
  const output = new Uint8Array(size);
  raw = 0; at = 0;
  // At most two native streams live simultaneously, including on mobile.
  async function one(input, offset, limit) {
    const reader = new Blob([input]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    try {
      for (;;) {
        const {value,done} = await reader.read();
        if (done) break;
        if (offset + value.length > limit) throw Error('Data member overflow');
        output.set(value, offset);
        offset += value.length;
      }
      if (offset !== limit) throw Error('Incomplete data member');
    } finally { reader.releaseLock(); }
  }
  for (let i=0; i<table.length; ) {
    const parts = [];
    for (let j=0; j<2 && i<table.length; j++,i++) {
      const [n, bytes] = table[i];
      parts.push(one(payload.subarray(at,at+bytes),raw,raw+n));
      raw += n;
      at += bytes;
    }
    await Promise.all(parts);
  }
  return output;
}

async function loadGame(text, alphabet, lengths) {
  const curtain = document.getElementById('preflight');
  const stream = document.currentScript;
  try {
    const [size, css, body, js, total, expected, files, stored = 0, parts = [], extra = 0, pages = 0] = lengths;
    // No executable content is allowed in the stored media area. The
    // decoder's independent 32 MiB dictionary/output guard stays intact.
    const prefix = total - stored - extra;
    const endCore = size - pages;
    if (!Number.isSafeInteger(pages) || pages < 0 || pages >= size ||
        !Number.isSafeInteger(extra) || extra < 0 || extra > total ||
        !Number.isSafeInteger(total) || !Number.isSafeInteger(size) || !Array.isArray(parts)) {
      throw Error('Invalid single-file data table');
    }
    if (!Number.isInteger(stored) || stored < 0 || stored > MAX_PAYLOAD_BYTES ||
        stored >= endCore || prefix < js || size > text.length || !(css <= body && body <= js)) {
      throw Error('Invalid single-file member table');
    }
    const payload = bytes92(text, alphabet, size);
    if (stream) stream.remove();
    const cut = endCore - stored;
    const [archive, data] = await Promise.all([
      inflatePages(payload.subarray(endCore), parts, extra),
      decodePayload(payload.subarray(0,cut), prefix, 3)
    ]);
    // Copy only the stored tail. A long-lived audio handle must not keep
    // the original compressed game program alive.
    const media = stored ? payload.slice(cut,endCore) : null;
    if (data.length !== prefix || checksum(data, media, archive) !== expected) {
      throw Error('Payload checksum mismatch. File may be corrupted.');
    }
    const utf = new TextDecoder();
    if (css > 0) {
      const style = document.createElement('style');
      style.textContent = utf.decode(data.subarray(0, css));
      document.head.append(style);
    }
    if (body > css) {
      const tpl = document.createElement('template');
      tpl.innerHTML = utf.decode(data.subarray(css, body));
      document.body.append(tpl.content);
    }
    const entry = document.createElement('script');
    entry.__assets = Object.create(null);
    for (const [key, offset, len] of files) {
      const from = js + offset;
      const end = from + len;
      const split = prefix + stored;
      if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(len) || from < js || len < 0 ||
          end > total || (from < prefix && end > prefix) || (from < split && end > split)) {
        throw Error('Bad binary asset span');
      }
      entry.__assets[key] = from >= split ? archive.subarray(from - split, end - split) : from >= prefix && media
        ? media.subarray(from - prefix, end - prefix)
        : data.subarray(from, end);
    }
    entry.textContent = utf.decode(data.subarray(body, js));
    let failed = false;
    const fail = ev => {
      failed = true;
      if (curtain) {
        const b = curtain.querySelector('b');
        const sm = curtain.querySelector('small');
        if (b) b.textContent = 'Startup Error';
        if (sm) sm.textContent = ev.message || 'Check WebGPU support and hardware acceleration';
      }
    };
    addEventListener('error', fail, { once: true });
    document.body.append(entry);
    removeEventListener('error', fail);
    delete entry.__assets;
    entry.remove();
    if (curtain && (!failed || document.getElementById('failure')?.hidden === false)) {
      requestAnimationFrame(() => requestAnimationFrame(() => curtain.remove()));
    }
  } catch (err) {
    if (curtain) {
      const b = curtain.querySelector('b');
      const sm = curtain.querySelector('small');
      if (b) b.textContent = 'Load Failed';
      if (sm) sm.textContent = err.message;
    }
    console.error(err);
  }
}

const escapeHTML = s => String(s).replace(/[&<>"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
const escapeJSON = s => JSON.stringify(s).replace(/</g, '\\u003c');

const splash = title => `<style id="af-startup">
html,body{background:#091322;margin:0}
#preflight{position:fixed;inset:0;background:radial-gradient(ellipse at 60% 20%,#1a3044,#09121e 68%);color:#f2f6fb;z-index:9999;display:grid;place-content:center;text-align:center;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
#preflight b{font-size:clamp(20px,4vw,48px);font-weight:800;letter-spacing:.08em}
#preflight span{height:3px;margin:14px auto;width:92%;max-width:320px;background:linear-gradient(90deg,#38bdf8 32%,#818cf8 32% 52%,#1e293b 52%);background-size:200% 100%;animation:afbar .9s ease-in-out infinite alternate}
#preflight small{font:600 12px/1.4 system-ui,sans-serif;color:#94a3b8;letter-spacing:.18em}
@keyframes afbar{from{background-position:88% 0}to{background-position:0 0}}
</style></head><body><div id="preflight"><b>${escapeHTML(title)}</b><span></span><small>ARCFORGE 2.0 / STARTING</small><noscript>JavaScript is required to run this offline application.</noscript></div>`;

function findPython() {
  const candidates = [];
  if (process.env.PYTHON) candidates.push(process.env.PYTHON);
  candidates.push('python', 'python3');
  for (const bin of candidates) {
    const r = spawnSync(bin, ['-c', 'import lzma;print("ok")'], {
      encoding: 'utf8',
      windowsHide: true
    });
    if (r.status === 0 && (r.stdout || '').trim() === 'ok') return bin;
  }
  return null;
}

// zlib stamps its host OS into each gzip header (byte 9). The game data
// is portable. Mark its source OS as unspecified for identical downloads
// from the Windows builder and the Linux Pages runner.
function gzipMember(input, level) {
  const member = z.gzipSync(input, { level });
  assert.equal(member[3] & 2, 0, 'Cannot modify a gzip header with a header CRC');
  member[9] = 255;
  return member;
}

function compressLZMA1(raw, pythonBin) {
  const script = [
    'import sys,lzma',
    'filters=[dict(id=lzma.FILTER_LZMA1,preset=6|lzma.PRESET_EXTREME,dict_size=1<<22,pb=0,lp=0,lc=3)]',
    'sys.stdout.buffer.write(lzma.compress(sys.stdin.buffer.read(),format=lzma.FORMAT_RAW,filters=filters))'
  ].join('\n');
  const r = spawnSync(pythonBin, ['-c', script], {
    input: raw,
    maxBuffer: Math.max(16000000, raw.length * 2),
    windowsHide: true
  });
  if (r.status === 0 && r.stdout && r.stdout.length > 0) return r.stdout;
  return null;
}

function buildCSP({ wasm = false, studio = false, worker = false } = {}) {
  const parts = [
    "default-src 'none'",
    'img-src data: blob:',
    'font-src data:',
    "style-src 'unsafe-inline'",
    `script-src 'unsafe-inline'${wasm ? " 'wasm-unsafe-eval'" : ''}`,
    'media-src data: blob:',
    "connect-src 'none'",
    "base-uri 'none'",
    "object-src 'none'"
  ];
  if (studio) parts.push('frame-src blob:');
  if (worker) parts.push('worker-src blob:');
  return parts.join('; ') + ';';
}

function packFile({
  title,
  body: html = '',
  css: style = '',
  source: js,
  assets = [],
  licence = '',
  project = {},
  gzip = false,
  lzma = false,
  version = '2.1.0',
  lang = 'en',
  icon = 'data:,',
  studio = false,
  worker = false
}) {
  if (gzip && lzma) throw Error('Cannot enable both --gzip and --lzma');
  const css = Buffer.from(style);
  const body = Buffer.from(String(html).trim().replace(/\n +/g, '\n'));
  const source = Buffer.from(js);
  const files = [];
  let offset = 0;

  // Deterministic ordering independent of esbuild parallel onLoad timing.
  const sortedAssets = [...assets].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const packedAssets = [], media = [];
  let stored = 0;
  for (const row of sortedAssets) {
    const data = row[1];
    // WebP/Opus etc. already have high entropy. A deterministic probe
    // avoids extensions, which are unavailable for hashed asset IDs.
    if (lzma && data.length >= 262144 && stored + data.length <= MAX_PAYLOAD_BYTES &&
        z.deflateRawSync(data, { level: 1 }).length >= data.length * 0.99) {
      stored += data.length;
      media.push(row);
    } else packedAssets.push(row);
  }
  // Keep the 32 MiB LZMA decoder guard. Move the largest non-code
  // members to individually decodable pages until the program fits.
  // The choice does not depend on plugin load order.
  const bulk = [];
  let coreTotal = css.length + body.length + source.length +
    packedAssets.reduce((n, row) => n + row[1].length, 0);
  if (coreTotal > MAX_PAYLOAD_BYTES) {
    const ranked = [...packedAssets].sort((a,b) => b[1].length - a[1].length);
    for (const row of ranked) {
      if (coreTotal <= MAX_PAYLOAD_BYTES || !row[1].length) break;
      packedAssets.splice(packedAssets.indexOf(row), 1);
      bulk.push(row);
      coreTotal -= row[1].length;
    }
  }
  const extra = bulk.reduce((n, row) => n + row[1].length, 0);
  if (extra > 512 * 1024 * 1024) throw Error('Large data members exceed 512 MiB per HTML package');
  const layout = packedAssets.concat(media,bulk);
  for (const [key, data] of layout) {
    files.push([key, offset, data.length]);
    offset += data.length;
  }

  const raw = Buffer.concat([css, body, source, ...layout.map(([, data]) => data)]);
  const prefix = raw.subarray(0, raw.length - stored - extra);
  const tailRaw = raw.subarray(prefix.length, prefix.length + stored);
  const dataRaw = raw.subarray(prefix.length + stored);
  const parts = [], dataMembers = [];
  let pages = 0;
  for (let i=0; i<dataRaw.length; i+=8388608) {
    const page = dataRaw.subarray(i,i+8388608);
    const zipped = gzipMember(page, 6);
    assert.ok(z.gunzipSync(zipped).equals(page),'Single-file data round-trip verification failed');
    parts.push([page.length,zipped.length]);
    dataMembers.push(zipped);
    pages += zipped.length;
  }
  const rawChecksum = checksum(raw);
  const rawSha256 = createHash('sha256').update(raw).digest('hex');

  let compressed = null;
  let decode = expandLZ;
  let codec = 'LZMA1';

  const tryLzma = !gzip && prefix.length <= MAX_PAYLOAD_BYTES && process.env.ARC_GZIP !== '1';
  if (tryLzma || lzma) {
    if (prefix.length > MAX_PAYLOAD_BYTES) {
      if (lzma) throw Error(`Payload (${prefix.length} B) exceeds LZMA1 limit (${MAX_PAYLOAD_BYTES} B)`);
    } else {
      const py = findPython();
      if (py) {
        compressed = compressLZMA1(prefix, py);
      } else if (lzma) {
        throw Error('LZMA1 compression requested (--lzma) but Python 3 with lzma module was not found');
      }
      if (!compressed && lzma) {
        throw Error('Python LZMA1 compression failed');
      }
    }
  }

  if (!compressed) {
    compressed = gzipMember(prefix, 9);
    decode = inflateGzip;
    codec = 'gzip';
  }

  const primary = compressed.length;
  if (stored || pages) compressed = Buffer.concat([compressed,tailRaw,...dataMembers]);
  const packText = encode92(compressed);
  const restored = bytes92(packText, chars, compressed.length);
  const back = codec === 'gzip' ? z.gunzipSync(restored.subarray(0,primary)) : Buffer.from(expandLZ(restored.subarray(0,primary), prefix.length, 3));
  assert.deepEqual(back, prefix, 'Single-HTML program round-trip verification failed');
  const tail = Buffer.from(restored.buffer,restored.byteOffset+primary,stored);
  assert.ok(tail.equals(tailRaw), 'Single-HTML media round-trip verification failed');
  assert.ok(compressed.equals(restored), 'Single-HTML Base92 member verification failed');
  assert.equal(checksum(back,tail,dataRaw),rawChecksum,'Joined member checksum mismatch');

  const table = [
    compressed.length,
    css.length,
    css.length + body.length,
    css.length + body.length + source.length,
    raw.length,
    rawChecksum,
    files,
    stored, parts, extra, pages
  ];

  const decoder = decode.toString().replace(decode.name, 'decodePayload');
  const bootstrapSrc = [
    `const MAX_PAYLOAD_BYTES = ${MAX_PAYLOAD_BYTES};`,
    decoder,
    checksum.toString(),
    bytes92.toString(),
    inflatePages.toString(),
    loadGame.toString(),
    'loadGame(DATA,CHARS,LENGTHS)'
  ].filter(Boolean).join('\n');

  const bootstrap = esbuild
    .transformSync(bootstrapSrc, {
      loader: 'js',
      minify: true,
      charset: 'utf8',
      target: 'es2020'
    })
    .code
    .replace('CHARS', () => JSON.stringify(chars))
    .replace('LENGTHS', () => JSON.stringify(table))
    .replace('DATA', () => JSON.stringify(packText));

  assert(!/<\/script/i.test(bootstrap), 'Bootstrap script must not contain </script');

  // Enable wasm-unsafe-eval only when an embedded asset has the Wasm magic header.
  // The native renderer can also carry a compiled kernel inline as
  // canonical base64. Require a literal Wasm v1 header and a Wasm call.
  const inlineWasm = /["'`]AGFzbQEAAA[A-D][A-Za-z0-9+/=]/.test(js) &&
    /\bWebAssembly\s*\.\s*(?:compile|instantiate|Module)\s*\(/.test(js);
  const wasm = inlineWasm || sortedAssets.some(([, d]) => d.length >= 8 && d.readUInt32LE(0) === 0x6d736100);
  const csp = buildCSP({ wasm, studio, worker });
  const head = [
    '<!doctype html>',
    `<html lang="${escapeHTML(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">`,
    '<meta name="theme-color" content="#091322">',
    `<meta name="generator" content="ArcForge2 ${escapeHTML(version)}">`,
    `<meta name="arcforge2-checksum" content="${rawChecksum}">`,
    `<meta name="arcforge2-sha256" content="${rawSha256}">`,
    `<meta http-equiv="Content-Security-Policy" content="${csp}">`,
    `<title>${escapeHTML(title)}</title><link rel="icon" href="${escapeHTML(icon)}">`
  ].join('\n');

  const settings = `<script type="application/json" id="arc-project">${escapeJSON(project)}</script>`;
  const licenceBlock = licence ? `<!--\n${licence.replaceAll('--', '- -')}\n-->\n` : '';
  const output = `${head}\n${splash(title)}\n${settings}\n${licenceBlock}<script>${bootstrap}</script></body></html>`;

  const stats = {
    css: css.length,
    body: body.length,
    program: source.length,
    assets: offset,
    raw: raw.length,
    checksum: rawChecksum,
    rawSha256,
    codec,
    encoding: 'base92',
    csp,
    wasm,
    worker,
    stored, storedAssets: media.length, coreBytes: prefix.length, corePacked: primary,
    dataPages:parts.length, dataBytes:extra, dataPacked:pages,
    packed: compressed.length,
    html: Buffer.byteLength(output)
  };
  return { output, stats };
}

module.exports = {
  packFile,
  chars,
  bytes92,
  encode92,
  escapeHTML,
  escapeJSON,
  buildCSP,
  findPython
};
