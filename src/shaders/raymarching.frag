#version 300 es
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_fov;
uniform float u_glow;

in vec2 v_uv;
out vec4 fragColor;

#define MAX_STEPS 100
#define MAX_DIST 100.0
#define SURF_DIST 0.001

// Rotation matrix
mat2 rot2D(float a) {
    float s = sin(a), c = cos(a);
    return mat2(c, -s, s, c);
}

// SDF primitives
float sdSphere(vec3 p, float r) {
    return length(p) - r;
}

float sdBox(vec3 p, vec3 b) {
    vec3 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}

float sdTorus(vec3 p, vec2 t) {
    vec2 q = vec2(length(p.xz) - t.x, p.y);
    return length(q) - t.y;
}

float sdOctahedron(vec3 p, float s) {
    p = abs(p);
    return (p.x + p.y + p.z - s) * 0.57735027;
}

// Smooth minimum for blending shapes
float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}

// Scene SDF
float map(vec3 p) {
    float t = u_time * 0.5;

    // Rotating torus
    vec3 tp = p;
    tp.xy *= rot2D(t * 0.7);
    tp.yz *= rot2D(t * 0.5);
    float torus = sdTorus(tp, vec2(1.0, 0.3));

    // Orbiting spheres
    float spheres = MAX_DIST;
    for (int i = 0; i < 5; i++) {
        float angle = float(i) * 1.2566 + t;
        vec3 sp = p - vec3(cos(angle) * 1.8, sin(t + float(i)) * 0.5, sin(angle) * 1.8);
        spheres = min(spheres, sdSphere(sp, 0.25));
    }

    // Central octahedron
    vec3 op = p;
    op.xy *= rot2D(-t * 0.3);
    op.xz *= rot2D(t * 0.4);
    float octa = sdOctahedron(op, 0.6);

    // Blend everything
    float d = smin(torus, octa, 0.5);
    d = smin(d, spheres, 0.3);

    return d;
}

// Calculate normal
vec3 calcNormal(vec3 p) {
    vec2 e = vec2(0.001, 0.0);
    return normalize(vec3(
        map(p + e.xyy) - map(p - e.xyy),
        map(p + e.yxy) - map(p - e.yxy),
        map(p + e.yyx) - map(p - e.yyx)
    ));
}

// Raymarching
float raymarch(vec3 ro, vec3 rd) {
    float d = 0.0;
    for (int i = 0; i < MAX_STEPS; i++) {
        vec3 p = ro + rd * d;
        float ds = map(p);
        d += ds;
        if (d > MAX_DIST || ds < SURF_DIST) break;
    }
    return d;
}

// Soft shadows
float softShadow(vec3 ro, vec3 rd, float mint, float maxt, float k) {
    float res = 1.0;
    float t = mint;
    for (int i = 0; i < 32; i++) {
        float h = map(ro + rd * t);
        res = min(res, k * h / t);
        t += clamp(h, 0.02, 0.1);
        if (h < 0.001 || t > maxt) break;
    }
    return clamp(res, 0.0, 1.0);
}

void main() {
    vec2 uv = (v_uv - 0.5) * vec2(u_resolution.x / u_resolution.y, 1.0);

    // Camera setup
    vec3 ro = vec3(0.0, 0.0, -5.0);

    // Mouse control for camera rotation
    float mx = (u_mouse.x - 0.5) * 3.14159;
    float my = (u_mouse.y - 0.5) * 1.5;

    ro.xz *= rot2D(mx);
    ro.yz *= rot2D(my);

    vec3 lookAt = vec3(0.0);
    vec3 forward = normalize(lookAt - ro);
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), forward));
    vec3 up = cross(forward, right);

    float fov = u_fov;
    vec3 rd = normalize(forward * fov + uv.x * right + uv.y * up);

    // Raymarch
    float d = raymarch(ro, rd);

    vec3 color = vec3(0.02, 0.02, 0.03); // Background

    if (d < MAX_DIST) {
        vec3 p = ro + rd * d;
        vec3 n = calcNormal(p);

        // Lighting
        vec3 lightPos = vec3(3.0, 4.0, -2.0);
        vec3 lightDir = normalize(lightPos - p);

        float diff = max(dot(n, lightDir), 0.0);
        float spec = pow(max(dot(reflect(-lightDir, n), -rd), 0.0), 32.0);

        // Soft shadow
        float shadow = softShadow(p + n * 0.02, lightDir, 0.1, 10.0, 8.0);

        // Amber coloring
        vec3 amber = vec3(0.96, 0.62, 0.04);
        vec3 gold = vec3(1.0, 0.85, 0.5);

        color = amber * diff * 0.6 * shadow;
        color += gold * spec * 0.4;
        color += amber * 0.1; // Ambient

        // Fresnel rim light
        float fresnel = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
        color += amber * fresnel * 0.3;
    }

    // Glow effect
    float glow = 1.0 / (1.0 + d * d * 0.1) * u_glow;
    color += vec3(0.96, 0.62, 0.04) * glow * 0.15;

    // Gamma correction
    color = pow(color, vec3(0.4545));

    fragColor = vec4(color, 1.0);
}
