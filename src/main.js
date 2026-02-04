import { EditorView, basicSetup } from 'codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { oneDark } from '@codemirror/theme-one-dark';
import { EditorState, Compartment } from '@codemirror/state';
import { WebGLRenderer } from './gl/renderer.js';
import { shaders, vertexShader } from './shaders/index.js';

// State
let currentShader = null;
let renderer = null;
let editor = null;
let animationId = null;
let isFullscreen = false;
let activeTab = 'fragment';

// DOM elements
const canvas = document.getElementById('canvas');
const galleryList = document.getElementById('gallery-list');
const editorContainer = document.getElementById('editor-container');
const uniformsList = document.getElementById('uniforms-list');
const errorOverlay = document.getElementById('error-overlay');
const errorMessage = document.getElementById('error-message');
const apiBadge = document.getElementById('api-badge');
const fullscreenBtn = document.getElementById('fullscreen-btn');
const pauseBtn = document.getElementById('pause-btn');
const resetBtn = document.getElementById('reset-btn');
const previewSection = document.getElementById('preview-section');
const tabs = document.querySelectorAll('.tab');

// Initialize
function init() {
  // Check WebGL support
  if (!canvas.getContext('webgl2')) {
    showError('WebGL 2 is not supported in your browser');
    return;
  }

  // Check for WebGPU (future enhancement)
  if (navigator.gpu) {
    apiBadge.textContent = 'WebGL 2 (WebGPU available)';
    apiBadge.style.color = '#10B981';
  }

  // Initialize renderer
  renderer = new WebGLRenderer(canvas);

  // Build gallery
  buildGallery();

  // Initialize editor
  initEditor();

  // Event listeners
  setupEventListeners();

  // Load first shader
  loadShader(shaders[0]);

  // Start render loop
  render();
}

function buildGallery() {
  galleryList.innerHTML = '';

  shaders.forEach((shader, index) => {
    const item = document.createElement('button');
    item.className = 'gallery-item';
    item.dataset.id = shader.id;

    item.innerHTML = `
      <div class="gallery-item-icon">${shader.icon}</div>
      <div>
        <div class="gallery-item-name">${shader.name}</div>
        <div class="gallery-item-tag">${shader.tag}</div>
      </div>
    `;

    item.addEventListener('click', () => loadShader(shader));
    galleryList.appendChild(item);
  });
}

function initEditor() {
  const languageConf = new Compartment();

  editor = new EditorView({
    state: EditorState.create({
      doc: '',
      extensions: [
        basicSetup,
        languageConf.of(javascript()),
        oneDark,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            debouncedCompile();
          }
        }),
        EditorView.theme({
          '&': { height: '100%' },
          '.cm-scroller': { overflow: 'auto' },
          '.cm-content': { fontFamily: 'JetBrains Mono, monospace' }
        })
      ]
    }),
    parent: editorContainer
  });
}

// Debounced shader compilation
let compileTimeout = null;
function debouncedCompile() {
  clearTimeout(compileTimeout);
  compileTimeout = setTimeout(compileShader, 300);
}

function compileShader() {
  if (!currentShader || !editor) return;

  const code = editor.state.doc.toString();

  let vertSource, fragSource;

  if (activeTab === 'fragment') {
    vertSource = currentShader.vertex;
    fragSource = code;
  } else {
    vertSource = code;
    fragSource = currentShader.fragment;
  }

  const success = renderer.setShaders(vertSource, fragSource);

  if (success) {
    hideError();
    // Re-apply custom uniforms
    applyUniforms();
  } else {
    showError(renderer.lastError);
  }
}

function loadShader(shader) {
  currentShader = shader;

  // Update gallery selection
  document.querySelectorAll('.gallery-item').forEach(item => {
    item.classList.toggle('active', item.dataset.id === shader.id);
  });

  // Update editor content
  const code = activeTab === 'fragment' ? shader.fragment : shader.vertex;
  editor.dispatch({
    changes: { from: 0, to: editor.state.doc.length, insert: code }
  });

  // Set shaders
  const success = renderer.setShaders(shader.vertex, shader.fragment);
  if (success) {
    hideError();
  } else {
    showError(renderer.lastError);
  }

  // Build uniforms UI
  buildUniforms(shader);
}

function buildUniforms(shader) {
  uniformsList.innerHTML = '';

  // Built-in uniforms info
  const builtIn = document.createElement('div');
  builtIn.className = 'uniform-item';
  builtIn.style.opacity = '0.5';
  builtIn.innerHTML = `
    <span class="uniform-label" style="font-size: 10px;">Built-in: u_time, u_mouse, u_resolution</span>
  `;
  uniformsList.appendChild(builtIn);

  // Custom uniforms
  if (shader.uniforms) {
    shader.uniforms.forEach(uniform => {
      const item = document.createElement('div');
      item.className = 'uniform-item';

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.className = 'uniform-slider';
      slider.min = uniform.min;
      slider.max = uniform.max;
      slider.step = uniform.step;
      slider.value = uniform.value;

      const valueDisplay = document.createElement('span');
      valueDisplay.className = 'uniform-value';
      valueDisplay.textContent = uniform.value.toFixed(2);

      slider.addEventListener('input', () => {
        const val = parseFloat(slider.value);
        valueDisplay.textContent = val.toFixed(2);
        uniform.value = val;

        if (uniform.type === 'vec2') {
          const vec = [uniform.value, uniform.value];
          renderer.setCustomUniform(uniform.name, vec, 'vec2');
        } else {
          renderer.setCustomUniform(uniform.name, val, 'float');
        }
      });

      item.innerHTML = `<span class="uniform-label">${uniform.label}</span>`;
      item.appendChild(slider);
      item.appendChild(valueDisplay);

      uniformsList.appendChild(item);

      // Initialize uniform in renderer
      if (uniform.type === 'vec2') {
        renderer.setCustomUniform(uniform.name, [uniform.value, uniform.value], 'vec2');
      } else {
        renderer.setCustomUniform(uniform.name, uniform.value, 'float');
      }
    });
  }
}

function applyUniforms() {
  if (!currentShader?.uniforms) return;

  currentShader.uniforms.forEach(uniform => {
    if (uniform.type === 'vec2') {
      renderer.setCustomUniform(uniform.name, [uniform.value, uniform.value], 'vec2');
    } else {
      renderer.setCustomUniform(uniform.name, uniform.value, 'float');
    }
  });
}

function setupEventListeners() {
  // Fullscreen
  fullscreenBtn.addEventListener('click', toggleFullscreen);

  // Pause
  pauseBtn.addEventListener('click', () => {
    const isPaused = renderer.togglePause();
    pauseBtn.classList.toggle('active', isPaused);
    pauseBtn.innerHTML = isPaused
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>`
      : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;
  });

  // Reset
  resetBtn.addEventListener('click', () => {
    if (currentShader) {
      loadShader(currentShader);
    }
  });

  // Tab switching
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const tabName = tab.dataset.tab;
      if (tabName === activeTab) return;

      tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === tabName));
      activeTab = tabName;

      if (currentShader) {
        const code = tabName === 'fragment' ? currentShader.fragment : currentShader.vertex;
        editor.dispatch({
          changes: { from: 0, to: editor.state.doc.length, insert: code }
        });
      }
    });
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    // Escape to exit fullscreen
    if (e.key === 'Escape' && isFullscreen) {
      toggleFullscreen();
    }

    // Space to pause (when not in editor)
    if (e.key === ' ' && document.activeElement !== editor.contentDOM) {
      e.preventDefault();
      pauseBtn.click();
    }
  });

  // Handle resize
  window.addEventListener('resize', () => {
    renderer.resize();
  });
}

function toggleFullscreen() {
  isFullscreen = !isFullscreen;
  previewSection.classList.toggle('fullscreen', isFullscreen);

  fullscreenBtn.innerHTML = isFullscreen
    ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>`
    : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>`;

  // Trigger resize
  setTimeout(() => renderer.resize(), 100);
}

function showError(message) {
  errorMessage.textContent = message;
  errorOverlay.classList.add('visible');
}

function hideError() {
  errorOverlay.classList.remove('visible');
}

function render() {
  renderer.render();
  animationId = requestAnimationFrame(render);
}

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
  cancelAnimationFrame(animationId);
  renderer.destroy();
});

// Start
init();
