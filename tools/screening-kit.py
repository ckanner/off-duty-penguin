"""Package a fresh offline screening. Never include the operator's local page."""
import json
from pathlib import Path
import sys
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED

root = Path.cwd().resolve()
stage = Path(sys.argv[1]).resolve()
if stage.parent != root / 'out' or not stage.name.startswith('season-kit-'):
    raise ValueError('Require an isolated output in out/')
page = stage / 'acceptance'
index = (page / 'index.html').read_text(encoding='utf-8')
record = json.loads(index.split('window.screening=', 1)[1].split('</script>', 1)[0])
if record.get('proof') or record.get('local') or record.get('prior'):
    raise ValueError('This screening contains local links')

# Explicit source files. No recursive copy of an existing private directory.
names = [
    'out/play.html', 'out/season/paths.json', 'docs/season-boards.jpg', 'release/cover.jpg',
    'design/index.html', 'design/copy.js', 'design/typeset.js', 'design/study.js',
    'design/season/index.html', 'design/season/board.js',
]
for key in ('heading', 'body'):
    names.extend(['design/fonts/' + key + ext for ext in ('.ttf', '-OFL.txt')])
names.extend('design/raw/' + key + '.png' for key in ('room', 'ice', 'characters', 'props'))
names.extend('design/season/art/' + key + '.png' for key in ('bai', 'friday', 'office', 'roof', 'props'))
names.extend('out/reels/' + key + '.mp4' for key in ('friday', 'monday', 'snore'))
files = {key: root / key for key in names}
for key in ('screen.css', 'screen.js', 'index.html'):
    files['out/acceptance/' + key] = page / key
posters = ['friday', 'monday', 'snore']
finales = ['carpet', 'all', 'guest', 'lost', 'hired', 'duty']
photos = posters + [key + '-small' for key in posters] + ['scene' + str(n) for n in range(1, 8)]
photos += finales + ['mail-' + key for key in finales + ['catDuty']]
images = [p + '.jpg' for p in photos] + ['kun.webp', 'star.ttf', 'OFL.txt']
for name in images:
    files['out/acceptance/images/' + name] = page / 'images' / name

# Keep every relative path from the original local gallery and storyboard.
entry = """<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<title>接住我，别接活 · 第一季</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="0;url=out/acceptance/index.html">
<style>body{background:#062636;color:#ffecc9;font:18px/2 system-ui;padding:8vw}a{color:#ffc57b}</style>
<h1>接住我，别接活</h1><a href="out/acceptance/index.html">第一季审片台</a>　<a href="out/play.html">直接玩</a></html>"""
archive = stage / 'screening.zip'
with ZipFile(archive, 'x') as output:
    output.writestr('index.html', entry.encode('utf-8'))
    for name, src in sorted(files.items()):
        if not src.is_file() or src.resolve() != src:
            raise ValueError('Unexpected archive input ' + name)
        text = src.suffix in {'.html', '.css', '.js', '.json', '.txt'}
        if text:
            data = src.read_text(encoding='utf-8')
            if any(x in data for x in ('#cli=', '127.0.0.1:', '/Users/', '/private/tmp/', 'file:///', 'http://localhost:')):
                raise ValueError('Local reference in ' + name)
        output.write(src, name, compress_type=ZIP_DEFLATED if text else ZIP_STORED)
with ZipFile(archive) as check:
    if check.testzip() is not None or set(check.namelist()) != {'index.html', *files}:
        raise ValueError('Screening archive did not round-trip')
    print(len(check.namelist()), 'offline files with index.html')
