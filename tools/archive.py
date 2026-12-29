"""Compare the CLI's saved preflight product to the physical archive, without extraction."""
from pathlib import Path
from zipfile import ZipFile
import json
import sys


def require(test, message):
    if not test:
        raise ValueError(message)


def audit(root, session=None):
    # The CLI runs a separate build when checking an exported ZIP. In
    # 1.3.1 it classifies the compiled output as a minigame rather than H5.
    exported = session is not None
    before = session / 'inspected' if exported else root / 'preflight'
    report = session / 'evidence/check-zip.json' if exported else root / 'check.json'
    info = json.loads(report.read_bytes())
    packed = json.loads((root / 'pack.json').read_bytes())
    prior, final = info['package'], packed['package']
    meta = 'dy-build-meta.json'
    meta_delta = 0
    paths = list(before.rglob('*'))
    require(before.is_dir() and not before.is_symlink() and not any(p.is_symlink() for p in paths),
            'Invalid preflight directory')
    files = {p.relative_to(before).as_posix(): p for p in paths if p.is_file()}
    archive = root / 'episode.zip'
    require(archive.stat().st_size == packed['bytes'] == final['zip_bytes'], 'Wrong ZIP size')

    with ZipFile(archive) as z:
        names = z.namelist()
        require(len(names) == len(set(names)) == packed['files'] and set(names) == set(files),
                'Product inventory changed')
        for name, path in files.items():
            content = path.read_bytes()
            expected = z.read(name)
            if name == meta:
                require(json.loads(content) == info['build_meta'] and json.loads(expected) == packed['build_meta'],
                        'Build metadata mismatch')
                old = info['build_meta']['built_at'].encode()
                new = packed['build_meta']['built_at'].encode()
                require(content.count(old) == 1 and len(old) == len(new), 'Invalid build timestamp')
                meta_delta = len(content) - len(expected)
                content = content.replace(old, new, 1)
                if exported:
                    require(info['build_meta']['kind'] == 'minigame' and info['build_meta']['engine'] == 'h5',
                            'Unexpected ZIP scanner output')
                    require(packed['build_meta']['kind'] == 'h5' and packed['build_meta']['engine'] == 'h5-canvas',
                            'Unexpected project type')
                    content = content.replace(b'"kind": "minigame"', b'"kind": "h5"', 1)
                    content = content.replace(b'"engine": "h5"', b'"engine": "h5-canvas"', 1)
            require(content == expected, 'Changed product file: ' + name)
            if name.startswith('assets/'):
                require((root / 'project' / name).read_bytes() == expected, 'Changed input asset: ' + name)
        # Reconcile the actual central directory, including detail subpackages.
        main = set(names)
        for part in final['subpackages']:
            members = {n for n in names if n.startswith(part['root'])}
            require(members and members <= main, 'Subpackage membership')
            require(sum(z.getinfo(n).compress_size for n in members) == part['compressed_bytes'] and
                    sum(z.getinfo(n).file_size for n in members) == part['unpacked_bytes'], 'Subpackage bytes')
            main -= members
        require(meta in main and sum(z.getinfo(n).compress_size for n in main) == final['main']['compressed_bytes']
                and sum(z.getinfo(n).file_size for n in main) == final['main']['unpacked_bytes'], 'Main package bytes')
        meta_size = z.getinfo(meta).compress_size
        # A directory check estimates a separately timestamped ZIP. Every
        # unpacked byte and all other budget fields must still match.
        delta = prior['main']['compressed_bytes'] - final['main']['compressed_bytes']
        require(prior['zip_bytes'] - final['zip_bytes'] == delta, 'Inconsistent preflight sizes')
        require(delta == 0 or ((old != new or exported) and 0 < meta_size + delta <= z.getinfo(meta).file_size),
                'Unexplained preflight difference')
        prior['main']['unpacked_bytes'] -= meta_delta
        prior['main']['compressed_bytes'] -= delta
        prior['zip_bytes'] -= delta
        require(prior == final, 'Package structure or resource budget changed')
        return {'entries': len(names), 'preflightDelta': delta, 'metadataBytes': meta_size,
                'mainBytes': final['main']['compressed_bytes'], 'zipBytes': packed['bytes']}


if __name__ == '__main__':
    print(json.dumps(audit(Path(sys.argv[1]), Path(sys.argv[2]) if len(sys.argv) == 3 else None)))
