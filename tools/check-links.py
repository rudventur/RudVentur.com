#!/usr/bin/env python3
"""check-links.py — finds broken LOCAL links in the repo (no network needed).

Run from anywhere:   python3 tools/check-links.py
Exit code 1 when something is broken, so it can run before every push.

It scans href / src / action / poster, JS imports, fetch(), location and
window.open() strings in .html .js .mjs .css files and checks the target file
exists. Links built with variables (${...} or +) and external URLs are skipped.
It also checks that every <loc> in sitemap.xml points at a real page.
"""
import os, re, sys, urllib.parse

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SKIP_DIRS = {'.git', 'node_modules'}
# Known harmless matches (usage examples in comments, runtime-built paths, placeholders)
IGNORE = {'about:blank', '.../embed/useRbox.js', 'embed/rvDesk.js', 'embed/bike-logos/'}

PAT = re.compile(
    r'''(?:href|src|action|poster)\s*=\s*["']([^"'#?][^"']*)["']'''
    r'''|(?:import\s[^;]*?from\s*|import\()\s*["'](\.{1,2}/[^"']+)["']'''
    r'''|window\.open\(\s*["']([^"']+)["']'''
    r'''|fetch\(\s*["'](\.{0,2}/?[^"':]+)["']''')

def exists(path):
    return os.path.exists(path)

def main():
    broken, total = {}, 0
    for dp, dn, fn in os.walk(ROOT):
        dn[:] = [d for d in dn if d not in SKIP_DIRS]
        for f in fn:
            if not f.endswith(('.html', '.js', '.mjs', '.css')):
                continue
            p = os.path.join(dp, f)
            text = open(p, encoding='utf-8', errors='ignore').read()
            for m in PAT.finditer(text):
                u = next(g for g in m.groups() if g)
                if u in IGNORE:
                    continue
                if re.match(r'^(https?:|//|mailto:|tel:|data:|javascript:|blob:|about:)', u) or '${' in u or '+' in u:
                    continue
                clean = urllib.parse.unquote(u.split('#')[0].split('?')[0])
                if not clean:
                    continue
                target = os.path.normpath(os.path.join(ROOT, clean.lstrip('/')) if clean.startswith('/') else os.path.join(dp, clean))
                total += 1
                if not exists(target):
                    broken.setdefault(os.path.relpath(p, ROOT), set()).add(u)

    sm = os.path.join(ROOT, 'sitemap.xml')
    if os.path.exists(sm):
        for loc in re.findall(r'<loc>https://rudventur\.com/([^<]*)</loc>', open(sm).read()):
            target = os.path.join(ROOT, loc or 'index.html')
            if os.path.isdir(target):
                target = os.path.join(target, 'index.html')
            total += 1
            if not exists(target):
                broken.setdefault('sitemap.xml', set()).add(loc)

    print(f'checked {total} local references')
    for f, urls in sorted(broken.items()):
        print(f)
        for u in sorted(urls):
            print('   ✗', u)
    if broken:
        sys.exit(1)
    print('all good ✓')

if __name__ == '__main__':
    main()
