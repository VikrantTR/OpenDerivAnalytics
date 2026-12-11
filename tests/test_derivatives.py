import unittest
from derivatives import *
class Tests(unittest.TestCase):
    def test_call(self): self.assertAlmostEqual(black_scholes(100,100,1,.05,.2),10.45058,places=4)
    def test_put(self): self.assertAlmostEqual(black_scholes(100,100,1,.05,.2,'put'),5.57353,places=4)
    def test_parity(self): self.assertAlmostEqual(black_scholes(100,100,1,.05,.2)-black_scholes(100,100,1,.05,.2,'put'),100-100*exp(-.05))
    def test_binomial(self): self.assertAlmostEqual(binomial(100,100,1,.05,.2,steps=500),black_scholes(100,100,1,.05,.2),delta=.01)
    def test_iv(self): self.assertAlmostEqual(implied_volatility(black_scholes(100,100,1,.05,.2),100,100,1,.05),.2)
    def test_delta(self): self.assertAlmostEqual(greeks(100,100,1,.05,.2)['delta'],.63683,places=4)
    def test_futures(self): self.assertAlmostEqual(futures_price(100,1,.05),105.1271,places=4)
    def test_payoff(self): self.assertEqual(payoff(110,[dict(kind='call',strike=100,premium=3,quantity=2)]),14)
    def test_chain(self): self.assertEqual(chain_metrics([dict(strike=100,call_oi=10,put_oi=20)])['pcr'],2)
    def test_invalid(self):
        with self.assertRaises(ValueError): black_scholes(100,100,0,.05,.2)
    def test_duplicate_strikes(self):
        with self.assertRaises(ValueError): chain_metrics([dict(strike=100,call_oi=10,put_oi=20)]*2)
    def test_zero_strike(self):
        with self.assertRaises(ValueError): chain_metrics([dict(strike=0,call_oi=10,put_oi=20)])
