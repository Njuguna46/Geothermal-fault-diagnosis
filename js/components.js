/* components.js - ES6 module: custom A-Frame ECS components mutated by the inference engine */
export function registerComponents() {
  AFRAME.registerComponent("turbine", { schema: { rpm: { default: 2 } },
    tick(t, dt) { this.el.object3D.rotation.z += this.data.rpm * dt / 1000; } });
  AFRAME.registerComponent("steamvent", { schema: { rate: { default: 0 } },
    tick(t) { const r = this.data.rate, s = 1 + 0.2 * Math.sin(t / 90), m = this.el.getObject3D("mesh");
      this.el.object3D.scale.set(s, 0.2 + r * s, s); if (m) m.material.opacity = Math.min(0.8, r * 0.8); } });
  AFRAME.registerComponent("breaker", { schema: { open: { default: false } },
    update() { this.el.object3D.rotation.z = this.data.open ? 0.6 : 0;
      this.el.querySelector("a-box").setAttribute("color", this.data.open ? "#ff3b30" : "#34c759"); } });
  AFRAME.registerComponent("glow", { schema: { level: { default: 0 } },
    update() { const l = this.data.level;
      this.el.setAttribute("material", { emissive: `rgb(${Math.round(255*l)},${Math.round(60*(1-l))},0)`, emissiveIntensity: 0.2 + l }); } });
}
