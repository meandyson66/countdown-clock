/**
 * LookPresetController — finite look presets.
 * Without dedicated photos, non-front presets are marked 素材待补充 (no fake crop-as-real).
 */
export class LookPresetController {
  /**
   * @param {{ presets: object, onChange?: (id:string, info:object)=>void }} opts
   */
  constructor(opts) {
    this.presets = opts.presets || {};
    this.onChange = opts.onChange;
    this.current = "look_front";
  }

  list() {
    return Object.entries(this.presets).map(([id, info]) => ({ id, ...info }));
  }

  /**
   * @returns {{ ok:boolean, id:string, status:string, note?:string }}
   */
  set(id) {
    const info = this.presets[id];
    if (!info) return { ok: false, id, status: "unknown" };
    if (info.status && info.status !== "available") {
      return { ok: false, id, status: info.status, note: info.note };
    }
    this.current = id;
    this.onChange?.(id, info);
    return { ok: true, id, status: "available", note: info.note };
  }
}
