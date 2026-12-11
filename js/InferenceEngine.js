/* InferenceEngine.js - ES6 module: hybrid abductive backward-chaining engine with Certainty Factors,
   non-monotonic default reasoning and explicit priority-based conflict resolution. */
export const ramp = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));   // fuzzy membership (a>b = decreasing)

export class InferenceEngine {
  constructor(kb) { this.kb = kb; }

  /** Working memory: fuzzified sensors (S) + ML class probabilities (p). */
  fuzzify(S, p) {
    return { pL: ramp(S.P,7,4), pH: ramp(S.P,10,13), pC: ramp(S.P,13,15.5), vH: ramp(S.V,3.5,6), vC: ramp(S.V,6,9),
      dH: ramp(S.D,15,40), dC: ramp(S.D,40,90), sH: ramp(S.S,5,12), sC: ramp(S.S,12,22),
      ml_norm: p[0], ml_scale: p[1], ml_bear: p[2], ml_xfmr: p[3], ml_h2s: p[4] };
  }

  infer(F) {
    const { rules, actions, hypotheses } = this.kb, memo = {}, fired = [], why = [];
    const cf = (g, by) => {                                  // backward chaining on goal g
      if (g in F) {                                          // base fact: query working memory
        if (!memo["q" + g]) { memo["q" + g] = 1; if (F[g] > 0.2) why.push(`WHY ${g}=${F[g].toFixed(2)}? needed by ${by}`); }
        return F[g];
      }
      if (g in memo) return memo[g];
      let c = 0;
      for (const r of rules.filter(r => r.then === g)) {
        const v = Math.min(...r.ifs.map(i => cf(i, r.id))) * r.cf;   // CF(IF)=min, times rule CF
        if (v > 0.05) { fired.push({ r, v }); c += v * (1 - c); }     // incremental CF combination
      }
      return (memo[g] = c);
    };
    const hyps = {}; hypotheses.forEach(h => (hyps[h] = cf(h, "top")));          // abductive ranking
    const cand = Object.keys(actions).map(a => ({ id: a, p: actions[a][0], label: actions[a][1], cf: cf(a, "goal") }))
      .filter(a => a.cf >= 0.5);
    const urgent = cand.some(a => a.p <= 2);                                      // conflict resolution
    const selected = cand.filter(a => !(urgent && a.p === 4)).sort((a, b) => a.p - b.p || b.cf - a.cf);
    const suppressed = cand.filter(a => urgent && a.p === 4);
    const top = Object.entries(hyps).sort((a, b) => b[1] - a[1])[0];
    return { hyps, selected, suppressed, fired: fired.sort((a, b) => b.v - a.v), why,
             retract: top[1] >= this.kb.default_belief.retract_threshold ? top[0] : null };   // non-monotonic revision
  }
}
