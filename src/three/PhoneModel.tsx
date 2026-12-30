import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Pose } from "./poses";
import { apertureGeometry, roundedPlane, setAperture, slab } from "./geometry";
import { drawLabel, drawLockScreen } from "./textures";

// The phone, built from code. 1 unit = 1 cm, using Apple's published size.
// +z is the screen side, -z is the camera side.
const W = 7.19;
const H = 15;
const D = 0.875;
const RADIUS = 1.2;
const LENS = 0.56; // radius of the glass

type Props = {
  chip: string;
  hex: string;
  pose: RefObject<Pose>; // current pose, updated every frame by PhoneScene
};

export function PhoneModel({ chip, hex, pose }: Props) {
  const front = useRef<THREE.Group>(null);
  const core = useRef<THREE.Group>(null);
  const coil = useRef<THREE.Group>(null);
  const back = useRef<THREE.Group>(null);
  const chipLight = useRef<THREE.MeshStandardMaterial>(null);

  const geo = useMemo(
    () => ({
      frame: slab(W, H, D, RADIUS, { bevel: 0.17, wall: 0.42 }),
      glass: slab(W - 0.28, H - 0.28, 0.1, RADIUS - 0.14, { bevel: 0.04 }),
      screen: roundedPlane(W - 0.56, H - 0.56, RADIUS - 0.28),
      backPanel: slab(W - 0.34, H - 0.34, 0.1, RADIUS - 0.17, { bevel: 0.04 }),
      plateau: slab(W - 0.5, 4.05, 0.3, 1.05, { bevel: 0.12 }),
      midPlate: slab(W - 0.9, H - 0.9, 0.08, RADIUS - 0.45),
      board: slab(2.5, 8.6, 0.12, 0.25),
      battery: slab(3.3, 8.6, 0.34, 0.3, { bevel: 0.08 }),
      chip: slab(2.1, 2.1, 0.16, 0.14),
      chipLabel: roundedPlane(1.86, 1.86, 0.1),
      port: roundedPlane(0.95, 0.32, 0.16),
      batteryLabel: roundedPlane(2.6, 1.2, 0.1),
      aperture: apertureGeometry(LENS * 0.8),
    }),
    [],
  );

  // One shared material each, so changing the color repaints every painted part.
  const mat = useMemo(
    () => ({
      metal: new THREE.MeshPhysicalMaterial({ metalness: 0.85, roughness: 0.36, clearcoat: 0.25, clearcoatRoughness: 0.4 }),
      matte: new THREE.MeshPhysicalMaterial({ metalness: 0.45, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35 }),
      black: new THREE.MeshPhysicalMaterial({ color: "#050506", roughness: 0.12, specularIntensity: 0.15, clearcoat: 0.2 }),
      steel: new THREE.MeshStandardMaterial({ color: "#8d9096", metalness: 1, roughness: 0.3 }),
      copper: new THREE.MeshStandardMaterial({ color: "#c77b4a", metalness: 1, roughness: 0.32 }),
      board: new THREE.MeshStandardMaterial({ color: "#173229", metalness: 0.3, roughness: 0.55 }),
      dark: new THREE.MeshStandardMaterial({ color: "#1d1e21", metalness: 0.4, roughness: 0.5 }),
    }),
    [],
  );

  // Redraw the lock screen when the color or the minute changes.
  const [minute, setMinute] = useState(() => Math.floor(Date.now() / 60000));
  useEffect(() => {
    const timer = setInterval(() => setMinute(Math.floor(Date.now() / 60000)), 1000);
    return () => clearInterval(timer);
  }, []);
  const lockScreen = useMemo(() => drawLockScreen(hex), [hex, minute]);
  useEffect(() => () => lockScreen.dispose(), [lockScreen]);

  const chipLabel = useMemo(() => drawLabel(chip, "#111214", 512, 512, 128), [chip]);
  const batteryLabel = useMemo(() => drawLabel("Li-ion", "#1d1e21", 512, 236, 110), []);

  const target = useMemo(() => new THREE.Color(hex), [hex]);
  const painted = useRef(false);

  useFrame(({ clock }, delta) => {
    // Paint: fade to the new color (instantly the first time)
    const amount = painted.current ? 1 - Math.exp(-5 * delta) : 1;
    painted.current = true;
    mat.metal.color.lerp(target, amount);
    mat.matte.color.lerp(target, amount);

    // Exploded view: every layer slides along z by a different distance
    const { explode, aperture } = pose.current;
    front.current!.position.z = D / 2 - 0.03 + explode * 9;
    core.current!.position.z = explode * 3.4;
    coil.current!.position.z = -0.24 - explode * 1.7;
    back.current!.position.z = -D / 2 + 0.03 - explode * 3.6;
    core.current!.visible = coil.current!.visible = explode > 0.001;
    chipLight.current!.emissiveIntensity = explode * (1.5 + Math.sin(clock.elapsedTime * 2.4) * 0.5);

    setAperture(geo.aperture, aperture, LENS * 0.8);
  });

  return (
    <group>
      {/* Frame and buttons */}
      <mesh geometry={geo.frame} material={mat.metal} />
      <mesh geometry={geo.midPlate} material={mat.steel} position-z={-0.12} />
      <SideButton x={-W / 2} y={4.4} length={0.75} material={mat.metal} />
      <SideButton x={-W / 2} y={2.9} length={1.2} material={mat.metal} />
      <SideButton x={-W / 2} y={1.4} length={1.2} material={mat.metal} />
      <SideButton x={W / 2} y={2.5} length={1.9} material={mat.metal} />
      <SideButton x={W / 2} y={-2.2} length={1.5} material={mat.metal} />
      <mesh geometry={geo.port} material={mat.black} position={[0, -H / 2 - 0.004, 0]} rotation-x={Math.PI / 2} />

      {/* Screen */}
      <group ref={front}>
        <mesh geometry={geo.glass} material={mat.black} />
        <mesh geometry={geo.screen} position-z={0.053}>
          <meshPhysicalMaterial
            color="#000"
            roughness={0.25}
            specularIntensity={0.1}
            clearcoat={0.22}
            clearcoatRoughness={0.04}
            emissive="#fff"
            emissiveMap={lockScreen}
            emissiveIntensity={1.15}
          />
        </mesh>
      </group>

      {/* Battery, logic board and chip */}
      <group ref={core}>
        <mesh geometry={geo.battery} material={mat.dark} position={[-1.35, -1.9, 0]} />
        <mesh geometry={geo.batteryLabel} position={[-1.35, -1.9, 0.175]}>
          <meshStandardMaterial map={batteryLabel} roughness={0.6} />
        </mesh>
        <mesh geometry={geo.board} material={mat.board} position={[1.75, 1.2, 0]} />
        <mesh geometry={geo.chip} position={[1.75, 2.7, 0.12]}>
          <meshStandardMaterial ref={chipLight} color="#c9ccd2" metalness={1} roughness={0.25} emissive={hex} />
        </mesh>
        <mesh geometry={geo.chipLabel} position={[1.75, 2.7, 0.205]}>
          <meshStandardMaterial map={chipLabel} metalness={0.3} roughness={0.35} emissive="#fff" emissiveMap={chipLabel} emissiveIntensity={0.5} />
        </mesh>
        <BoardParts dark={mat.dark} steel={mat.steel} />
      </group>

      {/* Wireless charging coil */}
      <group ref={coil} position-y={-1.4}>
        {[1.5, 1.68, 1.86, 2.04, 2.22].map((radius) => (
          <mesh key={radius} material={mat.copper}>
            <torusGeometry args={[radius, 0.07, 10, 96]} />
          </mesh>
        ))}
      </group>

      {/* Back panel and cameras, turned around so that inside this group +z points out of the back */}
      <group ref={back} rotation-y={Math.PI}>
        <mesh geometry={geo.backPanel} material={mat.matte} />
        <group position={[0, H / 2 - 2.3, 0.16]}>
          <mesh geometry={geo.plateau} material={mat.metal} />
          <group position-z={0.15}>
            <Lens position={[-2.2, 0.92, 0]} ring={mat.metal} black={mat.black} tint="#27407a" />
            <Lens position={[-2.2, -0.92, 0]} ring={mat.metal} black={mat.black} tint="#5b2a6e" aperture={geo.aperture} blades={mat.steel} />
            <Lens position={[-0.5, 0, 0]} ring={mat.metal} black={mat.black} tint="#1f5a5e" />
            {/* Flash, LiDAR, microphone */}
            <mesh position={[2.45, 0.98, 0]} rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.3, 0.3, 0.04, 40]} />
              <meshPhysicalMaterial color="#fff3d6" roughness={0.3} clearcoat={1} emissive="#ffe2a8" emissiveIntensity={0.25} />
            </mesh>
            <mesh position={[2.45, -0.98, 0]} rotation-x={Math.PI / 2} material={mat.black}>
              <cylinderGeometry args={[0.3, 0.3, 0.04, 40]} />
            </mesh>
            <mesh position={[2.45, 0, 0]} rotation-x={Math.PI / 2} material={mat.black}>
              <cylinderGeometry args={[0.06, 0.06, 0.02, 20]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

function SideButton({ x, y, length, material }: { x: number; y: number; length: number; material: THREE.Material }) {
  return (
    <mesh position={[x, y, 0]} scale={[0.35, 1, 1]} material={material}>
      <capsuleGeometry args={[0.14, length, 6, 16]} />
    </mesh>
  );
}

type LensProps = {
  position: [number, number, number];
  ring: THREE.Material;
  black: THREE.Material;
  tint: string;
  aperture?: THREE.BufferGeometry;
  blades?: THREE.Material;
};

function Lens({ position, ring, black, tint, aperture, blades }: LensProps) {
  return (
    <group position={position}>
      <mesh rotation-x={Math.PI / 2} position-z={0.09} material={ring}>
        <cylinderGeometry args={[0.8, 0.83, 0.18, 72]} />
      </mesh>
      <mesh position-z={0.18} material={ring}>
        <torusGeometry args={[0.75, 0.055, 16, 72]} />
      </mesh>
      <mesh position-z={0.182} material={black}>
        <circleGeometry args={[0.73, 64]} />
      </mesh>
      {/* Coated glass element */}
      <mesh position-z={0.185}>
        <circleGeometry args={[LENS * 0.8, 64]} />
        <meshPhysicalMaterial color={tint} metalness={0.5} roughness={0.15} clearcoat={0.3} iridescence={0.3} iridescenceIOR={1.6} />
      </mesh>
      <mesh position-z={0.188} material={black}>
        <circleGeometry args={[LENS * 0.26, 48]} />
      </mesh>
      {aperture && <mesh geometry={aperture} material={blades} position-z={0.192} />}
      <mesh position-z={0.194} material={black}>
        <ringGeometry args={[LENS * 0.78, LENS * 0.92, 64]} />
      </mesh>
    </group>
  );
}

// Small components on the logic board: [x, y, width, height]
const PARTS: [number, number, number, number][] = [
  [1.2, 4.7, 0.9, 0.8],
  [2.35, 4.7, 0.8, 0.8],
  [1.3, 0.9, 1.1, 1.1],
  [2.45, 1.15, 0.6, 0.6],
  [2.45, 0.4, 0.6, 0.5],
  [1.15, -0.5, 0.8, 0.9],
  [2.2, -0.6, 0.9, 1.1],
  [1.7, -2, 1.7, 0.9],
];

function BoardParts({ dark, steel }: { dark: THREE.Material; steel: THREE.Material }) {
  return PARTS.map(([x, y, w, h], i) => (
    <mesh key={i} position={[x, y, 0.1]} material={i % 3 === 0 ? steel : dark}>
      <boxGeometry args={[w, h, 0.1]} />
    </mesh>
  ));
}
