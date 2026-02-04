// Shader registry
import vertexShader from './common.vert?raw';
import flowFieldShader from './flow-field.frag?raw';
import raymarchingShader from './raymarching.frag?raw';
import reactionDiffusionShader from './reaction-diffusion.frag?raw';
import audioReactiveShader from './audio-reactive.frag?raw';
import fractalShader from './fractal.frag?raw';
import particlesShader from './particles.frag?raw';

export const shaders = [
  {
    id: 'flow-field',
    name: 'Flow Field',
    description: 'Simplex noise-based flow visualization',
    icon: '🌊',
    tag: 'NOISE',
    vertex: vertexShader,
    fragment: flowFieldShader,
    uniforms: [
      { name: 'u_scale', label: 'Scale', min: 1, max: 10, value: 3, step: 0.1 },
      { name: 'u_speed', label: 'Speed', min: 0.1, max: 3, value: 1, step: 0.1 },
      { name: 'u_intensity', label: 'Intensity', min: 0.1, max: 2, value: 0.5, step: 0.1 }
    ]
  },
  {
    id: 'raymarching',
    name: 'Raymarching',
    description: '3D scene from pure mathematics',
    icon: '🔮',
    tag: 'SDF',
    vertex: vertexShader,
    fragment: raymarchingShader,
    uniforms: [
      { name: 'u_fov', label: 'FOV', min: 0.5, max: 3, value: 1.5, step: 0.1 },
      { name: 'u_glow', label: 'Glow', min: 0, max: 2, value: 1, step: 0.1 }
    ]
  },
  {
    id: 'reaction-diffusion',
    name: 'Reaction-Diffusion',
    description: 'Organic pattern generation',
    icon: '🧬',
    tag: 'SIMULATION',
    vertex: vertexShader,
    fragment: reactionDiffusionShader,
    uniforms: [
      { name: 'u_feedRate', label: 'Feed Rate', min: 0.01, max: 0.3, value: 0.1, step: 0.01 },
      { name: 'u_killRate', label: 'Kill Rate', min: 0.01, max: 0.3, value: 0.15, step: 0.01 }
    ]
  },
  {
    id: 'audio-reactive',
    name: 'Audio Reactive',
    description: 'Frequency-driven visualization',
    icon: '🎵',
    tag: 'AUDIO',
    vertex: vertexShader,
    fragment: audioReactiveShader,
    uniforms: [
      { name: 'u_bass', label: 'Bass', min: 0, max: 1, value: 0.5, step: 0.01 },
      { name: 'u_mid', label: 'Mid', min: 0, max: 1, value: 0.5, step: 0.01 },
      { name: 'u_treble', label: 'Treble', min: 0, max: 1, value: 0.5, step: 0.01 }
    ]
  },
  {
    id: 'fractal',
    name: 'Mandelbrot',
    description: 'Infinite fractal zoom',
    icon: '∞',
    tag: 'FRACTAL',
    vertex: vertexShader,
    fragment: fractalShader,
    uniforms: [
      { name: 'u_zoom', label: 'Zoom', min: 0.5, max: 5, value: 1, step: 0.1 },
      { name: 'u_iterations', label: 'Iterations', min: 50, max: 300, value: 100, step: 10 },
      { name: 'u_offset', label: 'Offset X', min: -2, max: 1, value: -0.5, step: 0.01, type: 'vec2', index: 0 }
    ]
  },
  {
    id: 'particles',
    name: 'Particles',
    description: 'GPU-driven particle system',
    icon: '✨',
    tag: 'PARTICLES',
    vertex: vertexShader,
    fragment: particlesShader,
    uniforms: [
      { name: 'u_particleCount', label: 'Count', min: 20, max: 200, value: 100, step: 10 },
      { name: 'u_particleSize', label: 'Size', min: 0.01, max: 0.1, value: 0.03, step: 0.005 },
      { name: 'u_trailLength', label: 'Trail', min: 1, max: 20, value: 10, step: 1 }
    ]
  }
];

export { vertexShader };
