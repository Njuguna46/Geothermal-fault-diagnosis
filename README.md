# COM 316 Assignment 2 - Case Study A2: KenGen Olkaria Fault Diagnostician
Client-side neuro-symbolic AI twin. Languages: HTML, advanced ES6+ JavaScript (ES modules, classes, Web Worker), JSON, A-Frame 1.5.0.

## Run (ES modules need http, not file://)
    python3 -m http.server 8000      # inside this folder
    open http://localhost:8000       # Chrome / Edge / Firefox (A-Frame is bundled locally)

## Files
- index.html            3D scene + HUD markup
- kb.json               knowledge base (29 CF rules, FOPL, actions, priorities) - loaded with fetch()
- js/MLModel.js         ES6 class MLP (4-10-5 neural network)
- js/ml.worker.js       module Web Worker: trains/queries MLP off the main thread
- js/InferenceEngine.js ES6 class InferenceEngine (fuzzify, backward chaining, CF, non-monotonic default, conflict resolution)
- js/components.js      AFRAME.registerComponent: turbine, steamvent, breaker, glow
- js/main.js            HUD, worker bridge, 3D XAI panels
- docs/                 technical report (PDF)
