"""Independent affine recurrence and pair-difference rational regression oracle."""
import hashlib,itertools,json,math,random,sys
from fractions import Fraction as F
from pathlib import Path
ROOT=Path(__file__).resolve().parent
cohort=json.loads((ROOT/'cohort.json').read_text());pool=list(itertools.product(range(1,8),repeat=2));pool.remove((6,2));expected=[(6,2)]+random.Random(91300).sample(pool,23)
assert [(c['a_quarters'],c['b_quarters']) for c in cohort['cells']]==expected
assert [c['id'] for c in cohort['cells']]==[f'D{i+1:02d}' for i in range(24)]
runs=[]
for i in range(24):
 for g,d in enumerate([16,64,256]):
  for phase in range(2):
   for noise in range(2):
    for rep in range(1 if noise==0 else 4):
     runs.append({'id':f'R{len(runs)+1:04d}','cell':f'D{i+1:02d}','delta_denominator':d,'first_polarity':(-1)**phase,'sigma':[0,.2][noise],'replicate':rep,'seed':9130000+10000*i+1000*g+100*phase+10*noise+rep})
assert cohort=={'cells':cohort['cells'],'runs':runs,'budgets':[128,512,2048],'pulses':2048} and len(runs)==720
if len(sys.argv)==1:print('24fixedcells and720unscoredruninputs preflight passed.');raise SystemExit(0)
for name,digest in json.loads((ROOT/'FREEZE.json').read_text()).items():assert hashlib.sha256((ROOT/name).read_bytes()).hexdigest()==digest,name
out=Path(sys.argv[1]);raw=json.loads((out/'trajectories.json').read_text());evaluated=json.loads((out/'evaluated.json').read_text());summary=json.loads((out/'summary.json').read_text());assert len(raw)==len(evaluated)==720

def close(a,b,tol=1e-12):
 assert math.isfinite(a) and math.isfinite(b) and abs(a-b)<=tol*max(1,abs(a),abs(b)),(a,b)
def regression(window,signs):
 values=[F(str(x)) for x in window];fallback=sum(values)/8;maps={};reason=None
 for sign,label in [(1,'up'),(-1,'down')]:
  pairs=[(values[k],values[k+1]) for k in range(7) if signs[k]==sign]
  if len(pairs)<2:reason=reason or 'insufficient_transitions';continue
  # Pair-difference formula, independent of centered-regression implementation.
  dx2=sum((a[0]-b[0])**2 for a,b in itertools.combinations(pairs,2));cross=sum((a[0]-b[0])*(a[1]-b[1]) for a,b in itertools.combinations(pairs,2));ss=dx2/len(pairs)
  if ss<=F(1,10**20):maps[label]={'x_ss':float(ss),'slope':None,'intercept':None};reason=reason or 'insufficient_excitation';continue
  slope=cross/dx2;intercept=(sum(y for x,y in pairs)-slope*sum(x for x,y in pairs))/len(pairs);maps[label]={'x_ss':float(ss),'slope':float(slope),'intercept':float(intercept),'r':slope,'t':intercept}
  if slope<0 or slope>=1:reason=reason or 'noncontractive_fit'
  if sign*intercept<0:reason=reason or 'inconsistent_polarity'
 inferred=None
 if all('r' in maps.get(k,{}) for k in ['up','down']):
  divisor=2-maps['up']['r']-maps['down']['r']
  if abs(divisor)<=F(1,10**10):reason=reason or 'near_zero_balance_denominator'
  else:
   inferred=(maps['up']['t']+maps['down']['t'])/divisor
   if abs(inferred)>1:reason=reason or 'outside_device_bounds'
 for m in maps.values():m.pop('r',None);m.pop('t',None)
 accepted=reason is None and inferred is not None
 return {'estimate':float(inferred if accepted else fallback),'accepted':accepted,'reason':reason or 'accepted','unprotected_estimate':float(inferred) if inferred is not None else None,'maps':maps}

by_id={};total_negative=total_clipped=0
for config,trace,result in zip(runs,raw,evaluated):
 assert trace['id']==result['id']==config['id'];assert len(trace['weights'])==2049 and trace['weights'][0]==-.5
 cell=cohort['cells'][int(config['cell'][1:])-1];ap=cell['a_quarters']/4;am=cell['b_quarters']/4;sp=F(cell['a_quarters']-cell['b_quarters'],cell['a_quarters']+cell['b_quarters'])
 assert F(cell['a_quarters'],4)*(1-sp)==F(cell['b_quarters'],4)*(1+sp);assert result['true_sp']==float(sp)
 rng=random.Random(config['seed']);z=-.5;negative=clipped=0
 for t in range(1,2049):
  polarity=config['first_polarity']*((-1)**(t-1));multiplier=1+config['sigma']*rng.gauss(0,1) if config['sigma'] else 1;negative+=multiplier<0
  scale=(ap if polarity>0 else am)*multiplier/config['delta_denominator'];next_z=(1-scale)*z+polarity*scale;clipped+=abs(next_z)>1;z=min(1.,max(-1.,next_z));close(z,trace['weights'][t])
 assert trace['negative_multipliers']==negative and trace['clipped_pulses']==clipped;total_negative+=negative;total_clipped+=clipped
 assert len(result['rows'])==3
 for n,row in zip([128,512,2048],result['rows']):
  assert row['budget']==n and row['window_start_pulse']==n-7
  window=trace['weights'][n-7:n+1];signs=[config['first_polarity']*((-1)**(t-1)) for t in range(n-6,n+1)]
  assert row['window']==window and row['transition_polarities']==signs
  fit=regression(window,signs);assert fit==row['fit'],(config['id'],n,'fit')
  estimates={'endpoint':window[-1],'mean8':float(sum(F(str(v)) for v in window)/8),'fit8':fit['estimate']};assert estimates==row['estimates']
  for p,v in estimates.items():close((v-float(sp))**2,row['squared_errors'][p],1e-15)
 by_id[config['id']]=(config,result)
assert summary['cells']==24 and summary['trajectories']==720 and summary['total_simulated_pulses']==1474560 and summary['budget_rows']==2160 and summary['pulses_per_trajectory']==2048
assert summary['negative_multipliers']==total_negative and summary['clipped_pulses']==total_clipped
for stratum in summary['strata']:
 rows=[(c,next(x for x in r['rows'] if x['budget']==stratum['budget'])) for c,r in by_id.values() if c['sigma']==stratum['sigma']]
 assert stratum['rows']==len(rows) and stratum['accepted']==sum(r['fit']['accepted'] for c,r in rows) and stratum['fallbacks']==len(rows)-stratum['accepted']
 for p in ['endpoint','mean8','fit8']:close(stratum['mse'][p],sum(r['squared_errors'][p] for c,r in rows)/len(rows),1e-15)
 assert len(stratum['per_cell'])==24
 for p in ['endpoint','mean8']:
  gains=[]
  for cell,saved in zip(cohort['cells'],stratum['per_cell']):
   subset=[r for c,r in rows if c['cell']==cell['id']];gain=sum(r['squared_errors'][p]-r['squared_errors']['fit8'] for r in subset)/len(subset);gains.append(gain)
   assert saved['cell']==cell['id'] and saved['rows']==len(subset) and saved['accepted']==sum(r['fit']['accepted'] for r in subset);close(saved['gain'][p],gain,1e-15)
  close(stratum['mean_device_gain'][p],sum(gains)/24,1e-15)
  assert stratum['device_signs'][p]=={'improved':sum(g>1e-15 for g in gains),'worse':sum(g<-1e-15 for g in gains),'tied':sum(abs(g)<=1e-15 for g in gains)}
assert len(summary['strata'])==6 and summary['primary']==next(s for s in summary['strata'] if s['sigma']==.2 and s['budget']==2048)
print(json.dumps({'status':'pass','independent_affine_pulses':1474560,'complete_trajectories':720,'exact_rational_fit_checks':2160,'source_root_equalities':24,'all_guard_outcomes_and_aggregates_checked':True}))
