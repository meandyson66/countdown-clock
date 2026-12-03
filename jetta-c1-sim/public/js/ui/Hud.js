export class Hud {
  constructor(els) {
    this.els = els;
  }

  setLoading(msg) {
    this.els.loadingEl.style.display = "grid";
    this.els.loadingEl.classList.remove("err");
    this.els.loadingEl.textContent = msg;
  }

  hideLoading() {
    this.els.loadingEl.style.display = "none";
  }

  showFatal(msg) {
    this.els.loadingEl.style.display = "grid";
    this.els.loadingEl.classList.add("err");
    this.els.loadingEl.textContent = String(msg ?? "");
  }

  setStatus(text) {
    if (this.els.statusEl) this.els.statusEl.textContent = text;
  }

  showLive(snap) {
    const e = snap.engine || {};
    if (this.els.speedEl) this.els.speedEl.textContent = String(Math.round(e.speed || 0));
    if (this.els.rpmEl) this.els.rpmEl.textContent = String(Math.round(e.rpm || 0));
    if (this.els.gearEl) this.els.gearEl.textContent = snap.gear || "N";
    if (this.els.engineEl) {
      this.els.engineEl.textContent = e.running ? "RUN" : "STALL";
      this.els.engineEl.dataset.state = e.running ? "run" : "stall";
    }
    if (this.els.biteEl) {
      this.els.biteEl.textContent = e.bitePoint ? "半联动" : "";
      this.els.biteEl.style.opacity = e.bitePoint ? "1" : "0";
    }
    if (this.els.lightsEl) this.els.lightsEl.textContent = snap.lights || "off";
    if (this.els.turnEl) {
      const t = snap.turnSignal || "off";
      this.els.turnEl.textContent = t === "left" ? "←" : t === "right" ? "→" : "";
    }
    if (this.els.hbEl) this.els.hbEl.style.opacity = (snap.handbrake || 0) > 0.2 ? "1" : "0.25";

    const setBar = (el, v) => {
      if (!el) return;
      el.style.transform = `scaleX(${Math.min(1, Math.max(0, v || 0))})`;
    };
    setBar(this.els.barClutch, snap.clutch);
    setBar(this.els.barBrake, snap.brake);
    setBar(this.els.barThrottle, snap.throttle);
  }

  showExam(st) {
    if (!this.els.examEl) return;
    if (!st || (!st.active && !st.finished)) {
      this.els.examEl.textContent = `${st?.examName || "科三考试"}未开始\n点击「开始考试」按检查点评判`;
      return;
    }
    const cur = st.current ? `${st.current.name}：${st.current.hint || ""}` : st.finished ? "已结束" : "";
    const pass =
      st.passed == null ? "" : st.passed ? " · 合格" : " · 不合格";
    this.els.examEl.textContent = `${st.examName || "考试"}  得分 ${st.score}${pass}\n${cur}\n扣分项 ${st.faults.length}`;
  }

  showSelfTest(bus, state) {
    if (!this.els.selfTestEl) return;
    const lines = [];
    lines.push(`ControlBus: ${bus.pass ? "PASS" : "FAIL"}`);
    bus.results.forEach((r) => lines.push(`  - ${r.name}: ${r.pass ? "ok" : "FAIL"}`));
    lines.push(`VehicleState: ${state.pass ? "PASS" : "FAIL"}`);
    state.results.forEach((r) => lines.push(`  - ${r.name}: ${r.pass ? "ok" : "FAIL"}`));
    this.els.selfTestEl.textContent = lines.join("\n");
    this.els.selfTestEl.dataset.pass = String(bus.pass && state.pass);
  }
}
