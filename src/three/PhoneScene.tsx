import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { PhoneModel } from "./PhoneModel";
import { poseFromScroll, poses, type Pose } from "./poses";

type Props = { chip: string; hex: string };

export function PhoneScene(props: Props) {
  return (
    <Canvas className="canvas" dpr={[1, 2]} camera={{ fov: 28, position: [0, 0, 52] }} gl={{ alpha: true }} aria-hidden>
      <ambientLight intensity={0.35} />
      <directionalLight position={[12, 18, 24]} intensity={1.4} />
      <directionalLight position={[-20, 6, -14]} intensity={2.2} />
      <Suspense fallback={null}>
        <Rig {...props} />
      </Suspense>
      {/* Metal only looks like metal when it has something to reflect: a studio made of light panels */}
      <Environment resolution={512} frames={1}>
        <color attach="background" args={["#141416"]} />
        <Lightformer form="rect" intensity={5} position={[-7, 3, 5]} scale={[1.6, 12, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={3.5} position={[7, 1, 4]} scale={[2.5, 10, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2.5} position={[0, 8, 1]} scale={[12, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={3} position={[-5, 2, -7]} scale={[3, 10, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2} position={[6, -2, -6]} scale={[2, 9, 1]} target={[0, 0, 0]} />
      </Environment>
    </Canvas>
  );
}

// Moves the phone: scroll pose + entrance + drag + a gentle float, all smoothed.
function Rig({ chip, hex }: Props) {
  const group = useRef<THREE.Group>(null);
  const current = useRef<Pose>({ ...poses.intro });
  const sections = useRef<HTMLElement[]>([]);
  const drag = useDrag();
  const reducedMotion = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const entrance = useRef(reducedMotion ? 0 : 1); // 1 = off stage, 0 = arrived
  const spin = useRef(0); // extra turn when the color changes
  const viewport = useThree((state) => state.viewport);
  const offset = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    sections.current = [...document.querySelectorAll<HTMLElement>("[data-scene]")];
  }, []);

  const firstColor = useRef(true);
  useEffect(() => {
    if (!firstColor.current && !reducedMotion) spin.current = -Math.PI * 2;
    firstColor.current = false;
  }, [hex, reducedMotion]);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05); // avoid a jump after switching tabs
    const pose = current.current;
    const damp = (from: number, to: number, speed: number) =>
      reducedMotion ? to : THREE.MathUtils.damp(from, to, speed, delta);

    // Follow the scroll pose
    const target = poseFromScroll(sections.current);
    for (const key of Object.keys(pose) as (keyof Pose)[]) pose[key] = damp(pose[key], target[key], 6);

    // While looking at the camera, open and close the aperture
    const lookingAtCamera = THREE.MathUtils.smoothstep(pose.scale, 1.7, 2.05);
    if (!reducedMotion) pose.aperture = 1 - lookingAtCamera * (0.5 - 0.5 * Math.cos(clock.elapsedTime * 1.6));

    entrance.current = damp(entrance.current, 0, 2.2);
    spin.current = damp(spin.current, 0, 3.2);
    if (!drag.current.active) {
      drag.current.x = damp(drag.current.x, 0, 3);
      drag.current.y = damp(drag.current.y, 0, 3);
    }

    // Portrait screens: phone in the upper part, text below
    const portrait = viewport.width < viewport.height;
    const x = portrait ? pose.explode * 0.13 : pose.x; // the exploded layers lean left, so re-center them
    const y = portrait ? (pose.x === 0 ? 0 : 0.17) * Math.min(1, Math.abs(pose.x) / 0.18) : pose.y;
    const fit = portrait ? Math.min(0.72, viewport.width / 14) * (1 - pose.explode * 0.25) : Math.min(1, viewport.width / 34);
    const float = reducedMotion ? 0 : Math.sin(clock.elapsedTime * 1.1);

    const g = group.current!;
    const scale = pose.scale * fit * (1 - entrance.current * 0.45);
    g.scale.setScalar(scale);
    g.rotation.set(
      pose.rotX + drag.current.y,
      pose.rotY + drag.current.x + spin.current - entrance.current * Math.PI * 2 + float * 0.035,
      pose.rotZ,
    );

    // Shift so that the focus point (not the phone's center) lands on x/y
    offset.set(0, pose.focusY * scale, 0).applyEuler(g.rotation);
    g.position.set(
      x * viewport.width - offset.x,
      (y - entrance.current * 0.5) * viewport.height - offset.y + float * 0.14,
      -offset.z,
    );
  });

  return (
    <group ref={group}>
      <PhoneModel chip={chip} hex={hex} pose={current} />
    </group>
  );
}

// Drag anywhere outside text and buttons to turn the phone. It swings back on release.
function useDrag() {
  const drag = useRef({ x: 0, y: 0, active: false });

  useEffect(() => {
    const down = (event: PointerEvent) => {
      const el = event.target as HTMLElement;
      if (event.button !== 0 || el.closest("button, p, h2")) return;
      drag.current.active = true;
      document.body.style.userSelect = "none";
    };
    const move = (event: PointerEvent) => {
      if (!drag.current.active) return;
      drag.current.x += event.movementX * 0.008;
      drag.current.y = THREE.MathUtils.clamp(drag.current.y + event.movementY * 0.005, -0.7, 0.7);
    };
    const up = () => {
      drag.current.active = false;
      document.body.style.userSelect = "";
    };
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  return drag;
}
