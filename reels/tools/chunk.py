#!/usr/bin/env python3
"""Fix misheard words and group them into short caption chunks (max 4 words).

python3 tools/chunk.py <transcript.json> <fixes.json> <captions.json>
  --list   print every word with its index first, to write fixes.json

fixes.json: {"<word index>": "correct word"  |  null to drop the word}
"""
import json, re, sys
tr, fixes_f, out = sys.argv[1:4]
W = [{'w': w['w'].strip(), 's': w['s'], 'e': w['e']} for s in json.load(open(tr)) for w in s['words']]
if '--list' in sys.argv:
    print(' '.join(f"{i}:{w['w']}" for i, w in enumerate(W))); sys.exit()
fix = {int(k): v for k, v in json.load(open(fixes_f)).items()}
words = []
for i, w in enumerate(W):
    if i in fix:
        if fix[i] is None: continue
        w['w'] = fix[i]
    words.append(w)
chunks, cur = [], []
for i, w in enumerate(words):
    brk = bool(re.search(r'[.،,؟?]$', w['w']))
    w['w'] = re.sub(r'[.،,]$', '', w['w'])
    cur.append(w)
    nxt = words[i + 1] if i + 1 < len(words) else None
    gap = (nxt['s'] - w['e']) if nxt else 9
    if len(cur) >= 4 or brk or gap > 0.35 or len(' '.join(x['w'] for x in cur)) > 20:
        chunks.append({'start': cur[0]['s'], 'end': min(w['e'] + .25, nxt['s'] if nxt else w['e'] + .25), 'words': cur}); cur = []
if cur: chunks.append({'start': cur[0]['s'], 'end': cur[-1]['e'], 'words': cur})
json.dump(chunks, open(out, 'w'), ensure_ascii=False, indent=0)
for c in chunks: print(f"{c['start']:5.1f}", ' '.join(x['w'] for x in c['words']))
