// Minimal programmatic example: pack a tiny WebGPU-ready script into a single HTML file.
import { packFile, scanHtmlExternalUrls } from '../src/index.js';

const { output, stats } = packFile({
  title: 'ArcForge2 Bundler Minimal',
  project: { id: 'minimal', title: 'ArcForge2 Bundler Minimal', engine: '2.1.0' },
  source: 'console.log("ArcForge 2.1 offline single-HTML ready");',
  gzip: true
});

console.log({
  codec: stats.codec,
  htmlBytes: stats.html,
  checksum: stats.checksum,
  csp: stats.csp,
  externalUrls: scanHtmlExternalUrls(output).length
});
