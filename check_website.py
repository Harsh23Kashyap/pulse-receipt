"""Join every runtime field to both checked scientific collections."""
import hashlib,json
from pathlib import Path
root=Path(__file__).resolve().parent
for n,digest in json.loads((root/'FREEZE.json').read_text()).items():assert hashlib.sha256((root/n).read_bytes()).hexdigest()==digest,n
cohort=json.loads((root/'cohort.json').read_text());index=json.loads((root/'website/data.json').read_text())
assert index['cells']==cohort['cells'] and index['protocol_sha256']==hashlib.sha256((root/'PROTOCOL.md').read_bytes()).hexdigest()
for name in ['trajectories.json','evaluated.json','summary.json']:assert (root/'results/first'/name).read_bytes()==(root/'results/fresh'/name).read_bytes()
raw={r['id']:r for r in json.loads((root/'results/first/trajectories.json').read_text())};results={r['id']:r for r in json.loads((root/'results/first/evaluated.json').read_text())};configs={r['id']:r for r in cohort['runs']}
assert index['summary']==json.loads((root/'results/first/summary.json').read_text());seen=set();sampled=0
for cell in cohort['cells']:
 meta=index['cell_files'][cell['id']];path=root/'website'/meta['path'];body=path.read_bytes();assert hashlib.sha256(body).hexdigest()==meta['sha256'];payload=json.loads(body);assert payload['cell']==cell and len(payload['runs'])==30
 for row in payload['runs']:
  ident=row['id'];assert ident not in seen;seen.add(ident);cfg=configs[ident];trace=raw[ident];result=results[ident]
  assert row==dict(cfg,true_sp=result['true_sp'],rows=result['rows'],overview=[[i,trace['weights'][i]] for i in range(0,2049,32)],negative_multipliers=trace['negative_multipliers'],clipped_pulses=trace['clipped_pulses'])
  for point in row['overview']:assert point[1]==trace['weights'][point[0]];sampled+=1
assert len(seen)==720 and sampled==46800
print('All720runtimeconfigurations/2160readouts/46,800overviewsamples equalcheckedfirst/freshscience;6sealsunchanged.')
