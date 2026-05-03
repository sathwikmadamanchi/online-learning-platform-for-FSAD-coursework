import { LUTEngine } from './LUTEngine';

interface Star {
  x: number;
  y: number;
  z: number;
  radius: number;
  alpha: number;
  speed: number;
  phase: number;
}

export class StarfieldGPU {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private stars: Star[] = [];
  private lut: LUTEngine;
  private animationFrameId: number = 0;
  private width: number = 0;
  private height: number = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: false });
    if (!ctx) throw new Error('Could not get 2D context');
    this.ctx = ctx;
    this.lut = new LUTEngine(4096);
    
    this.resize();
    this.initStars(200);
    this.animate = this.animate.bind(this);
    window.addEventListener('resize', this.resize.bind(this));
  }

  private resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
  }

  private initStars(count: number) {
    this.stars = [];
    for (let i = 0; i < count; i++) {
      this.stars.push({
        x: Math.random() * this.width - this.width / 2,
        y: Math.random() * this.height - this.height / 2,
        z: Math.random() * 1000 + 100,
        radius: Math.random() * 1.5 + 0.5,
        alpha: Math.random(),
        speed: Math.random() * 2 + 0.5,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  public start() {
    if (!this.animationFrameId) {
      this.animate();
    }
  }

  public stop() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = 0;
    }
  }

  private animate() {
    this.ctx.fillStyle = '#09090b';
    this.ctx.fillRect(0, 0, this.width, this.height);

    const cx = this.width / 2;
    const cy = this.height / 2;

    this.ctx.fillStyle = 'white';

    for (const star of this.stars) {
      star.z -= star.speed;
      if (star.z <= 0) {
        star.z = 1000;
        star.x = Math.random() * this.width - cx;
        star.y = Math.random() * this.height - cy;
      }

      const perspective = 500 / star.z;
      const x = star.x * perspective + cx;
      const y = star.y * perspective + cy;

      if (x < 0 || x > this.width || y < 0 || y > this.height) continue;

      star.phase += 0.05;
      const twinkle = (this.lut.sin(star.phase) + 1) * 0.5;
      
      const alpha = star.alpha * twinkle * (1 - star.z / 1000);
      const r = star.radius * perspective;

      this.ctx.globalAlpha = alpha;
      this.ctx.beginPath();
      this.ctx.arc(x, y, r, 0, Math.PI * 2);
      this.ctx.fill();
    }

    this.ctx.globalAlpha = 1;
    this.animationFrameId = requestAnimationFrame(this.animate);
  }

  public destroy() {
    this.stop();
    window.removeEventListener('resize', this.resize.bind(this));
  }
}
