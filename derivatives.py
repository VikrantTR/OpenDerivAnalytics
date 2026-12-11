"""European options and futures analytics. Rates and volatility are decimals."""
from math import exp, log, sqrt, erf, pi, isfinite

def normal(x):
    return (1 + erf(x / sqrt(2))) / 2

def _validate(s,k,t,r,v,q,kind):
    if not all(isfinite(x) for x in (s,k,t,r,v,q)) or min(s,k,t,v)<=0 or kind not in ('call','put'):
        raise ValueError('Positive spot, strike, time and volatility; finite rates; call or put required')

def black_scholes(s,k,t,r,v,kind='call',q=0):
    _validate(s,k,t,r,v,q,kind)
    d1=(log(s/k)+(r-q+v*v/2)*t)/(v*sqrt(t))
    d2=d1-v*sqrt(t)
    if kind=='call':
        return s*exp(-q*t)*normal(d1)-k*exp(-r*t)*normal(d2)
    return k*exp(-r*t)*normal(-d2)-s*exp(-q*t)*normal(-d1)

def greeks(s,k,t,r,v,kind='call',q=0):
    _validate(s,k,t,r,v,q,kind)
    d1=(log(s/k)+(r-q+v*v/2)*t)/(v*sqrt(t))
    d2=d1-v*sqrt(t)
    pdf=exp(-d1*d1/2)/sqrt(2*pi)
    a,b=exp(-q*t),exp(-r*t)
    common=-s*a*pdf*v/(2*sqrt(t))
    if kind=='call':
        delta=a*normal(d1)
        theta=common-r*k*b*normal(d2)+q*s*a*normal(d1)
        rho=k*t*b*normal(d2)
    else:
        delta=-a*normal(-d1)
        theta=common+r*k*b*normal(-d2)-q*s*a*normal(-d1)
        rho=-k*t*b*normal(-d2)
    return dict(delta=delta,gamma=a*pdf/(s*v*sqrt(t)),theta_per_day=theta/365,vega_per_percent=s*a*pdf*sqrt(t)/100,rho_per_percent=rho/100)

def binomial(s,k,t,r,v,kind='call',q=0,steps=100):
    _validate(s,k,t,r,v,q,kind)
    if not isinstance(steps,int) or not 1<=steps<=2000: raise ValueError('steps must be 1..2000')
    dt=t/steps; u=exp(v*sqrt(dt)); d=1/u
    p=(exp((r-q)*dt)-d)/(u-d)
    if not 0<=p<=1: raise ValueError('Increase steps: risk-neutral probability invalid')
    sign=1 if kind=='call' else -1
    values=[max(sign*(s*u**j*d**(steps-j)-k),0) for j in range(steps+1)]
    for n in range(steps,0,-1):
        values=[exp(-r*dt)*(p*values[j+1]+(1-p)*values[j]) for j in range(n)]
    return values[0]

def implied_volatility(price,s,k,t,r,kind='call',q=0):
    if not isfinite(price): raise ValueError('Finite price required')
    lo,hi=1e-7,5.0
    if not black_scholes(s,k,t,r,lo,kind,q)<=price<=black_scholes(s,k,t,r,hi,kind,q): raise ValueError('Price outside supported volatility range')
    for _ in range(80):
        mid=(lo+hi)/2
        if black_scholes(s,k,t,r,mid,kind,q)<price: lo=mid
        else: hi=mid
    return (lo+hi)/2

def futures_price(s,t,r,q=0):
    if not all(isfinite(x) for x in (s,t,r,q)) or s<=0 or t<0: raise ValueError('Invalid futures inputs')
    return s*exp((r-q)*t)

def payoff(spot,legs):
    """Legs: dictionaries containing kind, strike, premium, signed quantity."""
    if not isfinite(spot) or spot<0: raise ValueError('Invalid expiry spot')
    total=0
    for leg in legs:
        k,p,n=leg['strike'],leg['premium'],leg['quantity']
        kind=leg['kind']
        if kind not in ('call','put') or not all(isfinite(x) for x in (k,p,n)) or min(k,p)<0: raise ValueError('Invalid leg')
        total+=n*(max((spot-k) if kind=='call' else (k-spot),0)-p)
    return total

def chain_metrics(rows):
    """Rows contain strike, call_oi, put_oi for one expiry and contract multiplier."""
    if not rows or any(not all(isfinite(r[k]) and r[k]>=0 for k in ('strike','call_oi','put_oi')) for r in rows): raise ValueError('Invalid chain')
    if any(r['strike'] <= 0 for r in rows) or len({r['strike'] for r in rows}) != len(rows): raise ValueError('Positive unique strikes required')
    calls=sum(r['call_oi'] for r in rows); puts=sum(r['put_oi'] for r in rows)
    settlements=sorted({r['strike'] for r in rows})
    losses={s:sum(max(s-r['strike'],0)*r['call_oi']+max(r['strike']-s,0)*r['put_oi'] for r in rows) for s in settlements}
    return {'pcr':puts/calls if calls else None,'max_pain':min(losses,key=losses.get),'total_call_oi':calls,'total_put_oi':puts}
