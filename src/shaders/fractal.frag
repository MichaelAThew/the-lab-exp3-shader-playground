#version 300 es
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_zoom;
uniform float u_iterations;
uniform vec2 u_offset;

in vec2 v_uv;
out vec4 fragColor;

// Complex number operations
vec2 cMul(vec2 a, vec2 b) {
    return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
}

vec2 cDiv(vec2 a, vec2 b) {
    float denom = dot(b, b);
    return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / denom;
}

float cAbs(vec2 z) {
    return length(z);
}

// Smooth coloring using escape iteration and distance estimation
vec3 mandelbrot(vec2 c, int maxIter) {
    vec2 z = vec2(0.0);
    vec2 dz = vec2(1.0, 0.0);

    float iter = 0.0;

    for (int i = 0; i < 500; i++) {
        if (i >= maxIter) break;

        // dz = 2 * z * dz + 1
        dz = 2.0 * cMul(z, dz) + vec2(1.0, 0.0);

        // z = z^2 + c
        z = cMul(z, z) + c;

        if (dot(z, z) > 256.0) {
            // Smooth iteration count
            iter = float(i) - log2(log2(dot(z, z))) + 4.0;
            break;
        }
        iter = float(i);
    }

    if (dot(z, z) <= 256.0) {
        return vec3(0.02, 0.02, 0.03); // Inside the set
    }

    // Distance estimation for edge detection
    float dist = sqrt(dot(z, z) / dot(dz, dz)) * log(dot(z, z));

    // Normalized iteration for coloring
    float t = iter / float(maxIter);

    // Amber/gold color palette
    vec3 color1 = vec3(0.04, 0.04, 0.06);  // Dark
    vec3 color2 = vec3(0.85, 0.47, 0.02);  // Deep amber
    vec3 color3 = vec3(0.96, 0.62, 0.04);  // Amber
    vec3 color4 = vec3(1.0, 0.92, 0.7);    // Light gold
    vec3 color5 = vec3(0.96, 0.35, 0.04);  // Orange

    // Cyclic coloring
    float phase = t * 5.0 + u_time * 0.1;
    vec3 color;

    float p = fract(phase);
    int segment = int(mod(phase, 5.0));

    if (segment == 0) color = mix(color1, color2, p);
    else if (segment == 1) color = mix(color2, color3, p);
    else if (segment == 2) color = mix(color3, color4, p);
    else if (segment == 3) color = mix(color4, color5, p);
    else color = mix(color5, color1, p);

    // Add glow near edges
    float edgeGlow = exp(-dist * 50.0) * 0.5;
    color += vec3(0.96, 0.62, 0.04) * edgeGlow;

    return color;
}

// Julia set variant
vec3 julia(vec2 z, vec2 c, int maxIter) {
    float iter = 0.0;

    for (int i = 0; i < 500; i++) {
        if (i >= maxIter) break;

        z = cMul(z, z) + c;

        if (dot(z, z) > 256.0) {
            iter = float(i) - log2(log2(dot(z, z))) + 4.0;
            break;
        }
        iter = float(i);
    }

    if (dot(z, z) <= 256.0) {
        return vec3(0.02, 0.02, 0.03);
    }

    float t = iter / float(maxIter);

    // Color mapping
    vec3 color = vec3(0.0);
    color += 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.1, 0.2)) + vec3(0.96, 0.62, 0.04));
    color *= vec3(0.96, 0.7, 0.3); // Tint towards amber

    return color;
}

void main() {
    vec2 uv = v_uv;
    float aspect = u_resolution.x / u_resolution.y;

    // Center and scale
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    // Zoom and pan - mouse controls view
    float zoom = u_zoom;
    vec2 offset = u_offset;

    // Interactive zoom towards mouse position
    vec2 mouseWorld = (u_mouse - 0.5) * vec2(aspect, 1.0) / zoom + offset;

    vec2 c = p / zoom + offset;

    int maxIter = int(u_iterations);

    // Mandelbrot
    vec3 color = mandelbrot(c, maxIter);

    // Optional: Julia set overlay based on time
    // Uncomment for animated Julia set:
    // vec2 juliaC = vec2(-0.7 + sin(u_time * 0.1) * 0.1, 0.27 + cos(u_time * 0.15) * 0.1);
    // color = julia(c, juliaC, maxIter);

    // Subtle vignette
    float vignette = 1.0 - length(uv - 0.5) * 0.3;
    color *= vignette;

    fragColor = vec4(color, 1.0);
}
