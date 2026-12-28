import { Canvas } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import { useMemo } from 'react';
import { Geometry } from '../../viewport/SceneObjectNode';
import type { BotDefinition } from '../catalog';
import { botTemplate } from '../catalog';

/**
 * A rotatable 3D preview of a bot, drawn from the template's own parts (world transforms).
 * Read-only: it creates no project. One canvas per page keeps WebGL contexts low.
 */
export default function BotPreview3D({ bot }: { bot: BotDefinition }) {
  const parts = useMemo(() => botTemplate(bot).build(), [bot]);
  const { center, radius } = useMemo(() => {
    const ys = parts.map((p) => p.transform.position[1]);
    const r = Math.max(0.25, ...parts.map((p) => Math.hypot(p.transform.position[0], p.transform.position[2], p.transform.position[1] - (Math.max(...ys) + Math.min(...ys)) / 2)));
    return { center: [0, (Math.max(...ys) + Math.min(...ys)) / 2, 0] as [number, number, number], radius: r + 0.12 };
  }, [parts]);
  const d = radius * 2.6;
  return (
    <Canvas camera={{ position: [d * 0.75, center[1] + d * 0.45, d * 0.75], fov: 40, near: 0.01, far: 100 }} dpr={[1, 2]} data-testid="bot-preview-canvas">
      <color attach="background" args={['#14171d']} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 5, 2]} intensity={1.1} />
      <Grid args={[4, 4]} cellSize={0.1} sectionSize={0.5} cellColor="#232831" sectionColor="#2f3641" fadeDistance={6} infiniteGrid />
      {parts.map((p, i) => (
        <mesh key={p.key ?? `${p.name}-${i}`} position={p.transform.position} rotation={p.transform.rotation} scale={p.transform.scale}>
          <Geometry geometry={p.geometry} />
          <meshStandardMaterial color={p.color} roughness={0.6} metalness={0.15} />
        </mesh>
      ))}
      <OrbitControls makeDefault target={center} enableDamping autoRotate autoRotateSpeed={1.2} minDistance={radius} maxDistance={radius * 8} />
    </Canvas>
  );
}
