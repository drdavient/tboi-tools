import { findSecretCandidates } from './analyzers/secret.js';
import { findSuperSecretCandidates } from './analyzers/super-secret.js';
import { findUltraSecretCandidates } from './analyzers/ultra-secret.js';
import {
  TILE_LABELS,
  TILE_ORDER,
  TILE_TYPES,
  createGrid,
  setTile
} from './model.js';

const ANALYZERS = {
  secret: findSecretCandidates,
  'super-secret': findSuperSecretCandidates,
  'ultra-secret': findUltraSecretCandidates
};

const ANALYSIS_LABELS = {
  secret: 'Secret',
  'super-secret': 'Super Secret',
  'ultra-secret': 'Ultra Secret'
};

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function tileClass(type) {
  return `tile tile-${type}`;
}

export function candidateKey(candidate) {
  return `${candidate.x},${candidate.y}`;
}

function formatReasonList(reasons) {
  return reasons.map((reason) => `<li>${escapeHtml(reason)}</li>`).join('');
}

export function formatCandidate(candidate, index) {
  return `
    <article class="result">
      <h3>${index + 1}. (${candidate.x}, ${candidate.y}) - ${escapeHtml(candidate.tier)}</h3>
      <p>Score ${candidate.score}</p>
      <ul>${formatReasonList(candidate.reasons)}</ul>
    </article>
  `;
}

export function createApp(root) {
  if (!root) {
    throw new Error('App root is required.');
  }

  let grid = createGrid();
  let selectedType = TILE_TYPES.NORMAL;
  let activeAnalysis = 'secret';
  let analysis = [];
  let isDragging = false;
  let dragType = selectedType;

  root.innerHTML = `
    <section class="layout">
      <header class="header">
        <div class="header-copy">
          <h1>Isaac Secret Room Finder</h1>
          <p>Record the floor, mark blocked and not-red target cells, then rank secret room candidates.</p>
        </div>
        <div class="actions">
          <button type="button" data-action="clear-analysis">Clear Analysis</button>
          <button type="button" data-action="clear-map">Clear Map</button>
        </div>
      </header>

      <section class="workspace">
        <aside class="panel palette-panel" aria-labelledby="palette-title">
          <h2 id="palette-title">Tiles</h2>
          <div class="palette" data-palette></div>
        </aside>

        <section class="board-panel" aria-label="Map and analysis controls">
          <div class="analysis-tabs" data-analysis-tabs role="tablist" aria-label="Analysis modes"></div>
          <div class="grid" data-grid role="grid" aria-label="13 by 13 floor grid"></div>
        </section>

        <aside class="panel results-panel">
          <h2 data-results-title>Results</h2>
          <div data-results></div>
          <details class="rules" open>
            <summary>Rule Notes</summary>
            <p>Unknown and not-red cells can still be regular Secret and Super Secret candidates. Red and blocked cells cannot.</p>
            <p>Not-red means a Red Key target did not show as red. The app records the observation without guessing the cause.</p>
          </details>
        </aside>
      </section>
    </section>
  `;

  const palette = root.querySelector('[data-palette]');
  const gridElement = root.querySelector('[data-grid]');
  const results = root.querySelector('[data-results]');
  const resultsTitle = root.querySelector('[data-results-title]');
  const tabs = root.querySelector('[data-analysis-tabs]');

  function renderPalette() {
    palette.innerHTML = TILE_ORDER.map((type) => `
      <button
        type="button"
        class="palette-button ${selectedType === type ? 'active' : ''}"
        data-tile-type="${type}"
        aria-pressed="${selectedType === type}"
      >
        <span class="swatch tile-${type}" aria-hidden="true"></span>
        <span>${TILE_LABELS[type]}</span>
      </button>
    `).join('');
  }

  function renderTabs() {
    tabs.innerHTML = Object.entries(ANALYSIS_LABELS).map(([mode, label]) => `
      <button
        type="button"
        class="tab ${activeAnalysis === mode ? 'active' : ''}"
        data-analysis="${mode}"
        role="tab"
        aria-selected="${activeAnalysis === mode}"
      >
        ${label}
      </button>
    `).join('');
  }

  function renderGrid() {
    const overlays = new Map(analysis.map((candidate) => [candidateKey(candidate), candidate]));

    gridElement.innerHTML = grid.map((row, y) => row.map((type, x) => {
      const candidate = overlays.get(`${x},${y}`);
      const score = candidate ? `<span class="score">${candidate.score}</span>` : '';
      const label = `${TILE_LABELS[type]} ${x}, ${y}`;

      return `
        <button
          type="button"
          class="${tileClass(type)} ${candidate ? `candidate candidate-${candidate.type} candidate-${candidate.tier}` : ''}"
          data-x="${x}"
          data-y="${y}"
          role="gridcell"
          aria-label="${label}"
          title="${label}"
        >${score}</button>
      `;
    }).join('')).join('');
  }

  function renderResults() {
    resultsTitle.textContent = `${ANALYSIS_LABELS[activeAnalysis]} Results`;

    if (analysis.length === 0) {
      results.innerHTML = '<p class="empty-results">No candidates found for the current map.</p>';
      return;
    }

    results.innerHTML = analysis.slice(0, 12).map(formatCandidate).join('');
  }

  function render() {
    renderPalette();
    renderTabs();
    renderGrid();
    renderResults();
  }

  function paint(x, y, type = selectedType) {
    grid = setTile(grid, x, y, type);
    analysis = [];
    render();
  }

  function analyze(mode = activeAnalysis) {
    activeAnalysis = mode;
    analysis = ANALYZERS[mode](grid);
    render();
  }

  palette.addEventListener('click', (event) => {
    const button = event.target.closest('[data-tile-type]');

    if (!button) {
      return;
    }

    selectedType = button.dataset.tileType;
    render();
  });

  tabs.addEventListener('click', (event) => {
    const button = event.target.closest('[data-analysis]');

    if (!button) {
      return;
    }

    analyze(button.dataset.analysis);
  });

  gridElement.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });

  gridElement.addEventListener('pointerdown', (event) => {
    const tile = event.target.closest('[data-x]');

    if (!tile) {
      return;
    }

    event.preventDefault();
    isDragging = true;
    dragType = event.button === 2 ? TILE_TYPES.UNKNOWN : selectedType;
    paint(Number(tile.dataset.x), Number(tile.dataset.y), dragType);
  });

  gridElement.addEventListener('pointerover', (event) => {
    if (!isDragging) {
      return;
    }

    const tile = event.target.closest('[data-x]');

    if (!tile) {
      return;
    }

    paint(Number(tile.dataset.x), Number(tile.dataset.y), dragType);
  });

  document.addEventListener('pointerup', () => {
    isDragging = false;
  });

  root.addEventListener('click', (event) => {
    const action = event.target.closest('[data-action]')?.dataset.action;

    if (action === 'clear-analysis') {
      analysis = [];
      render();
    }

    if (action === 'clear-map') {
      grid = createGrid();
      analysis = [];
      render();
    }
  });

  render();
}
