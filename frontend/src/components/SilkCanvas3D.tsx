import { Component, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const silkVertexShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying float vElevation;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave1 = sin(pos.x * 1.45 + uTime * 0.9) * 0.22;
    float wave2 = cos(pos.y * 1.85 - uTime * 0.65) * 0.14;
    float fold = sin((pos.x + pos.y) * 2.3 + uTime * 1.15) * 0.09;
    float elevation = wave1 + wave2 + fold;
    pos.z += elevation;
    vElevation = elevation;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const silkFragmentShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying float vElevation;

  void main() {
    vec3 ivory = vec3(0.973, 0.961, 0.937);      // #F8F5EF
    vec3 champagne = vec3(0.910, 0.863, 0.784);  // #E8DCC8
    vec3 softBeige = vec3(0.851, 0.780, 0.678);  // #D9C7AD
    vec3 mutedGold = vec3(0.690, 0.553, 0.341);  // #B08D57
    vec3 deepWine = vec3(0.447, 0.184, 0.263);   // #722F43

    float crest = smoothstep(-0.32, 0.38, vElevation);
    float highlight = pow(max(0.0, crest), 2.4);
    float ribbonBand = smoothstep(0.15, 0.52, sin(vUv.x * 4.5 + vUv.y * 2.2 - uTime * 0.35) * 0.5 + 0.5);

    vec3 base = mix(softBeige, champagne, crest);
    base = mix(base, ivory, highlight * 0.85);
    base = mix(base, mutedGold, highlight * 0.22 * ribbonBand);
    base = mix(base, deepWine, (1.0 - crest) * 0.06);

    float edgeX = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
    float edgeY = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
    float alpha = edgeX * edgeY * 0.88;

    gl_FragColor = vec4(base, alpha);
  }
`;

function SilkDraperyMesh() {
  const meshRef = useRef<THREE.Mesh>(null);
  const shaderRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
    }),
    []
  );

  useFrame((_, delta) => {
    if (shaderRef.current) {
      shaderRef.current.uniforms.uTime.value += delta;
    }
    if (meshRef.current && shaderRef.current) {
      meshRef.current.rotation.z =
        Math.sin(shaderRef.current.uniforms.uTime.value * 0.18) * 0.03 - 0.14;
    }
  });

  return (
    <mesh
      ref={meshRef}
      position={[0, -0.05, 0]}
      rotation={[-0.25, 0.08, -0.14]}
      scale={[1.15, 1.05, 1]}
    >
      <planeGeometry args={[12.0, 8.0, 72, 48]} />
      <shaderMaterial
        ref={shaderRef}
        vertexShader={silkVertexShader}
        fragmentShader={silkFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function GoldZariParticles({ count = 110 }: { count?: number }) {
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, speeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 9.0;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 5.2;
      pos[i * 3 + 2] = (Math.random() - 0.2) * 2.2;
      spd[i] = 0.25 + Math.random() * 0.55;
    }
    return { positions: pos, speeds: spd };
  }, [count]);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    const posAttr = pointsRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
    const t = state.clock.elapsedTime;

    for (let i = 0; i < count; i++) {
      const s = speeds[i];
      let y = posAttr.getY(i) + delta * 0.14 * s;
      const x = posAttr.getX(i) + Math.sin(t * 0.6 + i) * delta * 0.04;
      if (y > 2.7) y = -2.7;
      posAttr.setXY(i, x, y);
    }
    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#B08D57"
        size={0.042}
        transparent
        opacity={0.65}
        depthWrite={false}
      />
    </points>
  );
}

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function isWebGLSupported(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

interface SilkCanvas3DProps {
  className?: string;
  particleCount?: number;
}

export function SilkCanvas3D({ className = '', particleCount = 110 }: SilkCanvas3DProps) {
  const fallback = (
    <div
      className={`pointer-events-none ${className}`}
      aria-hidden="true"
      style={{
        background:
          'radial-gradient(circle at 30% 25%, rgba(232,220,200,0.75), transparent 55%), radial-gradient(circle at 75% 70%, rgba(176,141,87,0.16), transparent 55%)',
      }}
    />
  );

  if (!isWebGLSupported()) {
    return fallback;
  }

  return (
    <WebGLErrorBoundary fallback={fallback}>
      <div className={`pointer-events-none ${className}`} aria-hidden="true">
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 0, 4.2], fov: 44 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
          style={{ pointerEvents: 'none' }}
        >
          <SilkDraperyMesh />
          <GoldZariParticles count={particleCount} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
