"""Check scientific seals, saved results, projection, and exact runtime manifest."""
import hashlib,json,subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parent
for p,digest in json.loads((root/'FREEZE.json').read_text()).items():
 assert hashlib.sha256((root/p).read_bytes()).hexdigest()==digest,p
for run in ['first','fresh']:
 subprocess.run([sys.executable,str(root/'check.py'),str(root/'results'/run)],check=True,cwd=root)
subprocess.run([sys.executable,str(root/'check_website.py')],check=True,cwd=root)
a=root/'results/first';b=root/'results/fresh'
for name in ['trajectories.json','evaluated.json','summary.json']:assert (a/name).read_bytes()==(b/name).read_bytes()
manifest=json.loads((root/'WEBSITE_RELEASE.json').read_text())
actual={str(p.relative_to(root)):hashlib.sha256(p.read_bytes()).hexdigest() for p in (root/'website').rglob('*') if p.is_file()}
assert actual==manifest
print('Scientific seals, first/fresh evidence, projection and runtime release verified.')
