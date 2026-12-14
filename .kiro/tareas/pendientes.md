# Backlog — Pendientes

Tareas por hacer. Leyenda: `[ ]` por hacer · `[!]` bloqueada · P0/P1/P2 prioridad.

## Evento "Across the Time: GlD" (fuente: ATT-BIGUPD.txt)

- [ ] `ATT-01` (P0) Balance y escalado de enemigos del evento: ajustar
  distribución y escalado por oleada tras una prueba de juego completa.
- [ ] `ATT-02` (P1) Afinar la posición de los marcadores `L + X + T + _` del
  puzle de Urbanistic Road y comparar con la imagen de referencia.
- [ ] `ATT-03` (P1) Validar visualmente la inversión de rutas de Urbanistic Road
  (enemigos salen del casino, se defiende el túnel; bases y túnel coherentes).
- [ ] `ATT-04` (P0) Partida de principio a fin: probar orden de loadout
  (Verde, Naranja, Azul, Blanco, Rojo), dificultad Extremo, mapas y emblemas.
- [ ] `ATT-05` (P1) Probar bloqueo del evento cuando hay otros jugadores en la seed.
- [ ] `ATT-06` (P1) Probar el código temporal `14/05/26-TIMETRAVEL`: falla sin
  espacio II completado; pide confirmación cuando está habilitado.
  _Auditado por código (2026-10-27): existe `code === '14/05/26-TIMETRAVEL'` con
  guardia `canPlayAcrossTimeSolo()` en `game.js`. Falta prueba en juego._
- [ ] `ATT-07` (P1) Probar derrota/reinicio por espacio y checkpoints
  (I reinicia I; IV reinicia desde oleada 46; conserva espacios previos).
- [ ] `ATT-08` (P1) Validar TIME ATTACK: GL inicia I, UR inicia II, AE inicia
  III–IV; SS forma parte del viaje del espacio III.
- [ ] `ATT-09` (P1) Validar recompensas: Virtuallity Set, bordes de perfil
  (azul #2600FF/cian #00FFFF y reloj antiguo), emblema verde alterno (#00FF00/#0000FF).
  _Auditado por código (2026-10-27): `virtuallity_set` se concede al completar;
  `PROFILE_TIME_ATTACK_BORDERS` define time-attack-a (#2600FF/#00FFFF) y
  time-attack-b (reloj). Falta prueba en juego y verificar el emblema verde alterno._
- [ ] `ATT-10` (P2) Confirmar textos ES/EN de todos los enemigos de TIME ATTACK y
  diálogos de GODs Shadow en `Vista/traducciones.js`.
- [ ] `ATT-11` (P1) Verificar jefe final: vida ≥ doble de jefe de Corrupto, ataque
  cada 20 s, tres retornos a base y destrucción al tercer contacto.
  _Auditado por código (2026-10-27): los tres retornos (`acrossTimeBossReturns >= 3`
  destruye la base) y el ataque a torres cada 20 s están implementados en `game.js`.
  Falta prueba en juego y confirmar la fórmula de vida ≥ 2× jefe de Corrupto._

## Proyecto general

- [ ] `GEN-01` (P2) Documentar el flujo de arranque de `index.html` →
  `game.js` (orden de carga de scripts y módulos).
- [ ] `GEN-02` (P2) Revisar y confirmar que `Modelo/supabase-config.js` no
  contenga secretos commiteados (solo clave publicable y URL).

## Mecánicas / skins

- [ ] `MEC-03` (P2) Al crear nuevas familias/skins Rewamp con efecto RGB, marcar
  su entrada en `SKINS_DATA` (`Modelo/datos-del-juego.js` / `Modelo/config.js`)
  con `rgbRewamp: true` y definir `rgbTypes`. Con eso el efecto RGB se aplica
  solo (torre y avatar de perfil) sin editar listas en `game.js`.
  Convención establecida por `MEC-01`. Las 8 skins RGB actuales (Verde, Rojo,
  Azul, Negro, Ducky, Gray, Worker e IEx/Bomb) ya están marcadas (2026-10-27).

## Planning — Pase de Invierno / Alternate

- [~] `WIN-ALT-01` (P2) **Alternate**: conservar como variante alternativa del
  Pase de Invierno el efecto RGB histórico de perfil/skins y su presentación
  asociada. La variante debe convivir con RGB, Rainbow Fuel, Monochrome,
  Negative y Snowy sin reemplazar sus desbloqueos actuales.
  **Estado (2026-10-27):** se localizó la implementación original en el commit
  `0a67392`, el padre del primer commit Kiro `3f822a8`, y se restauró su técnica
  exacta de composición —gradiente enmascarado en `::after`, mezcla `color` y
  animación `hue-rotate(360deg)` de 1,5 s— frente a los reworks posteriores.
  El vídeo de referencia confirma que `0a67392` es el aspecto RGB correcto.
  **Causa raíz encontrada (2026-10-27):** no era la caché ni el CSS. En el
  commit Kiro `3f822a8` `styles.css` pasó a `Vista/`, y las variables CSS con
  `url('Recursos/...')` relativas se resuelven respecto a la hoja que las usa:
  el navegador buscaba `Vista/Recursos/...` (404), la máscara quedaba vacía y
  el arcoíris no se pintaba. Afectaba al RGB de perfil, torres, previews de
  tienda, Rainbow Fuel y la silueta de GODs Shadow en partida.
  **Arreglo 1:** helper `getAbsoluteAssetUrl` en `game.js`; todas las máscaras
  se pasan como URL absoluta.
  **Causa 2 (abrir como archivo local):** `mask-image` se carga en modo CORS y
  Chrome lo bloquea con `file://`, así que en local el RGB seguía sin verse.
  **Arreglo 2:** el RGB pre-Kiro se dibuja ahora en un `<canvas>` recortado
  con la silueta del PNG (`createRgbOverlayCanvas`, `syncRgbOverlay`,
  `hydrateRgbOverlays`); la máscara CSS queda solo de respaldo.
  **Arreglo 3:** la silueta de GODs Shadow en partida ya no usa `mask-image`:
  pinta su propia imagen con `filter: brightness(0)` en el pseudo-elemento
  (la barra de vida no se ennegrece). Las previews RGB de la tienda usan el
  canvas, ajustado al padding de 8px de `.skin-preview`.
  **Verificado** en Chrome headless *sin* permisos de archivo (como lo abre el
  usuario): avatares RGB del perfil, previews RGB de la tienda, torre RGB,
  torre Rainbow Fuel y silueta de GODs Shadow, todo correcto.
  **Arreglo 4 (look y animación):** el RGB normal vuelve a ser el de antes del
  rework `9868c72`: arcoíris claro (`saturate(0.8) brightness(1.3)`) que barre
  la silueta de izquierda a derecha cada 2,6 s, con la imagen blanqueada en
  `multiply` para conservar contornos negros y ojos. Rainbow Fuel queda como
  arcoíris vivo sin contornos (2,5 s). Ambos se dibujan y animan en el canvas.
  **Causa 3 (animaciones congeladas):** el commit Kiro `3f822a8` añadió una
  regla global `prefers-reduced-motion` que paraba todas las animaciones (RGB,
  Glob giratorio de carga, GLB Fever...) en equipos con las animaciones de
  Windows desactivadas (este equipo: MinAnimate = 0). Eliminada; se conserva
  solo la regla pre-Kiro que frena Hipermutado y glitches.
  **Arreglo 5 (colores):** el blanqueado era demasiado fuerte y convertía los
  Globs claros (Ducky, pasteles) en un bloque de arcoíris parecido a Rainbow
  Fuel. Ahora es suave (`grayscale(1) brightness(1.3) contrast(1.15)`) y se
  devuelve un 35 % del color original dentro de la silueta. Arcoíris del RGB
  más claro y suave (`saturate(0.6) brightness(1.4)`).
  **Sistema de efectos (2026-10-27):** cada efecto es un apartado propio.
  - Efectos: RGB, Rainbow Fuel, Monochrome, Negativo, Nevado y Alternate.
  - Perfil: al seleccionar una imagen Rewamp o RGB aparece "Efecto de la
    imagen" con Original, RGB (si la skin RGB de la familia está
    desbloqueada), Rainbow Fuel (de la familia) y los efectos del Pase de
    Invierno ganados. Cada botón muestra la propia imagen con ese efecto. Se
    guarda en `profileAvatarEffect` y se resetea al cambiar de imagen. Se
    quitaron los apartados repetidos por efecto (las imágenes antiguas
    `glob:<tipo>:fx-<efecto>` se migran). GLB Fever sigue poniendo RGB a
    cualquier imagen; GODs Shadow queda siempre como sombra.
  - Hecho (FX-02): selector de efecto para la skin Rewamp de torre, sin
    quitar las 40 skins de efecto de la tienda.
  - Skins: 40 skins de efecto generadas (8 familias × 5 efectos) en la
    categoría "✨ Efectos" de la tienda (`<skinRGB>__fx_<efecto>`). Requieren
    el efecto y la Rewamp de la familia (Worker/IEx: tener la familia). Se
    quitó el selector global de torres; Rainbow Fuel ya no se impone a la skin
    RGB, es su propia skin.
  - Alternate: RGB pre-Kiro (arcoíris completo mezclado por color, el tono
    gira). Recompensa del nivel 12 del Pase de Invierno.
  - Partidas antiguas: la elección del selector antiguo se migra a la imagen
    o skin de efecto equivalente.
  **GODs Shadow en el perfil:** salía como disco negro porque el filtro
  ennegrecía también el fondo de la imagen. Ahora el fondo va en un
  envoltorio (`.gods-shadow-avatar`), también en el perfil multijugador.
  **Verificado** en Chrome headless (file://): secciones del perfil, Ducky RGB,
  Dreamy SPyce y NOsense con GLB Fever, Alternate, Rainbow Fuel, Negativo y
  GODs Shadow; sin errores de consola. Sin comprobar con captura: categoría
  "Efectos" de la tienda y torres con skins de efecto.
  Pendiente: confirmación del usuario y decidir el aspecto final de Alternate.

## Por decidir (2026-10-28)

- [x] `GEN-04` (resuelto: los commits posteriores, hasta `3b637f3`, ya llevan
  `game.js` completo y están subidos). El commit local `0c08479 EFFECTS REWORKS (TESTING)` guardó
  `Controlador/game.js` cortado (línea 9399). La copia de trabajo está completa:
  un commit nuevo lo arregla. No está subido.
- [ ] `GEN-05` (P2) Mover `_vid.txt` y `ATT-BIGUPD.txt` a `readmes/` y
  actualizar las rutas en `.kiro/steering/structure.md` y en las tareas.

## Lista de Indeseables (Naughty List) — en curso
- [~] `NAUGHTY-01` Sistema y pestaña "📜 Naughty List" en la enciclopedia (visible en evento de invierno o debug). Datos de 13 contratos en `Modelo/config.js` (NAUGHTY_LIST_CONTRACTS, NAUGHTY_LIST_MILESTONES, NAUGHTY_LIST_FINAL_REWARD) con assets de `Recursos/FROZEN CALENDAR CHRISTMAS (UPD6)/Contratos navideños/`. Progreso guardado en `gameState.naughtyList`. Ningún contrato está en `status: 'ready'`, así que ninguno suma progreso todavía. Sin verificar en navegador (el volcado headless no respondió).
- [ ] `NAUGHTY-02` Mecánicas pendientes: Ballsnow (4 tipos), Bycee (skins a decidir), Cand/Candsthom (velas), DJ Pyce (vallas altavoz), Handspark + Electratters, Elfster, House Pyce (vida base 63/67), OctoPyce + Squid Pyce, Pycestar (invocado por MoonStar), Pyramid Pyce (antorchas), Pytter (tutorial), Ruinic Pyce (pergamino), Santa Pyce (regalos de Frosty Extremo).
- [ ] `NAUGHTY-03` Torres ISt (evos Electric/Thundervolt/Corecharger) y familia Granate (Obsidian/Lava/Volcano) con sus ataques y explosiones.
- [ ] `NAUGHTY-04` Registrar en SKINS_DATA: Rewamp Blanco y Rosa, Candycane, Pain to Paint, Present set y Christmas Tree (negra).
- [ ] `NAUGHTY-05` Entrada en Update Logs (ES y EN) cuando haya contratos jugables.

- [~] NAUGHTY-06 ISt (Electric/Thundervolt/Corecharger) y familia Granate (Obsidian/Lava/Volcano) implementadas en TOWER_TYPES + mecánicas (detonateISt, launchGranateMeteor, updateGranateEffects). Se desbloquean con 7 y 13 contratos completados. Pendiente: G-Tack y duckgrades de Granate, duckgrade Descurecarga de ISt, verificación en navegador.
- [~] NAUGHTY-07 DJ Pyce: 7 vallas DJ en Urbanistic Road lo invocan junto con Rebel y 2 Builder Pyce (checkDJPyceSpawn). Contrato listo: matar a DJ Pyce. Pendiente: verificar en navegador; djPyceSpawned no se reinicia entre partidas.
- [~] NAUGHTY-08 Bycee: equipar Bombuzzer, Honey Phantom (reskins de Bombot, 200 PyCoins) o Business Set (150 PyCoins) cuenta como contrato. Pendiente: confirmar el grupo final con el usuario (musical y pintura están a 300 PyCoins).


## Efectos numerados y skins del contrato navideño (en curso)
- Convención: cada efecto lleva el número de su archivo (Zap_1 = 1, Thunderclouds_2 = 2, Core_3 = 3). Si varias skins comparten un proyectil, usan la misma entrada de `NAUGHTY_EFFECTS` (config.js).
- ISt: explosión por evolución (ist_explosion_1/2/3). Granate: proyectil y lava por evolución (granate_proj_N / granate_tile_N).
- Christmas Tree (negra): proyectiles tree_proj_1_2 (evos 1-2) y tree_proj_3_4 (evos 3-4); suelta regalos al matar (30%). Se desbloquea con 13 contratos + Pase de Invierno nivel 50.
- Candycane (ISt, hito 7) y Pain to Paint (Grey, hito 11) registradas en SKINS_DATA y desbloqueadas por hito.
- Bycee cuenta: Bombuzzer, Honey Phantom, Splatted + Acuagun, Business Set (150), Jonk (flor) y Pain to Paint.
- Pendiente: Present Glob Set y Rewamp Blanco/Rosa sin registrar (falta confirmar familia/ids). Sin verificar en navegador.

## Contratos navideños: estado tras la implementación completa (sin verificar en navegador)
- Módulo nuevo: Controlador/navidad-contratos.js (Ballsnow, Elfster, velas, pergamino de Ruinic, Pyramid Pyce, Santa, OctoPyce, House Pyce, Handspark, Pycestar, Pytter). Cargado antes de game.js.
- Datos: Modelo/config.js (NAUGHTY_CONTRACT_GOALS, enemigos, skins Rewamp Blanco/Rosa, Present x4, Candycane, Pain to Paint, Christmas Tree).
- Torres y G-Tacks: ISt (hiperelectricos), Granate (lluvia de meteoritos). Duckgrades: dg_ISt y dg_Granate.
- Suposiciones a confirmar: (1) pergamino de Ruinic: 'arriba' toca la pirámide de arriba, 'abajo' la de abajo, 'ambos' las dos en orden; (2) Pycestar aparece cuando MoonStar baja al 50 % de vida; (3) OctoPyce aparece en la oleada extra; (4) Handspark se invoca a las 23:00 en Frosty o con insulto en el chat; (5) regalos de Santa: 14 s de vida, máximo 2 a la vez.
- Pendiente: visuales de antorcha, piedra de pirámide y pergamino son emojis (no hay assets); Bycee y ISt/Granate sin prueba en navegador.

## Navidad: skins de efecto fuera de la tienda, logo navideño y Update Log (effects38)
- Quitadas de la tienda las skins generadas por efecto (categoría "✨ Efectos"). El efecto se elige en el selector "Efecto de la skin Rewamp" (towerSkinEffects). Los ids antiguos "<skin>__fx_<efecto>" se normalizan al cargar a la skin base.
- Logo navideño (ChristmasLogoGLD.png) en login y carga según isWinterEventActive(); en las cabeceras del Pase de Invierno y del Calendario de Adviento siempre.
- Update Log: entrada V6.1-2 "FROZEN CALENDAR CHRISTMAS · GlD Christmas PART 2" (ES y EN), encima de V6.1-1.
- Handspark: ventana de 23:00 a 00:00 confirmada por el usuario (antes solo la hora 23).
- Confirmado por el usuario: Ruinic (arriba/abajo/ambos), Pycestar al 50 % con MoonStar, OctoPyce en la oleada extra, Rewamp Blanco/Rosa a las familias Blanca/Rosa, Present con una familia distinta por skin.
- Pendiente de verificar en navegador: todo lo anterior. node --check pasa en game.js y navidad-contratos.js.
