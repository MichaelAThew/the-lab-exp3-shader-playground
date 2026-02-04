#version 300 es
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_particleCount;
uniform float u_particleSize;
uniform float u_trailLength;

in vec2 v_uv;
out vec4 fragColor;

#define PI 3.14159265359

// Hash functions for pseudo-random
float hash(float n) {
    return fract(sin(n) * 43758.5453);
}

vec2 hash2(float n) {
    return fract(sin(vec2(n, n + 1.0)) * vec2(43758.5453, 22578.1459));
}

vec3 hash3(float n) {
    return fract(sin(vec3(n, n + 1.0, n + 2.0)) * vec3(43758.5453, 22578.1459, 19642.3587));
}

// Smooth noise
float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    float n = i.x + i.y * 57.0;
    return mix(
        mix(hash(n), hash(n + 1.0), f.x),
        mix(hash(n + 57.0), hash(n + 58.0), f.x),
        f.y
    );
}

// Particle position based on time and index
vec2 particlePosition(float index, float time) {
    vec2 seed = hash2(index * 127.1);

    // Base circular motion
    float angle = seed.x * PI * 2.0 + time * (0.2 + seed.y * 0.3);
    float radius = 0.3 + seed.y * 0.4;

    // Add some noise-based turbulence
    float noiseX = noise(vec2(index * 0.1, time * 0.5)) - 0.5;
    float noiseY = noise(vec2(index * 0.1 + 100.0, time * 0.5)) - 0.5;

    vec2 pos = vec2(
        cos(angle) * radius + noiseX * 0.3,
        sin(angle) * radius + noiseY * 0.3
    );

    return pos;
}

// Particle with trail
float particle(vec2 uv, vec2 pos, float size, float brightness) {
    float d = length(uv - pos);
    return brightness * exp(-d * d / (size * size));
}

void main() {
    vec2 uv = v_uv;
    float aspect = u_resolution.x / u_resolution.y;
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    float t = u_time;

    // Mouse attraction point
    vec2 mousePos = (u_mouse - 0.5) * vec2(aspect, 1.0);

    vec3 color = vec3(0.02, 0.02, 0.03);

    int numParticles = int(u_particleCount);
    float pSize = u_particleSize;
    int trailSteps = int(u_trailLength);

    // Render particles with trails
    for (int i = 0; i < 200; i++) {
        if (i >= numParticles) break;

        float fi = float(i);
        vec3 particleColor = hash3(fi * 13.37);

        // Amber-tinted colors
        particleColor = mix(
            vec3(0.96, 0.62, 0.04),
            vec3(1.0, 0.85, 0.5),
            particleColor.x
        );

        // Trail rendering
        for (int j = 0; j < 20; j++) {
            if (j >= trailSteps) break;

            float trailTime = t - float(j) * 0.02;
            vec2 pos = particlePosition(fi, trailTime);

            // Mouse attraction
            vec2 toMouse = mousePos - pos;
            float mouseInfluence = exp(-length(toMouse) * 2.0) * 0.5;
            pos += toMouse * mouseInfluence;

            float trailFade = 1.0 - float(j) / float(trailSteps);
            float size = pSize * (0.5 + trailFade * 0.5);
            float brightness = trailFade * trailFade;

            color += particleColor * particle(p, pos, size, brightness) * 0.3;
        }
    }

    // Add central glow
    float centerGlow = exp(-length(p) * 3.0) * 0.2;
    color += vec3(0.96, 0.62, 0.04) * centerGlow;

    // Add some connecting lines between nearby particles
    for (int i = 0; i < 50; i++) {
        if (i >= numParticles / 2) break;

        vec2 pos1 = particlePosition(float(i), t);
        vec2 toMouse1 = mousePos - pos1;
        pos1 += toMouse1 * exp(-length(toMouse1) * 2.0) * 0.5;

        for (int j = i + 1; j < 50; j++) {
            if (j >= numParticles / 2) break;

            vec2 pos2 = particlePosition(float(j), t);
            vec2 toMouse2 = mousePos - pos2;
            pos2 += toMouse2 * exp(-length(toMouse2) * 2.0) * 0.5;

            float dist = length(pos1 - pos2);
            if (dist < 0.3) {
                // Line segment distance
                vec2 pa = p - pos1;
                vec2 ba = pos2 - pos1;
                float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
                float lineDist = length(pa - ba * h);

                float lineAlpha = (1.0 - dist / 0.3) * exp(-lineDist * 100.0) * 0.1;
                color += vec3(0.96, 0.62, 0.04) * lineAlpha;
            }
        }
    }

    // Tone mapping
    color = color / (1.0 + color);

    // Subtle vignette
    float vignette = 1.0 - length(uv - 0.5) * 0.5;
    color *= vignette;

    fragColor = vec4(color, 1.0);
}
