import * as THREE from "three";

function traceRoundedRect(path: THREE.Path, w: number, h: number, r: number) {
  const x = w / 2;
  const y = h / 2;
  path.moveTo(-x + r, -y);
  path.lineTo(x - r, -y);
  path.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x, y - r);
  path.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  path.lineTo(-x + r, y);
  path.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(-x, -y + r);
  path.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
}

type SlabOptions = {
  bevel?: number;
  wall?: number; // set it to get a hollow frame with walls this thick
};

// A rounded slab centered on the origin. Width, height and depth include the bevel.
export function slab(w: number, h: number, depth: number, radius: number, { bevel = 0.03, wall }: SlabOptions = {}) {
  const shape = new THREE.Shape();
  traceRoundedRect(shape, w, h, radius);
  if (wall) {
    const hole = new THREE.Path();
    traceRoundedRect(hole, w - wall * 2, h - wall * 2, radius - wall);
    shape.holes.push(hole);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: 6,
    curveSegments: 24,
  });
  geometry.translate(0, 0, -depth / 2 + bevel);
  return geometry;
}

// A flat rounded rectangle whose UVs go from 0 to 1, so a texture fills it exactly.
export function roundedPlane(w: number, h: number, radius: number) {
  const shape = new THREE.Shape();
  traceRoundedRect(shape, w, h, radius);
  const geometry = new THREE.ShapeGeometry(shape, 24);
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5);
  }
  return geometry;
}

const APERTURE_SEGMENTS = 72;

export function apertureGeometry(outer: number) {
  return new THREE.RingGeometry(outer * 0.5, outer, APERTURE_SEGMENTS, 1);
}

// Move the inner edge of the ring to a six-sided hole. It twists as it closes, like real blades.
export function setAperture(geometry: THREE.BufferGeometry, open: number, outer: number) {
  const position = geometry.attributes.position;
  const apothem = outer * (0.3 + open * 0.5);
  const twist = open * 0.9;
  const side = Math.PI / 3;
  for (let i = 0; i <= APERTURE_SEGMENTS; i++) {
    const angle = (i / APERTURE_SEGMENTS) * Math.PI * 2;
    const local = ((((angle + twist) % side) + side) % side) - side / 2;
    const r = Math.min(outer * 0.98, apothem / Math.cos(local));
    position.setXY(i, Math.cos(angle) * r, Math.sin(angle) * r);
  }
  position.needsUpdate = true;
}
