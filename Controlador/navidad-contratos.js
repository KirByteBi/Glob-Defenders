// ===== Lista de Indeseables (Naughty List): mecánicas de los contratos navideños =====
// Se carga antes que game.js. Usa gameState, TOWER_TYPES, ENEMY_PATHS y las funciones
// del juego (spawnEnemy, showMessage, showEffect, recordNaughtyListEvent...) en tiempo
// de ejecución. Los datos (contratos, enemigos, skins) están en Modelo/config.js.

const CONTRACT_FIRE_FAMILIES = ['Red_Glob', 'Granate', 'IEx'];
const CONTRACT_CLEAN_FAMILIES = ['Soap_Glob', 'Cotton_Glob', 'ElectroClean_Glob'];
const CONTRACT_BALLSNOW_MAPS = {
  Ballsnow_1: ['frosty_christmas', 'gelatin_lake'],
  Ballsnow_2: ['urbanistic_road', 'spooktacular_ruins'],
  Ballsnow_3: ['sunlight_seaside', 'spooktacular_ruins'],
  Ballsnow_4: ['frosty_christmas', 'urbanistic_road']
};
const CONTRACT_SANTA_TARGETS = { red: 7, green: 3, blue: 6 };
const CONTRACT_SANTA_COLORS = { red: '#e74c3c', green: '#2ecc71', blue: '#3498db' };
// Pergamino de Ruinic: 'arriba' toca la pirámide de arriba, 'abajo' la de abajo, 'ambos' las dos en orden.
const CONTRACT_RUINIC_SEQUENCES = { arriba: ['pyrTop'], abajo: ['pyrBottom'], ambos: ['pyrTop', 'pyrBottom'] };

function contractText(es, en) {
  return currentLanguage === 'en' ? en : es;
}

function contractDone(id) {
  return Boolean(gameState.naughtyList?.completed?.includes(id));
}

function contractMapSize() {
  const map = document.getElementById('map');
  return { w: map?.clientWidth || 1200, h: map?.clientHeight || 700 };
}

function contractRandomMapPoint() {
  const { w, h } = contractMapSize();
  return { x: w * (0.15 + Math.random() * 0.7), y: h * (0.2 + Math.random() * 0.6) };
}

function contractRandomPathPoint() {
  const paths = Array.isArray(ENEMY_PATHS) ? ENEMY_PATHS.filter(path => path && path.length) : [];
  if (!paths.length) return contractRandomMapPoint();
  const path = paths[Math.floor(Math.random() * paths.length)];
  const point = path[Math.floor(Math.random() * path.length)];
  return { x: point.x + (Math.random() * 120 - 60), y: point.y + (Math.random() * 120 - 60) };
}

function contractCountProps(kind) {
  return (gameState.contractProps || []).filter(prop => prop.kind === kind).length;
}

// Crea un elemento visual del contrato sobre el mapa. visual: { emoji | image, bg, size, ttl, color, onClick }.
function spawnContractProp(kind, x, y, visual = {}) {
  const map = document.getElementById('map');
  if (!map || !gameState.contractProps) return null;
  const size = visual.size || 44;
  const el = document.createElement('div');
  el.className = `contract-prop contract-prop-${kind}`;
  el.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${size}px;height:${size}px;transform:translate(-50%,-50%);z-index:12;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:30px;user-select:none;text-shadow:0 2px 6px rgba(0,0,0,.6);`;
  if (visual.image) el.style.background = `url('${encodeURI(visual.image)}') center/contain no-repeat`;
  if (visual.bg) el.style.background = visual.bg;
  if (visual.emoji) el.textContent = visual.emoji;
  if (visual.onClick) {
    el.addEventListener('click', event => {
      event.stopPropagation();
      visual.onClick();
    });
  }
  map.appendChild(el);
  const prop = { kind, x, y, el, progress: 0, lit: false, ttl: visual.ttl || 0, color: visual.color || null };
  gameState.contractProps.push(prop);
  return prop;
}

function removeContractProp(prop) {
  prop?.el?.remove();
  const index = (gameState.contractProps || []).indexOf(prop);
  if (index > -1) gameState.contractProps.splice(index, 1);
}

function clearContractProps() {
  (gameState.contractProps || []).forEach(prop => prop.el?.remove());
  gameState.contractProps = [];
}

// ----- Ballsnow: a veces un enemigo de su mapa se convierte en un Ballsnow aún no abatido.
function maybeContractEnemySwap(type, boss) {
  if (boss || !isNaughtyListEnabled() || isSandboxMode() || gameState.mode === 'tutorial') return type;
  const map = gameState.map || 'gelatin_lake';
  // Elfster: aparece al azar en Gelatin Lake (minijefe muy resistente).
  if (map === 'gelatin_lake' && !contractDone('elfster') && Math.random() < 0.03) return 'Elfster';
  if (contractDone('ballsnow') || Math.random() > 0.12) return type;
  const seen = gameState.naughtyList?.seen?.ballsnow || [];
  const options = Object.keys(CONTRACT_BALLSNOW_MAPS)
    .filter(id => CONTRACT_BALLSNOW_MAPS[id].includes(map) && !seen.includes(id));
  return options.length ? options[Math.floor(Math.random() * options.length)] : type;
}

// ----- Ruinic: puzle del pergamino en Aridez Escalofriante.
function readRuinicScroll(meaning) {
  const word = {
    arriba: contractText('ARRIBA', 'UP'),
    abajo: contractText('ABAJO', 'DOWN'),
    ambos: contractText('AMBOS', 'BOTH')
  }[meaning];
  showMessage(`📜 "${word}"`, 'info');
}

function startRuinicPuzzle() {
  const meanings = Object.keys(CONTRACT_RUINIC_SEQUENCES);
  const meaning = meanings[Math.floor(Math.random() * meanings.length)];
  const { w, h } = contractMapSize();
  const scroll = spawnContractProp('scroll', w * 0.5, h * 0.5, { emoji: '📜', onClick: () => readRuinicScroll(meaning) });
  const top = spawnContractProp('pyrTop', w * 0.3, h * 0.25, { emoji: '🔺', onClick: () => touchRuinicPyramid('pyrTop') });
  const bottom = spawnContractProp('pyrBottom', w * 0.3, h * 0.75, { emoji: '🔺', onClick: () => touchRuinicPyramid('pyrBottom') });
  gameState.ruinicPuzzle = { meaning, clicked: [], props: [scroll, top, bottom] };
}

function touchRuinicPyramid(kind) {
  const puzzle = gameState.ruinicPuzzle;
  if (!puzzle) return;
  puzzle.clicked.push(kind);
  const expected = CONTRACT_RUINIC_SEQUENCES[puzzle.meaning];
  const correctSoFar = puzzle.clicked.every((pressed, index) => expected[index] === pressed);
  if (!correctSoFar) {
    puzzle.clicked = [];
    showMessage(contractText('Orden incorrecto. Vuelve a intentarlo.', 'Wrong order. Try again.'), 'error');
    return;
  }
  if (puzzle.clicked.length === expected.length) {
    puzzle.props.forEach(prop => removeContractProp(prop));
    gameState.ruinicPuzzle = null;
    recordNaughtyListEvent('scroll_puzzle', {});
    showMessage(contractText('🗿 Ruinic Pyce ha salido de su pirámide.', '🗿 Ruinic Pyce came out of its pyramid.'), 'success');
  }
}

// ----- Pyramid Pyce: antorchas (fuego) y piedras de pirámide (limpieza) en Aridez.
// Cuando todas están activas, Pyramid Pyce aparece en la oleada siguiente.

// ----- Santa Pyce: regalos clicables en Frosty Christmas Extremo (requiere Elf Pyce enmarcado y 1637 Pyces).
function santaPrereqsMet() {
  const total = Object.values(gameState.pycesKilled || {}).reduce((sum, count) => sum + (Number(count) || 0), 0);
  return total >= 1637 && typeof window._isEnemyFramed === 'function' && window._isEnemyFramed('Elf_Pyce');
}

function santaRemainingColors() {
  const counters = gameState.naughtyList?.counters || {};
  return Object.keys(CONTRACT_SANTA_TARGETS)
    .filter(color => (counters['santa_' + color] || 0) < CONTRACT_SANTA_TARGETS[color]);
}

function spawnSantaGift() {
  const activeColors = (gameState.contractProps || []).filter(prop => prop.kind === 'gift').map(prop => prop.color);
  const colors = santaRemainingColors().filter(color => !activeColors.includes(color));
  if (!colors.length) return;
  const color = colors[Math.floor(Math.random() * colors.length)];
  const point = contractRandomMapPoint();
  let gift = null;
  gift = spawnContractProp('gift', point.x, point.y, {
    emoji: '🎁',
    bg: CONTRACT_SANTA_COLORS[color] + '55',
    size: 46,
    ttl: 14,
    color,
    onClick: () => clickSantaGift(gift)
  });
  return gift;
}

function clickSantaGift(gift) {
  if (!gift || !(gameState.contractProps || []).includes(gift)) return;
  removeContractProp(gift);
  const state = gameState.naughtyList;
  if (!state || contractDone('santa_pyce')) return;
  const key = 'santa_' + gift.color;
  state.counters[key] = (state.counters[key] || 0) + 1;
  const complete = Object.keys(CONTRACT_SANTA_TARGETS)
    .every(color => (state.counters['santa_' + color] || 0) >= CONTRACT_SANTA_TARGETS[color]);
  if (complete) {
    state.completed.push('santa_pyce');
    unlockBadge('naughty_santa_pyce');
    applyNaughtyListRewards();
    showMessage(contractText('🎅 Santa Pyce vuelve a ser el señor de la Navidad.', '🎅 Santa Pyce is the lord of Christmas again.'), 'success');
  }
  saveProgress();
}

// ----- Llamado al empezar cada oleada: spawns de enemigos y props del mapa.
function applyContractSpawns(spawnList, mode, mapKey) {
  if (!gameState.naughtyList || !isNaughtyListEnabled() || isSandboxMode()) return;
  const wave = gameState.wave || 1;

  if (!gameState.contractProps || gameState.contractPropsMap !== mapKey) {
    clearContractProps();
    gameState.contractPropsMap = mapKey;
    gameState.ruinicPuzzle = null;
    gameState.pyramidPropsSpawned = false;
  }

  // Velas (Cand): Sunlight Seaside, hasta 5 en total.
  if (mapKey === 'sunlight_seaside' && !contractDone('cand') && wave >= 2 &&
      (gameState.candlesSpawned || 0) < 5 && contractCountProps('candle') < 2 && Math.random() < 0.3) {
    const point = contractRandomPathPoint();
    spawnContractProp('candle', point.x, point.y, { image: NAUGHTY_LIST_ROOT + 'Cand (RW).png', size: 40 });
    gameState.candlesSpawned = (gameState.candlesSpawned || 0) + 1;
  }

  // Pergamino de Ruinic: Aridez Escalofriante, hasta completarlo.
  if (mapKey === 'spooktacular_ruins' && !contractDone('ruinic_pyce') && !gameState.ruinicPuzzle && wave >= 2) {
    startRuinicPuzzle();
  }

  // Pyramid Pyce: tras Ruinic aparecen 3 antorchas y 3 piedras de pirámide.
  if (mapKey === 'spooktacular_ruins' && contractDone('ruinic_pyce') && !contractDone('pyramid_pyce') &&
      !gameState.pyramidPropsSpawned) {
    gameState.pyramidPropsSpawned = true;
    for (let i = 0; i < 3; i++) {
      const torch = contractRandomPathPoint();
      spawnContractProp('torch', torch.x, torch.y, { emoji: '🔥' });
      const stone = contractRandomPathPoint();
      spawnContractProp('stone', stone.x, stone.y, { emoji: '🔺' });
    }
  }

  // Handspark: a las 23:00 en Frosty Christmas o al insultar en el chat llega en la oleada siguiente.
  if (mapKey === 'frosty_christmas' && !contractDone('handspark') && !gameState.handsparkSpawned) {
    // Ventana 23:00–00:00: cualquier minuto de las 23 h, o el instante 0:00.
    const now = new Date();
    if (now.getHours() === 23 || (now.getHours() === 0 && now.getMinutes() === 0)) gameState.handsparkNext = true;
    if (gameState.handsparkNext) {
      spawnList.push('Handspark', 'Electratter', 'Electratter', 'Electratter');
      gameState.handsparkNext = false;
      gameState.handsparkSpawned = true;
    }
  }

  // House Pyce: si la base quedó en 63 o 67 de vida al terminar la oleada anterior.
  if (gameState.housePending) {
    if (mapKey === 'gelatin_lake' && !contractDone('house_pyce')) spawnList.push('House_Pyce');
    gameState.housePending = false;
  }

  // OctoPyce: calamar en Sunlight Seaside (dificil o superior, oleadas 15-20).
  if (mapKey === 'sunlight_seaside' && ['dificil', 'extremo', 'corrupto', 'antiNormal'].includes(mode) &&
      wave >= 15 && wave <= 20 && !gameState.squidSpawned && !contractDone('octopyce')) {
    spawnList.push('Squid_Pyce');
    gameState.squidSpawned = true;
  }
  if (gameState.octoPending && wave >= (gameState.maxWaves || 0) && !contractDone('octopyce')) {
    spawnList.push('OctoPyce');
    gameState.octoPending = false;
  }

  // Pytter: aparece en el tutorial tras vaciar el tablero tres veces.
  if (mode === 'tutorial' && gameState.pytterNext && !contractDone('pytter')) {
    spawnList.push('Pytter');
    gameState.pytterNext = false;
  }

  // Pyramid Pyce: aparece en la oleada siguiente a la apertura de la pirámide.
  if (gameState.pyramidNext && mapKey === 'spooktacular_ruins' && !contractDone('pyramid_pyce')) {
    spawnList.push('Pyramid_Pyce');
    gameState.pyramidNext = false;
  }
}

// ----- Frame: velas, antorchas, piedras, regalos y contador de tutorial.
function updateContractProps(dt) {
  if (!gameState.naughtyList || !isNaughtyListEnabled() || isSandboxMode()) return;
  if (gameState.hyperElectricTimer > 0) gameState.hyperElectricTimer -= dt;

  // Pytter: si se vacía el tablero del tutorial tres veces, Pytter aparece al final.
  if (gameState.mode === 'tutorial') {
    const count = gameState.towers.length;
    if ((gameState.prevTutorialTowerCount || 0) > 0 && count === 0) {
      gameState.tutorialSabotage = (gameState.tutorialSabotage || 0) + 1;
      bombotClearTutorialWave();
      if (gameState.tutorialSabotage >= 3 && !gameState.pytterNext && !contractDone('pytter')) {
        gameState.pytterNext = true;
        showMessage(contractText('🦦 Pytter ha salido del agua...', '🦦 Pytter came out of the water...'), 'warning');
      }
    }
    gameState.prevTutorialTowerCount = count;
  }

  const props = gameState.contractProps || [];
  const towers = gameState.towers;
  for (let i = props.length - 1; i >= 0; i--) {
    const prop = props[i];
    const nearby = towers.filter(tower => Math.hypot(tower.x - prop.x, tower.y - prop.y) <= (tower.range || 100));
    if (prop.kind === 'candle') {
      const fire = nearby.filter(tower => CONTRACT_FIRE_FAMILIES.includes(tower.family)).length;
      if (fire > 0) prop.progress += dt * 0.6 * fire;
      if (prop.progress >= 1) {
        removeContractProp(prop);
        recordNaughtyListEvent('candle_burned', {});
        showMessage(contractText('🕯️ Vela encendida', '🕯️ Candle lit'), 'success');
      }
    } else if (prop.kind === 'torch' && !prop.lit && nearby.some(tower => CONTRACT_FIRE_FAMILIES.includes(tower.family))) {
      prop.lit = true;
      prop.el.style.filter = 'drop-shadow(0 0 10px #ff8c00)';
    } else if (prop.kind === 'stone' && !prop.lit && nearby.some(tower => CONTRACT_CLEAN_FAMILIES.includes(tower.family))) {
      prop.lit = true;
      prop.el.style.filter = 'drop-shadow(0 0 10px #74b9ff)';
    } else if (prop.kind === 'gift') {
      prop.ttl -= dt;
      if (prop.ttl <= 0) removeContractProp(prop);
    }
  }

  // Pyramid Pyce: 3 antorchas encendidas y 3 piedras limpias.
  if (gameState.pyramidPropsSpawned && !gameState.pyramidSpawned && !contractDone('pyramid_pyce')) {
    const litTorches = props.filter(prop => prop.kind === 'torch' && prop.lit).length;
    const cleanStones = props.filter(prop => prop.kind === 'stone' && prop.lit).length;
    if (litTorches === 3 && cleanStones === 3) {
      gameState.pyramidSpawned = true;
      gameState.pyramidNext = true;
      showMessage(contractText('🔺 La pirámide se ha abierto...', '🔺 The pyramid has opened...'), 'warning');
    }
  }

  // Santa Pyce: regalos en Frosty Christmas Extremo (máximo 2 a la vez, nunca del mismo color).
  if (gameState.waveActive && gameState.map === 'frosty_christmas' && gameState.mode === 'extremo' &&
      !contractDone('santa_pyce') && santaPrereqsMet()) {
    gameState.giftTimer = (gameState.giftTimer || 0) - dt;
    if (gameState.giftTimer <= 0 && contractCountProps('gift') < 2) {
      gameState.giftTimer = 6;
      spawnSantaGift();
    }
  }
}

// ----- Habilidades de enemigos del contrato (se llama por enemigo y frame).
function summonContractEnemy(type, source) {
  spawnEnemy(type, false, source.currentPath);
  const summoned = gameState.enemies[gameState.enemies.length - 1];
  if (summoned) {
    summoned.x = source.x;
    summoned.y = source.y;
    summoned.pathIndex = source.pathIndex;
  }
}

function handleContractEnemyAbilities(enemy, dt) {
  if (enemy.type === 'Handspark') {
    enemy.summonTimer = (enemy.summonTimer || 0) + dt;
    if (enemy.summonTimer >= 12) {
      enemy.summonTimer = 0;
      summonContractEnemy('Electratter', enemy);
    }
  }
  if (enemy.type === 'MoonStar_Pyce' && !enemy.pycestarSummoned && enemy.health <= enemy.maxHealth * 0.5) {
    enemy.pycestarSummoned = true;
    summonContractEnemy('Pycestar', enemy);
    recordNaughtyListEvent('boss_summon', { boss: 'MoonStar_Pyce' });
  }
}

// Llegada a la base: devuelve true si el enemigo no debe dañar la base.
function handleContractBaseArrival(enemy) {
  if (enemy.squid) {
    recordNaughtyListEvent('squid_reached_base', {});
    gameState.maxWaves = (gameState.maxWaves || 0) + 1;
    gameState.octoPending = true;
    showMessage(contractText('🦑 El calamar llegó a tu base sin hacer daño. Habrá una oleada extra...', '🦑 The squid reached your base without damage. An extra wave is coming...'), 'warning');
    return true;
  }
  if (enemy.pyramidEraser) {
    const erase = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < erase && gameState.towers.length; i++) {
      const victim = gameState.towers[Math.floor(Math.random() * gameState.towers.length)];
      showEffect(victim.x, victim.y - 20, '💀', '#8e44ad');
      removeTowerFromBoard(victim);
    }
  }
  return false;
}

// Al terminar la oleada: base con 63 o 67 de vida exacta activa House Pyce para la siguiente.
function onContractWaveCleared() {
  if (gameState.mode === 'tutorial' || isSandboxMode()) return;
  if (gameState.health === 63 || gameState.health === 67) {
    gameState.housePending = true;
  }
}

// Insulto en el chat (filtro ofensivo): fuerza la aparición de Handspark.
function markHandsparkInsult() {
  if (!isNaughtyListEnabled() || contractDone('handspark')) return;
  gameState.handsparkNext = true;
}

// La Lista de Indeseables está activa en la navidad, o siempre para el owner/DEVBUILD y en
// modo debug, para poder probar los disparadores (Pytter, Handspark, velas...) fuera de fecha.
function isNaughtyListEnabled() {
  return isNaughtyListActive() || gameState.debugState === 'unlocked' || isOwnerDebugUser();
}

// Tutorial: al vaciar el tablero, Bombot frena la oleada y tira una bomba a cada enemigo,
// así borrar los globs no te hace perder la partida de práctica.
function bombotClearTutorialWave() {
  const enemies = gameState.enemies || [];
  const queued = gameState.waveSpawnQueue || [];
  if (!enemies.length && !queued.length) return;
  gameState.waveSpawnQueue = [];
  gameState.waveSpawnIndex = 0;
  enemies.forEach(enemy => {
    spawnInstantBlast(enemy.x, enemy.y, NAUGHTY_EFFECTS.ist_explosion_1.file, 130);
    enemy.health = 0;
  });
  showMessage(contractText('💣 Bombot ha detenido la oleada.', '💣 Bombot stopped the wave.'), 'warning');
}
