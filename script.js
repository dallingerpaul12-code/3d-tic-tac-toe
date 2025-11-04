
async function initThreeJs() {
  // Initialize scene
  scene = new THREE.Scene();
  const container = document.getElementById('threeDView');
  const aspect = Math.max(1, container.clientWidth / Math.max(1, container.clientHeight));

  // Initialize camera & renderer
  camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
  camera.position.set(6, 8, 12);
  camera.lookAt(1.5, 1.5, 1.5);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  // Add lights
  const ambientLight = new THREE.AmbientLight(0x404040);
  scene.add(ambientLight);
  const light = new THREE.DirectionalLight(0xffffff, 1);
  light.position.set(1, 1, 1);
  scene.add(light);

  // Ensure OrbitControls available; try global first, otherwise dynamically import
  if (typeof OrbitControls === 'undefined') {
    try {
      const mod = await import('https://unpkg.com/three@0.157.0/examples/jsm/controls/OrbitControls.js');
      window.OrbitControls = mod.OrbitControls;
    } catch (err) {
      console.warn('Dynamic import of OrbitControls failed:', err);
    }
  }

  const ControlsClass = typeof OrbitControls !== 'undefined' ? OrbitControls : (THREE && THREE.OrbitControls) ? THREE.OrbitControls : null;
  if (!ControlsClass) {
    console.error('OrbitControls not available. 3D controls will be disabled.');
  }

  // Add orbit controls if available
  let controls = null;
  if (ControlsClass) {
    controls = new ControlsClass(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.screenSpacePanning = false;
    controls.minDistance = 5;
    controls.maxDistance = 20;
    controls.maxPolarAngle = Math.PI;
    controls.target.set(1.5, 1.5, 1.5);
  }

  // Create grid of cubes
  cubes = [];
  const geometry = new THREE.BoxGeometry(0.8, 0.8, 0.8);
  const material = new THREE.MeshPhongMaterial({ color: 0xcccccc, transparent: true, opacity: 0.5 });

  for (let l = 0; l < 4; l++) {
    cubes[l] = [];
    for (let r = 0; r < 4; r++) {
      cubes[l][r] = [];
      for (let c = 0; c < 4; c++) {
        const cube = new THREE.Mesh(geometry, material.clone());
        cube.position.set(c, l, r);
        scene.add(cube);
        cubes[l][r][c] = cube;
      }
    }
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
    const width = container.clientWidth;
    const height = container.clientHeight;
    renderer.setSize(width, height);
    camera.aspect = Math.max(1, width / Math.max(1, height));
    camera.updateProjectionMatrix();
  });

}

function updateThreeJsBoard() {
  if (!cubes.length) return;
  
  for (let l = 0; l < 4; l++) {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const cube = cubes[l][r][c];
        if (board[l][r][c] === 'X') {
          cube.material.color.setHex(0x2b7a78);
          cube.material.opacity = 1;
        } else if (board[l][r][c] === 'O') {
          cube.material.color.setHex(0xf25f5c);
          cube.material.opacity = 1;
        } else {
          cube.material.color.setHex(0xcccccc);
          cube.material.opacity = 0.5;
        }
      }
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  // Initialize Three.js after DOM is loaded
  initThreeJs();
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

  // 4x4x4 board: 64 cells, indexed as [layer][row][col] or flat 0..63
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
        // Rows in each layer
        lines.push(Array(4).fill().map((_, c) => [l, r, c]));
        // Columns in each layer
        lines.push(Array(4).fill().map((_, c) => [l, c, r]));
      }
      // Verticals (through layers)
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

  // Render board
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
          // Schwerkraft: Nur die oberste freie Zelle in einer Spalte ist klickbar
          let isTopFree = false;
          if (running && !board[l][r][c]) {
            // Finde die unterste freie Ebene für diese (r,c)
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
    current = 'X';
    running = true;
    messageEl.textContent = '';
    vsComputer = !!vsComputerCheckbox && vsComputerCheckbox.checked;
    difficulty = difficultySelect ? difficultySelect.value : 'easy';
    updateStatus();
    renderBoard();
    updateThreeJsBoard();
  }

  function onCellClick(e) {
    if (!running) return;
    const r = Number(e.currentTarget.dataset.row);
    const c = Number(e.currentTarget.dataset.col);
    // Finde die unterste freie Ebene für diese Spalte
    let lowest = 3;
    while (lowest >= 0 && board[lowest][r][c]) lowest--;
    if (lowest < 0) return;
      board[lowest][r][c] = current;
      renderBoard();
      updateThreeJsBoard();    const win = checkWin();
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
    // highlight winning cells
    for (const [l, r, c] of line) {
      const layerDiv = layersEl.children[l];
      // +1 for label div
      const cellIdx = 1 + r * 4 + c;
      const cell = layerDiv.children[cellIdx];
      if (cell) cell.classList.add('win');
    }
    // disable all cells
    for (let l = 0; l < 4; l++) {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const layerDiv = layersEl.children[l];
          const cellIdx = 1 + r * 4 + c;
          const cell = layerDiv.children[cellIdx];
          if (cell) cell.disabled = true;
        }
      }
    }
  }

  function updateStatus() {
    turnEl.textContent = `Spieler: ${current}`;
  }

  function updateScores() {
    scoreXEl.textContent = scores.X;
    scoreOEl.textContent = scores.O;
  }

  // AI logic
  function aiMove() {
    if (!running) return;
    // Schwerkraft: Nur die unterste freie Ebene jeder Spalte ist möglich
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
      // hard: minimax (depth-limited for performance)
      const best = minimaxGravity(board, 'O', 2); // depth 2 for speed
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
        messageEl.textContent = `O gewinnt!`;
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

  // minimax for 4x4x4 (depth-limited)
  // minimax mit Schwerkraft
  function minimaxGravity(simBoard, player, depth) {
    // Nur unterste freie Felder jeder Spalte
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
      for (const m of results) { if (m.score > bestScore) { bestScore = m.score; bestMove = m; } }
    } else {
      let bestScore = Infinity;
      for (const m of results) { if (m.score < bestScore) { bestScore = m.score; bestMove = m; } }
    }
    return bestMove;
  }

  // check win for a given board and player
  function checkWinForBoard(simBoard, player) {
    for (const line of WIN_LINES) {
      const vals = line.map(([l, r, c]) => simBoard[l][r][c]);
      if (vals.every(v => v === player)) return true;
    }
    return false;
  }

  restartBtn.addEventListener('click', startGame);
  resetScoresBtn.addEventListener('click', () => { scores = { X: 0, O: 0 }; updateScores(); });
  if (vsComputerCheckbox) {
    vsComputerCheckbox.addEventListener('change', () => { vsComputer = vsComputerCheckbox.checked; startGame(); });
  }
  if (difficultySelect) {
    difficultySelect.addEventListener('change', () => { difficulty = difficultySelect.value; });
  }
  startGame();
});
