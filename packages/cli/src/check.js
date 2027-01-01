// Static project validation for `arcforge2 check <dir>`.
import fs from 'node:fs';
import path from 'node:path';
import {
  readProject,
  classifyAuthoringViolation,
  BANNED_WEBGL_SIGNATURES,
  BANNED_RENDER_PATH
} from '@arcforge2/bundler';
import { diagnostic, envelope } from './envelope.js';

const SOURCE_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.mts', '.cts']);
const IMPORT_SPEC_RE = /(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|require\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
const ABS_WINDOWS_ENGINE_RE = /[A-Za-z]:[\\/][^'"]*(?:ArcForge2|packages[\\/]|authoring[\\/])/i;

function walkSources(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkSources(full, files);
    else if (SOURCE_EXTS.has(path.extname(entry.name).toLowerCase())) files.push(full);
  }
  return files;
}

function stripComments(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

export function checkProject(dir) {
  const warnings = [];
  const errors = [];
  const targetDir = path.resolve(dir || '.');

  let project;
  try {
    project = readProject(targetDir);
  } catch (err) {
    return envelope('check', {
      ok: false,
      errors: [diagnostic('MANIFEST_INVALID', err.message, { path: targetDir })]
    });
  }

  if (!fs.existsSync(project.entry)) {
    errors.push(diagnostic('ENTRY_MISSING', `Entry file does not exist: ${project.entry}`, { path: project.entry }));
    return envelope('check', { ok: false, data: { id: project.publicData.id }, warnings, errors });
  }

  const files = walkSources(project.dir);
  for (const file of files) {
    const rel = path.relative(project.dir, file).replaceAll('\\', '/');
    const raw = fs.readFileSync(file, 'utf8');
    const code = stripComments(raw);

    let m;
    IMPORT_SPEC_RE.lastIndex = 0;
    while ((m = IMPORT_SPEC_RE.exec(code)) !== null) {
      const spec = m[1] || m[2] || m[3];
      if (!spec) continue;
      if (ABS_WINDOWS_ENGINE_RE.test(spec)) {
        errors.push(diagnostic('ABSOLUTE_ENGINE_PATH', `Absolute engine path "${spec}" forbidden in project source`, { path: rel }));
        continue;
      }
      if (/^(?:https?:)?\/\//i.test(spec)) {
        errors.push(diagnostic('EXTERNAL_IMPORT', `External URL import "${spec}" forbidden in offline project`, { path: rel }));
        continue;
      }
      const authoring = classifyAuthoringViolation(spec, '');
      if (authoring) {
        errors.push(diagnostic('AUTHORING_LEAK', authoring.detail, { path: rel }));
      }
      if (project.strictWebGPU && BANNED_RENDER_PATH.test(spec.replaceAll('\\', '/'))) {
        errors.push(diagnostic('WEBGL_IMPORT', `Forbidden non-WebGPU import "${spec}"`, { path: rel }));
      }
    }

    if (project.strictWebGPU) {
      for (const sig of BANNED_WEBGL_SIGNATURES) {
        if (sig.pattern.test(code)) {
          errors.push(diagnostic('WEBGL_SIGNATURE', `Forbidden WebGL/GLSL signature (${sig.name})`, { path: rel }));
        }
      }
    }
  }

  return envelope('check', {
    ok: errors.length === 0,
    data: {
      dir: project.dir,
      manifestKind: project.manifestKind,
      id: project.publicData.id,
      title: project.publicData.title,
      entry: project.entry,
      strictWebGPU: project.strictWebGPU,
      filesScanned: files.length
    },
    warnings,
    errors
  });
}
