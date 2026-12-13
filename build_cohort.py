"""Generate authored device inputs; do not simulate pulses or score estimators."""
import itertools,json,random
from pathlib import Path
pairs=list(itertools.product(range(1,8),repeat=2));pairs.remove((6,2))
pairs=[(6,2)]+random.Random(91300).sample(pairs,23)
cells=[{'id':f'D{i+1:02d}','a_quarters':a,'b_quarters':b} for i,(a,b) in enumerate(pairs)]
runs=[]
for i,cell in enumerate(cells):
 for g,den in enumerate([16,64,256]):
  for phase in range(2):
   for mode,sigma in enumerate([0,.2]):
    for replicate in range(1 if mode==0 else 4):
     runs.append({'id':f'R{len(runs)+1:04d}','cell':cell['id'],'delta_denominator':den,'first_polarity':1 if phase==0 else -1,'sigma':sigma,'replicate':replicate,'seed':9130000+10000*i+1000*g+100*phase+10*mode+replicate})
assert len(runs)==720
Path('cohort.json').write_text(json.dumps({'cells':cells,'runs':runs,'budgets':[128,512,2048],'pulses':2048},indent=2)+'\n')
print('24 authored cells and720 unscored trajectory configurations generated.')
