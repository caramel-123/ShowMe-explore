#!/usr/bin/env python3
"""Puts the pubmats (captions.json), the quiz videos (../../quiz/captions.json) and the story videos (../../stories/captions.json) into index.html, in date order."""
import json, re, pathlib
here = pathlib.Path(__file__).parent
P = json.load(open(here / 'captions.json')); V = json.load(open(here / '../../quiz/captions.json')); S = json.load(open(here / '../../stories/captions.json'))
A = [{'id': f"post-{p['n']}", 'img': f"img/{p['n']:02d}.jpg", **{k: p[k] for k in ('title', 'at', 'caption')}} for p in P]
A += [{'id': f"video-{v['v']}", 'img': f"img/v{v['v']:02d}.jpg", 'video': 1, **{k: v[k] for k in ('title', 'at', 'caption')}} for v in V]
A += [{'id': f"story-{v['s']}", 'img': f"img/s{v['s']:02d}.jpg", 'video': 2, **{k: v[k] for k in ('title', 'at', 'caption')}} for v in S]
A.sort(key=lambda x: x['at']); assert len({x['at'] for x in A}) == len(A)
f = here / 'index.html'; s = f.read_text()
s = re.sub(r'^const P=.*$', lambda m: 'const P=' + json.dumps(A, ensure_ascii=False).replace('<', '\\u003c') + ';', s, count=1, flags=re.M)
f.write_text(s); print(len(P), 'pubmats', len(V), 'quiz videos', len(S), 'story videos', A[0]['at'][:10], A[-1]['at'][:10])
