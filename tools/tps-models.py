"""Compile the five existing game-art masters for the offline city renderer.

Run with Python + NumPy + Pillow. No Blender scene, chart or shared city
asset is modified. Regenerate after updating models-01/dist or its materials.
"""
import base64
import gzip
import json
from pathlib import Path

import numpy as np
from PIL import Image

PROJECT = Path(__file__).resolve().parent.parent
SOURCE = PROJECT.parent / 'models-01'
OUTPUT = PROJECT / 'game' / 'tps' / 'bank'
MOVING = {'02': 'LowerCase', '08': 'Magazine', '09': 'Magazine',
          '36': 'Magazine', '41': 'HeelTab'}
VERTEX = np.dtype([('p', '<3f'), ('n', '4b'), ('uv', '<2f'),
                   ('m', '<H'), ('g', '<H')])
TILES = json.loads((SOURCE / 'materials/tiles.json').read_text(encoding='utf-8'))
NAMES = ['plain', *TILES]
assert len(NAMES) == 8


def rows(a):
    """Byte-plane separation exposes small signed differences to deflate."""
    return np.ascontiguousarray(a).view('u1').reshape(-1, a.itemsize).T.tobytes()


def delta(a):
    return np.diff(a, prepend=a.dtype.type(0))


def encode(data):
    return base64.b64encode(gzip.compress(data, 9, mtime=0)).decode('ascii')


def export(code, paints):
    stem = SOURCE / 'dist' / code / code
    md = json.loads(stem.with_suffix('.json').read_text(encoding='utf-8'))
    raw = gzip.decompress(stem.with_suffix('.qmesh.gz').read_bytes())
    vertices = np.frombuffer(raw, VERTEX, count=md['vertices'])
    indices = np.frombuffer(raw, '<I', offset=vertices.nbytes)
    assert len(indices) == md['indices'] and VERTEX.itemsize == 28
    assert np.all(np.ptp(vertices['m'][indices.reshape(-1, 3)], axis=1) == 0)
    assert np.all(vertices['g'][1:] >= vertices['g'][:-1])

    # Keep each source part contiguous and addressable. Sort the detachable
    # part to the end so both meshes can reference disjoint typed-array views.
    ordered = sorted(enumerate(md['groups']), key=lambda it: it[1]['name'] == MOVING[code])
    assert ordered[-1][1]['name'] == MOVING[code]
    pieces, streams, starts = [], [], []
    base = 0
    sizes = []
    for which, part in ordered:
        n = part['count']
        chunk = indices[part['start']:part['start'] + n]
        assert np.all(vertices['g'][chunk] == which)
        lo, hi = int(chunk.min()), int(chunk.max()) + 1
        assert np.unique(chunk).size == hi - lo
        if part['name'] == MOVING[code]:
            sizes = [base, len(indices) - n]
            base = 0
        pieces.append(vertices[lo:hi])
        streams.append(chunk.astype('i4') - lo + base)
        starts.append([part['name'], hi - lo, n])
        base += hi - lo
    assert sum(len(v) for v in pieces) == len(vertices)
    v = np.concatenate(pieces)
    ii = np.concatenate(streams)
    packed = bytearray()
    lengths = []
    # Repeated values in the authored bevels and mirrored details are kept
    # once. Deltas are on exact float32 bit patterns, never quantized points.
    for component in v['p'].T:
        lut, refs = np.unique(component.view('<u4'), return_inverse=True)
        assert len(lut) <= 65535
        lengths.append(len(lut))
        packed.extend(rows(delta(lut)))
        packed.extend(rows(delta(refs.astype('<u2'))))
    packed.extend(v['n'].T.tobytes())

    palette = []
    for m in md['materials']:
        # G-buffer constants are identical to those used in the master room.
        t = NAMES.index(m['tile'])
        paint = [m['rough'], m['metal'], m['detail'], m['emit']]
        if paint not in paints:
            paints.append(paint)
        palette.append([*m['color'], paints.index(paint) * 8 + t,
                        TILES.get(m['tile'], {'period': .17})['period'] *
                        (4 if md['width'] > 2000 else 4.95)])
    assert len(palette) <= 256
    packed.extend(v['m'].astype('u1').tobytes())
    # The source unwrap has three planar charts. Recover *its chosen chart*
    # at each split corner, including hard seams on the narrowest bevels.
    # Reconstruction uses the source position in paint space (before posing).
    x, y, z = v['p'].T
    chart = np.stack((np.stack((-z, y)), np.stack((x, y)), np.stack((x, -z))))
    size = np.array(palette, dtype='f4')[v['m'], 4]
    uv = np.stack((v['uv'][:, 0], 1 - v['uv'][:, 1]))
    err = np.abs(chart / size - uv).max(1)
    assert err.min(0).max() < 2e-6
    packed.extend(err.argmin(0).astype('u1').tobytes())
    for ix in (ii[:sizes[1]], ii[sizes[1]:]):
        d = delta(ix)
        assert np.abs(d).max() < 32768
        packed.extend(rows(d.astype('<i2')))
    data = encode(packed)
    print(code, len(v), 'vertices', len(ii) // 3, 'triangles',
          len(starts), 'parts', len(base64.b64decode(data)), 'B')
    return dict(width=md['width'], height=md['height'], sizes=sizes,
                vertices=len(v), indices=len(ii), axes=lengths,
                parts=starts, paints=palette, data=data)


def grain():
    """Retain the 512-texel paint density without shipping seven full noise maps.

    Each chart holds a periodic 128x128 microtile from the generated surface.
    Overlap the outer texels with a translated copy for seamless mip sampling.
    Low-frequency AO and paint colour come from the master, never this atlas.
    """
    charts = []
    n, overlap = 128, 12
    w = (1 - np.cos(np.linspace(0, np.pi, overlap))) * .5
    for name in NAMES[1:]:
        path = SOURCE / 'materials' / (name + '-viewer.png')
        with Image.open(path) as im:
            assert im.size == (512, 512) and im.mode == 'RGBA'
            a = np.asarray(im).astype('f4')[160:160+n+overlap, 160:160+n+overlap]
        for _ in range(2):
            a[:overlap] = a[:overlap] * w[:, None, None] + a[n:] * (1-w[:, None, None])
            a = a[:n].transpose(1, 0, 2)
        charts.append(a.round().astype('u1'))
    # Split channels once for all seven finishes.
    return encode(np.stack(charts).transpose(0, 3, 1, 2).tobytes())


def main():
    OUTPUT.mkdir(exist_ok=True, parents=True)
    paints = []
    models = {key: export(key, paints) for key in MOVING}
    assert len(paints) <= 256
    atlas = grain()
    dst = OUTPUT / 'masters.js'
    with dst.open('w', encoding='ascii', newline='\n') as out:
        out.write('// Generated by tools/tps-models.py from the editable Qinglan game meshes.\n')
        for key, value in [('paints', paints), ('grain', atlas), ('masters', models)]:
            out.write('export const ' + key + '=' + json.dumps(value, separators=(',', ':')) + '\n')
    print('Paints', len(paints), 'texture', len(base64.b64decode(atlas)),
          'bytes. Total source', dst.stat().st_size)


if __name__ == '__main__':
    main()

