export interface MandelbrotView {
  centerX: number;
  centerY: number;
  zoom: number;
  width: number;
  height: number;
  maxIterations: number;
  colorScheme?: string;
}

export interface ColorScheme {
  name: string;
  displayName: string;
  getColor: (iterations: number, maxIterations: number) => { r: number; g: number; b: number };
}

export type QualityMode = 'preview' | 'high';

export class MandelbrotCalculator {
  private static instance: MandelbrotCalculator;

  public static getInstance(): MandelbrotCalculator {
    if (!MandelbrotCalculator.instance) {
      MandelbrotCalculator.instance = new MandelbrotCalculator();
    }
    return MandelbrotCalculator.instance;
  }

  private calculateMandelbrot(cx: number, cy: number, maxIterations: number): number {
    let x = 0;
    let y = 0;
    let iteration = 0;

    while (x * x + y * y <= 4 && iteration < maxIterations) {
      const xTemp = x * x - y * y + cx;
      y = 2 * x * y + cy;
      x = xTemp;
      iteration++;
    }

    return iteration;
  }

  public calculateRegion(
    view: MandelbrotView,
    colorSchemeName: string = 'rainbow',
    onProgress?: (progress: number) => void
  ): ImageData {
    const { centerX, centerY, zoom, width, height, maxIterations } = view;
    const imageData = new ImageData(width, height);
    const data = imageData.data;

    const scale = 4 / (zoom * Math.min(width, height));
    const offsetX = centerX - (width * scale) / 2;
    const offsetY = centerY - (height * scale) / 2;

    const colorScheme = this.getColorScheme(colorSchemeName) || this.getColorScheme('rainbow')!;
    let processedPixels = 0;
    const totalPixels = width * height;

    for (let py = 0; py < height; py++) {
      for (let px = 0; px < width; px++) {
        const x = px * scale + offsetX;
        const y = py * scale + offsetY;

        const iterations = this.calculateMandelbrot(x, y, maxIterations);
        const color = colorScheme.getColor(iterations, maxIterations);

        const index = (py * width + px) * 4;
        data[index] = color.r;
        data[index + 1] = color.g;
        data[index + 2] = color.b;
        data[index + 3] = 255;

        processedPixels++;
      }

      if (onProgress && py % 5 === 0) {
        onProgress(processedPixels / totalPixels);
      }
    }

    return imageData;
  }

  // 彩虹色主题
  private getRainbowColor(iterations: number, maxIterations: number): { r: number; g: number; b: number } {
    if (iterations === maxIterations) {
      return { r: 0, g: 0, b: 0 };
    }
    const hue = (iterations / maxIterations) * 360;
    return this.hslToRgb(hue, 100, 50);
  }

  // 火焰主题
  private getFireColor(iterations: number, maxIterations: number): { r: number; g: number; b: number } {
    if (iterations === maxIterations) {
      return { r: 0, g: 0, b: 0 };
    }
    const ratio = iterations / maxIterations;
    return {
      r: Math.min(255, Math.floor(ratio * 255 * 2)),
      g: Math.min(255, Math.floor(Math.max(0, ratio * 2 - 1) * 255)),
      b: 0
    };
  }

  // 海洋主题
  private getOceanColor(iterations: number, maxIterations: number): { r: number; g: number; b: number } {
    if (iterations === maxIterations) {
      return { r: 0, g: 0, b: 20 };
    }
    const ratio = iterations / maxIterations;
    return {
      r: 0,
      g: Math.floor(ratio * 200),
      b: Math.min(255, Math.floor(ratio * 255 + 50))
    };
  }

  // 灰度主题
  private getGrayscaleColor(iterations: number, maxIterations: number): { r: number; g: number; b: number } {
    if (iterations === maxIterations) {
      return { r: 0, g: 0, b: 0 };
    }
    const value = Math.floor((iterations / maxIterations) * 255);
    return { r: value, g: value, b: value };
  }

  // 霓虹主题
  private getNeonColor(iterations: number, maxIterations: number): { r: number; g: number; b: number } {
    if (iterations === maxIterations) {
      return { r: 0, g: 0, b: 0 };
    }
    const hue = (iterations / maxIterations) * 360;
    return this.hslToRgb(hue, 100, 70);
  }

  // 日落主题
  private getSunsetColor(iterations: number, maxIterations: number): { r: number; g: number; b: number } {
    if (iterations === maxIterations) {
      return { r: 20, g: 0, b: 40 };
    }
    const ratio = iterations / maxIterations;
    // 日落渐变：深紫 -> 紫 -> 粉 -> 橙 -> 黄
    if (ratio < 0.25) {
      return {
        r: Math.floor(75 + ratio * 4 * 60),
        g: Math.floor(ratio * 4 * 20),
        b: Math.floor(130 - ratio * 4 * 30)
      };
    } else if (ratio < 0.5) {
      const t = (ratio - 0.25) * 4;
      return {
        r: Math.floor(135 + t * 40),
        g: Math.floor(20 + t * 50),
        b: Math.floor(100 + t * 55)
      };
    } else if (ratio < 0.75) {
      const t = (ratio - 0.5) * 4;
      return {
        r: Math.floor(175 + t * 50),
        g: Math.floor(70 + t * 100),
        b: Math.floor(155 - t * 60)
      };
    } else {
      const t = (ratio - 0.75) * 4;
      return {
        r: Math.floor(225 + t * 30),
        g: Math.floor(170 + t * 80),
        b: Math.floor(95 + t * 20)
      };
    }
  }

  // 森林主题
  private getForestColor(iterations: number, maxIterations: number): { r: number; g: number; b: number } {
    if (iterations === maxIterations) {
      return { r: 20, g: 40, b: 20 };
    }
    const ratio = iterations / maxIterations;
    // 森林渐变：深绿 -> 绿 -> 浅绿 -> 黄绿 -> 金色
    if (ratio < 0.25) {
      return {
        r: Math.floor(20 + ratio * 4 * 15),
        g: Math.floor(60 + ratio * 4 * 40),
        b: Math.floor(20 + ratio * 4 * 10)
      };
    } else if (ratio < 0.5) {
      const t = (ratio - 0.25) * 4;
      return {
        r: Math.floor(35 + t * 20),
        g: Math.floor(100 + t * 55),
        b: Math.floor(30 + t * 20)
      };
    } else if (ratio < 0.75) {
      const t = (ratio - 0.5) * 4;
      return {
        r: Math.floor(55 + t * 50),
        g: Math.floor(155 + t * 50),
        b: Math.floor(50 + t * 30)
      };
    } else {
      const t = (ratio - 0.75) * 4;
      return {
        r: Math.floor(105 + t * 110),
        g: Math.floor(205 + t * 50),
        b: Math.floor(80 + t * 75)
      };
    }
  }

  // 获取所有颜色主题
  public getColorSchemes(): ColorScheme[] {
    return [
      {
        name: 'rainbow',
        displayName: '彩虹色',
        getColor: (i, m) => this.getRainbowColor(i, m)
      },
      {
        name: 'fire',
        displayName: '火焰色',
        getColor: (i, m) => this.getFireColor(i, m)
      },
      {
        name: 'ocean',
        displayName: '海洋色',
        getColor: (i, m) => this.getOceanColor(i, m)
      },
      {
        name: 'grayscale',
        displayName: '灰度色',
        getColor: (i, m) => this.getGrayscaleColor(i, m)
      },
      {
        name: 'neon',
        displayName: '霓虹色',
        getColor: (i, m) => this.getNeonColor(i, m)
      },
      {
        name: 'sunset',
        displayName: '日落色',
        getColor: (i, m) => this.getSunsetColor(i, m)
      },
      {
        name: 'forest',
        displayName: '森林色',
        getColor: (i, m) => this.getForestColor(i, m)
      }
    ];
  }

  public getColorScheme(name: string): ColorScheme | undefined {
    return this.getColorSchemes().find(s => s.name === name);
  }

  private hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
    h = h / 360;
    s = s / 100;
    l = l / 100;

    let r, g, b;

    if (s === 0) {
      r = g = b = l;
    } else {
      const hue2rgb = (p: number, q: number, t: number) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1/6) return p + (q - p) * 6 * t;
        if (t < 1/2) return q;
        if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
        return p;
      };

      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1/3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1/3);
    }

    return {
      r: Math.round(r * 255),
      g: Math.round(g * 255),
      b: Math.round(b * 255)
    };
  }

  public getDefaultView(): MandelbrotView {
    return {
      centerX: -0.5,
      centerY: 0,
      zoom: 200,
      width: 800,
      height: 600,
      maxIterations: 100,
      colorScheme: 'rainbow'
    };
  }

  public getInterestingLocations(): Array<{ name: string; view: Partial<MandelbrotView> }> {
    return [
      {
        name: "默认视图",
        view: { centerX: -0.5, centerY: 0, zoom: 200 }
      },
      {
        name: "海马谷",
        view: { centerX: -0.75, centerY: 0.1, zoom: 5000 }
      },
      {
        name: "螺旋星系",
        view: { centerX: -0.7533, centerY: 0.1138, zoom: 50000 }
      },
      {
        name: "迷你曼德勃罗",
        view: { centerX: -1.25, centerY: 0, zoom: 2000 }
      },
      {
        name: "闪电谷",
        view: { centerX: -0.8, centerY: 0.156, zoom: 10000 }
      },
      {
        name: "象谷",
        view: { centerX: 0.275, centerY: 0.006, zoom: 3000 }
      },
      {
        name: "龙之谷",
        view: { centerX: -0.748, centerY: 0.1, zoom: 8000 }
      },
      {
        name: "三叉谷",
        view: { centerX: -0.1, centerY: 0.65, zoom: 6000 }
      },
      {
        name: "道格拉斯兔子谷",
        view: { centerX: -0.1226, centerY: 0.744, zoom: 4000 }
      },
      {
        name: "双螺旋谷",
        view: { centerX: -0.743643887037158704752191506114774, centerY: 0.131825904205311970493132056385139, zoom: 100000 }
      }
    ];
  }
}