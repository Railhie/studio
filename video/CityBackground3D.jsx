import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useCurrentFrame, interpolate } from "remotion";

// Reusable 3D building with window grid
function Building({ position, size, color, windowColor = "#cfe8ff", rows = 4, cols = 2 }) {
  const [w, h, d] = size;
  const windows = [];
  const frontZ = position[0] > 0 ? -w / 2 - 0.02 : w / 2 + 0.02;
  const faceSign = position[0] > 0 ? -1 : 1;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wy = -h / 2 + 1.4 + r * ((h - 2.2) / Math.max(rows, 1));
      const wz = -d / 2 + 1.2 + c * ((d - 2.4) / Math.max(cols - 1, 1));
      windows.push(
        <mesh key={`${r}-${c}`} position={[frontZ, wy, cols === 1 ? 0 : wz]}>
          <boxGeometry args={[0.08, 0.9, 1.0]} />
          <meshStandardMaterial color={windowColor} emissive={windowColor} emissiveIntensity={0.18} />
        </mesh>
      );
    }
  }

  return (
    <group position={position}>
      {/* Main building body */}
      <mesh>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* Roof ledge */}
      <mesh position={[0, h / 2 + 0.15, 0]}>
        <boxGeometry args={[w + 0.35, 0.3, d + 0.35]} />
        <meshStandardMaterial color="#3c4043" />
      </mesh>
      {/* Door facing road */}
      <mesh position={[faceSign * (-w / 2 - 0.02), -h / 2 + 1.0, 0]}>
        <boxGeometry args={[0.1, 2.0, 1.4]} />
        <meshStandardMaterial color="#2b2d30" />
      </mesh>
      {windows}
    </group>
  );
}

// Reusable 3D low-poly car / taxi
function Taxi({ position = [1.4, 0, 1.5], color = "#f5c714", frame = 0, moving = false }) {
  const zOffset = moving ? (frame * 0.08) % 24 - 10 : 0;
  return (
    <group position={[position[0], position[1], position[2] + zOffset]}>
      {/* Chassis */}
      <mesh position={[0, 0.65, 0]}>
        <boxGeometry args={[1.9, 0.75, 4.2]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* Cabin */}
      <mesh position={[0, 1.35, -0.2]}>
        <boxGeometry args={[1.65, 0.7, 2.1]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* Windshield & rear glass */}
      <mesh position={[0, 1.35, -0.2]}>
        <boxGeometry args={[1.68, 0.52, 1.9]} />
        <meshStandardMaterial color="#a8d5f2" metalness={0.3} roughness={0.2} />
      </mesh>
      {/* Taxi roof sign */}
      <mesh position={[0, 1.8, -0.2]}>
        <boxGeometry args={[0.55, 0.2, 0.3]} />
        <meshStandardMaterial color="#fff7cc" emissive="#ffe066" emissiveIntensity={0.6} />
      </mesh>
      {/* Wheels */}
      {[
        [-0.95, 0.35, 1.3],
        [0.95, 0.35, 1.3],
        [-0.95, 0.35, -1.3],
        [0.95, 0.35, -1.3],
      ].map((wp, i) => (
        <mesh key={i} position={wp} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.35, 0.35, 0.25, 12]} />
          <meshStandardMaterial color="#1f2023" />
        </mesh>
      ))}
      {/* Headlights */}
      <mesh position={[-0.6, 0.68, 2.11]}>
        <boxGeometry args={[0.35, 0.2, 0.08]} />
        <meshStandardMaterial color="#fffbe6" emissive="#fff3b0" emissiveIntensity={0.9} />
      </mesh>
      <mesh position={[0.6, 0.68, 2.11]}>
        <boxGeometry args={[0.35, 0.2, 0.08]} />
        <meshStandardMaterial color="#fffbe6" emissive="#fff3b0" emissiveIntensity={0.9} />
      </mesh>
    </group>
  );
}

// Reusable streetlight
function StreetLight({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 2.6, 0]}>
        <cylinderGeometry args={[0.08, 0.1, 5.2, 8]} />
        <meshStandardMaterial color="#3b3f46" />
      </mesh>
      <mesh position={[-0.6, 5.1, 0]}>
        <boxGeometry args={[1.3, 0.12, 0.18]} />
        <meshStandardMaterial color="#3b3f46" />
      </mesh>
      <mesh position={[-1.1, 4.95, 0]}>
        <boxGeometry args={[0.35, 0.18, 0.35]} />
        <meshStandardMaterial color="#fff5cc" emissive="#ffe58f" emissiveIntensity={0.8} />
      </mesh>
    </group>
  );
}

// Reusable low-poly tree
function LowPolyTree({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.18, 0.24, 1.8, 7]} />
        <meshStandardMaterial color="#6e4b32" />
      </mesh>
      <mesh position={[0, 2.5, 0]}>
        <coneGeometry args={[1.1, 2.2, 7]} />
        <meshStandardMaterial color="#2e8b57" />
      </mesh>
    </group>
  );
}

export const CityBackground3D = ({
  width = 1080,
  height = 1920,
  background = "city",
  palette = {},
  dur = 150,
}) => {
  const frame = useCurrentFrame();
  const safeDur = Math.max(dur, 30);

  // Smooth camera dolly-in + subtle pan across the scene duration
  const camZ = interpolate(frame, [0, safeDur], [13.5, 7.2], { extrapolateRight: "clamp" });
  const camX = interpolate(frame, [0, safeDur], [-0.4, 0.6], { extrapolateRight: "clamp" });
  const camY = interpolate(frame, [0, safeDur], [2.4, 2.1], { extrapolateRight: "clamp" });

  const isNight = String(background).toLowerCase().includes("night");
  const skyColor = isNight ? "#1a2540" : palette.sky || "#b8d8f0";
  const accentColor = palette.accent || "#f5c714";

  // Road dashed center markings
  const dashes = [];
  for (let z = -26; z <= 18; z += 4) {
    dashes.push(
      <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, z]}>
        <planeGeometry args={[0.25, 1.8]} />
        <meshStandardMaterial color="#f8e16c" />
      </mesh>
    );
  }

  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={{ position: [camX, camY, camZ], fov: 48 }}
      style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
    >
      <ambientLight intensity={isNight ? 0.35 : 0.78} />
      <directionalLight position={[10, 16, 10]} intensity={isNight ? 0.55 : 1.25} />
      <color attach="background" args={[skyColor]} />

      {/* Ground / Asphalt Road */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[70, 70]} />
        <meshStandardMaterial color="#2e3136" />
      </mesh>
      {dashes}

      {/* Left & Right Sidewalks */}
      <mesh position={[6.5, 0.12, -2]}>
        <boxGeometry args={[4.5, 0.24, 60]} />
        <meshStandardMaterial color="#b8b8bd" />
      </mesh>
      <mesh position={[-6.5, 0.12, -2]}>
        <boxGeometry args={[4.5, 0.24, 60]} />
        <meshStandardMaterial color="#b8b8bd" />
      </mesh>

      {/* Buildings (Right side) */}
      <Building position={[11.2, 4.8, -8]} size={[5.2, 9.6, 8]} color="#148f85" rows={4} cols={3} />
      <Building position={[11.2, 5.8, 3]} size={[5.2, 11.6, 9]} color="#b84738" rows={5} cols={3} />
      <Building position={[11.2, 4.2, -18]} size={[5.2, 8.4, 8]} color="#d4a373" rows={3} cols={2} />

      {/* Buildings (Left side) */}
      <Building position={[-11.2, 5.5, -2]} size={[5.2, 11, 12]} color="#ad947a" rows={4} cols={3} />
      <Building position={[-11.2, 6.2, -16]} size={[5.2, 12.4, 10]} color="#4a6fa5" rows={5} cols={3} />

      {/* Foreground & Passing Yellow Taxis */}
      <Taxi position={[1.8, 0, 1.5]} color={accentColor} frame={frame} moving={false} />
      <Taxi position={[-2.1, 0, -9]} color="#e04f3e" frame={frame} moving={true} />

      {/* Streetlights & Trees */}
      <StreetLight position={[5.0, 0, -3]} />
      <StreetLight position={[5.0, 0, -14]} />
      <LowPolyTree position={[-5.2, 0.2, 3]} />
      <LowPolyTree position={[-5.2, 0.2, -8]} />
    </ThreeCanvas>
  );
};
