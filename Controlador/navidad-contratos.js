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
  if (!contractDone('ballsnow') && Math.random() <= 0.12) {
    const seen = gameState.naughtyList?.seen?.ballsnow || [];
    const options = Object.keys(CONTRACT_BALLSNOW_MAPS)
      .filter(id => CONTRACT_BALLSNOW_MAPS[id].includes(map) && !seen.includes(id));
    if (options.length) return options[Math.floor(Math.random() * options.length)];
  }
  // Golden Year Pyce27 (extra): menos prioridad que Ballsnow y Elfster. Solo reemplaza Pyces
  // (nunca "otros enemigos") y aparece como mucho una vez por partida.
  const run = nyRun();
  if (!run.goldenYear && !contractDone('golden_year') && isGoldenYearDay() && isReplaceablePyce(type) && Math.random() < 0.04) {
    run.goldenYear = true;
    return 'GoldenYear_Pyce27';
  }
  return type;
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

  applyNewYearContractSpawns(spawnList, mode, mapKey, wave);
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
    } else if (prop.kind === 'meltcube' && !prop.lit && nearby.some(tower => CONTRACT_CLEAN_FAMILIES.includes(tower.family))) {
      refreshMeltingCube(prop);
    } else if (prop.kind === 'ss_torch' && !prop.lit && nearby.some(tower => CONTRACT_FIRE_FAMILIES.includes(tower.family))) {
      lightSocksnakeTorch(prop);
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
  handleNewYearEnemyAbilities(enemy, dt);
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
  // Madbid Pyce: tras derrotar a Bunny se añade una oleada extra DESPUÉS del jefe.
  const run = nyRun();
  if (run.madbidPending && !run.madbidWaveAdded && (gameState.wave || 0) >= (gameState.maxWaves || 0)) {
    run.madbidWaveAdded = true;
    gameState.maxWaves = (gameState.maxWaves || 0) + 1;
    gameState.contractExtraWave = gameState.maxWaves;
    gameState.madbidNext = true;
    showMessage(contractText('🐰 Algo travieso se acerca... habrá una oleada extra.', '🐰 Something mischievous approaches... an extra wave is coming.'), 'warning');
  }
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
  return isNaughtyListActive() || isDebugUnlocked() || isOwnerDebugUser();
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

// =====================================================================================
// ===== Contratos extra de Año Nuevo (THE END OF XMAS): 14-19 =====
// Progreso persistente en gameState.naughtyList.counters con claves 'ny_*'.
// Estado de la partida en gameState.nyRun (se reinicia en la oleada 1).
// Regla: lo activado en una partida se pierde si se PIERDE esa partida, salvo los
// tres objetos de Calcecao/Stockoa (taza y calcetines), que quedan en el inventario.
// =====================================================================================

const NY_FESTIVE_SKIN_IDS = new Set([
  'snowglob_set', 'santa_workshop_set', 'candycane_set', 'hive_bee_set', 'gingerbread_set', 'castle_set',
  'christmas_tree_set', 'christmas_tree_brown_set', 'present_set', 'new_globyear_set',
  'rewamp_white_set', 'rewamp_pink_set', 'pain_to_paint_set'
]);
const NY_FESTIVE_FAMILIES = ['ISt', 'Granate'];
// Festivos nacionales de España en diciembre y enero.
const NY_SPANISH_HOLIDAYS = { 11: [6, 8, 25], 0: [1, 6] };
const NY_HOLYHOT_ITEMS = {
  cup: { key: 'ny_hh_cup', map: 'urbanistic_road', emoji: '☕', es: 'Taza de chocolate caliente', en: 'Cup of hot cocoa' },
  red: { key: 'ny_hh_red', map: 'sunlight_seaside', emoji: '🧦', color: '#e74c3c', es: 'Calcetín rojo', en: 'Red sock' },
  green: { key: 'ny_hh_green', map: 'gelatin_lake', emoji: '🧦', color: '#2ecc71', es: 'Calcetín verde', en: 'Green sock' }
};
// Mecanismos temporales que se pueden reiniciar a mano (plan B). Los objetos no se tocan.
const NY_RESETTABLE_KEYS = ['ny_mc_ready', 'ny_ss_torches', 'ny_ss_ready', 'ny_ss_code'];

function nyRun() {
  return gameState.nyRun || (gameState.nyRun = { tempKeys: [], sells: [] });
}

function nyGet(key) {
  return Number(gameState.naughtyList?.counters?.[key]) || 0;
}

// temporary = true: se deshace si se pierde la partida en curso.
function nySet(key, value, temporary = false) {
  const counters = gameState.naughtyList?.counters;
  if (!counters) return;
  counters[key] = value;
  if (temporary) {
    const run = nyRun();
    if (!run.tempKeys.includes(key)) run.tempKeys.push(key);
  }
}

function nyInMatch() {
  return Boolean(gameState.modeConfirmed) && !gameState.gameOver && gameState.mode !== 'tutorial' && !isSandboxMode();
}

// ----- Golden Year Pyce27: días impares, festivos españoles y fines de semana (dic. 2026 - ene. 2027).
function isGoldenYearDay(date = new Date()) {
  if (isDebugUnlocked()) return true;
  const { year, month, day } = getAdventCalendarDate(date);
  const inWindow = (year === 2026 && month === 11) || (year === 2027 && month === 0);
  if (!inWindow) return false;
  const weekday = date.getDay();
  return day % 2 === 1 || weekday === 0 || weekday === 6 || (NY_SPANISH_HOLIDAYS[month] || []).includes(day);
}

function isReplaceablePyce(type) {
  const enemy = ENEMY_TYPES[type];
  return Boolean(enemy) && !enemy.boss && enemy.category !== 'other' && !enemy.eventOnly && /pyce/i.test(type);
}

// ----- Pycenguin: algo navideño equipado (skin, accesorio de Bombot o Glob de la época).
function hasFestiveThingEquipped() {
  const skins = Object.values(gameState.equippedSkins || {});
  if (skins.some(id => NY_FESTIVE_SKIN_IDS.has(id))) return true;
  const accessories = Object.values(gameState.equippedBombotAccessories || {});
  if (typeof ADVENT_CALENDAR_CHRISTMAS_REWARD_IDS !== 'undefined' &&
      accessories.some(id => ADVENT_CALENDAR_CHRISTMAS_REWARD_IDS.has(id))) return true;
  return (gameState.towers || []).some(tower => NY_FESTIVE_FAMILIES.includes(tower.family));
}

// ----- Calcecao / Stockoa Pyce (interno: Holyhot).
function holyhotItemCount() {
  return Object.values(NY_HOLYHOT_ITEMS).filter(item => nyGet(item.key) > 0).length;
}

function isHolyhotCollectiblesOff() {
  return nyGet('ny_hh_off') > 0;
}

function toggleHolyhotCollectibles() {
  nySet('ny_hh_off', isHolyhotCollectiblesOff() ? 0 : 1);
  saveProgress();
}

function isSocksnakeActivated() {
  return nyGet('ny_ss_code') > 0 || gameState.equippedBombotAccessories?.reskin === 'popguin_reskin';
}

function hasBothSocks() {
  return nyGet(NY_HOLYHOT_ITEMS.red.key) > 0 && nyGet(NY_HOLYHOT_ITEMS.green.key) > 0;
}

// ¿Debe aparecer este objeto? La taza solo sirve a Calcecao; los calcetines también a Socksnake.
function shouldSpawnHolyhotItem(id) {
  if (isHolyhotCollectiblesOff() && contractDone('holyhot')) return false;
  const item = NY_HOLYHOT_ITEMS[id];
  if (nyGet(item.key) > 0) return false;
  if (!contractDone('holyhot')) return true;
  return id !== 'cup' && isSocksnakeActivated() && !contractDone('socksnake');
}

function collectHolyhotItem(id, prop) {
  removeContractProp(prop);
  const item = NY_HOLYHOT_ITEMS[id];
  nySet(item.key, 1);
  const name = contractText(item.es, item.en);
  if (!contractDone('holyhot')) {
    showMessage(`${item.emoji} ${name} · ${translate('new_year_progress_holyhot')}: ${holyhotItemCount()}/3`, 'success');
  } else {
    showMessage(`${item.emoji} ${name}`, 'success');
  }
  if (isSocksnakeActivated() && !contractDone('socksnake') && hasBothSocks()) {
    showMessage(`🧦 ${translate('new_year_progress_socksnake')}: 1/3`, 'success');
  }
  saveProgress();
}

// ----- Socksnake: listo para salir en Urbanistic Road (Normal o Difícil).
function isSocksnakeReady(mode = gameState.mode) {
  return nyGet('ny_ss_ready') > 0 && !contractDone('socksnake') && ['normal', 'dificil'].includes(mode);
}

function lightSocksnakeTorch(prop) {
  prop.lit = true;
  prop.el.style.filter = 'drop-shadow(0 0 10px #ff8c00)';
  const torches = (gameState.contractProps || []).filter(p => p.kind === 'ss_torch');
  if (torches.length && torches.every(p => p.lit)) {
    nySet('ny_ss_torches', 1, true);
    showMessage(contractText('🔥 Las antorchas arden. Ahora, prueba a activar el tutorial...', '🔥 The torches are burning. Now, try starting the tutorial...'), 'success');
    saveProgress();
  }
}

// ----- Meltcube: dos cubitos en Aridez (Fácil o Normal) que hay que refrescar con jabón.
function refreshMeltingCube(prop) {
  prop.lit = true;
  prop.el.classList.remove('contract-melting');
  prop.el.style.filter = 'drop-shadow(0 0 10px #74b9ff)';
  const run = nyRun();
  run.meltcubeCubes = (run.meltcubeCubes || 0) + 1;
  showMessage(contractText(`🧊 Cubitos en proceso: ${run.meltcubeCubes}/2`, `🧊 Ice cubes in progress: ${run.meltcubeCubes}/2`), 'success');
}

function contractBasePoint() {
  const path = Array.isArray(ENEMY_PATHS) ? ENEMY_PATHS.find(p => p && p.length) : null;
  if (!path) return contractRandomMapPoint();
  const end = path[path.length - 1];
  return { x: end.x - 50, y: end.y - 40 };
}

// ----- Susto de Madbid (poco probable), con el mismo overlay que los de Halloween.
function contractJumpscare(image) {
  const overlay = document.createElement('div');
  overlay.className = 'halloween-jumpscare-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  const img = document.createElement('div');
  img.className = 'halloween-jumpscare-image';
  img.style.backgroundImage = `url('${encodeURI(image)}')`;
  overlay.appendChild(img);
  document.body.appendChild(overlay);
  setTimeout(() => overlay.remove(), 900);
}

function triggerBunnyProvocation() {
  const run = nyRun();
  if (run.bunnyTriggered || contractDone('bunny_madbid')) return;
  run.bunnyTriggered = true;
  gameState.bunnyNext = true;
  showMessage(contractText('🐰 Algo travieso te está observando...', '🐰 Something mischievous is watching you...'), 'warning');
}

// ----- Spawns por oleada (se llama desde applyContractSpawns).
function applyNewYearContractSpawns(spawnList, mode, mapKey, wave) {
  const run = nyRun();
  if (wave === 1) {
    gameState.nyRun = { tempKeys: [], sells: [] };
    gameState.contractExtraWave = null;
    gameState.bunnyNext = false;
    gameState.madbidNext = false;
    gameState.meltcubeNext = false;
    gameState.holyhotNext = false;
  }
  const state = nyRun();

  // Bunny / Madbid (Gelatin Lake).
  if (gameState.bunnyNext && mapKey === 'gelatin_lake') {
    spawnList.push('Bunny_Pyce');
    gameState.bunnyNext = false;
  }
  if (gameState.madbidNext && wave === gameState.contractExtraWave) {
    spawnList.push('Madbid_Pyce');
    gameState.madbidNext = false;
  }

  // Pycenguin: Frosty Christmas, oleada 15+, algo navideño equipado. Uno por partida.
  if (mapKey === 'frosty_christmas' && wave >= 15 && !state.pycenguin && !contractDone('pycenguin') && hasFestiveThingEquipped()) {
    state.pycenguin = true;
    spawnList.push('Pycenguin');
  }

  // Meltcube: cubitos en Aridez (Fácil/Normal) y el cubo junto a la base en Frosty Christmas.
  if (mapKey === 'spooktacular_ruins' && ['facil', 'normal'].includes(mode) && !contractDone('meltcube') &&
      !nyGet('ny_mc_ready') && !state.meltcubeSpawned && wave >= 2) {
    state.meltcubeSpawned = true;
    for (let i = 0; i < 2; i++) {
      const point = contractRandomPathPoint();
      const cube = spawnContractProp('meltcube', point.x, point.y, { emoji: '🧊', size: 42 });
      cube?.el.classList.add('contract-melting');
    }
  }
  if (mapKey === 'frosty_christmas' && nyGet('ny_mc_ready') && !contractDone('meltcube') && !state.meltcubeShown) {
    state.meltcubeShown = true;
    const point = contractBasePoint();
    let cubeProp = null;
    cubeProp = spawnContractProp('meltcube_found', point.x, point.y, {
      image: NAUGHTY_NY_ENEMY_ROOT + 'MeltCube Pyce.png',
      size: 46,
      onClick: () => {
        removeContractProp(cubeProp);
        gameState.meltcubeNext = true;
        showMessage(contractText('🧊 ¡Meltcube Pyce se une a la siguiente oleada!', '🧊 Meltcube Pyce joins the next wave!'), 'warning');
      }
    });
  }
  if (gameState.meltcubeNext && mapKey === 'frosty_christmas') {
    spawnList.push('MeltCube_Pyce');
    gameState.meltcubeNext = false;
  }

  // Objetos de Calcecao / Stockoa (uno por mapa y partida).
  if (wave >= 2) {
    Object.entries(NY_HOLYHOT_ITEMS).forEach(([id, item]) => {
      if (item.map !== mapKey || state['hh_' + id] || !shouldSpawnHolyhotItem(id)) return;
      state['hh_' + id] = true;
      const point = contractRandomPathPoint();
      let prop = null;
      prop = spawnContractProp('hh_' + id, point.x, point.y, {
        emoji: item.emoji,
        bg: item.color ? item.color + '44' : undefined,
        size: 40,
        onClick: () => collectHolyhotItem(id, prop)
      });
    });
  }
  if (gameState.holyhotNext && mapKey === 'urbanistic_road') {
    spawnList.push('Holyhot_Pyce');
    gameState.holyhotNext = false;
  }

  // Socksnake: antorchas en Aridez (con los calcetines) y Globs multicolor en Urbanistic Road.
  if (mapKey === 'spooktacular_ruins' && isSocksnakeActivated() && hasBothSocks() && !nyGet('ny_ss_torches') &&
      !contractDone('socksnake') && !state.ssTorches) {
    state.ssTorches = true;
    for (let i = 0; i < 3; i++) {
      const point = contractRandomPathPoint();
      const torch = spawnContractProp('ss_torch', point.x, point.y, { emoji: '🔥' });
      if (torch) torch.el.style.filter = 'grayscale(1) brightness(0.7)';
    }
  }
  document.getElementById('map')?.classList.toggle('socksnake-multicolor', mapKey === 'urbanistic_road' && isSocksnakeReady(mode));
  return run;
}

// ----- Habilidades por frame de los enemigos nuevos.
function handleNewYearEnemyAbilities(enemy, dt) {
  if (enemy.type === 'Madbid_Pyce' && !enemy.madbidHooked && enemy.el) {
    enemy.madbidHooked = true;
    enemy.el.addEventListener('click', event => {
      event.stopPropagation();
      if (Math.random() < 0.25) contractJumpscare(ENEMY_TYPES.Madbid_Pyce.image);
    });
  }
  // Socksnake vende (borra con reembolso a la mitad) un Glob al azar cada 15 s.
  if (enemy.socksnakeEraser && gameState.towers.length) {
    enemy.eraseTimer = (enemy.eraseTimer || 0) + dt;
    if (enemy.eraseTimer >= 15) {
      enemy.eraseTimer = 0;
      const victim = gameState.towers[Math.floor(Math.random() * gameState.towers.length)];
      const refund = Math.floor((TOWER_TYPES[victim.type]?.cost || 0) * 0.5);
      gameState.globetines += refund;
      showEffect(victim.x, victim.y - 20, '🧦');
      victim.rangeEl?.remove();
      removeTowerFromBoard(victim);
      showMessage(contractText(`🧦 ¡Socksnake se ha tragado un Glob! (+${refund})`, `🧦 Socksnake swallowed a Glob! (+${refund})`), 'warning');
      if (typeof updateUI === 'function') updateUI();
    }
  }
}

// ----- Enganches llamados desde game.js.
function contractOnTowerPlaced(tower) {
  if (!isNaughtyListEnabled() || !nyInMatch() || gameState.map !== 'gelatin_lake') return;
  // Provocación: colocar un Glob instantáneo (familia ISt).
  if (tower.family === 'ISt') triggerBunnyProvocation();
}

function contractOnTowerSold() {
  if (!isNaughtyListEnabled() || !nyInMatch() || gameState.map !== 'gelatin_lake') return;
  // Provocación: vender 3 Globs en menos de 6 segundos.
  const run = nyRun();
  const now = Date.now();
  run.sells = (run.sells || []).filter(time => now - time < 6000);
  run.sells.push(now);
  if (run.sells.length >= 3) triggerBunnyProvocation();
}

function contractOnTutorialStart() {
  if (!isNaughtyListEnabled() || contractDone('socksnake') || nyGet('ny_ss_ready')) return;
  if (!isSocksnakeActivated() || !hasBothSocks() || !nyGet('ny_ss_torches')) return;
  // Ganar o perder el tutorial da igual: este paso queda guardado.
  nySet('ny_ss_ready', 1);
  showMessage(`🧦 ${translate('new_year_progress_socksnake')}: 2/3`, 'success');
  saveProgress();
}

function contractOnEnemyDefeated(enemy) {
  if (!isNaughtyListEnabled()) return;
  if (enemy.type === 'Bunny_Pyce' && !contractDone('bunny_madbid')) {
    nyRun().madbidPending = true;
    showMessage(contractText('🐰 Bunny Pyce cae... pero su microchip se ha despertado.', '🐰 Bunny Pyce falls... but its microchip has woken up.'), 'warning');
  }
  if (enemy.type === 'Holyhot_Pyce') {
    // La taza y los calcetines se entregan: hay que volver a reunir los calcetines para Socksnake.
    Object.values(NY_HOLYHOT_ITEMS).forEach(item => nySet(item.key, 0));
    saveProgress();
  }
  if (enemy.type === 'Socksnake') {
    document.getElementById('map')?.classList.remove('socksnake-multicolor');
  }
}

function contractOnRunEnded(victory) {
  const run = gameState.nyRun;
  if (!run || !gameState.naughtyList) return;
  if (!victory) {
    // Perder deshace lo activado en esta partida (los objetos de Calcecao se conservan).
    run.tempKeys.forEach(key => { delete gameState.naughtyList.counters[key]; });
  } else if ((run.meltcubeCubes || 0) >= 2 && !nyGet('ny_mc_ready')) {
    nySet('ny_mc_ready', 1);
    showMessage(contractText('🧊 Los cubitos aguantan. Busca a Meltcube cerca de tu base en Frosty Christmas.', '🧊 The ice cubes held. Look for Meltcube near your base in Frosty Christmas.'), 'success');
  }
  document.getElementById('map')?.classList.remove('socksnake-multicolor');
  gameState.nyRun = { tempKeys: [], sells: [] };
  saveProgress();
}

// Plan B: desactiva a mano todos los mecanismos activados (no borra los objetos ni los contratos hechos).
function resetNewYearMechanisms() {
  if (!gameState.naughtyList) return;
  NY_RESETTABLE_KEYS.forEach(key => { delete gameState.naughtyList.counters[key]; });
  gameState.nyRun = { tempKeys: [], sells: [] };
  ['bunnyNext', 'madbidNext', 'meltcubeNext', 'holyhotNext'].forEach(flag => { gameState[flag] = false; });
  document.getElementById('map')?.classList.remove('socksnake-multicolor');
  saveProgress();
}

// Texto de progreso por pasos que se enseña en el detalle del contrato.
function getContractStepProgressText(id) {
  if (contractDone(id)) return '';
  if (id === 'holyhot') return `${translate('new_year_progress_holyhot')}: ${holyhotItemCount()}/3`;
  if (id === 'socksnake') {
    const steps = (hasBothSocks() ? 1 : 0) + (nyGet('ny_ss_ready') ? 1 : 0);
    return `${translate('new_year_progress_socksnake')}: ${steps}/3`;
  }
  if (id === 'meltcube') {
    const cubes = nyGet('ny_mc_ready') ? 2 : (gameState.nyRun?.meltcubeCubes || 0);
    return contractText(`🧊 Cubitos en proceso: ${cubes}/2`, `🧊 Ice cubes in progress: ${cubes}/2`);
  }
  return '';
}

// ----- Códigos de los contratos. Durante el evento activan el contrato; después dan un premio
// de consolación una sola vez ("PERDISTE TU OPORTUNIDAD").
const NY_CONTRACT_CODES = {
  "THE-SANTA'S-SOLDIER": { contract: 'holyhot', missed: { field: 'duckPassCurrency', amount: 333, icon: 'Recursos/img/Tokens/DuckPass.png', es: '333 DuckPass', en: '333 DuckPass' } },
  'NAUGHTY-INICIATION': { contract: 'socksnake', missed: { field: 'pycoins', amount: 333, icon: 'Recursos/img/Tokens/PyCoin.png', es: '333 PyCoins', en: '333 PyCoins' } }
};

function redeemNewYearContractCode(code) {
  const entry = NY_CONTRACT_CODES[code];
  if (!entry) return false;

  if (!isNaughtyListActive() && !isDebugUnlocked()) {
    const missed = entry.missed;
    gameState[missed.field] = (gameState[missed.field] || 0) + missed.amount;
    gameState.usedCodes[code] = true;
    if (typeof updateMetaUI === 'function') updateMetaUI();
    saveProgress();
    showRewardModal(
      contractText('PERDISTE TU OPORTUNIDAD', 'YOU MISSED THE OPPORTUNITY'),
      contractText('Aun así, te llevas:', 'Still, you get:'),
      [{ image: missed.icon, label: { es: missed.es, en: missed.en } }]
    );
    return true;
  }

  if (entry.contract === 'holyhot') {
    if (contractDone('holyhot')) {
      showMessage(contractText('☕ Calcecao Pyce ya volvió a casa.', '☕ Stockoa Pyce is already home.'), 'info');
    } else if (holyhotItemCount() < 3) {
      showMessage(`${translate('new_year_progress_holyhot')}: ${holyhotItemCount()}/3`, 'warning');
    } else if (!nyInMatch() || gameState.map !== 'urbanistic_road') {
      showMessage(contractText('Escríbelo durante una partida en Urbanistic Road.', 'Type it during a match in Urbanistic Road.'), 'warning');
    } else {
      gameState.holyhotNext = true;
      showMessage(contractText('☕ "¡Feliz Navidad! Ya vengo tranquilo."', '☕ "Merry Christmas! I\'m coming, chill."'), 'success');
    }
    return true;
  }

  if (entry.contract === 'socksnake') {
    if (contractDone('socksnake')) {
      showMessage(contractText('🧦 Socksnake ya está en la lista.', '🧦 Socksnake is already on the list.'), 'info');
    } else {
      nySet('ny_ss_code', 1);
      saveProgress();
      showMessage(contractText('🧦 Algo se mueve entre los calcetines...', '🧦 Something is moving among the socks...'), 'success');
    }
    return true;
  }
  return false;
}
