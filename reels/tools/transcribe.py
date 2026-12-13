#!/usr/bin/env python3
"""Word-level transcript of the face video (Egyptian Arabic) with faster-whisper large-v3.

python3 tools/transcribe.py <face.mp4> <out.json> ["prompt in Egyptian dialect with key words"]

Needs: pip install faster-whisper ; network access to huggingface.co, cdn-lfs*.huggingface.co,
cas-bridge.xethub.hf.co and us.aws.cdn.hf.co the first time (model ~3 GB). Run with HF_HUB_DISABLE_XET=1.
The prompt matters: written in Egyptian dialect it keeps the output Egyptian instead of فصحى.
"""
import json, subprocess, sys, tempfile, os
import numpy as np
from faster_whisper import WhisperModel

video, out = sys.argv[1], sys.argv[2]
prompt = sys.argv[3] if len(sys.argv) > 3 else "كلام بالعامية المصرية عن تعلم الألماني والمتابعة والخطة."
raw = os.path.join(tempfile.mkdtemp(), 'a.f32')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', video, '-ac', '1', '-ar', '16000', '-f', 'f32le', raw], check=True)
m = WhisperModel('large-v3', device='cpu', compute_type='int8')
segs, _ = m.transcribe(np.fromfile(raw, dtype=np.float32), language='ar', word_timestamps=True,
                       vad_filter=False, beam_size=5, initial_prompt=prompt)
res = []
for s in segs:
    print(f"{s.start:6.2f}-{s.end:6.2f} {s.text}", flush=True)
    res.append({'start': s.start, 'end': s.end, 'text': s.text,
                'words': [{'w': w.word, 's': w.start, 'e': w.end} for w in s.words]})
json.dump(res, open(out, 'w'), ensure_ascii=False, indent=1)
