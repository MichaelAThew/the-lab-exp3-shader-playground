#version 300 es
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_bass;
uniform float u_mid;
uniform float u_treble;

in vec2 v_uv;
out vec4 fragColor;

#define PI 3.14159265359

// Rotation
mat2 rot(float a) {
    float s = sin(a), c = cos(a);
    return mat2(c, -s, s, c);
}

// Smooth HSV to RGB
vec3 hsv2rgb(vec3 c) {
    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

// Radial bars
float bars(vec2 p, float count, float width, float freq) {
    float angle = atan(p.y, p.x);
    float r = length(p);

    float bar = abs(fract(angle * count / (2.0 * PI)) - 0.5) * 2.0;
    bar = smoothstep(width, width + 0.1, bar);

    return bar * smoothstep(0.2, 0.3 + freq * 0.5, r) * smoothstep(0.8 + freq * 0.3, 0.5, r);
}

// Circular waveform
float waveform(vec2 p, float amplitude) {
    float angle = atan(p.y, p.x);
    float r = length(p);

    float wave = 0.4 + amplitude * 0.3;
    wave += sin(angle * 8.0 + u_time * 2.0) * amplitude * 0.1;
    wave += sin(angle * 16.0 - u_time * 3.0) * amplitude * 0.05;

    float dist = abs(r - wave);
    return smoothstep(0.05, 0.0, dist);
}

void main() {
    vec2 uv = v_uv;
    float aspect = u_resolution.x / u_resolution.y;
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    float t = u_time;

    // Simulated audio frequencies if not receiving real audio
    // These will be overridden by real audio data when available
    float bass = u_bass + sin(t * 2.0) * 0.3 + 0.5;
    float mid = u_mid + sin(t * 3.0 + 1.0) * 0.3 + 0.5;
    float treble = u_treble + sin(t * 5.0 + 2.0) * 0.3 + 0.5;

    // Mouse influence
    vec2 mousePos = (u_mouse - 0.5) * vec2(aspect, 1.0);
    float mouseDist = length(p - mousePos);
    float mouseEffect = exp(-mouseDist * 2.0);

    // Apply rotation based on mouse
    p *= rot(mouseEffect * 0.5 + t * 0.1);

    vec3 color = vec3(0.02, 0.02, 0.03);

    // Inner pulsing circle (bass)
    float innerRadius = 0.15 + bass * 0.1;
    float inner = 1.0 - smoothstep(innerRadius - 0.02, innerRadius, length(p));
    color += vec3(0.96, 0.35, 0.04) * inner * bass;

    // Radial bars (mid frequencies)
    float barPattern = bars(p, 32.0, 0.3, mid);
    color += vec3(0.96, 0.62, 0.04) * barPattern * mid * 0.8;

    // Outer waveform ring (treble)
    float wave = waveform(p, treble);
    color += vec3(1.0, 0.85, 0.5) * wave * treble;

    // Secondary ring
    float ring2 = waveform(p * 1.5, mid);
    color += vec3(0.85, 0.47, 0.02) * ring2 * mid * 0.5;

    // Particle-like dots
    for (int i = 0; i < 8; i++) {
        float fi = float(i);
        float angle = fi * PI * 0.25 + t * (0.5 + fi * 0.1);
        float radius = 0.3 + bass * 0.2 + sin(t * 2.0 + fi) * 0.05;
        vec2 dotPos = vec2(cos(angle), sin(angle)) * radius;
        float dot = 1.0 - smoothstep(0.0, 0.03, length(p - dotPos));
        color += vec3(1.0, 0.9, 0.7) * dot;
    }

    // Glow effect
    float glow = exp(-length(p) * 2.0) * bass * 0.5;
    color += vec3(0.96, 0.62, 0.04) * glow;

    // Scanlines
    float scanline = sin(uv.y * u_resolution.y * 0.5) * 0.03;
    color -= scanline;

    // Vignette
    float vignette = 1.0 - length(uv - 0.5) * 0.8;
    color *= vignette;

    fragColor = vec4(color, 1.0);
}
