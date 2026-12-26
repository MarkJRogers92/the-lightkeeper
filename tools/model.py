"""Build the named Lightkeeper props, or every prop when no name is supplied."""
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[1]
launcher = root / 'tools/model-maker/scripts/bmod.py'
models = {source.parent.name: source.parent for source in (root / 'models').glob('*/model.py')}
names = sys.argv[1:] or sorted(models)
unknown = set(names).difference(models)
if unknown:
    sys.exit('Unknown model(s): ' + ', '.join(sorted(unknown)))

def blender(*args):
    subprocess.run([sys.executable, launcher, *args], cwd=root, check=True)

for name in names:
    folder = models[name]
    review = folder / 'review'
    print(f'Checking {name}', flush=True)
    blender('--model', folder / 'model.py', '--spec', folder / 'spec.json',
            '--out', review, '--res', '384', '--mode', 'clay')
    target = root / 'public/models' / (name + '.glb')
    # Only replace the working asset after both the geometry check and export.
    with TemporaryDirectory(dir=review) as scratch:
        built = Path(scratch) / target.name
        blender('--blend', review / 'model.blend', '--script', root / 'tools/export-prop.py',
                '--out', scratch, '--', built)
        if built.read_bytes()[:4] != b'glTF':
            sys.exit(f'Invalid GLB output for {name}')
        built.replace(target)
    print(f'Built {target.relative_to(root)}', flush=True)
