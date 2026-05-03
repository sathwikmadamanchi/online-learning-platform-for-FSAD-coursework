export class LUTEngine {
  private sinLUT: Float32Array;
  private cosLUT: Float32Array;
  private size: number;

  constructor(size: number = 4096) {
    this.size = size;
    this.sinLUT = new Float32Array(size);
    this.cosLUT = new Float32Array(size);
    this.init();
  }

  private init() {
    for (let i = 0; i < this.size; i++) {
      const angle = (i / this.size) * Math.PI * 2;
      this.sinLUT[i] = Math.sin(angle);
      this.cosLUT[i] = Math.cos(angle);
    }
  }

  public sin(angle: number): number {
    const norm = (angle % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const index = Math.floor((norm / (Math.PI * 2)) * this.size) % this.size;
    return this.sinLUT[index];
  }

  public cos(angle: number): number {
    const norm = (angle % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const index = Math.floor((norm / (Math.PI * 2)) * this.size) % this.size;
    return this.cosLUT[index];
  }

  public ease(t: number): number {
    return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
  }
}
