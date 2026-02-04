#version 300 es
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_feedRate;
uniform float u_killRate;

in vec2 v_uv;
out vec4 fragColor;

// Pseudo-random
float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// Value noise
float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));

    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// FBM for organic patterns
float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 5; i++) {
        value += amplitude * noise(p);
        p *= 2.0;
        amplitude *= 0.5;
    }
    return value;
}

void main() {
    vec2 uv = v_uv;
    float aspect = u_resolution.x / u_resolution.y;
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    float t = u_time * 0.3;

    // Gray-Scott reaction-diffusion simulation approximation
    // Using layered noise to approximate the pattern evolution
    float f = u_feedRate;
    float k = u_killRate;

    // Multiple scales of warped noise
    vec2 q = vec2(0.0);
    q.x = fbm(p + vec2(0.0, 0.0) + 0.5 * t);
    q.y = fbm(p + vec2(5.2, 1.3) + 0.3 * t);

    vec2 r = vec2(0.0);
    r.x = fbm(p + 4.0 * q + vec2(1.7, 9.2) + 0.15 * t);
    r.y = fbm(p + 4.0 * q + vec2(8.3, 2.8) + 0.12 * t);

    float pattern = fbm(p + 4.0 * r);

    // Mouse interaction - creates ripples
    vec2 mousePos = (u_mouse - 0.5) * vec2(aspect, 1.0);
    float mouseDist = length(p - mousePos);
    float mouseWave = sin(mouseDist * 20.0 - t * 5.0) * exp(-mouseDist * 3.0);
    pattern += mouseWave * 0.3;

    // Reaction-diffusion like threshold
    float a = smoothstep(0.3 - f, 0.3 + f, pattern);
    float b = smoothstep(0.5 - k, 0.5 + k, pattern);

    // Create cell-like structures
    float cells = abs(sin(pattern * 3.14159 * 3.0 + t));
    cells = pow(cells, 0.5);

    // Color mapping - organic amber/gold palette
    vec3 color1 = vec3(0.04, 0.04, 0.06);  // Dark background
    vec3 color2 = vec3(0.85, 0.47, 0.02);  // Deep amber
    vec3 color3 = vec3(0.96, 0.62, 0.04);  // Amber
    vec3 color4 = vec3(1.0, 0.92, 0.7);    // Light gold

    // Mix colors based on pattern values
    vec3 color = color1;
    color = mix(color, color2, smoothstep(0.2, 0.4, pattern));
    color = mix(color, color3, smoothstep(0.4, 0.6, pattern));
    color = mix(color, color4, smoothstep(0.6, 0.8, pattern) * cells);

    // Add subtle texture
    float texture = fbm(p * 50.0 + t * 0.5) * 0.05;
    color += texture;

    // Vignette
    float vignette = 1.0 - length(uv - 0.5) * 0.6;
    color *= vignette;

    fragColor = vec4(color, 1.0);
}
