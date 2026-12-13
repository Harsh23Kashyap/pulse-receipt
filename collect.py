"""Collect full scalar pulse traces, then evaluate three fixed readout rules."""
import hashlib,json,math,random,sys
from fractions import Fraction as F
from pathlib import Path
ROOT=Path(__file__).resolve().parent

def fitted_reference(window,polarity):
 values=[F(str(x)) for x in window];mean=sum(values)/8
 maps={};reason=None
 for sign,label in [(1,'up'),(-1,'down')]:
  pairs=[(values[i],values[i+1]) for i in range(7) if polarity[i]==sign]
  if len(pairs)<2:
   reason=reason or 'insufficient_transitions';continue
  mx=sum(x for x,y in pairs)/len(pairs);my=sum(y for x,y in pairs)/len(pairs)
  ss=sum((x-mx)**2 for x,y in pairs)
  if ss<=F(1,10**20):
   maps[label]={'x_ss':float(ss),'slope':None,'intercept':None};reason=reason or 'insufficient_excitation';continue
  r=sum((x-mx)*(y-my) for x,y in pairs)/ss;t=my-r*mx
  maps[label]={'x_ss':float(ss),'slope':float(r),'intercept':float(t),'r':r,'t':t}
  if not 0<=r<1:reason=reason or 'noncontractive_fit'
  if (sign==1 and t<0) or (sign==-1 and t>0):reason=reason or 'inconsistent_polarity'
 estimate=None
 if all('r' in maps.get(k,{}) for k in ['up','down']):
  denominator=maps['up']['r']+maps['down']['r']-2
  if abs(denominator)<=F(1,10**10):reason=reason or 'near_zero_balance_denominator'
  else:
   estimate=-(maps['up']['t']+maps['down']['t'])/denominator
   if not -1<=estimate<=1:reason=reason or 'outside_device_bounds'
 for m in maps.values():m.pop('r',None);m.pop('t',None)
 accepted=reason is None and estimate is not None
 return {'estimate':float(estimate if accepted else mean),'accepted':accepted,'reason':reason or 'accepted','unprotected_estimate':float(estimate) if estimate is not None else None,'maps':maps}

def evaluate(run,weights,budgets,true_sp):
 rows=[]
 for n in budgets:
  window=weights[n-7:n+1]
  # The first transition is pulse n-6 (one-based).
  signs=[run['first_polarity']*(1 if (t-1)%2==0 else -1) for t in range(n-6,n+1)]
  fit=fitted_reference(window,signs)
  estimates={'endpoint':weights[n],'mean8':float(sum(F(str(x)) for x in window)/8),'fit8':fit['estimate']}
  rows.append({'budget':n,'window_start_pulse':n-7,'window':window,'transition_polarities':signs,'fit':fit,'estimates':estimates,'squared_errors':{k:(v-true_sp)**2 for k,v in estimates.items()}})
 return rows

def summarize(cohort,evaluated):
 cells=cohort['cells'];by_run={r['id']:r for r in cohort['runs']};strata=[]
 for sigma in [0,.2]:
  for budget in cohort['budgets']:
   selected=[(by_run[r['id']],next(x for x in r['rows'] if x['budget']==budget)) for r in evaluated if by_run[r['id']]['sigma']==sigma]
   per_cell=[]
   for cell in cells:
    rows=[row for run,row in selected if run['cell']==cell['id']]
    gains={p:math.fsum(x['squared_errors'][p]-x['squared_errors']['fit8'] for x in rows)/len(rows) for p in ['endpoint','mean8']}
    per_cell.append({'cell':cell['id'],'gain':gains,'accepted':sum(x['fit']['accepted'] for x in rows),'rows':len(rows)})
   strata.append({'sigma':sigma,'budget':budget,'rows':len(selected),'accepted':sum(row['fit']['accepted'] for run,row in selected),'fallbacks':sum(not row['fit']['accepted'] for run,row in selected),'mse':{p:math.fsum(row['squared_errors'][p] for run,row in selected)/len(selected) for p in ['endpoint','mean8','fit8']},'mean_device_gain':{p:math.fsum(c['gain'][p] for c in per_cell)/24 for p in ['endpoint','mean8']},'device_signs':{p:{'improved':sum(c['gain'][p]>1e-15 for c in per_cell),'worse':sum(c['gain'][p]<-1e-15 for c in per_cell),'tied':sum(abs(c['gain'][p])<=1e-15 for c in per_cell)} for p in ['endpoint','mean8']},'per_cell':per_cell})
 return {'cells':24,'trajectories':720,'pulses_per_trajectory':2048,'total_simulated_pulses':1474560,'budget_rows':2160,'strata':strata,'primary':next(r for r in strata if r['sigma']==.2 and r['budget']==2048)}

if __name__=='__main__':
 for name,sha in json.loads((ROOT/'FREEZE.json').read_text()).items():assert hashlib.sha256((ROOT/name).read_bytes()).hexdigest()==sha,name
 cohort=json.loads((ROOT/'cohort.json').read_text());cells={c['id']:c for c in cohort['cells']};raw=[];evaluated=[]
 for run in cohort['runs']:
  cell=cells[run['cell']];a=cell['a_quarters']/4;b=cell['b_quarters']/4;delta=1/run['delta_denominator'];rng=random.Random(run['seed']);w=-.5;weights=[w];negative=clipped=0
  for pulse in range(2048):
   sign=run['first_polarity']*(1 if pulse%2==0 else -1);mult=1+run['sigma']*rng.gauss(0,1) if run['sigma'] else 1
   negative+=mult<0
   increment=delta*(a*(1-w) if sign==1 else -b*(1+w))*mult
   trial=w+increment;clipped+=not -1<=trial<=1;w=max(-1.,min(1.,trial));weights.append(w)
  true_sp=float(F(cell['a_quarters']-cell['b_quarters'],cell['a_quarters']+cell['b_quarters']))
  raw.append({'id':run['id'],'weights':weights,'negative_multipliers':negative,'clipped_pulses':clipped})
  evaluated.append({'id':run['id'],'true_sp':true_sp,'rows':evaluate(run,weights,cohort['budgets'],true_sp)})
 summary=summarize(cohort,evaluated);summary['negative_multipliers']=sum(r['negative_multipliers'] for r in raw);summary['clipped_pulses']=sum(r['clipped_pulses'] for r in raw)
 out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=False)
 for name,value in [('trajectories.json',raw),('evaluated.json',evaluated),('summary.json',summary)]:
  (out/name).write_text(json.dumps(value,separators=(',',':'),allow_nan=False)+'\n')
 print(json.dumps(summary['primary'],indent=2))
