"use client";

/**
 * Turns the illustration into pixel art: render the SVG small, reduce it to
 * a limited palette (k-means), cut the soft edges to hard ones, and add a dark
 * outline, then show it scaled up with crisp pixels.
 */

import { useEffect, useRef } from "react";

function kmeans(px: number[][], k: number, iters = 10) {
  // seed with colours spread across the image
  const centers: number[][] = [];
  const step = Math.max(1, Math.floor(px.length / k));
  for (let i = 0; i < k && i * step < px.length; i++) centers.push([...px[i * step]]);
  const assign = new Int32Array(px.length);
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < px.length; i++) {
      let best = 0;
      let bd = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const d = (px[i][0] - centers[c][0]) ** 2 * 0.3 + (px[i][1] - centers[c][1]) ** 2 * 0.59 + (px[i][2] - centers[c][2]) ** 2 * 0.11;
        if (d < bd) {
          bd = d;
          best = c;
        }
      }
      assign[i] = best;
    }
    const sum = centers.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < px.length; i++) {
      const s = sum[assign[i]];
      s[0] += px[i][0];
      s[1] += px[i][1];
      s[2] += px[i][2];
      s[3]++;
    }
    sum.forEach((s, c) => {
      if (s[3]) centers[c] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]];
    });
  }
  return { centers, assign };
}

export function PixelArt({ svg, width, scale, colors = 22, outline = "#1c1018", bg }: { svg: SVGSVGElement | null; width: number; scale: number; colors?: number; outline?: string; bg?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const height = Math.round((width * 480) / 520);

  useEffect(() => {
    if (!svg || !ref.current) return;
    let cancelled = false;
    const xml = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    img.onload = () => {
      if (cancelled || !ref.current) return;
      // render at 4× then box-average down, so thin lines keep their weight
      const big = document.createElement("canvas");
      big.width = width * 4;
      big.height = height * 4;
      const bctx = big.getContext("2d")!;
      bctx.drawImage(img, 0, 0, big.width, big.height);
      const bd = bctx.getImageData(0, 0, big.width, big.height).data;
      const out = ref.current.getContext("2d")!;
      const id = out.createImageData(width, height);
      const pix: number[][] = [];
      const idx: number[] = [];
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          let r = 0;
          let g = 0;
          let b = 0;
          let a = 0;
          for (let yy = 0; yy < 4; yy++)
            for (let xx = 0; xx < 4; xx++) {
              const o = ((y * 4 + yy) * big.width + x * 4 + xx) * 4;
              const al = bd[o + 3] / 255;
              r += bd[o] * al;
              g += bd[o + 1] * al;
              b += bd[o + 2] * al;
              a += al;
            }
          if (a / 16 > 0.5) {
            pix.push([r / a, g / a, b / a]);
            idx.push(y * width + x);
          }
        }
      }
      const { centers, assign } = kmeans(pix, colors);
      const solid = new Uint8Array(width * height);
      idx.forEach((p, i) => {
        const c = centers[assign[i]];
        id.data[p * 4] = c[0];
        id.data[p * 4 + 1] = c[1];
        id.data[p * 4 + 2] = c[2];
        id.data[p * 4 + 3] = 255;
        solid[p] = 1;
      });
      // one-pixel outline around the silhouette
      const o = [parseInt(outline.slice(1, 3), 16), parseInt(outline.slice(3, 5), 16), parseInt(outline.slice(5, 7), 16)];
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const p = y * width + x;
          if (solid[p]) continue;
          const near = (x > 0 && solid[p - 1]) || (x < width - 1 && solid[p + 1]) || (y > 0 && solid[p - width]) || (y < height - 1 && solid[p + width]);
          if (near && y < height - 1) {
            id.data[p * 4] = o[0];
            id.data[p * 4 + 1] = o[1];
            id.data[p * 4 + 2] = o[2];
            id.data[p * 4 + 3] = 255;
          }
        }
      out.clearRect(0, 0, width, height);
      out.putImageData(id, 0, 0);
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
    return () => {
      cancelled = true;
    };
  }, [svg, width, height, colors, outline]);

  return <canvas ref={ref} width={width} height={height} style={{ width: width * scale, height: height * scale, imageRendering: "pixelated", background: bg }} />;
}
