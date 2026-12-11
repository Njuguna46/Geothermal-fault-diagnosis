/* ml.worker.js - ES6 module Web Worker: trains and queries the MLP off the main thread (keeps 3D at 60 FPS) */
import { MLP } from './MLModel.js';
const model = new MLP();
const metrics = model.train();
onmessage = e => postMessage({ ...model.predict(e.data.x), ...metrics });
