"""Project checked evidence into one index and 24 on-demand cell payloads."""
import hashlib,json
from pathlib import Path
root=Path(__file__).resolve().parent
cohort=json.loads((root/'cohort.json').read_text());raw=json.loads((root/'results/first/trajectories.json').read_text());evaluated=json.loads((root/'results/first/evaluated.json').read_text());summary=json.loads((root/'results/first/summary.json').read_text())
for name in ['trajectories.json','evaluated.json','summary.json']:assert (root/'results/first'/name).read_bytes()==(root/'results/fresh'/name).read_bytes()
p=root/'website';(p/'cells').mkdir(parents=True,exist_ok=True)
index={'schema':1,'freeze_commit':'727d45e','protocol_sha256':hashlib.sha256((root/'PROTOCOL.md').read_bytes()).hexdigest(),'collections':['first','fresh'],'cells':cohort['cells'],'summary':summary,'cell_files':{}}
for cell in cohort['cells']:
 rows=[]
 for config,trace,result in zip(cohort['runs'],raw,evaluated):
  assert config['id']==trace['id']==result['id']
  if config['cell']==cell['id']:rows.append(dict(config,true_sp=result['true_sp'],rows=result['rows'],overview=[[i,trace['weights'][i]] for i in range(0,2049,32)],negative_multipliers=trace['negative_multipliers'],clipped_pulses=trace['clipped_pulses']))
 body=json.dumps({'schema':1,'cell':cell,'runs':rows},separators=(',',':'))+'\n';name=f'cells/{cell["id"]}.json';(p/name).write_text(body);index['cell_files'][cell['id']]={'path':name,'sha256':hashlib.sha256(body.encode()).hexdigest()}
(p/'data.json').write_text(json.dumps(index,separators=(',',':'))+'\n');print('Projected720trajectories/2160readouts;24cellpayloadsplusindex.')
