/* MLModel.js - ES6 module: Multi-Layer Perceptron 4-10-5, pure JavaScript, no libraries */
export const SC = [15, 10, 100, 25];                       // feature scale: P bar, V mm/s, D ppm, S ppm
export const MU = [[8,2,5,2],[4.5,2.5,5,2],[9,7.5,6,2],[8,2,65,2],[9.5,2,5,18]]; // class centres
export const SD = [0.9, 0.7, 7, 2];                        // sensor noise
export const CLASSES = ["Normal","Silica scale","Bearing/vibr.","Transformer","H2S surge"];

const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const argmax = a => a.indexOf(Math.max(...a));

export class MLP {
  constructor({ hidden = 10, lr = 0.1, epochs = 120, nTrain = 500, nTest = 200 } = {}) {
    Object.assign(this, { H: hidden, K: MU.length, lr, epochs, nTrain, nTest });
    this.W1 = Array.from({ length: this.H }, () => Array.from({ length: 5 }, () => gauss() * 0.4));
    this.W2 = Array.from({ length: this.K }, () => Array.from({ length: this.H + 1 }, () => gauss() * 0.4));
  }
  makeData(n) {                                            // simulated Kenyan geothermal telemetry
    const X = [], Y = [];
    for (let i = 0; i < n; i++) {
      const c = i % this.K;
      X.push(MU[c].map((m, j) => Math.max(0, m + SD[j] * gauss()) / SC[j]));
      Y.push(c);
    }
    return [X, Y];
  }
  forward(x) {
    const { H, W1, W2 } = this;
    const h = W1.map(w => Math.tanh(w[4] + w[0]*x[0] + w[1]*x[1] + w[2]*x[2] + w[3]*x[3]));
    const z = W2.map(w => w[H] + h.reduce((s, v, i) => s + v * w[i], 0));
    const m = Math.max(...z), e = z.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b);
    return { h, p: e.map(v => v / s) };
  }
  train() {                                                // online SGD, cross-entropy loss
    const { H, K, W1, W2, lr } = this;
    const [X, Y] = this.makeData(this.nTrain), [Xt, Yt] = this.makeData(this.nTest);
    for (let ep = 0; ep < this.epochs; ep++)
      for (let n = 0; n < X.length; n++) {
        const x = X[n], { h, p } = this.forward(x);
        const d2 = p.map((v, k) => v - (k === Y[n] ? 1 : 0));
        const d1 = h.map((v, i) => (1 - v * v) * d2.reduce((s, d, k) => s + d * W2[k][i], 0));
        W2.forEach((w, k) => { for (let i = 0; i < H; i++) w[i] -= lr * d2[k] * h[i]; w[H] -= lr * d2[k]; });
        W1.forEach((w, i) => { for (let j = 0; j < 4; j++) w[j] -= lr * d1[i] * x[j]; w[4] -= lr * d1[i]; });
      }
    const conf = Array.from({ length: K }, () => Array(K).fill(0));
    Xt.forEach((x, i) => conf[Yt[i]][argmax(this.forward(x).p)]++);
    return { acc: conf.reduce((s, r, i) => s + r[i], 0) / Xt.length, conf };
  }
  predict(raw) {                                           // returns probabilities + XAI feature importance
    const x = raw.map((v, j) => v / SC[j]), { p } = this.forward(x), top = argmax(p);
    const imp = [0, 1, 2, 3].map(j => {                    // counterfactual: set sensor j to normal baseline
      const y = x.slice(); y[j] = MU[0][j] / SC[j];
      return Math.max(0, p[top] - this.forward(y).p[top]);
    });
    return { p, imp, top };
  }
}
