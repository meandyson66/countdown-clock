/**
 * CabinBaseLayer — photo cabin with windshield alpha (road shows through).
 */
export class CabinBaseLayer {
  /**
   * @param {HTMLElement} host
   * @param {string} src
   */
  constructor(host, src) {
    this.img = document.createElement("img");
    this.img.className = "photo-layer photo-cabin-base";
    this.img.alt = "驾驶舱临时底图（未冻结）";
    this.img.draggable = false;
    this.img.src = src;
    host.appendChild(this.img);
    this.ready = this.img.decode?.().catch(() => {}) || Promise.resolve();
  }

  dispose() {
    this.img.remove();
  }
}
