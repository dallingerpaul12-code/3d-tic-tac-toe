// Global variables
let scene, camera, renderer, cubes = [];
// Helpers references for toggles
let grid, axes;
let board = Array(4).fill().map(() => Array(4).fill().map(() => Array(4).fill('')));
let controls; // Orbit controls reference

function initThreeJs() {
  // Initialize scene
  scene = new THREE.Scene();
  // Slightly darker background for better contrast
  scene.background = new THREE.Color(0xdfeaf6);

  // Get container and set up renderer
  const container = document.getElementById('threeDView');
  const aspect = container.clientWidth / container.clientHeight;
  
  // Initialize camera (positioned to view centered grid)
  camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 1000);
  // Move camera back and up to give a clearer overview of the 4x4x4 grid
  camera.position.set(8, 8, 12);
  camera.lookAt(1.5, 1.5, 1.5);
  
  // Adjust grid and axes position for inverted Y-axis
  const gridLevel = -1;  // Position des Grids unter dem Spielfeld

  // Initialize renderer
  renderer = new THREE.WebGLRenderer({ 
    antialias: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.innerHTML = ''; // Clear container
  container.appendChild(renderer.domElement);

  // Add lights: hemisphere for soft overall light and a directional key light
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.7);
  hemi.position.set(0, 20, 0);
  scene.add(hemi);
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
  dirLight.position.set(5, 10, 7);
  scene.add(dirLight);

  // Add orbit controls
  try {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.screenSpacePanning = false;
    controls.minDistance = 5;
    controls.maxDistance = 20;
    controls.maxPolarAngle = Math.PI;
    controls.target.set(1.5, 1.5, 1.5);
  } catch (e) {
    console.warn('Konnte OrbitControls nicht initialisieren:', e);
    controls = null;
  }

  // Create grid of cubes
  const geometry = new THREE.BoxGeometry(0.95, 0.95, 0.95);
  // Lighter, more transparent empty cubes and higher shininess for contrast
  const material = new THREE.MeshPhongMaterial({ 
    color: 0xcccccc, 
    transparent: true, 
    opacity: 0.25,
    shininess: 60
  });

  cubes = [];
  for (let l = 0; l < 4; l++) {
    cubes[l] = [];
    for (let r = 0; r < 4; r++) {
      cubes[l][r] = [];
      for (let c = 0; c < 4; c++) {
        const cube = new THREE.Mesh(geometry, material.clone());
        // Invertiere die Y-Achse (3-l statt l), damit Steine nach unten fallen
        cube.position.set(c, 3-l, r);
        scene.add(cube);

        // Add thin edge lines to each cube to improve visual separation
        const edgesGeom = new THREE.EdgesGeometry(geometry);
        const edgeMat = new THREE.LineBasicMaterial({ color: 0x222222 });
        const edgeLines = new THREE.LineSegments(edgesGeom, edgeMat);
        edgeLines.position.copy(cube.position);
        // Respect initial toggle state (checkbox may be present in DOM)
        try {
          const te = document.getElementById('toggleEdges');
          if (te) edgeLines.visible = !!te.checked;
        } catch (err) {
          // ignore if DOM not ready
        }
        scene.add(edgeLines);

        cube.userData.edge = edgeLines;
        cubes[l][r][c] = cube;
      }
    }
  }

  // Add helpers: grid below the cubes and axes at grid center
  grid = new THREE.GridHelper(8, 8, 0x888888, 0x444444);
  grid.position.set(1.5, gridLevel, 1.5);
  scene.add(grid);
  // Apply initial checkbox state if available
  try {
    const tg = document.getElementById('toggleGrid');
    if (tg) grid.visible = !!tg.checked;
  } catch (err) {
    // DOM might not be ready yet — ignore
  }

  axes = new THREE.AxesHelper(4);
  axes.position.set(1.5, 0, 1.5);
  scene.add(axes);
  try {
    const ta = document.getElementById('toggleAxes');
    if (ta) axes.visible = !!ta.checked;
  } catch (err) {
    // ignore
  }

  // Animation loop
  function animate() {
    requestAnimationFrame(animate);
    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();

  // Handle window resize
  window.addEventListener('resize', () => {
    const container = document.getElementById('threeDView');
    const width = container.clientWidth;
    const height = container.clientHeight;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (controls) controls.update();
  });
}

function updateThreeJsBoard() {
  if (!cubes.length) return;
  
  for (let l = 0; l < 4; l++) {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const cube = cubes[l][r][c];
        if (board[l][r][c] === 'X') {
          // Türkisfarben mit starkem inneren Leuchten für X
          cube.material.color.setHex(0x40a5a3);      // Basis-Türkis
          cube.material.opacity = 0.9;                // Leicht transparent für Glüheffekt
          cube.material.emissive.setHex(0x2b7a78);   // Leuchtendes Türkis
          cube.material.emissiveIntensity = 2.0;     // Starkes Leuchten
          cube.material.shininess = 30;              // Weniger spiegelnd für besseren Leuchteffekt
          cube.scale.set(0.98, 0.98, 0.98);
          if (cube.userData.edge) {
            cube.userData.edge.material.color.setHex(0x50c9c7);
            cube.userData.edge.material.linewidth = 2;
          }
        } else if (board[l][r][c] === 'O') {
          // Rötlich mit starkem inneren Leuchten für O
          cube.material.color.setHex(0xff7a77);      // Basis-Rot
          cube.material.opacity = 0.9;                // Leicht transparent für Glüheffekt
          cube.material.emissive.setHex(0xf25f5c);   // Leuchtendes Rot
          cube.material.emissiveIntensity = 2.0;     // Starkes Leuchten
          cube.material.shininess = 30;              // Weniger spiegelnd für besseren Leuchteffekt
          cube.scale.set(0.98, 0.98, 0.98);
          if (cube.userData.edge) {
            cube.userData.edge.material.color.setHex(0xff8885);
            cube.userData.edge.material.linewidth = 2;
          }
        } else {
          // Transparente neutrale Felder
          cube.material.color.setHex(0xcccccc);
          cube.material.opacity = 0.15;               // Noch transparenter für besseren Kontrast
          cube.material.emissive.setHex(0x000000);
          cube.material.emissiveIntensity = 0;
          cube.material.shininess = 60;
          cube.scale.set(1, 1, 1);
          if (cube.userData.edge) {
            cube.userData.edge.material.color.setHex(0x222222);
            cube.userData.edge.material.linewidth = 1;
          }
        }
      }
    }
  }
}

// Initialize when everything is ready
window.addEventListener('load', () => {
  // Add a small delay to ensure Three.js is fully initialized
  setTimeout(() => {
    if (typeof THREE === 'undefined') {
      console.error('Three.js is not loaded!');
      return;
    }
    console.log('Initializing Three.js...');
    // Initialize Three.js after everything is loaded
    initThreeJs();
  }, 100);

  const boardEl = document.getElementById('board');
  const layersEl = boardEl.querySelector('.layers');
  const turnEl = document.getElementById('turn');
  const scoreXEl = document.getElementById('scoreX');
  const scoreOEl = document.getElementById('scoreO');
  const restartBtn = document.getElementById('restart');
  const resetScoresBtn = document.getElementById('resetScores');
  const messageEl = document.getElementById('message');
  const vsComputerCheckbox = document.getElementById('vsComputer');
  const difficultySelect = document.getElementById('difficulty');

  // 3D view toggles
  const toggleGrid = document.getElementById('toggleGrid');
  const toggleAxes = document.getElementById('toggleAxes');
  const toggleEdges = document.getElementById('toggleEdges');
  const startChooser = document.getElementById('startChooser');

  let current = 'X';
  let running = false;
  let scores = { X: 0, O: 0 };
  let vsComputer = false;
  let difficulty = 'easy';

  // Helper to flatten board for AI
  function flattenBoard(b) {
    return b.flat(2);
  }

  // Generate all win lines for 4x4x4
  const WIN_LINES = (() => {
    const lines = [];
    // Rows, columns, verticals
    for (let l = 0; l < 4; l++) {
      for (let r = 0; r < 4; r++) {
        lines.push(Array(4).fill().map((_, c) => [l, r, c]));
        lines.push(Array(4).fill().map((_, c) => [l, c, r]));
      }
      for (let c = 0; c < 4; c++) {
        lines.push(Array(4).fill().map((_, r) => [r, c, l]));
      }
    }
    // Diagonals in layers
    for (let l = 0; l < 4; l++) {
      lines.push(Array(4).fill().map((_, i) => [l, i, i]));
      lines.push(Array(4).fill().map((_, i) => [l, i, 3 - i]));
    }
    // Diagonals through layers
    for (let r = 0; r < 4; r++) {
      lines.push(Array(4).fill().map((_, i) => [i, r, i]));
      lines.push(Array(4).fill().map((_, i) => [i, r, 3 - i]));
      lines.push(Array(4).fill().map((_, i) => [i, i, r]));
      lines.push(Array(4).fill().map((_, i) => [i, 3 - i, r]));
      lines.push(Array(4).fill().map((_, i) => [r, i, i]));
      lines.push(Array(4).fill().map((_, i) => [r, i, 3 - i]));
    }
    // Main space diagonals
    lines.push(Array(4).fill().map((_, i) => [i, i, i]));
    lines.push(Array(4).fill().map((_, i) => [i, i, 3 - i]));
    lines.push(Array(4).fill().map((_, i) => [i, 3 - i, i]));
    lines.push(Array(4).fill().map((_, i) => [3 - i, i, i]));
    return lines;
  })();

  function renderBoard() {
    layersEl.innerHTML = '';
    for (let l = 0; l < 4; l++) {
      const layerWrapper = document.createElement('div');
      layerWrapper.className = 'layer-wrapper';
      
      const label = document.createElement('div');
      label.className = 'layer-label';
      label.textContent = `Ebene ${l + 1}`;
      layerWrapper.appendChild(label);
      
      const layerGrid = document.createElement('div');
      layerGrid.className = 'layer';
      
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const cell = document.createElement('button');
          cell.className = 'cell';
          cell.dataset.layer = l;
          cell.dataset.row = r;
          cell.dataset.col = c;
          cell.setAttribute('aria-label', `Ebene ${l + 1}, Reihe ${r + 1}, Spalte ${c + 1}`);
          cell.textContent = board[l][r][c];
          
          let isTopFree = false;
          if (running && !board[l][r][c]) {
            let lowest = 3;
            while (lowest >= 0 && board[lowest][r][c]) lowest--;
            if (lowest === l) isTopFree = true;
          }
          
          cell.disabled = !running || board[l][r][c] || !isTopFree;
          cell.addEventListener('click', onCellClick);
          layerGrid.appendChild(cell);
        }
      }
      
      layerWrapper.appendChild(layerGrid);
      layersEl.appendChild(layerWrapper);
    }
  }

  function startGame() {
    // Reset the board
    for(let l = 0; l < 4; l++) {
      for(let r = 0; r < 4; r++) {
        for(let c = 0; c < 4; c++) {
          board[l][r][c] = '';
        }
      }
    }
    // Determine starting player from chooser (X/O/Random)
    if (startChooser && startChooser.dataset && startChooser.dataset.value) {
      const val = startChooser.dataset.value;
      if (val === 'Random') {
        current = Math.random() < 0.5 ? 'X' : 'O';
      } else {
        current = (val === 'O') ? 'O' : 'X';
      }
    } else {
      current = 'X';
    }
    running = true;
    messageEl.textContent = '';
    vsComputer = !!vsComputerCheckbox && vsComputerCheckbox.checked;
    difficulty = difficultySelect ? difficultySelect.value : 'easy';
    updateStatus();
    renderBoard();
    updateThreeJsBoard();
    // If the computer plays and starts as O, make its move immediately
    if (running && vsComputer && current === 'O') {
      setTimeout(() => aiMove(), 250);
    }
  }

  function onCellClick(e) {
    if (!running) return;
    
    const r = Number(e.currentTarget.dataset.row);
    const c = Number(e.currentTarget.dataset.col);
    
    let lowest = 3;
    while (lowest >= 0 && board[lowest][r][c]) lowest--;
    if (lowest < 0) return;
    
    board[lowest][r][c] = current;
    renderBoard();
    updateThreeJsBoard();
    
    const win = checkWin();
    if (win) {
      running = false;
      highlightWin(win);
      messageEl.textContent = `${current} gewinnt!`;
      scores[current]++;
      updateScores();
    } else if (flattenBoard(board).every(Boolean)) {
      running = false;
      messageEl.textContent = 'Unentschieden!';
    } else {
      current = current === 'X' ? 'O' : 'X';
      updateStatus();
      if (running && vsComputer && current === 'O') {
        setTimeout(() => aiMove(), 250);
      }
    }
  }

  function checkWin() {
    for (const line of WIN_LINES) {
      const vals = line.map(([l, r, c]) => board[l][r][c]);
      if (vals[0] && vals.every(v => v === vals[0])) {
        return line;
      }
    }
    return null;
  }

  function highlightWin(line) {
    for (const [l, r, c] of line) {
      const layerDiv = layersEl.children[l];
      const cellIdx = r * 4 + c;
      const cell = layerDiv.querySelector('.layer').children[cellIdx];
      if (cell) cell.classList.add('win');
      
      // Highlight winning cubes in 3D view with maximum glow
      if (cubes[l] && cubes[l][r] && cubes[l][r][c]) {
        const cube = cubes[l][r][c];
        const currentColor = cube.material.emissive.getHex();
        cube.material.emissiveIntensity = 3.0;       // Maximale Leuchtintensität
        cube.material.opacity = 1.0;                 // Volle Sichtbarkeit
        cube.material.shininess = 20;               // Noch diffuser für maximalen Leuchteffekt
        cube.scale.set(1, 1, 1);                    // Maximale Größe für Gewinner
        if (cube.userData.edge) {
          cube.userData.edge.material.color.setHex(0xffffff);
          cube.userData.edge.material.linewidth = 3;
        }
      }
    }
    
    // Disable all cells
    const cells = document.querySelectorAll('.cell');
    cells.forEach(cell => cell.disabled = true);
  }

  function updateStatus() {
    turnEl.textContent = `Spieler: ${current}`;
  }

  function updateScores() {
    scoreXEl.textContent = scores.X;
    scoreOEl.textContent = scores.O;
  }

  function aiMove() {
    if (!running) return;
    
    const moves = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        let lowest = 3;
        while (lowest >= 0 && board[lowest][r][c]) lowest--;
        if (lowest >= 0) moves.push([lowest, r, c]);
      }
    }
    if (moves.length === 0) return;

    let choice;
    if (difficulty === 'easy') {
      choice = moves[Math.floor(Math.random() * moves.length)];
    } else if (difficulty === 'medium') {
      // try to win
      for (const [l, r, c] of moves) {
        const sim = board.map(layer => layer.map(row => row.slice()));
        sim[l][r][c] = 'O';
        if (checkWinForBoard(sim, 'O')) { choice = [l, r, c]; break; }
      }
      // block X
      if (!choice) {
        for (const [l, r, c] of moves) {
          const sim = board.map(layer => layer.map(row => row.slice()));
          sim[l][r][c] = 'X';
          if (checkWinForBoard(sim, 'X')) { choice = [l, r, c]; break; }
        }
      }
      if (!choice) {
        choice = moves[Math.floor(Math.random() * moves.length)];
      }
    } else {
      const best = minimaxGravity(board, 'O', 2);
      choice = best.move;
    }

    if (choice) {
      const [l, r, c] = choice;
      board[l][r][c] = 'O';
      renderBoard();
      updateThreeJsBoard();
      
      const win = checkWin();
      if (win) {
        running = false;
        highlightWin(win);
        messageEl.textContent = 'O gewinnt!';
        scores.O++;
        updateScores();
      } else if (flattenBoard(board).every(Boolean)) {
        running = false;
        messageEl.textContent = 'Unentschieden!';
      } else {
        current = 'X';
        updateStatus();
      }
    }
  }

  function minimaxGravity(simBoard, player, depth) {
    const moves = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        let lowest = 3;
        while (lowest >= 0 && simBoard[lowest][r][c]) lowest--;
        if (lowest >= 0) moves.push([lowest, r, c]);
      }
    }
    
    const winO = checkWinForBoard(simBoard, 'O');
    const winX = checkWinForBoard(simBoard, 'X');
    if (winO) return { score: 1 };
    if (winX) return { score: -1 };
    if (moves.length === 0 || depth === 0) return { score: 0 };

    const results = [];
    for (const [l, r, c] of moves) {
      const next = simBoard.map(layer => layer.map(row => row.slice()));
      next[l][r][c] = player;
      const result = minimaxGravity(next, player === 'O' ? 'X' : 'O', depth - 1);
      results.push({ move: [l, r, c], score: result.score });
    }
    
    let bestMove;
    if (player === 'O') {
      let bestScore = -Infinity;
      for (const m of results) {
        if (m.score > bestScore) {
          bestScore = m.score;
          bestMove = m;
        }
      }
    } else {
      let bestScore = Infinity;
      for (const m of results) {
        if (m.score < bestScore) {
          bestScore = m.score;
          bestMove = m;
        }
      }
    }
    return bestMove;
  }

  function checkWinForBoard(simBoard, player) {
    for (const line of WIN_LINES) {
      const vals = line.map(([l, r, c]) => simBoard[l][r][c]);
      if (vals.every(v => v === player)) return true;
    }
    return false;
  }

  restartBtn.addEventListener('click', startGame);
  resetScoresBtn.addEventListener('click', () => {
    scores = { X: 0, O: 0 };
    updateScores();
  });

  // Helper to show/hide per-cube edge lines
  function setEdgesVisible(visible) {
    if (!cubes || !cubes.length) return;
    for (let l = 0; l < cubes.length; l++) {
      for (let r = 0; r < cubes[l].length; r++) {
        for (let c = 0; c < cubes[l][r].length; c++) {
          const cube = cubes[l][r][c];
          if (cube && cube.userData && cube.userData.edge) cube.userData.edge.visible = visible;
        }
      }
    }
  }

  // Wire toggles (they default to checked in the HTML)
  if (toggleGrid) {
    // ensure grid exists and set initial visibility
    if (grid) grid.visible = toggleGrid.checked;
    toggleGrid.addEventListener('change', (e) => {
      if (grid) grid.visible = e.target.checked;
    });
  }

  if (toggleAxes) {
    if (axes) axes.visible = toggleAxes.checked;
    toggleAxes.addEventListener('change', (e) => {
      if (axes) axes.visible = e.target.checked;
    });
  }

  if (toggleEdges) {
    // initial
    setEdgesVisible(toggleEdges.checked);
    toggleEdges.addEventListener('change', (e) => {
      setEdgesVisible(e.target.checked);
    });
  }
  
  if (vsComputerCheckbox) {
    vsComputerCheckbox.addEventListener('change', () => {
      vsComputer = vsComputerCheckbox.checked;
      startGame();
    });
  }

  // Wire start chooser button (cycles X -> O -> Random)
  if (startChooser) {
    // initialize text from data-value
    startChooser.textContent = startChooser.dataset && startChooser.dataset.value ? startChooser.dataset.value : 'X';
    startChooser.addEventListener('click', (e) => {
      const order = ['X', 'O', 'Random'];
      const cur = (startChooser.dataset && startChooser.dataset.value) ? startChooser.dataset.value : 'X';
      const idx = order.indexOf(cur);
      const next = order[(idx + 1) % order.length];
      startChooser.dataset.value = next;
      startChooser.textContent = next;
    });
  }
  
  if (difficultySelect) {
    difficultySelect.addEventListener('change', () => {
      difficulty = difficultySelect.value;
    });
  }
  
  startGame();
});