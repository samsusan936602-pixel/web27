# Web27 backup, 2026-10-12

The source tree and history are preserved on master and this backup branch.
The split ZIP contains additional local project files excluded by .gitignore,
including scraper backups, staged images, screenshots and design working notes.
No deployment keys, dependency installations or reproducible tool binaries are included.
manifest.json records SHA-256 for every source and archived file.

Restore source: clone this repository. To restore additional files, run the
following Python code at the root of the backup branch checkout:

```python
import pathlib, hashlib, json, zipfile
root = pathlib.Path.cwd()
folder = root / '.archive/2026-10-12'
m = json.loads((folder / 'manifest.json').read_text(encoding='utf-8'))
archive = folder / 'local-artifacts.zip'
with archive.open('wb') as output:
    for item in m['archive']['parts']:
        data = (folder / item['path']).read_bytes()
        assert hashlib.sha256(data).hexdigest() == item['sha256']
        output.write(data)
assert hashlib.sha256(archive.read_bytes()).hexdigest() == m['archive']['sha256']
with zipfile.ZipFile(archive) as z:
    z.extractall(root)
for item in m['archived_files']:
    assert hashlib.sha256((root / item['path']).read_bytes()).hexdigest() == item['sha256']
```

Runtime credentials and live server databases are outside this source backup.
Install dependencies with npm ci (also in services/checkout-api) and the
scraper requirements as needed. See ops/README-checkout-deploy.md for deployment.

Exact local line endings can be restored by extracting working-tree-overrides.zip at the repository root after restoring other artifacts. The manifest includes hashes for canonical Git files and these local overrides.
