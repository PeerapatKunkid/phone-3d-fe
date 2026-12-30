// Where the phone is at each stop of the page. Scrolling blends from one pose to the next.
// Want to change the choreography? Edit the numbers here.

export type Pose = {
  x: number; // left/right, as a fraction of the visible width (0 = center)
  y: number; // up/down, as a fraction of the visible height
  rotX: number; // radians
  rotY: number; // Math.PI shows the back
  rotZ: number;
  scale: number;
  focusY: number; // the point of the phone (cm from its center) that sits at x/y
  explode: number; // 0 = assembled, 1 = taken apart
  aperture: number; // 0 = closed (f/4.0), 1 = open (f/1.48)
};

const base: Pose = { x: 0, y: 0, rotX: 0, rotY: 0, rotZ: 0, scale: 1, focusY: 0, explode: 0, aperture: 1 };

export const poses: Record<string, Pose> = {
  intro: { ...base, y: 0.02, rotX: 0.08, rotY: -0.5, rotZ: 0.1, scale: 1.12 },
  display: { ...base, x: -0.2, rotY: 0.42, rotX: -0.05, rotZ: -0.05, scale: 1.3 },
  camera: { ...base, x: 0.18, rotY: Math.PI - 0.5, rotX: 0.12, scale: 2.1, focusY: 5 },
  chip: { ...base, x: -0.13, rotY: Math.PI * 2 - 0.85, rotX: 0.3, rotZ: 0.05, scale: 0.98, explode: 1 },
  battery: { ...base, x: 0.2, rotY: Math.PI * 2 + 1.12, rotX: 0.1, rotZ: -0.42, scale: 1.2 },
  colors: { ...base, x: -0.19, rotY: Math.PI * 3 + 0.5, rotX: 0.06, rotZ: 0.06, scale: 1.22 },
};

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

// Blend two poses. The phone rests on a pose for a while, then moves in the middle of the scroll.
export function blendPoses(from: Pose, to: Pose, progress: number): Pose {
  const t = smooth((progress - 0.3) / 0.65);
  const result = { ...from };
  for (const key of Object.keys(from) as (keyof Pose)[]) {
    result[key] = from[key] + (to[key] - from[key]) * t;
  }
  return result;
}

// Read the scroll position and find the pose for this moment.
export function poseFromScroll(sections: HTMLElement[]): Pose {
  let i = 0;
  while (i < sections.length - 1 && sections[i + 1].offsetTop <= window.scrollY) i++;

  const current = sections[i];
  const next = sections[i + 1];
  const from = poses[current?.dataset.scene ?? "intro"] ?? poses.intro;
  if (!current || !next) return from;

  const to = poses[next.dataset.scene ?? "intro"] ?? poses.intro;
  return blendPoses(from, to, (window.scrollY - current.offsetTop) / (next.offsetTop - current.offsetTop));
}
