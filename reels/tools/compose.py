#!/usr/bin/env python3
"""Builds the final reel (1080x1920) from a reel folder's config.json.

python3 tools/compose.py reels/reel-01

Layout (face at the bottom by default):
  content 1080 x top_h   (site recordings / Figma parts, from config "timeline")
  band    1080 x band_h  (black, word-by-word captions)
  face    1080 x face_h  (crop of the talking video, audio kept untouched)
"face_position": "top" puts the face first and the content last.
"""
import json, os, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
reel = os.path.abspath(sys.argv[1]); C = json.load(open(os.path.join(reel, 'config.json')))
P = lambda p: p if os.path.isabs(p) else os.path.join(reel, p)
DUR, TOP, BAND, FACE = C['duration'], C.get('top_h', 760), C.get('band_h', 160), C.get('face_h', 1000)
assert TOP + BAND + FACE == 1920
work = tempfile.mkdtemp(prefix='reel-')

# 1) content track: each item = [file, first_frame, end_frame, out_start, out_end]
inputs, f = [], []
for i, (src, a, b, o0, o1) in enumerate(C['timeline']):
    inputs += ['-i', P(src)]; d = o1 - o0
    f.append(f"[{i}:v]trim=start_frame={a}:end_frame={b},setpts=(PTS-STARTPTS)*{d/((b-a)/30):.5f},fps=30,"
             f"scale=1080:{TOP},setsar=1,trim=duration={d:.3f}[t{i}]")
n = len(C['timeline'])
f.append(''.join(f'[t{i}]' for i in range(n)) + f'concat=n={n}:v=1:a=0[top]')

# 2) caption band: words appear one by one inside each chunk
chunks = json.load(open(P(C['captions'])))
items, seq, t = [{'html': '', 'out': f'{work}/blank.png'}], [], 0.0
for ci, c in enumerate(chunks):
    ws = c['words']
    for k, w in enumerate(ws):
        s = w['s']; e = ws[k + 1]['s'] if k + 1 < len(ws) else c['end']
        html = ' '.join(x['w'] for x in ws[:k + 1]) + ' ' + ' '.join(f'<span class="h">{x["w"]}</span>' for x in ws[k + 1:])
        out = f'{work}/c{ci:03d}_{k:02d}.png'; items.append({'html': html, 'out': out})
        if s > t + .02: seq.append((items[0]['out'], s - t))
        seq.append((out, e - s)); t = e
if t < DUR: seq.append((items[0]['out'], DUR - t))
json.dump(items, open(f'{work}/list.json', 'w'), ensure_ascii=False)
subprocess.run(['node', f'{HERE}/captions.js', f'{work}/list.json', str(BAND)], check=True)
with open(f'{work}/band.txt', 'w') as fh:
    for p, d in seq: fh.write(f"file '{p}'\nduration {max(d, .034):.3f}\n")
    fh.write(f"file '{seq[-1][0]}'\n")
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', f'{work}/band.txt',
                '-vf', 'fps=30,format=yuv420p', '-t', str(DUR), '-c:v', 'libx264', '-crf', '16', f'{work}/band.mp4'], check=True)

# 3) stack + keep the original audio exactly as recorded (no added sound effects)
inputs += ['-i', f'{work}/band.mp4', '-i', P(C['face_video'])]
f.append(f'[{n}:v]setsar=1[band]')
f.append(f"[{n+1}:v]crop=1080:{FACE}:0:{C.get('face_crop_y', 330)},setsar=1[face]")
order = '[face][band][top]' if C.get('face_position') == 'top' else '[top][band][face]'
f.append(order + 'vstack=3,format=yuv420p[v]')
out = P(C.get('output', 'out/reel.mp4')); os.makedirs(os.path.dirname(out), exist_ok=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error'] + inputs + ['-filter_complex', ';'.join(f), '-map', '[v]', '-map', f'{n+1}:a',
                '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-maxrate', '2.4M', '-bufsize', '4.8M', '-c:a', 'copy',
                '-t', str(DUR), '-movflags', '+faststart', out], check=True)
print(out)
