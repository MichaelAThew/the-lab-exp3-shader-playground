/**
 * WebGL2 Renderer for Shader Playground
 * Handles shader compilation, uniform management, and rendering
 */

export class WebGLRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl2', {
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance'
    });

    if (!this.gl) {
      throw new Error('WebGL 2 not supported');
    }

    this.program = null;
    this.vao = null;
    this.uniforms = {};
    this.customUniforms = {};
    this.startTime = performance.now();
    this.lastError = null;
    this.isPaused = false;
    this.pausedTime = 0;
    this.mouse = { x: 0.5, y: 0.5 };

    this.setupQuad();
    this.setupEventListeners();
  }

  setupQuad() {
    const gl = this.gl;

    // Full-screen triangle (more efficient than quad)
    const vertices = new Float32Array([
      -1, -1,
       3, -1,
      -1,  3
    ]);

    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }

  setupEventListeners() {
    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - rect.left) / rect.width;
      this.mouse.y = 1 - (e.clientY - rect.top) / rect.height;
    });

    this.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = (touch.clientX - rect.left) / rect.width;
      this.mouse.y = 1 - (touch.clientY - rect.top) / rect.height;
    }, { passive: false });
  }

  compileShader(type, source) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(error);
    }

    return shader;
  }

  setShaders(vertexSource, fragmentSource) {
    const gl = this.gl;
    this.lastError = null;

    try {
      const vertexShader = this.compileShader(gl.VERTEX_SHADER, vertexSource);
      const fragmentShader = this.compileShader(gl.FRAGMENT_SHADER, fragmentSource);

      const program = gl.createProgram();
      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragmentShader);
      gl.linkProgram(program);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const error = gl.getProgramInfoLog(program);
        gl.deleteProgram(program);
        gl.deleteShader(vertexShader);
        gl.deleteShader(fragmentShader);
        throw new Error(error);
      }

      // Clean up old program
      if (this.program) {
        gl.deleteProgram(this.program);
      }

      this.program = program;
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);

      // Cache uniform locations
      this.uniforms = {
        u_resolution: gl.getUniformLocation(program, 'u_resolution'),
        u_time: gl.getUniformLocation(program, 'u_time'),
        u_mouse: gl.getUniformLocation(program, 'u_mouse')
      };

      // Get custom uniform locations
      for (const name in this.customUniforms) {
        this.customUniforms[name].location = gl.getUniformLocation(program, name);
      }

      return true;
    } catch (error) {
      this.lastError = error.message;
      return false;
    }
  }

  setCustomUniform(name, value, type = 'float') {
    const gl = this.gl;
    const location = this.program ? gl.getUniformLocation(this.program, name) : null;

    this.customUniforms[name] = {
      value,
      type,
      location
    };
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio, 2);
    const width = this.canvas.clientWidth * dpr;
    const height = this.canvas.clientHeight * dpr;

    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.gl.viewport(0, 0, width, height);
    }
  }

  pause() {
    if (!this.isPaused) {
      this.isPaused = true;
      this.pausedTime = performance.now() - this.startTime;
    }
  }

  resume() {
    if (this.isPaused) {
      this.isPaused = false;
      this.startTime = performance.now() - this.pausedTime;
    }
  }

  togglePause() {
    if (this.isPaused) {
      this.resume();
    } else {
      this.pause();
    }
    return this.isPaused;
  }

  render() {
    if (!this.program) return;

    const gl = this.gl;
    this.resize();

    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    // Set built-in uniforms
    if (this.uniforms.u_resolution) {
      gl.uniform2f(this.uniforms.u_resolution, this.canvas.width, this.canvas.height);
    }

    if (this.uniforms.u_time) {
      const time = this.isPaused
        ? this.pausedTime / 1000
        : (performance.now() - this.startTime) / 1000;
      gl.uniform1f(this.uniforms.u_time, time);
    }

    if (this.uniforms.u_mouse) {
      gl.uniform2f(this.uniforms.u_mouse, this.mouse.x, this.mouse.y);
    }

    // Set custom uniforms
    for (const name in this.customUniforms) {
      const uniform = this.customUniforms[name];
      if (uniform.location) {
        switch (uniform.type) {
          case 'float':
            gl.uniform1f(uniform.location, uniform.value);
            break;
          case 'vec2':
            gl.uniform2fv(uniform.location, uniform.value);
            break;
          case 'vec3':
            gl.uniform3fv(uniform.location, uniform.value);
            break;
          case 'vec4':
            gl.uniform4fv(uniform.location, uniform.value);
            break;
          case 'int':
            gl.uniform1i(uniform.location, uniform.value);
            break;
        }
      }
    }

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  destroy() {
    const gl = this.gl;
    if (this.program) {
      gl.deleteProgram(this.program);
    }
    if (this.vao) {
      gl.deleteVertexArray(this.vao);
    }
  }
}
