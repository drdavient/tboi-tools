import { findSecretCandidates } from './analyzers/secret.js';
import { findSuperSecretCandidates } from './analyzers/super-secret.js';
import { findUltraSecretCandidates } from './analyzers/ultra-secret.js';
import {
  GRID_SIZE,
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

export function getTileFromPointer(documentLike, clientX, clientY) {
  const element = documentLike?.elementFromPoint?.(clientX, clientY);
  return element?.closest?.('[data-x]') ?? null;
}

export function serializeGrid(grid) {
  return JSON.stringify({
    version: 1,
    grid
  }, null, 2);
}

export function parseGridData(value) {
  let payload;

  try {
    payload = JSON.parse(value);
  } catch {
    throw new Error('Map data must be valid JSON.');
  }

  const sourceGrid = Array.isArray(payload) ? payload : payload?.grid;
  const hasExpectedShape = Array.isArray(sourceGrid)
    && sourceGrid.length === GRID_SIZE
    && sourceGrid.every((row) => Array.isArray(row) && row.length === GRID_SIZE);

  if (!hasExpectedShape) {
    throw new Error(`Map data must contain a ${GRID_SIZE} by ${GRID_SIZE} grid.`);
  }

  return sourceGrid.map((row) => row.map((type) => {
    if (!TILE_ORDER.includes(type)) {
      throw new Error(`Unknown tile type: ${type}`);
    }

    return type;
  }));
}

function formatReasonList(reasons) {
  return reasons.map((reason) => `<li>${escapeHtml(reason)}</li>`).join('');
}

export function formatCandidate(candidate, index) {
  const rank = escapeHtml(index + 1);
  const x = escapeHtml(candidate.x);
  const y = escapeHtml(candidate.y);
  const score = escapeHtml(candidate.score);
  const tier = escapeHtml(candidate.tier);

  return `
    <article class="result">
      <h3>${rank}. (${x}, ${y}) - ${tier}</h3>
      <p>Score ${score}</p>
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
  let dragPointerId = null;

  root.innerHTML = `
    <section class="layout">
      <header class="header">
        <div class="brand">
          <img
            class="brand-logo"
            src="assets/binding-of-isaac-logo.png"
            alt="The Binding of Isaac: Repentance"
          >
          <div class="header-copy">
            <h1>Secret Room Finder</h1>
            <p>Record the floor, mark blocked and not-red target cells, then rank secret room candidates.</p>
          </div>
        </div>
        <div class="actions">
          <button type="button" data-action="export-map">Export Map</button>
          <button type="button" data-action="import-map">Import Map</button>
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
          <section class="map-data" aria-labelledby="map-data-title">
            <h2 id="map-data-title">Map Data</h2>
            <textarea data-map-data aria-label="Map JSON" spellcheck="false"></textarea>
            <p class="map-message" data-map-message aria-live="polite"></p>
          </section>
          <details class="rules" open>
            <summary>Rule Notes</summary>
            <p>Unknown and not-red cells can still be regular Secret and Super Secret candidates. Red and blocked cells cannot.</p>
            <p>Not-red means a Red Key target did not show as red. The app records the observation without guessing the cause.</p>
          </details>
        </aside>
      </section>

      <footer class="asset-credits">
        <span>Logo source: <a href="https://steamcommunity.com/sharedfiles/filedetails/?id=2528698664" target="_blank" rel="noopener noreferrer">Steam grid for The Binding of Isaac: Repentance</a> by Windoki.</span>
        <span>Wallpaper source: <a href="https://r4.wallpaperflare.com/wallpaper/413/685/271/the-binding-of-isaac-video-game-art-minimalism-simple-background-video-games-hd-wallpaper-c9e0f89d41cabd1bf6a7082fe0c1e67d.jpg" target="_blank" rel="noopener noreferrer">Wallpaperflare</a>.</span>
      </footer>
    </section>
  `;

  const palette = root.querySelector('[data-palette]');
  const gridElement = root.querySelector('[data-grid]');
  const results = root.querySelector('[data-results]');
  const resultsTitle = root.querySelector('[data-results-title]');
  const tabs = root.querySelector('[data-analysis-tabs]');
  const mapData = root.querySelector('[data-map-data]');
  const mapMessage = root.querySelector('[data-map-message]');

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
      const score = candidate ? `<span class="score">${escapeHtml(candidate.score)}</span>` : '';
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

  function paintTile(tile, type = dragType) {
    paint(Number(tile.dataset.x), Number(tile.dataset.y), type);
  }

  function capturePointer(pointerId) {
    if (pointerId === undefined) {
      return;
    }

    try {
      gridElement.setPointerCapture?.(pointerId);
    } catch {
      // Pointer capture is a drag enhancement; hit-testing still works without it.
    }
  }

  function releasePointer(pointerId) {
    if (pointerId === null || pointerId === undefined) {
      return;
    }

    try {
      if (gridElement.hasPointerCapture?.(pointerId)) {
        gridElement.releasePointerCapture?.(pointerId);
      }
    } catch {
      // Capture may already be gone after cancellation or element replacement.
    }
  }

  function stopDragging(event) {
    if (!isDragging) {
      return;
    }

    const pointerId = event?.pointerId ?? dragPointerId;
    releasePointer(pointerId);

    isDragging = false;
    dragPointerId = null;
  }

  function analyze(mode = activeAnalysis) {
    activeAnalysis = mode;
    analysis = ANALYZERS[mode](grid);
    render();
  }

  function setMapMessage(message, isError = false) {
    mapMessage.textContent = message;
    mapMessage.classList.toggle('error', isError);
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
    dragPointerId = event.pointerId;
    dragType = event.button === 2 ? TILE_TYPES.UNKNOWN : selectedType;
    capturePointer(event.pointerId);
    paintTile(tile, dragType);
  });

  gridElement.addEventListener('pointermove', (event) => {
    if (!isDragging) {
      return;
    }

    if (dragPointerId !== null && event.pointerId !== dragPointerId) {
      return;
    }

    const tile = getTileFromPointer(document, event.clientX, event.clientY);

    if (!tile) {
      return;
    }

    paintTile(tile, dragType);
  });

  document.addEventListener('pointerup', stopDragging);
  document.addEventListener('pointercancel', stopDragging);
  gridElement.addEventListener('lostpointercapture', stopDragging);

  root.addEventListener('click', (event) => {
    const action = event.target.closest('[data-action]')?.dataset.action;

    if (action === 'export-map') {
      mapData.value = serializeGrid(grid);
      setMapMessage('Map exported.');
    }

    if (action === 'import-map') {
      try {
        grid = parseGridData(mapData.value);
        analysis = [];
        render();
        setMapMessage('Map imported.');
      } catch (error) {
        setMapMessage(error.message, true);
      }
    }

    if (action === 'clear-analysis') {
      analysis = [];
      render();
    }

    if (action === 'clear-map') {
      grid = createGrid();
      analysis = [];
      render();
      setMapMessage('Map cleared.');
    }
  });

  render();
}
