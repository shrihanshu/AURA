import React, { useEffect, useRef } from "react";
import { Disc, Mark } from "./Brand.jsx";

// Coordinates are relative to the width of the original halftone disc.
function dots() {
  let seed = 47;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 180 * 27 }, (_, i) => {
    const ring = Math.floor(i / 180);
    const a = ((i % 180) * Math.PI) / 90;
    const r = 0.49 - ring * 0.0165;
    const x = Math.cos(a) * r,
      y = Math.sin(a) * r;
    const drift = a + (random() - 0.5) * 1.3;
    const radius = 0.23 + 0.335 * Math.sqrt(random());
    let dx = Math.cos(drift) * radius,
      dy = Math.sin(drift) * radius;
    // Leave an envelope of clear paper around the lettering.
    if (Math.abs(dx) < 0.395 && Math.abs(dy) < 0.14)
      dy = Math.sign(dy || 1) * (0.14 + random() * 0.32);
    return {
      x,
      y,
      u: random(),
      v: random(),
      ox: 0,
      oy: 0,
      dx: dx - x,
      dy: dy - y,
      size: 0.005 + ring * 0.00032,
      final: 0.0015 + random() ** 2 * 0.006,
      delay: random() * 0.24,
    };
  });
}
const ease = (n) => {
  n = Math.min(1, Math.max(0, n));
  return n * n * (3 - 2 * n);
};
export default function Scatter({ reduced, field }) {
  const root = useRef(null);
  useEffect(() => {
    const el = root.current,
      canvas = field?.current ?? el.querySelector("canvas"),
      area = field ? canvas.parentElement : el,
      ctx = canvas.getContext("2d");
    const points = dots();
    let frame,
      visible = false,
      hover = false,
      time = 0,
      last = 0,
      amount = 0,
      previous = -1;
    const cursor = { x: 0, y: 0 };
    let width,
      height,
      diameter,
      cx,
      cy,
      ratio,
      zones = [],
      moving = false;
    function measure() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      ratio = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      diameter = el.offsetWidth;
      const art = el.parentElement;
      cx = field ? art.offsetLeft + diameter / 2 : width / 2;
      cy = field ? art.offsetTop + diameter / 2 : height / 2;
      if (field) {
        const bounds = area.getBoundingClientRect();
        zones = [...area.querySelectorAll(".headline, .indexline > *")].map(
          (node) => {
            const r = node.getBoundingClientRect();
            const css = getComputedStyle(node);
            return [
              r.left - bounds.left,
              r.top - bounds.top + parseFloat(css.paddingTop),
              r.right - bounds.left,
              r.bottom - bounds.top - parseFloat(css.paddingBottom),
            ];
          },
        );
      }
      previous = -1;
      draw(reduced ? 1 : amount);
    }
    function draw(t) {
      if (previous === t && !moving) return;
      if (previous !== t) {
        const fade = ease(t * 5);
        el.style.setProperty("--fade", fade);
        el.style.setProperty("--red", ease((t - 0.2) / 0.27));
        canvas.style.opacity = fade;
        previous = t;
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      moving = false;
      if (!t) return;
      const radius = Math.min(150, width * 0.24);
      const density = Math.min(1, Math.sqrt((width * height) / 1100000));
      ctx.fillStyle = "#c72a09";
      ctx.beginPath();
      for (const p of points) {
        const k = ease((t - p.delay) / 0.76);
        const swirl = Math.sin(k * Math.PI) * 0.26;
        let x = cx + diameter * (p.x - p.y * swirl);
        let y = cy + diameter * (p.y + p.x * swirl);
        x += k * (field ? p.u * width - x : p.dx * diameter);
        y += k * (field ? p.v * height - y : p.dy * diameter);
        let size =
          p.size * diameter * 0.66 * (1 - k) +
          k * p.final * (field ? 410 * density : diameter * 0.66);
        if (field) {
          // Ease toward a radial displacement, then settle back into place.
          const dx = x - cursor.x,
            dy = y - cursor.y;
          const distance = hover ? Math.sqrt(dx * dx + dy * dy) : radius;
          const force =
            distance < radius
              ? (k * (radius - distance) * 0.82) / Math.max(1, distance)
              : 0;
          const speed = force ? 0.32 : 0.135;
          const mx = (dx * force - p.ox) * speed,
            my = (dy * force - p.oy) * speed;
          p.ox += mx;
          p.oy += my;
          if (Math.abs(mx) + Math.abs(my) > 0.025) moving = true;
          x += p.ox;
          y += p.oy;
          // Feather the field around the copy and the wordmark.
          const gap = Math.max(
            Math.abs(x - cx) - diameter * 0.37,
            Math.abs(y - cy - diameter * 0.013) - diameter * 0.1,
          );
          size *= 1 - ease((t - 0.18) / 0.32) * (1 - ease(gap / 38));
          for (const [left, top, right, bottom] of zones) {
            const edge = Math.max(left - x, x - right, top - y, y - bottom);
            if (edge < 50) size *= 0.24 + 0.76 * ease(edge / 50);
          }
        }
        if (size < 0.38) continue;
        ctx.moveTo(x, y - size);
        ctx.lineTo(x + size, y);
        ctx.lineTo(x, y + size);
        ctx.lineTo(x - size, y);
        ctx.closePath();
      }
      ctx.fill();
    }
    function tick(now) {
      frame = requestAnimationFrame(tick);
      if (now - last < 30) return;
      const dt = Math.min(60, now - last);
      last = now;
      if (!hover) time = (time + dt) % 9700;
      const target = hover || (time > 2100 && time < 6550) ? 1 : 0;
      amount = Math.min(
        1,
        Math.max(0, amount + ((target ? 1 : -1) * dt) / (hover ? 1050 : 2200)),
      );
      draw(amount);
    }
    const enter = (e) => {
      if (reduced) return;
      const rect = area.getBoundingClientRect();
      cursor.x = e.clientX - rect.left;
      cursor.y = e.clientY - rect.top;
      hover = true;
      moving = true;
    };
    const leave = () => {
      hover = false;
      time = 0;
      moving = true;
    };
    const resize = new ResizeObserver(measure);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible && !reduced) frame = requestAnimationFrame(tick);
    });
    resize.observe(canvas);
    resize.observe(el);
    observer.observe(area);
    area.addEventListener("pointermove", enter);
    area.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      area.removeEventListener("pointermove", enter);
      area.removeEventListener("pointerleave", leave);
    };
  }, [reduced, field]);
  return (
    <div ref={root} className="scatter">
      <Disc />
      {!field && <canvas aria-hidden="true" />}
      <div aria-hidden="true">
        <Mark />
      </div>
    </div>
  );
}
