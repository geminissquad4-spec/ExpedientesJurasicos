// ============================================================
//  EXPEDIENTES JURÁSICOS — CAOS EN LA ISLA
//  MINIJUEGO: ¡PERSECUCIÓN DEL ALBERTOSAURUS!
//  Inspirado en el clásico Road Fighter: conduce el Jeep por la
//  selva esquivando obstáculos (Madera, Roca, Toro, Ornitho y
//  Anky), recolecta gasolina antes de que se agote y deja atrás
//  al implacable Albertosaurus con 3 vidas.
// ============================================================

(function () {
    'use strict';

    if (document.getElementById('persecucion-alberto-overlay')) return;

    // ------------------------------------------------------------
    // 1. CONSTANTES DE DISEÑO (Road Fighter Arcade Layout)
    // ------------------------------------------------------------
    var LW = 1200;
    var LH = 676;

    // Área izquierda = carretera vertical selvática; derecha = panel Road Fighter
    var ROAD_VIEW_W = 880;
    var PANEL_X = ROAD_VIEW_W;
    var PANEL_W = LW - ROAD_VIEW_W; // 320px

    // Límites medidos del camino de tierra dentro de Fondo de persecución.jpg (352x2928)
    // Tierra va de x=0.347 a x=0.722 del ancho de la imagen
    var ROAD_LEFT = Math.round(ROAD_VIEW_W * 0.347);  // ~305
    var ROAD_RIGHT = Math.round(ROAD_VIEW_W * 0.722); // ~635
    var ROAD_W = ROAD_RIGHT - ROAD_LEFT;              // ~330
    var LANES = [
        ROAD_LEFT + ROAD_W * 0.18,
        ROAD_LEFT + ROAD_W * 0.50,
        ROAD_LEFT + ROAD_W * 0.82
    ];

    var TARGET_DISTANCE = 2600;   // Metros hasta la zona segura
    var MAX_LIVES = 3;            // 3 vidas
    var MAX_FUEL = 100;           // 100% gasolina
    var FUEL_REFILL = 36;         // +36% por bidón recolectado
    var FUEL_DRAIN_BASE = 4.6;    // % por segundo
    var ALBERTO_SFX_INTERVAL = 10.0; // Cada 10 segundos exactos reproduce Albertosaurus SFX

    // Recortes ajustados de los sprites (alpha > 25)
    var SPRITES = {
        jeep:     { sx: 895,  sy: 97,  sw: 611,  sh: 1137 },
        alberto:  { sx: 1034, sy: 173, sw: 273,  sh: 1120 },
        gasolina: { sx: 750,  sy: 174, sw: 871,  sh: 991  },
        madera:   { sx: 80,   sy: 30,  sw: 1216, sh: 701  },
        roca:     { sx: 578,  sy: 163, sw: 1244, sh: 994  },
        toro:     { sx: 160,  sy: 158, sw: 1950, sh: 1136 },
        ornitho:  { sx: 204,  sy: 68,  sw: 1802, sh: 1212 },
        anky:     { sx: 134,  sy: 224, sw: 2192, sh: 1016 }
    };

    var ASSET_FOLDER = 'Persecusión del Albertosaurus';

    // ------------------------------------------------------------
    // 2. ESTADO DEL JUEGO
    // ------------------------------------------------------------
    var state = 'idle'; // idle | playing | won | lost_lives | lost_fuel
    var isPaused = false;
    var isMuted = false;
    var aniFrame = null;
    var lastTime = 0;

    var distance = 0;         // Metros recorridos (0 -> TARGET_DISTANCE)
    var score = 0;
    var elapsedTime = 0;
    var roadScrollY = 0;
    var sfxRoarTimer = ALBERTO_SFX_INTERVAL;
    var lowFuelBeepTimer = 0;

    // Jeep del jugador
    var jeep = {
        x: ROAD_LEFT + ROAD_W * 0.5,
        y: 410,
        w: 62,
        h: 112,
        speed: 145,         // km/h (rango 60..240)
        vx: 0,
        tilt: 0,
        lives: MAX_LIVES,
        fuel: MAX_FUEL,
        redFlashTimer: 0,   // Se pone en rojo cada vez que el Albertosaurus choca el Jeep
        hitCooldown: 0,     // Breve inmunidad tras embestida del Albertosaurus
        skidTimer: 0,       // Derrape/frenado tras chocar obstáculo
        skidDir: 0
    };

    // Albertosaurus perseguidor
    var alberto = {
        x: ROAD_LEFT + ROAD_W * 0.5,
        gap: 250,           // Distancia vertical detrás del Jeep (px). <= 168px = choque!
        w: 64,
        h: 248,
        baseSpeed: 168,     // km/h base del depredador
        runPhase: 0,
        lungeTimer: 0
    };

    // Obstáculos, bidones de gasolina y efectos
    var obstacles = [];
    var fuelCans = [];
    var particles = [];
    var floatingTexts = [];
    var nextObstacleDist = 115;
    var nextFuelDist = 240;
    var shakeTimer = 0;
    var shakeMag = 0;
    var redScreenFlash = 0;

    // Controles
    var keys = { left: false, right: false, up: false, down: false };
    var touchDragX = null;

    // Canvas y sprites procesados
    var canvas, ctx, stage;
    var scale = 1;
    var redJeepCanvas = null;       // Jeep teñido en ROJO para cuando choca el Albertosaurus
    var cleanGasCanvas = null;      // Gasolina.jpg con fondo blanco removido transparentemente

    // Imágenes y Audio
    var imgs = {
        bg:       new Image(),
        jeep:     new Image(),
        alberto:  new Image(),
        gasolina: new Image(),
        madera:   new Image(),
        roca:     new Image(),
        toro:     new Image(),
        ornitho:  new Image(),
        anky:     new Image()
    };

    var sndMusic = null;
    var sndRoar = null;
    var audioCtx = null;

    // ------------------------------------------------------------
    // 3. CARGA RESILIENTE DE RECURSOS + PROCESAMIENTO DE SPRITES
    // ------------------------------------------------------------
    function assetCandidates(filename) {
        var encFolder = encodeURIComponent(ASSET_FOLDER);
        var encFile = encodeURIComponent(filename);
        return [
            ASSET_FOLDER + '/' + filename,
            encFolder + '/' + encFile,
            filename,
            encFile
        ];
    }

    function loadResilientImage(img, filename, onLoaded) {
        var list = assetCandidates(filename);
        var idx = 0;
        var finished = false;
        function done() {
            if (!finished) {
                finished = true;
                if (onLoaded) onLoaded(img);
            }
        }
        img.onload = done;
        img.onerror = function () {
            idx++;
            if (idx < list.length) {
                img.src = list[idx];
            } else {
                console.warn('[PersecucionAlberto] No se pudo cargar:', filename);
                done();
            }
        };
        img.src = list[0];
    }

    // Genera la versión ROJA del Jeep (para cuando el Albertosaurus lo choca)
    function buildRedJeepSprite(img) {
        if (!img || !img.complete || img.naturalWidth === 0) return;
        try {
            var sp = SPRITES.jeep;
            var c = document.createElement('canvas');
            c.width = 160;
            c.height = Math.round(160 * (sp.sh / sp.sw));
            var cctx = c.getContext('2d');
            cctx.drawImage(img, sp.sx, sp.sy, sp.sw, sp.sh, 0, 0, c.width, c.height);
            // Capa roja intensa respetando estrictamente la silueta alpha del Jeep
            cctx.globalCompositeOperation = 'source-atop';
            cctx.fillStyle = 'rgba(255, 25, 25, 0.72)';
            cctx.fillRect(0, 0, c.width, c.height);
            cctx.globalCompositeOperation = 'source-over';
            redJeepCanvas = c;
        } catch (e) {}
    }

    // Remueve el fondo blanco exterior de Gasolina.jpg con flood-fill desde los bordes
    // (preservando intacto el blanco interior del logo Jurassic Park)
    function buildCleanGasSprite(img) {
        if (!img || !img.complete || img.naturalWidth === 0) return;
        try {
            var maxW = 240;
            var sc = maxW / img.naturalWidth;
            var w = maxW;
            var h = Math.round(img.naturalHeight * sc);
            var tmp = document.createElement('canvas');
            tmp.width = w;
            tmp.height = h;
            var tctx = tmp.getContext('2d');
            tctx.drawImage(img, 0, 0, w, h);

            var idata = tctx.getImageData(0, 0, w, h);
            var d = idata.data;
            var visited = new Uint8Array(w * h);
            var stack = [];

            function isNearWhite(p) {
                return d[p] > 232 && d[p + 1] > 232 && d[p + 2] > 232;
            }

            // Sembrar los 4 bordes exteriores
            for (var x = 0; x < w; x++) {
                stack.push(x, (h - 1) * w + x);
            }
            for (var y = 0; y < h; y++) {
                stack.push(y * w, y * w + (w - 1));
            }

            while (stack.length > 0) {
                var idx = stack.pop();
                if (visited[idx]) continue;
                visited[idx] = 1;
                var p = idx * 4;
                if (!isNearWhite(p)) continue;
                d[p + 3] = 0; // Transparente
                var cx = idx % w;
                var cy = (idx - cx) / w;
                if (cx > 0) stack.push(idx - 1);
                if (cx < w - 1) stack.push(idx + 1);
                if (cy > 0) stack.push(idx - w);
                if (cy < h - 1) stack.push(idx + w);
            }
            tctx.putImageData(idata, 0, 0);

            // Recortar al bounding box no transparente
            var minX = w, minY = h, maxX = 0, maxY = 0;
            for (var yy = 0; yy < h; yy++) {
                for (var xx = 0; xx < w; xx++) {
                    if (d[(yy * w + xx) * 4 + 3] > 20) {
                        if (xx < minX) minX = xx;
                        if (xx > maxX) maxX = xx;
                        if (yy < minY) minY = yy;
                        if (yy > maxY) maxY = yy;
                    }
                }
            }
            if (maxX > minX && maxY > minY) {
                var cw = maxX - minX + 1;
                var ch = maxY - minY + 1;
                var out = document.createElement('canvas');
                out.width = cw;
                out.height = ch;
                out.getContext('2d').drawImage(tmp, minX, minY, cw, ch, 0, 0, cw, ch);
                cleanGasCanvas = out;
                var instGas = document.getElementById('pa-inst-gas');
                if (instGas) instGas.src = out.toDataURL('image/png');
            }
        } catch (e) {}
    }

    function buildCroppedThumb(img, sp, targetElId) {
        if (!img || !img.complete || img.naturalWidth === 0) return;
        try {
            var c = document.createElement('canvas');
            var maxSide = 128;
            var ratio = sp.sw / sp.sh;
            if (ratio >= 1) {
                c.width = maxSide;
                c.height = Math.max(1, Math.round(maxSide / ratio));
            } else {
                c.height = maxSide;
                c.width = Math.max(1, Math.round(maxSide * ratio));
            }
            c.getContext('2d').drawImage(img, sp.sx, sp.sy, sp.sw, sp.sh, 0, 0, c.width, c.height);
            var el = document.getElementById(targetElId);
            if (el) el.src = c.toDataURL('image/png');
        } catch (e) {}
    }

    function refreshAllProcessedSprites() {
        buildRedJeepSprite(imgs.jeep);
        buildCroppedThumb(imgs.jeep, SPRITES.jeep, 'pa-inst-jeep');
        buildCroppedThumb(imgs.alberto, SPRITES.alberto, 'pa-inst-alberto');
        buildCroppedThumb(imgs.toro, SPRITES.toro, 'pa-inst-obs');
        buildCroppedThumb(imgs.gasolina, SPRITES.gasolina, 'pa-inst-gas');
    }

    function loadAllImages(cb) {
        var keysList = Object.keys(imgs);
        var loaded = 0;
        function oneDone() {
            if (++loaded >= keysList.length) {
                refreshAllProcessedSprites();
                if (cb) cb();
            }
        }
        loadResilientImage(imgs.bg,       'Fondo de persecución.jpg', oneDone);
        loadResilientImage(imgs.jeep,     'Jeep Model.png',           function (im) { buildRedJeepSprite(im); buildCroppedThumb(im, SPRITES.jeep, 'pa-inst-jeep'); oneDone(); });
        loadResilientImage(imgs.alberto,  'Alberto Model.png',        function (im) { buildCroppedThumb(im, SPRITES.alberto, 'pa-inst-alberto'); oneDone(); });
        loadResilientImage(imgs.gasolina, 'Gasolina.png',             function (im) { buildCroppedThumb(im, SPRITES.gasolina, 'pa-inst-gas'); oneDone(); });
        loadResilientImage(imgs.madera,   'Madera O.png',             oneDone);
        loadResilientImage(imgs.roca,     'Roca O.png',               oneDone);
        loadResilientImage(imgs.toro,     'Toro O.png',               function (im) { buildCroppedThumb(im, SPRITES.toro, 'pa-inst-obs'); oneDone(); });
        loadResilientImage(imgs.ornitho,  'Ornitho O.png',            oneDone);
        loadResilientImage(imgs.anky,     'Anky O.png',               oneDone);
    }

    function createResilientAudio(filename, loop, vol) {
        var list = assetCandidates(filename);
        var idx = 0;
        var a = new Audio();
        a.loop = !!loop;
        a.volume = typeof vol === 'number' ? vol : 0.6;
        a.preload = 'auto';
        a.addEventListener('error', function () {
            idx++;
            if (idx < list.length) a.src = list[idx];
        });
        a.src = list[0];
        return a;
    }

    function initAudio() {
        sndMusic = createResilientAudio('Theme Run.mp4', true, 0.45);
        sndRoar = createResilientAudio('Albertosaurus SFX.mp4', false, 0.85);
    }

    function playAlbertoRoar(vol) {
        if (isMuted || !sndRoar) return;
        try {
            sndRoar.volume = typeof vol === 'number' ? vol : 0.8;
            sndRoar.currentTime = 0;
            sndRoar.play().catch(function () {});
        } catch (e) {}
    }

    function stopAllAudio() {
        [sndMusic, sndRoar].forEach(function (a) {
            if (a) {
                try { a.pause(); a.currentTime = 0; } catch (e) {}
            }
        });
    }

    function getAudioCtx() {
        if (!audioCtx) {
            var AC = window.AudioContext || window.webkitAudioContext;
            if (AC) audioCtx = new AC();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(function () {});
        }
        return audioCtx;
    }

    function playTone(type, f1, f2, dur, vol) {
        if (isMuted) return;
        try {
            var ac = getAudioCtx();
            if (!ac) return;
            var osc = ac.createOscillator();
            var g = ac.createGain();
            osc.type = type || 'square';
            osc.frequency.setValueAtTime(f1, ac.currentTime);
            if (f2 && f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(25, f2), ac.currentTime + dur);
            g.gain.setValueAtTime(vol || 0.12, ac.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
            osc.connect(g);
            g.connect(ac.destination);
            osc.start();
            osc.stop(ac.currentTime + dur);
        } catch (e) {}
    }

    function sfxFuelPickup() {
        // Clásico sonido arcade Road Fighter al agarrar gasolina
        playTone('square', 523, 659, 0.08, 0.11);
        setTimeout(function () { playTone('square', 784, 1046, 0.14, 0.12); }, 75);
    }

    function sfxObstacleHit() {
        playTone('sawtooth', 160, 55, 0.22, 0.16);
    }

    function sfxAlbertoRam() {
        playTone('sawtooth', 140, 38, 0.35, 0.22);
        playAlbertoRoar(0.95);
    }

    function sfxLowFuelBeep() {
        playTone('square', 880, 660, 0.09, 0.08);
    }

    function sfxWinFanfare() {
        var notes = [523, 659, 784, 1046];
        notes.forEach(function (n, idx) {
            setTimeout(function () { playTone('square', n, n * 1.02, 0.16, 0.12); }, idx * 120);
        });
    }

    // ------------------------------------------------------------
    // 4. ESTILOS CSS
    // ------------------------------------------------------------
    function injectStyles() {
        if (document.getElementById('persecucion-alberto-styles')) return;
        var st = document.createElement('style');
        st.id = 'persecucion-alberto-styles';
        st.textContent = [
            '#persecucion-alberto-overlay {',
            '    position: fixed; inset: 0; z-index: 100000;',
            '    background: #060907; backdrop-filter: blur(10px);',
            '    display: none; flex-direction: column;',
            '    font-family: "Share Tech Mono", monospace; color: #eee;',
            '    user-select: none; -webkit-user-select: none;',
            '}',
            '#persecucion-alberto-overlay.open { display: flex; animation: pa-fade 0.25s ease-out; }',
            '@keyframes pa-fade { from { opacity: 0; } to { opacity: 1; } }',
            '',
            '#pa-header {',
            '    flex-shrink: 0; display: flex; align-items: center; justify-content: space-between;',
            '    padding: 0.42rem 0.9rem; background: rgba(18, 8, 8, 0.96);',
            '    border-bottom: 2px solid rgba(231, 76, 60, 0.55);',
            '    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.85); z-index: 20;',
            '    gap: 0.5rem; flex-wrap: wrap; box-sizing: border-box;',
            '}',
            '#pa-header-left { display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; }',
            '#pa-title {',
            '    font-family: "Orbitron", monospace; font-size: 0.9rem; font-weight: 900;',
            '    color: #ff6b6b; letter-spacing: 1.4px; text-transform: uppercase; white-space: nowrap;',
            '    text-shadow: 0 0 10px rgba(231, 76, 60, 0.45);',
            '}',
            '.pa-pill {',
            '    display: inline-flex; align-items: center; gap: 0.35rem;',
            '    padding: 0.2rem 0.55rem; border-radius: 4px; font-size: 0.76rem; font-weight: 700;',
            '    background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.2);',
            '    white-space: nowrap;',
            '}',
            '#pa-lives-pill { color: #ff6b6b; border-color: rgba(231, 76, 60, 0.5); background: rgba(231, 76, 60, 0.14); }',
            '#pa-fuel-pill { color: #ffd166; border-color: rgba(243, 156, 18, 0.5); background: rgba(243, 156, 18, 0.14); }',
            '#pa-fuel-pill.low { color: #fff; background: #e74c3c; border-color: #ff7675; animation: pa-blink 0.45s infinite alternate; }',
            '#pa-dist-pill { color: #2ecc71; border-color: rgba(46, 204, 113, 0.45); background: rgba(46, 204, 113, 0.12); }',
            '@keyframes pa-blink { from { opacity: 0.55; } to { opacity: 1; } }',
            '',
            '#pa-header-actions { display: flex; align-items: center; gap: 6px; margin-left: auto; flex-shrink: 0; }',
            '.pa-hdr-btn {',
            '    background: rgba(28, 10, 10, 0.88); border: 1.5px solid #ff6b6b; color: #ff6b6b;',
            '    font-family: "Share Tech Mono", monospace; font-size: 0.74rem; font-weight: 700;',
            '    padding: 0.28rem 0.62rem; border-radius: 4px; cursor: pointer; height: 30px;',
            '    display: inline-flex; align-items: center; justify-content: center; gap: 4px;',
            '    text-transform: uppercase; transition: all 0.2s ease; white-space: nowrap;',
            '    touch-action: manipulation; box-sizing: border-box;',
            '}',
            '.pa-hdr-btn:hover { background: rgba(231, 76, 60, 0.28); color: #fff; }',
            '.pa-hdr-btn-danger { border-color: #ff4757; color: #ff4757; background: rgba(255, 71, 87, 0.14); }',
            '.pa-hdr-btn-danger:hover { background: #ff4757; color: #fff; }',
            '',
            '#pa-canvas-wrap {',
            '    flex: 1; position: relative; display: flex; align-items: center; justify-content: center;',
            '    overflow: hidden; background: radial-gradient(circle at center, #141914 0%, #040604 100%);',
            '    min-height: 0;',
            '}',
            '#pa-canvas-stage {',
            '    position: relative; overflow: hidden;',
            '    box-shadow: 0 0 38px rgba(0, 0, 0, 0.95);',
            '    border: 2px solid rgba(231, 76, 60, 0.45); border-radius: 6px;',
            '}',
            '#pa-canvas { display: block; touch-action: none; }',
            '',
            '#pa-status-bar {',
            '    flex-shrink: 0; display: flex; align-items: center; justify-content: space-between;',
            '    padding: 0.4rem 1rem; background: rgba(18, 8, 8, 0.96);',
            '    border-top: 1px solid rgba(231, 76, 60, 0.4); font-size: 0.78rem;',
            '    gap: 0.8rem; flex-wrap: wrap; z-index: 15;',
            '}',
            '#pa-mission-text { color: #ff8c6b; font-weight: 700; letter-spacing: 0.5px; }',
            '#pa-tip-text { color: #c7b4a8; font-size: 0.76rem; }',
            '',
            '/* Controles táctiles Road Fighter para móvil */',
            '#pa-touch-controls {',
            '    display: none; position: absolute; bottom: 14px; left: 14px; right: 14px;',
            '    justify-content: space-between; align-items: flex-end; pointer-events: none; z-index: 22;',
            '}',
            '.pa-touch-group { display: flex; gap: 10px; pointer-events: auto; }',
            '.pa-tbtn {',
            '    width: 58px; height: 54px; border-radius: 10px;',
            '    background: rgba(18, 12, 12, 0.8); border: 2px solid rgba(255, 107, 107, 0.75);',
            '    color: #ffd166; font-family: "Orbitron", monospace; font-size: 1.15rem; font-weight: 900;',
            '    display: flex; align-items: center; justify-content: center;',
            '    touch-action: none; cursor: pointer; backdrop-filter: blur(4px);',
            '}',
            '.pa-tbtn:active, .pa-tbtn.active { background: rgba(231, 76, 60, 0.5); color: #fff; transform: scale(0.94); }',
            '@media (pointer: coarse), (max-width: 900px) {',
            '    #pa-touch-controls { display: flex; }',
            '    #pa-title { font-size: 0.78rem; }',
            '    #pa-tip-text { display: none; }',
            '}',
            '',
            '/* Pantallas modales internas */',
            '.pa-screen {',
            '    position: absolute; inset: 0; z-index: 30;',
            '    display: none; flex-direction: column; align-items: center; justify-content: center;',
            '    text-align: center; background: rgba(8, 6, 6, 0.91); backdrop-filter: blur(8px);',
            '    padding: 1.2rem; box-sizing: border-box; overflow-y: auto;',
            '}',
            '.pa-screen.show { display: flex; animation: pa-pop 0.25s ease-out; }',
            '@keyframes pa-pop { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }',
            '.pa-screen-title {',
            '    font-family: "Orbitron", monospace; font-size: clamp(1.3rem, 3.5vw, 2.15rem);',
            '    font-weight: 900; letter-spacing: 2.2px; text-transform: uppercase; margin-bottom: 0.5rem;',
            '}',
            '.pa-screen-sub {',
            '    font-size: clamp(0.76rem, 1.6vw, 0.92rem); color: #d6ccc8;',
            '    max-width: 660px; line-height: 1.55; margin-bottom: 1.1rem;',
            '}',
            '.pa-instruct-grid {',
            '    display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));',
            '    gap: 0.7rem; width: 100%; max-width: 680px; margin-bottom: 1.2rem;',
            '}',
            '.pa-inst-card {',
            '    background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(231, 76, 60, 0.35);',
            '    border-radius: 6px; padding: 0.65rem 0.6rem; display: flex; flex-direction: column;',
            '    align-items: center; gap: 0.3rem; font-size: 0.73rem; color: #ddd;',
            '}',
            '.pa-inst-card img { width: 58px; height: 58px; object-fit: contain; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.7)); }',
            '.pa-inst-card strong { color: #ff8c6b; font-family: "Orbitron", monospace; font-size: 0.71rem; }',
            '.pa-btn-row { display: flex; gap: 0.75rem; flex-wrap: wrap; justify-content: center; }',
            '.pa-btn {',
            '    font-family: "Orbitron", monospace; font-size: 0.84rem; font-weight: 800;',
            '    letter-spacing: 1.4px; text-transform: uppercase; padding: 0.75rem 1.8rem;',
            '    border-radius: 5px; cursor: pointer; border: none; transition: all 0.2s ease;',
            '    display: inline-flex; align-items: center; justify-content: center; gap: 0.45rem;',
            '}',
            '.pa-btn-primary { background: linear-gradient(135deg, #e74c3c, #c0392b); color: #fff; box-shadow: 0 0 20px rgba(231, 76, 60, 0.55); }',
            '.pa-btn-primary:hover { background: linear-gradient(135deg, #ff6b6b, #e74c3c); transform: translateY(-2px); box-shadow: 0 0 30px rgba(255, 107, 107, 0.85); }',
            '.pa-btn-secondary { background: transparent; border: 1.5px solid #ff6b6b; color: #ff6b6b; }',
            '.pa-btn-secondary:hover { background: rgba(231, 76, 60, 0.22); color: #fff; }'
        ].join('\n');
        document.head.appendChild(st);
    }

    // ------------------------------------------------------------
    // 5. CONSTRUCCIÓN DEL DOM DEL OVERLAY
    // ------------------------------------------------------------
    function buildOverlay() {
        var ov = document.createElement('div');
        ov.id = 'persecucion-alberto-overlay';
        ov.innerHTML = [
            '<div id="pa-header">',
            '  <div id="pa-header-left">',
            '    <div id="pa-title">🚙 ¡PERSECUCIÓN DEL ALBERTOSAURUS!</div>',
            '    <div class="pa-pill" id="pa-lives-pill">❤️❤️❤️ 3 / 3</div>',
            '    <div class="pa-pill" id="pa-fuel-pill">⛽ 100%</div>',
            '    <div class="pa-pill" id="pa-dist-pill">🏁 0 / ' + TARGET_DISTANCE + ' m</div>',
            '  </div>',
            '  <div id="pa-header-actions">',
            '    <button class="pa-hdr-btn" id="pa-fs-btn">⛶ PANTALLA</button>',
            '    <button class="pa-hdr-btn" id="pa-mute-btn">🔊 AUDIO</button>',
            '    <button class="pa-hdr-btn" id="pa-pause-btn">⏸ PAUSA</button>',
            '    <button class="pa-hdr-btn pa-hdr-btn-danger" id="pa-close-btn">✕ SALIR</button>',
            '  </div>',
            '</div>',

            '<div id="pa-canvas-wrap">',
            '  <div id="pa-canvas-stage">',
            '    <canvas id="pa-canvas" width="' + LW + '" height="' + LH + '"></canvas>',

            '    <!-- Controles táctiles móvil -->',
            '    <div id="pa-touch-controls">',
            '      <div class="pa-touch-group">',
            '        <button class="pa-tbtn" id="pa-btn-left" aria-label="Izquierda">◄</button>',
            '        <button class="pa-tbtn" id="pa-btn-right" aria-label="Derecha">►</button>',
            '      </div>',
            '      <div class="pa-touch-group">',
            '        <button class="pa-tbtn" id="pa-btn-brake" aria-label="Frenar">▼</button>',
            '        <button class="pa-tbtn" id="pa-btn-gas" aria-label="Acelerar">⚡</button>',
            '      </div>',
            '    </div>',

            '    <!-- Pantalla de Inicio -->',
            '    <div class="pa-screen show" id="pa-start-screen">',
            '      <div class="pa-screen-title" style="color:#ff6b6b;">🚙 ¡PERSECUCIÓN DEL ALBERTOSAURUS!</div>',
            '      <div class="pa-screen-sub">',
            '        Estilo <strong style="color:#ffd166;">Road Fighter</strong> en la selva jurásica: acelera tu Jeep a fondo para recorrer <strong style="color:#2ecc71;">' + TARGET_DISTANCE + ' metros</strong> y dejar atrás al <strong style="color:#ff6b6b;">Albertosaurus</strong>. Esquiva obstáculos, cuida tus <strong style="color:#ff6b6b;">3 vidas</strong> y recolecta <strong style="color:#ffd166;">gasolina</strong> antes de quedarte seco.',
            '      </div>',
            '      <div class="pa-instruct-grid">',
            '        <div class="pa-inst-card">',
            '          <img id="pa-inst-jeep" src="' + ASSET_FOLDER + '/Jeep Model.png" alt="Jeep" />',
            '          <strong>CONDUCCIÓN</strong>',
            '          <span>← / → (o A/D) girar · ↑ / W / Espacio acelerar · ↓ / S frenar</span>',
            '        </div>',
            '        <div class="pa-inst-card">',
            '          <img id="pa-inst-alberto" src="' + ASSET_FOLDER + '/Alberto Model.png" alt="Albertosaurus" />',
            '          <strong>ALBERTOSAURUS</strong>',
            '          <span>Si te alcanza y choca tu Jeep, se pondrá en rojo y pierdes 1 de 3 vidas</span>',
            '        </div>',
            '        <div class="pa-inst-card">',
            '          <img id="pa-inst-obs" src="' + ASSET_FOLDER + '/Toro O.png" alt="Obstáculos" />',
            '          <strong>OBSTÁCULOS</strong>',
            '          <span>Esquiva Madera, Roca, Torosaurus, Ornithomimus y Ankylosaurus</span>',
            '        </div>',
            '        <div class="pa-inst-card">',
            '          <img id="pa-inst-gas" src="' + ASSET_FOLDER + '/Gasolina.png" alt="Gasolina" />',
            '          <strong>GASOLINA</strong>',
            '          <span>El tanque se agota: recoge bidones en el camino para no detenerte</span>',
            '        </div>',
            '      </div>',
            '      <div class="pa-btn-row">',
            '        <button class="pa-btn pa-btn-primary" id="pa-start-btn">▶ ARRANCAR JEEP</button>',
            '        <button class="pa-btn pa-btn-secondary" id="pa-start-fs-btn">⛶ PANTALLA COMPLETA</button>',
            '      </div>',
            '    </div>',

            '    <!-- Pantalla de Victoria -->',
            '    <div class="pa-screen" id="pa-win-screen">',
            '      <div class="pa-screen-title" style="color:#2ecc71;">🏆 ¡DEJASTE ATRÁS AL ALBERTOSAURUS!</div>',
            '      <div class="pa-screen-sub" id="pa-win-sub"></div>',
            '      <div class="pa-btn-row">',
            '        <button class="pa-btn pa-btn-primary" id="pa-win-replay-btn">↻ CORRER DE NUEVO</button>',
            '        <button class="pa-btn pa-btn-secondary" id="pa-win-close-btn">✕ VOLVER A EXPEDIENTES</button>',
            '      </div>',
            '    </div>',

            '    <!-- Pantalla de Derrota -->',
            '    <div class="pa-screen" id="pa-lose-screen">',
            '      <div class="pa-screen-title" style="color:#ff6b6b;" id="pa-lose-title">💥 ¡EL ALBERTOSAURUS DESTROZÓ EL JEEP!</div>',
            '      <div class="pa-screen-sub" id="pa-lose-sub"></div>',
            '      <div class="pa-btn-row">',
            '        <button class="pa-btn pa-btn-primary" id="pa-retry-btn">↻ REINTENTAR HUIDA</button>',
            '        <button class="pa-btn pa-btn-secondary" id="pa-lose-close-btn">✕ SALIR</button>',
            '      </div>',
            '    </div>',

            '    <!-- Pantalla de Pausa -->',
            '    <div class="pa-screen" id="pa-pause-screen">',
            '      <div class="pa-screen-title" style="color:#ffd166;">⏸ PERSECUCIÓN EN PAUSA</div>',
            '      <div class="pa-screen-sub">El Albertosaurus acecha detrás de tu Jeep en la ruta selvática.</div>',
            '      <div class="pa-btn-row">',
            '        <button class="pa-btn pa-btn-primary" id="pa-resume-btn">▶ REANUDAR</button>',
            '        <button class="pa-btn pa-btn-secondary" id="pa-pause-restart-btn">↻ REINICIAR</button>',
            '      </div>',
            '    </div>',

            '  </div>',
            '</div>',

            '<div id="pa-status-bar">',
            '  <div id="pa-mission-text">OBJETIVO: Acelera, recoge gasolina y deja atrás al Albertosaurus.</div>',
            '  <div id="pa-tip-text">← / → (A/D) Girar · ↑ / W / Espacio Acelerar · ↓ / S Frenar · 3 Vidas</div>',
            '</div>'
        ].join('\n');

        document.body.appendChild(ov);

        canvas = document.getElementById('pa-canvas');
        ctx = canvas.getContext('2d');
        stage = document.getElementById('pa-canvas-stage');

        bindEvents();
    }

    function showScreen(id) {
        ['pa-start-screen', 'pa-win-screen', 'pa-lose-screen', 'pa-pause-screen'].forEach(function (sid) {
            var el = document.getElementById(sid);
            if (el) el.classList.toggle('show', sid === id);
        });
    }

    // ------------------------------------------------------------
    // 6. INICIALIZACIÓN DE PARTIDA Y GENERACIÓN DE OBSTÁCULOS / GASOLINA
    // ------------------------------------------------------------
    function resetRun() {
        distance = 0;
        score = 0;
        elapsedTime = 0;
        roadScrollY = 0;
        sfxRoarTimer = ALBERTO_SFX_INTERVAL; // Cada 10 segundos exactos
        lowFuelBeepTimer = 0;

        jeep.x = ROAD_LEFT + ROAD_W * 0.5;
        jeep.y = 405;
        jeep.speed = 155;
        jeep.vx = 0;
        jeep.tilt = 0;
        jeep.lives = MAX_LIVES;
        jeep.fuel = MAX_FUEL;
        jeep.redFlashTimer = 0;
        jeep.hitCooldown = 0;
        jeep.skidTimer = 0;
        jeep.skidDir = 0;

        alberto.x = jeep.x;
        alberto.gap = 250;
        alberto.runPhase = 0;
        alberto.lungeTimer = 0;

        obstacles = [];
        fuelCans = [];
        particles = [];
        floatingTexts = [];
        nextObstacleDist = 95;
        nextFuelDist = 230;
        shakeTimer = 0;
        shakeMag = 0;
        redScreenFlash = 0;

        keys.left = false;
        keys.right = false;
        keys.up = false;
        keys.down = false;
    }

    function spawnObstacle() {
        // 5 tipos exactos solicitados: Madera, Roca, Toro, Ornitho, Anky
        var types = [
            { kind: 'madera',  label: 'Madera',         w: 84,  h: 48, vx: 0,   relSpeed: 0,  hitPad: 0.72 },
            { kind: 'roca',    label: 'Roca',           w: 72,  h: 58, vx: 0,   relSpeed: 0,  hitPad: 0.72 },
            { kind: 'toro',    label: 'Torosaurus',     w: 152, h: 89, vx: 22,  relSpeed: 12, hitPad: 0.58 },
            { kind: 'ornitho', label: 'Ornithomimus',   w: 132, h: 89, vx: 82,  relSpeed: 28, hitPad: 0.54 },
            { kind: 'anky',    label: 'Ankylosaurus',   w: 162, h: 75, vx: -18, relSpeed: 8,  hitPad: 0.58 }
        ];
        var def = types[Math.floor(Math.random() * types.length)];
        var laneIdx = Math.floor(Math.random() * LANES.length);
        var x = LANES[laneIdx] + (Math.random() - 0.5) * 20;
        var dirSign = Math.random() < 0.5 ? 1 : -1;
        var vx = def.vx !== 0 ? Math.abs(def.vx) * dirSign : 0;

        // Mantener dentro del camino
        x = Math.max(ROAD_LEFT + def.w * 0.45, Math.min(ROAD_RIGHT - def.w * 0.45, x));

        obstacles.push({
            kind: def.kind,
            label: def.label,
            x: x,
            y: -90,
            w: def.w,
            h: def.h,
            vx: vx,
            relSpeed: def.relSpeed,
            hitPad: def.hitPad,
            hit: false,
            facing: vx >= 0 ? 1 : -1,
            phase: Math.random() * 6.28
        });

        // A mayor distancia recorrida, el camino se vuelve ligeramente más denso (estilo Road Fighter)
        var progressRatio = Math.min(1, distance / TARGET_DISTANCE);
        var spacing = 128 - progressRatio * 34 + Math.random() * 48;
        nextObstacleDist = distance + spacing;
    }

    function spawnFuelCan() {
        // Elegir un carril libre (evitando caer encima de un obstáculo recién creado)
        var bestLane = LANES[Math.floor(Math.random() * LANES.length)];
        for (var tries = 0; tries < 3; tries++) {
            var candX = LANES[(tries + Math.floor(Math.random() * 3)) % 3];
            var conflict = false;
            for (var i = 0; i < obstacles.length; i++) {
                if (obstacles[i].y < 80 && Math.abs(obstacles[i].x - candX) < 68) {
                    conflict = true;
                    break;
                }
            }
            if (!conflict) {
                bestLane = candX;
                break;
            }
        }

        fuelCans.push({
            x: bestLane,
            y: -60,
            w: 52,
            h: 52,
            pulse: 0,
            collected: false
        });

        // Spawnear gasolina con ritmo justo (~cada 250-310m, y un poco más frecuente si el tanque está bajo)
        var gap = jeep.fuel < 40 ? (195 + Math.random() * 45) : (260 + Math.random() * 65);
        nextFuelDist = distance + gap;
    }

    function addFloatingText(text, x, y, color) {
        floatingTexts.push({
            text: text,
            x: Math.max(130, Math.min(ROAD_VIEW_W - 130, x)),
            y: Math.max(40, Math.min(LH - 30, y)),
            color: color || '#fff',
            life: 1.4,
            maxLife: 1.4
        });
    }

    function emitBurst(x, y, color1, color2, count, spd) {
        for (var i = 0; i < count; i++) {
            var ang = Math.random() * Math.PI * 2;
            var v = (spd || 110) * (0.4 + Math.random() * 0.8);
            particles.push({
                x: x, y: y,
                vx: Math.cos(ang) * v,
                vy: Math.sin(ang) * v,
                r: 2.5 + Math.random() * 3.5,
                color: i % 2 === 0 ? color1 : color2,
                life: 0.35 + Math.random() * 0.3,
                maxLife: 0.65
            });
        }
    }

    // ------------------------------------------------------------
    // 7. FÍSICA Y LÓGICA PRINCIPAL (ROAD FIGHTER + PERSECUCIÓN)
    // ------------------------------------------------------------
    function updateGame(dt) {
        elapsedTime += dt;

        // 1. Reproducir Albertosaurus SFX cada 10 segundos exactos
        sfxRoarTimer -= dt;
        if (sfxRoarTimer <= 0) {
            playAlbertoRoar(0.8);
            sfxRoarTimer += ALBERTO_SFX_INTERVAL;
            addFloatingText('🦖 ¡RUGIDO DEL ALBERTOSAURUS!', alberto.x, Math.min(LH - 55, jeep.y + alberto.gap - 75), '#ff9f43');
        }

        // 2. Temporizadores de daño / derrape
        if (jeep.redFlashTimer > 0) jeep.redFlashTimer = Math.max(0, jeep.redFlashTimer - dt);
        if (jeep.hitCooldown > 0) jeep.hitCooldown = Math.max(0, jeep.hitCooldown - dt);
        if (jeep.skidTimer > 0) jeep.skidTimer = Math.max(0, jeep.skidTimer - dt);
        if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
        if (redScreenFlash > 0) redScreenFlash = Math.max(0, redScreenFlash - dt);

        // 3. Control de velocidad del Jeep (Road Fighter: crucero automático + turbo con ↑/W/Espacio + freno con ↓/S)
        var targetSpeed = 188; // Velocidad crucero ágil
        if (keys.up) targetSpeed = 240;     // ¡A fondo para dejar atrás al Albertosaurus!
        else if (keys.down) targetSpeed = 105; // Freno táctico para esquivar

        // Penalización si el Jeep pisa la maleza fuera del camino de tierra
        var offRoad = (jeep.x < ROAD_LEFT + 22) || (jeep.x > ROAD_RIGHT - 22);
        if (offRoad) {
            targetSpeed = Math.min(targetSpeed, 118);
            if (Math.random() < 0.5) {
                particles.push({
                    x: jeep.x + (Math.random() - 0.5) * 32,
                    y: jeep.y + 42,
                    vx: (Math.random() - 0.5) * 50,
                    vy: 90 + Math.random() * 80,
                    r: 3 + Math.random() * 2.5,
                    color: Math.random() < 0.5 ? '#2ecc71' : '#6e4c2e',
                    life: 0.35, maxLife: 0.35
                });
            }
        }

        if (jeep.skidTimer > 0) {
            jeep.speed += (85 - jeep.speed) * Math.min(1, dt * 6);
        } else if (jeep.speed < targetSpeed) {
            jeep.speed = Math.min(targetSpeed, jeep.speed + (keys.up ? 140 : 95) * dt);
        } else {
            jeep.speed = Math.max(targetSpeed, jeep.speed - 165 * dt);
        }

        // 4. Dirección lateral del Jeep
        var steerInput = 0;
        if (keys.left) steerInput -= 1;
        if (keys.right) steerInput += 1;

        var steerSpeed = 310 + (jeep.speed - 120) * 0.45;
        if (jeep.skidTimer > 0) {
            jeep.vx = jeep.skidDir * 170 + steerInput * 130;
        } else {
            jeep.vx = steerInput * steerSpeed;
        }
        jeep.x += jeep.vx * dt;

        // Mantener Jeep dentro de los límites transitables con ligero margen de maleza
        var minJeepX = ROAD_LEFT - 10;
        var maxJeepX = ROAD_RIGHT + 10;
        if (jeep.x < minJeepX) jeep.x = minJeepX;
        if (jeep.x > maxJeepX) jeep.x = maxJeepX;

        var targetTilt = (jeep.vx / 340) * 0.16;
        jeep.tilt += (targetTilt - jeep.tilt) * Math.min(1, dt * 12);

        // Polvo de llantas traseras en camino de tierra
        if (!offRoad && Math.random() < 0.45) {
            particles.push({
                x: jeep.x + (Math.random() < 0.5 ? -18 : 18) + (Math.random() - 0.5) * 8,
                y: jeep.y + 48,
                vx: (Math.random() - 0.5) * 25,
                vy: jeep.speed * 1.1,
                r: 3 + Math.random() * 3,
                color: 'rgba(138, 108, 72, 0.75)',
                life: 0.3, maxLife: 0.3
            });
        }

        // 5. Avance de carretera y distancia (1 km/h ~ 0.278 m/s -> escalado arcade)
        var metersPerSec = jeep.speed * 0.27;
        var pxPerSec = jeep.speed * 2.75;
        distance += metersPerSec * dt;
        score += Math.round(metersPerSec * dt * 2);
        roadScrollY += pxPerSec * dt;

        // 6. Consumo continuo de gasolina
        var drainRate = FUEL_DRAIN_BASE + (keys.up ? 0.7 : 0);
        jeep.fuel -= drainRate * dt;
        if (jeep.fuel <= 25 && jeep.fuel > 0) {
            lowFuelBeepTimer -= dt;
            if (lowFuelBeepTimer <= 0) {
                sfxLowFuelBeep();
                lowFuelBeepTimer = 0.85;
            }
        }
        if (jeep.fuel <= 0) {
            jeep.fuel = 0;
            updateHUD();
            triggerLose('fuel');
            return;
        }

        // 7. Generar obstáculos y bidones de gasolina
        if (distance < TARGET_DISTANCE - 110) {
            if (distance >= nextObstacleDist) spawnObstacle();
            if (distance >= nextFuelDist) spawnFuelCan();
        }

        // 8. Actualizar obstáculos y colisiones
        for (var i = obstacles.length - 1; i >= 0; i--) {
            var ob = obstacles[i];
            ob.y += (pxPerSec - ob.relSpeed * 2.2) * dt;
            ob.phase += dt * 7;

            if (ob.vx !== 0) {
                ob.x += ob.vx * dt;
                var minOx = ROAD_LEFT + ob.w * 0.42;
                var maxOx = ROAD_RIGHT - ob.w * 0.42;
                if (ob.x < minOx) {
                    ob.x = minOx;
                    ob.vx = Math.abs(ob.vx);
                    ob.facing = 1;
                } else if (ob.x > maxOx) {
                    ob.x = maxOx;
                    ob.vx = -Math.abs(ob.vx);
                    ob.facing = -1;
                }
            }

            // Colisión Jeep vs Obstáculo
            if (!ob.hit) {
                var dx = Math.abs(jeep.x - ob.x);
                var dy = Math.abs(jeep.y - ob.y);
                var hitW = (jeep.w * 0.42 + ob.w * 0.5 * ob.hitPad);
                var hitH = (jeep.h * 0.40 + ob.h * 0.5 * ob.hitPad);

                if (dx < hitW && dy < hitH) {
                    ob.hit = true;
                    jeep.speed = Math.max(68, jeep.speed * 0.44);
                    jeep.skidTimer = 0.55;
                    jeep.skidDir = (jeep.x < ob.x) ? -1 : 1;
                    shakeTimer = 0.3;
                    shakeMag = 7;
                    sfxObstacleHit();
                    emitBurst(ob.x, ob.y, '#c89b6e', '#ffd166', 14, 130);
                    addFloatingText('💥 ¡IMPACTO CON ' + ob.label.toUpperCase() + '!', jeep.x, jeep.y - 62, '#ffd166');
                    // El Albertosaurus aprovecha el frenazo para acercarse de golpe
                    alberto.gap = Math.max(158, alberto.gap - 44);
                }
            }

            if (ob.y > LH + 140) obstacles.splice(i, 1);
        }

        // 9. Actualizar bidones de gasolina y recolección
        for (var f = fuelCans.length - 1; f >= 0; f--) {
            var fc = fuelCans[f];
            fc.y += pxPerSec * dt;
            fc.pulse += dt * 7;

            if (!fc.collected) {
                var fdx = Math.abs(jeep.x - fc.x);
                var fdy = Math.abs(jeep.y - fc.y);
                if (fdx < (jeep.w * 0.5 + fc.w * 0.48) && fdy < (jeep.h * 0.48 + fc.h * 0.48)) {
                    fc.collected = true;
                    jeep.fuel = Math.min(MAX_FUEL, jeep.fuel + FUEL_REFILL);
                    score += 150;
                    sfxFuelPickup();
                    emitBurst(fc.x, fc.y, '#ffd166', '#2ecc71', 16, 120);
                    addFloatingText('⛽ +' + FUEL_REFILL + '% GASOLINA', fc.x, fc.y - 28, '#55efc4');
                }
            }

            if (fc.collected || fc.y > LH + 100) fuelCans.splice(f, 1);
        }

        // 10. Lógica del Albertosaurus perseguidor
        var progress = Math.min(1, distance / TARGET_DISTANCE);
        var albertoSpeed = alberto.baseSpeed + progress * 24; // De 168 a 192 km/h (si aceleras a 240 lo dejas atrás!)
        // El Albertosaurus acelera ligeramente en embestida si estás lento o fuera de pista
        if (jeep.speed < albertoSpeed) {
            alberto.gap -= (albertoSpeed - jeep.speed) * 2.55 * dt;
        } else {
            // Si aceleras por encima del Albertosaurus, lo vas dejando atrás
            alberto.gap += (jeep.speed - albertoSpeed) * 1.65 * dt;
        }
        alberto.gap = Math.max(145, Math.min(520, alberto.gap));

        // Seguimiento lateral depredador del Albertosaurus hacia el Jeep
        var trackRate = alberto.gap < 220 ? 4.8 : 2.9;
        alberto.x += (jeep.x - alberto.x) * Math.min(1, dt * trackRate);
        alberto.x = Math.max(ROAD_LEFT + 28, Math.min(ROAD_RIGHT - 28, alberto.x));
        alberto.runPhase += dt * (11 + (albertoSpeed / 30));

        // Colisión Albertosaurus vs Jeep -> ¡El Jeep se pone en ROJO y pierdes 1 de 3 vidas!
        var albertoY = jeep.y + alberto.gap;
        var latDist = Math.abs(alberto.x - jeep.x);
        if (alberto.gap <= 168 && latDist < 58 && jeep.hitCooldown <= 0) {
            jeep.lives--;
            jeep.redFlashTimer = 1.9; // ¡El Jeep se pone en ROJO!
            jeep.hitCooldown = 2.1;
            redScreenFlash = 0.6;
            shakeTimer = 0.45;
            shakeMag = 12;
            sfxAlbertoRam();
            emitBurst(jeep.x, jeep.y + 42, '#ff2a2a', '#ffd166', 24, 175);

            if (jeep.lives <= 0) {
                jeep.lives = 0;
                updateHUD();
                triggerLose('lives');
                return;
            } else {
                addFloatingText('🦖 ¡EMBESTIDA! JEEP DAÑADO (' + jeep.lives + ' VIDAS)', jeep.x, jeep.y - 72, '#ff4757');
                // Retroceso tras choque para que puedas acelerar y escapar
                alberto.gap = 275;
                jeep.speed = Math.max(jeep.speed, 195);
            }
        }

        // 11. Actualizar partículas y textos flotantes
        for (var p = particles.length - 1; p >= 0; p--) {
            var pt = particles[p];
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.life -= dt;
            if (pt.life <= 0) particles.splice(p, 1);
        }
        for (var t = floatingTexts.length - 1; t >= 0; t--) {
            var ft = floatingTexts[t];
            ft.y -= 34 * dt;
            ft.life -= dt;
            if (ft.life <= 0) floatingTexts.splice(t, 1);
        }

        // 12. Verificar victoria (alcanzar la meta dejando atrás al Albertosaurus)
        if (distance >= TARGET_DISTANCE) {
            distance = TARGET_DISTANCE;
            score += jeep.lives * 500 + Math.round(jeep.fuel * 10);
            updateHUD();
            triggerWin();
            return;
        }

        updateHUD();
    }

    // ------------------------------------------------------------
    // 8. RENDERIZADO DE CARRETERA, SPRITES Y PANEL ROAD FIGHTER
    // ------------------------------------------------------------
    function drawScene() {
        if (!ctx) return;
        ctx.save();

        // Sacudida de cámara en la vista de carretera
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, ROAD_VIEW_W, LH);
        ctx.clip();

        if (shakeTimer > 0) {
            var sx = (Math.random() - 0.5) * 2 * shakeMag * (shakeTimer / 0.45);
            var sy = (Math.random() - 0.5) * 2 * shakeMag * (shakeTimer / 0.45);
            ctx.translate(sx, sy);
        }

        drawScrollingRoad();
        drawFinishLineIfNear();
        drawFuelCans();
        drawObstacles();
        drawJeep();
        drawAlbertosaurus();
        drawParticles();

        // Destello rojo en pantalla cuando el Albertosaurus golpea el Jeep
        if (redScreenFlash > 0) {
            ctx.fillStyle = 'rgba(231, 30, 30, ' + (redScreenFlash * 0.45) + ')';
            ctx.fillRect(0, 0, ROAD_VIEW_W, LH);
        }

        // Alerta visual de peligro cuando el Albertosaurus está pegado al parachoques
        if (alberto.gap < 220 && state === 'playing') {
            var dangerAlpha = (1 - (alberto.gap - 145) / 75) * (0.25 + 0.15 * Math.sin(elapsedTime * 18));
            var grad = ctx.createLinearGradient(0, LH - 140, 0, LH);
            grad.addColorStop(0, 'rgba(255, 30, 30, 0)');
            grad.addColorStop(1, 'rgba(255, 30, 30, ' + Math.max(0, Math.min(0.6, dangerAlpha)) + ')');
            ctx.fillStyle = grad;
            ctx.fillRect(0, LH - 140, ROAD_VIEW_W, 140);
        }

        drawFloatingTexts();
        ctx.restore();

        // Panel lateral clásico Road Fighter
        drawRoadFighterDashboard();

        ctx.restore();
    }

    function drawScrollingRoad() {
        ctx.save();
        ctx.imageSmoothingEnabled = false;

        if (imgs.bg.complete && imgs.bg.naturalWidth > 0) {
            var scaleBg = ROAD_VIEW_W / imgs.bg.naturalWidth; // 880 / 352 = 2.5
            var tileH = Math.round(imgs.bg.naturalHeight * scaleBg); // ~7320
            var offset = Math.floor(roadScrollY) % tileH;

            // Dibujar dos copias consecutivas para scroll infinito hacia abajo
            ctx.drawImage(imgs.bg, 0, offset - tileH, ROAD_VIEW_W, tileH);
            ctx.drawImage(imgs.bg, 0, offset, ROAD_VIEW_W, tileH);
        } else {
            ctx.fillStyle = '#1d3a1f';
            ctx.fillRect(0, 0, ROAD_VIEW_W, LH);
            ctx.fillStyle = '#5c462e';
            ctx.fillRect(ROAD_LEFT, 0, ROAD_W, LH);
        }

        // Líneas sutiles de velocidad al ir en turbo (>210 km/h)
        if (jeep.speed > 210 && state === 'playing') {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
            ctx.lineWidth = 2;
            for (var s = 0; s < 6; s++) {
                var lx = ROAD_LEFT + 20 + ((s * 61 + Math.floor(elapsedTime * 40)) % (ROAD_W - 40));
                var ly = ((elapsedTime * 900 + s * 170) % (LH + 80)) - 40;
                ctx.beginPath();
                ctx.moveTo(lx, ly);
                ctx.lineTo(lx, ly + 42);
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    function drawFinishLineIfNear() {
        var remainingM = TARGET_DISTANCE - distance;
        if (remainingM > 95) return;
        // Convertir metros restantes a posición Y respecto al Jeep
        var finishY = jeep.y - remainingM * 10.2;
        if (finishY < -60 || finishY > LH + 60) return;

        ctx.save();
        var sq = 18;
        var cols = Math.ceil(ROAD_W / sq);
        for (var r = 0; r < 2; r++) {
            for (var c = 0; c < cols; c++) {
                ctx.fillStyle = ((r + c) % 2 === 0) ? '#ffffff' : '#111111';
                ctx.fillRect(ROAD_LEFT + c * sq, finishY + r * sq, sq, sq);
            }
        }
        ctx.fillStyle = 'rgba(10, 45, 22, 0.9)';
        ctx.fillRect(ROAD_LEFT + 35, finishY - 30, ROAD_W - 70, 26);
        ctx.strokeStyle = '#2ecc71';
        ctx.lineWidth = 2;
        ctx.strokeRect(ROAD_LEFT + 35, finishY - 30, ROAD_W - 70, 26);
        ctx.fillStyle = '#55efc4';
        ctx.font = 'bold 14px "Orbitron", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🏁 ZONA SEGURA — META 🏁', ROAD_LEFT + ROAD_W * 0.5, finishY - 17);
        ctx.restore();
    }

    function drawFuelCans() {
        for (var i = 0; i < fuelCans.length; i++) {
            var fc = fuelCans[i];
            if (fc.collected) continue;
            var bob = Math.sin(fc.pulse) * 3;
            var glow = 0.5 + 0.35 * Math.sin(fc.pulse * 1.3);

            ctx.save();
            // Halo brillante para localizar la gasolina rápido a alta velocidad
            var g = ctx.createRadialGradient(fc.x, fc.y, 4, fc.x, fc.y, 38);
            g.addColorStop(0, 'rgba(255, 210, 60, ' + glow + ')');
            g.addColorStop(1, 'rgba(255, 140, 0, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(fc.x, fc.y, 38, 0, Math.PI * 2);
            ctx.fill();

            // Sombra
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.beginPath();
            ctx.ellipse(fc.x, fc.y + 24, 20, 7, 0, 0, Math.PI * 2);
            ctx.fill();

            var spGas = SPRITES.gasolina;
            if (imgs.gasolina.complete && imgs.gasolina.naturalWidth > 0) {
                var h = 62;
                var w = h * (spGas.sw / spGas.sh);
                ctx.drawImage(imgs.gasolina, spGas.sx, spGas.sy, spGas.sw, spGas.sh, fc.x - w * 0.5, fc.y - h * 0.5 + bob, w, h);
            } else {
                ctx.fillStyle = '#e74c3c';
                ctx.fillRect(fc.x - 16, fc.y - 20 + bob, 32, 40);
            }

            // Etiqueta pequeña GAS
            ctx.fillStyle = '#ffd166';
            ctx.font = 'bold 10px "Orbitron", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('GAS', fc.x, fc.y - 31 + bob);
            ctx.restore();
        }
    }

    function drawObstacles() {
        for (var i = 0; i < obstacles.length; i++) {
            var ob = obstacles[i];
            var img = imgs[ob.kind];
            var sp = SPRITES[ob.kind];
            var bob = (ob.vx !== 0) ? Math.sin(ob.phase) * 2.5 : 0;

            ctx.save();
            ctx.translate(ob.x, ob.y + bob);
            if (ob.hit) ctx.globalAlpha = 0.55;

            // Sombra proyectada en la tierra
            ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
            ctx.beginPath();
            ctx.ellipse(0, ob.h * 0.36, ob.w * 0.44, ob.h * 0.22, 0, 0, Math.PI * 2);
            ctx.fill();

            // Invertir dinosaurios móviles según dirección de cruce
            // Toro y Ornitho miran a la DERECHA originalmente; Anky mira a la IZQUIERDA originalmente
            var flipX = 1;
            if (ob.kind === 'toro' || ob.kind === 'ornitho') {
                flipX = ob.facing >= 0 ? 1 : -1;
            } else if (ob.kind === 'anky') {
                flipX = ob.facing >= 0 ? -1 : 1;
            }

            ctx.scale(flipX, 1);

            if (img && img.complete && img.naturalWidth > 0) {
                ctx.drawImage(img, sp.sx, sp.sy, sp.sw, sp.sh, -ob.w * 0.5, -ob.h * 0.5, ob.w, ob.h);
            } else {
                ctx.fillStyle = '#7f8c8d';
                ctx.fillRect(-ob.w * 0.5, -ob.h * 0.5, ob.w, ob.h);
            }
            ctx.restore();
        }
    }

    function drawJeep() {
        var sp = SPRITES.jeep;
        var isRedState = jeep.redFlashTimer > 0;
        var drawRedNow = isRedState && (jeep.redFlashTimer > 0.7 || Math.floor(elapsedTime * 16) % 2 === 0);

        ctx.save();
        ctx.translate(jeep.x, jeep.y);
        ctx.rotate(jeep.tilt);

        // Faros delanteros iluminando la ruta selvática
        var beam = ctx.createLinearGradient(0, -jeep.h * 0.45, 0, -jeep.h * 1.7);
        beam.addColorStop(0, 'rgba(255, 245, 190, 0.26)');
        beam.addColorStop(1, 'rgba(255, 245, 190, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(-22, -jeep.h * 0.45);
        ctx.lineTo(-48, -jeep.h * 1.65);
        ctx.lineTo(48, -jeep.h * 1.65);
        ctx.lineTo(22, -jeep.h * 0.45);
        ctx.closePath();
        ctx.fill();

        // Sombra del Jeep
        ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
        ctx.beginPath();
        ctx.ellipse(4, 6, jeep.w * 0.52, jeep.h * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();

        // Aura roja brillante cuando el Albertosaurus lo acaba de chocar
        if (drawRedNow) {
            ctx.shadowColor = '#ff1e1e';
            ctx.shadowBlur = 24;
        }

        if (drawRedNow && redJeepCanvas) {
            // ¡JEEP EN ROJO!
            ctx.drawImage(redJeepCanvas, -jeep.w * 0.5, -jeep.h * 0.5, jeep.w, jeep.h);
        } else if (imgs.jeep.complete && imgs.jeep.naturalWidth > 0) {
            ctx.drawImage(imgs.jeep, sp.sx, sp.sy, sp.sw, sp.sh, -jeep.w * 0.5, -jeep.h * 0.5, jeep.w, jeep.h);
            // Respaldo de tinte rojo si redJeepCanvas no se pudo crear
            if (drawRedNow) {
                ctx.fillStyle = 'rgba(255, 20, 20, 0.55)';
                ctx.fillRect(-jeep.w * 0.45, -jeep.h * 0.45, jeep.w * 0.9, jeep.h * 0.9);
            }
        } else {
            ctx.fillStyle = drawRedNow ? '#ff2a2a' : '#4a6b35';
            ctx.fillRect(-jeep.w * 0.5, -jeep.h * 0.5, jeep.w, jeep.h);
        }

        ctx.restore();
    }

    function drawAlbertosaurus() {
        var sp = SPRITES.alberto;
        var ay = jeep.y + alberto.gap;
        if (ay > LH + 200) return;

        var strideSway = Math.sin(alberto.runPhase) * 0.09;
        var strideBob = Math.abs(Math.cos(alberto.runPhase)) * 5;

        ctx.save();
        ctx.translate(alberto.x, ay - strideBob);
        ctx.rotate(strideSway);

        // Sombra depredadora
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.beginPath();
        ctx.ellipse(4, 12, alberto.w * 0.65, alberto.h * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();

        if (imgs.alberto.complete && imgs.alberto.naturalWidth > 0) {
            ctx.drawImage(imgs.alberto, sp.sx, sp.sy, sp.sw, sp.sh, -alberto.w * 0.5, -alberto.h * 0.5, alberto.w, alberto.h);
        } else {
            ctx.fillStyle = '#9c6644';
            ctx.fillRect(-alberto.w * 0.5, -alberto.h * 0.5, alberto.w, alberto.h);
        }

        // Indicador de alerta cuando está muy cerca de chocar el Jeep
        if (alberto.gap < 220) {
            ctx.fillStyle = '#ff4757';
            ctx.font = 'bold 14px "Orbitron", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('⚠️', 0, -alberto.h * 0.5 - 8);
        }

        ctx.restore();
    }

    function drawParticles() {
        ctx.save();
        for (var i = 0; i < particles.length; i++) {
            var p = particles[i];
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    function drawFloatingTexts() {
        ctx.save();
        ctx.font = 'bold 14px "Orbitron", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (var i = 0; i < floatingTexts.length; i++) {
            var ft = floatingTexts[i];
            ctx.globalAlpha = Math.min(1, ft.life / (ft.maxLife * 0.5));
            ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
            ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
        }
        ctx.restore();
    }

    // Panel lateral estilo arcade Road Fighter (Mini-mapa vertical + Velocímetro + Gasolina + Vidas + Radar)
    function drawRoadFighterDashboard() {
        var px = PANEL_X;
        var pw = PANEL_W;

        ctx.save();
        // Fondo metálico oscuro arcade
        ctx.fillStyle = '#0c110f';
        ctx.fillRect(px, 0, pw, LH);
        ctx.fillStyle = '#e74c3c';
        ctx.fillRect(px, 0, 3, LH);

        // Encabezado del tablero
        ctx.fillStyle = '#181010';
        ctx.fillRect(px + 3, 0, pw - 3, 46);
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 13px "Orbitron", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('TABLERO ROAD FIGHTER', px + pw * 0.5, 27);

        // --- 1. MINI-MAPA VERTICAL DE PROGRESO (Izquierda del panel) ---
        var mapX = px + 26;
        var mapY = 68;
        var mapW = 54;
        var mapH = 445;

        ctx.fillStyle = '#141c17';
        ctx.fillRect(mapX, mapY, mapW, mapH);
        ctx.strokeStyle = 'rgba(243, 156, 18, 0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(mapX, mapY, mapW, mapH);

        // Línea central punteada del camino en el minimapa
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(mapX + mapW * 0.5, mapY + 18);
        ctx.lineTo(mapX + mapW * 0.5, mapY + mapH - 12);
        ctx.stroke();
        ctx.setLineDash([]);

        // Bandera de META arriba
        ctx.fillStyle = '#2ecc71';
        ctx.font = 'bold 10px "Orbitron", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('🏁 META', mapX + mapW * 0.5, mapY - 8);

        // Posición del Jeep y Albertosaurus en el minimapa
        var prog = Math.min(1, distance / TARGET_DISTANCE);
        var jeepMapY = mapY + mapH - 20 - prog * (mapH - 40);
        var albertoDistBehind = Math.max(0.02, (alberto.gap / 900) * 0.22);
        var albertoMapY = Math.min(mapY + mapH - 10, jeepMapY + Math.max(12, albertoDistBehind * mapH));

        // Marcador Albertosaurus (punto rojo)
        ctx.fillStyle = '#ff4757';
        ctx.beginPath();
        ctx.arc(mapX + mapW * 0.5, albertoMapY, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 9px monospace';
        ctx.fillText('A', mapX + mapW * 0.5, albertoMapY + 3);

        // Marcador Jeep (verde o rojo si está dañado)
        ctx.fillStyle = jeep.redFlashTimer > 0 ? '#ff2a2a' : '#2ecc71';
        ctx.fillRect(mapX + mapW * 0.5 - 7, jeepMapY - 9, 14, 18);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(mapX + mapW * 0.5 - 7, jeepMapY - 9, 14, 18);

        // Etiqueta de porcentaje
        ctx.fillStyle = '#2ecc71';
        ctx.font = 'bold 12px "Orbitron", monospace';
        ctx.fillText(Math.floor(prog * 100) + '%', mapX + mapW * 0.5, mapY + mapH + 22);

        // --- 2. INSTRUMENTOS A LA DERECHA DEL MINIMAPA ---
        var colX = px + 102;
        var colW = pw - 118;

        // A) VELOCÍMETRO
        drawDashCard(colX, 68, colW, 92, 'VELOCIDAD', '#00d2d3');
        ctx.fillStyle = jeep.speed >= 220 ? '#55efc4' : '#ffffff';
        ctx.font = '900 28px "Orbitron", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(Math.round(jeep.speed) + '', colX + colW * 0.5, 118);
        ctx.fillStyle = '#81ecec';
        ctx.font = 'bold 11px "Share Tech Mono", monospace';
        ctx.fillText('KM / H', colX + colW * 0.5, 134);
        // Barra RPM
        var spdPct = Math.min(1, jeep.speed / 240);
        ctx.fillStyle = '#071316';
        ctx.fillRect(colX + 12, 142, colW - 24, 9);
        ctx.fillStyle = spdPct > 0.82 ? '#2ecc71' : '#00d2d3';
        ctx.fillRect(colX + 12, 142, (colW - 24) * spdPct, 9);

        // B) TANQUE DE GASOLINA
        var fuelLow = jeep.fuel <= 25;
        drawDashCard(colX, 174, colW, 108, 'GASOLINA', fuelLow ? '#ff4757' : '#f39c12');
        ctx.fillStyle = fuelLow ? '#ff6b6b' : '#ffd166';
        ctx.font = '900 24px "Orbitron", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(Math.ceil(jeep.fuel) + '%', colX + colW * 0.5, 224);

        ctx.fillStyle = '#18100a';
        ctx.fillRect(colX + 12, 238, colW - 24, 16);
        ctx.strokeStyle = fuelLow ? '#ff4757' : 'rgba(243, 156, 18, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(colX + 12, 238, colW - 24, 16);
        var fPct = Math.max(0, jeep.fuel / MAX_FUEL);
        ctx.fillStyle = fuelLow ? '#ff4757' : (fPct > 0.5 ? '#2ecc71' : '#f39c12');
        ctx.fillRect(colX + 14, 240, (colW - 28) * fPct, 12);

        ctx.fillStyle = fuelLow ? '#ff7675' : '#bbb';
        ctx.font = 'bold 10px "Share Tech Mono", monospace';
        ctx.fillText(fuelLow ? '⚠️ ¡RECOGE GASOLINA!' : 'RECOGE BIDONES ⛽', colX + colW * 0.5, 270);

        // C) VIDAS DEL JEEP (3 VIDAS)
        drawDashCard(colX, 296, colW, 84, 'VIDAS DEL JEEP', '#ff6b6b');
        var hearts = '';
        for (var l = 0; l < MAX_LIVES; l++) {
            hearts += (l < jeep.lives ? '❤️ ' : '🖤 ');
        }
        ctx.font = '22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(hearts.trim(), colX + colW * 0.5, 348);
        ctx.fillStyle = jeep.redFlashTimer > 0 ? '#ff4757' : '#ccc';
        ctx.font = 'bold 10px "Share Tech Mono", monospace';
        ctx.fillText(jeep.redFlashTimer > 0 ? '¡IMPACTO! DAÑO ROJO' : (jeep.lives + ' DE 3 DISPONIBLES'), colX + colW * 0.5, 368);

        // D) RADAR ALBERTOSAURUS
        var albertoMeters = Math.max(1, Math.round((alberto.gap - 155) * 0.14));
        var isDanger = alberto.gap < 220;
        drawDashCard(colX, 394, colW, 96, 'RADAR DEPREDADOR', isDanger ? '#ff4757' : '#2ecc71');
        ctx.fillStyle = isDanger ? '#ff4757' : '#55efc4';
        ctx.font = '900 22px "Orbitron", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(albertoMeters + ' m', colX + colW * 0.5, 444);
        ctx.fillStyle = isDanger ? '#ff9f9f' : '#a8e6cf';
        ctx.font = 'bold 10px "Share Tech Mono", monospace';
        ctx.fillText(isDanger ? '⚠️ ¡PEGADO AL JEEP!' : '✅ DEJÁNDOLO ATRÁS', colX + colW * 0.5, 468);

        // E) META RESTANTE Y PUNTUACIÓN (Parte inferior del panel)
        drawDashCard(px + 20, 548, pw - 40, 106, 'PROGRESO DE ESCAPE', '#2ecc71');
        var remM = Math.max(0, Math.ceil(TARGET_DISTANCE - distance));
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 20px "Orbitron", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('FALTAN ' + remM + ' m', px + pw * 0.5, 600);
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 12px "Share Tech Mono", monospace';
        ctx.fillText('PUNTOS: ' + score + '   |   RUGIDO: ' + Math.ceil(sfxRoarTimer) + 's', px + pw * 0.5, 632);

        ctx.restore();
    }

    function drawDashCard(x, y, w, h, title, color) {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, w, h);
        ctx.globalAlpha = 1;
        ctx.fillStyle = color;
        ctx.font = 'bold 10px "Orbitron", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(title, x + w * 0.5, y + 18);
        ctx.restore();
    }

    // ------------------------------------------------------------
    // 9. ACTUALIZACIÓN DEL HUD SUPERIOR
    // ------------------------------------------------------------
    function updateHUD() {
        var livesEl = document.getElementById('pa-lives-pill');
        if (livesEl) {
            var h = '';
            for (var i = 0; i < MAX_LIVES; i++) h += (i < jeep.lives ? '❤️' : '🖤');
            livesEl.textContent = h + ' ' + jeep.lives + ' / ' + MAX_LIVES;
        }

        var fuelEl = document.getElementById('pa-fuel-pill');
        if (fuelEl) {
            fuelEl.textContent = '⛽ ' + Math.ceil(jeep.fuel) + '%';
            fuelEl.classList.toggle('low', jeep.fuel <= 25);
        }

        var distEl = document.getElementById('pa-dist-pill');
        if (distEl) {
            distEl.textContent = '🏁 ' + Math.floor(distance) + ' / ' + TARGET_DISTANCE + ' m';
        }

        var mText = document.getElementById('pa-mission-text');
        if (mText) {
            if (jeep.fuel <= 25) {
                mText.style.color = '#ff4757';
                mText.textContent = '⚠️ ¡GASOLINA CRÍTICA (' + Math.ceil(jeep.fuel) + '%)! Recoge un bidón inmediatamente.';
            } else if (jeep.redFlashTimer > 0) {
                mText.style.color = '#ff4757';
                mText.textContent = '💥 ¡EL ALBERTOSAURUS GOLPEÓ TU JEEP! ¡Acelera a fondo con ↑ / W!';
            } else if (alberto.gap < 220) {
                mText.style.color = '#ffd166';
                mText.textContent = '🦖 ¡CUIDADO! El Albertosaurus está a punto de alcanzarte. ¡Esquiva los obstáculos!';
            } else {
                mText.style.color = '#55efc4';
                mText.textContent = '🚙 ¡EXCELENTE RITMO! Estás dejando atrás al Albertosaurus (' + Math.floor(distance) + ' / ' + TARGET_DISTANCE + ' m).';
            }
        }
    }

    // ------------------------------------------------------------
    // 10. FLUJO DE JUEGO, VICTORIA, DERROTA Y BUCLE
    // ------------------------------------------------------------
    function startNewRun() {
        resetRun();
        isPaused = false;
        updatePauseBtn();
        state = 'playing';
        showScreen(null);
        updateHUD();

        if (sndMusic && !isMuted) {
            sndMusic.currentTime = 0;
            sndMusic.play().catch(function () {});
        }
        // Rugido inicial de arranque de persecución
        setTimeout(function () {
            if (state === 'playing' && !isPaused) playAlbertoRoar(0.75);
        }, 350);

        lastTime = performance.now();
        if (aniFrame) cancelAnimationFrame(aniFrame);
        aniFrame = requestAnimationFrame(gameLoop);
    }

    function triggerWin() {
        state = 'won';
        if (aniFrame) cancelAnimationFrame(aniFrame);
        sfxWinFanfare();

        var winSub = document.getElementById('pa-win-sub');
        if (winSub) {
            winSub.innerHTML = '¡Lograste recorrer los <strong style="color:#55efc4;">' + TARGET_DISTANCE + ' metros</strong> de la selva y dejaste atrás al temible Albertosaurus!<br><br>' +
                '❤️ Vidas restantes: <strong style="color:#ff6b6b;">' + jeep.lives + ' / 3</strong> &nbsp;|&nbsp; ' +
                '⛽ Gasolina: <strong style="color:#ffd166;">' + Math.ceil(jeep.fuel) + '%</strong> &nbsp;|&nbsp; ' +
                '🏆 Puntos: <strong style="color:#55efc4;">' + score + '</strong>';
        }
        showScreen('pa-win-screen');
    }

    function triggerLose(reason) {
        state = (reason === 'fuel') ? 'lost_fuel' : 'lost_lives';
        if (aniFrame) cancelAnimationFrame(aniFrame);
        playAlbertoRoar(0.95);

        var titleEl = document.getElementById('pa-lose-title');
        var subEl = document.getElementById('pa-lose-sub');
        if (reason === 'fuel') {
            if (titleEl) titleEl.textContent = '⛽ ¡TE QUEDASTE SIN GASOLINA!';
            if (subEl) {
                subEl.innerHTML = 'El motor del Jeep se detuvo a los <strong style="color:#ffd166;">' + Math.floor(distance) + ' metros</strong> y el Albertosaurus te dio alcance.<br>' +
                    'No olvides recolectar los bidones de gasolina en el camino antes de que se vacíe el tanque.';
            }
        } else {
            if (titleEl) titleEl.textContent = '💥 ¡EL ALBERTOSAURUS DESTROZÓ EL JEEP!';
            if (subEl) {
                subEl.innerHTML = 'Perdiste tus <strong style="color:#ff6b6b;">3 vidas</strong> tras las embestidas del Albertosaurus a los <strong style="color:#ffd166;">' + Math.floor(distance) + ' metros</strong>.<br>' +
                    'Esquiva Madera, Rocas, Torosaurus, Ornithomimus y Ankylosaurus para mantener la máxima velocidad.';
            }
        }
        showScreen('pa-lose-screen');
    }

    function gameLoop(now) {
        if (state !== 'playing') return;
        if (isPaused) {
            lastTime = now;
            aniFrame = requestAnimationFrame(gameLoop);
            return;
        }
        var dt = (now - lastTime) / 1000;
        lastTime = now;
        if (dt > 0.08) dt = 0.08;

        updateGame(dt);
        drawScene();

        if (state === 'playing') {
            aniFrame = requestAnimationFrame(gameLoop);
        }
    }

    // ------------------------------------------------------------
    // 11. CONTROLES, RESPONSIVE Y EVENTOS
    // ------------------------------------------------------------
    function resize() {
        var wrap = document.getElementById('pa-canvas-wrap');
        if (!wrap || !stage || !canvas) return;
        var availW = wrap.clientWidth - 16;
        var availH = wrap.clientHeight - 16;
        if (availW <= 0 || availH <= 0) return;

        scale = Math.min(availW / LW, availH / LH);
        var w = Math.floor(LW * scale);
        var h = Math.floor(LH * scale);

        stage.style.width = w + 'px';
        stage.style.height = h + 'px';
        canvas.style.width = w + 'px';
        canvas.style.height = h + 'px';
    }

    function updatePauseBtn() {
        var btn = document.getElementById('pa-pause-btn');
        if (btn) btn.textContent = isPaused ? '▶ SEGUIR' : '⏸ PAUSA';
    }

    function togglePause() {
        if (state !== 'playing') return;
        isPaused = !isPaused;
        updatePauseBtn();
        if (isPaused) {
            showScreen('pa-pause-screen');
            if (sndMusic) try { sndMusic.pause(); } catch (e) {}
        } else {
            showScreen(null);
            lastTime = performance.now();
            if (sndMusic && !isMuted) sndMusic.play().catch(function () {});
        }
    }

    function toggleMute() {
        isMuted = !isMuted;
        var btn = document.getElementById('pa-mute-btn');
        if (btn) btn.textContent = isMuted ? '🔇 MUDO' : '🔊 AUDIO';
        if (sndMusic) {
            if (isMuted) try { sndMusic.pause(); } catch (e) {}
            else if (state === 'playing' && !isPaused) sndMusic.play().catch(function () {});
        }
        if (sndRoar && isMuted) try { sndRoar.pause(); } catch (e) {}
    }

    function toggleFullscreen() {
        var ov = document.getElementById('persecucion-alberto-overlay');
        if (!ov) return;
        var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
        if (!isFs) {
            try {
                if (ov.requestFullscreen) ov.requestFullscreen().catch(function () {});
                else if (ov.webkitRequestFullscreen) ov.webkitRequestFullscreen();
            } catch (e) {}
        } else {
            try {
                if (document.exitFullscreen) document.exitFullscreen().catch(function () {});
                else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
            } catch (e) {}
        }
    }

    function bindEvents() {
        document.getElementById('pa-start-btn').addEventListener('click', startNewRun);
        document.getElementById('pa-start-fs-btn').addEventListener('click', function () {
            toggleFullscreen();
            setTimeout(function () { resize(); startNewRun(); }, 120);
        });
        document.getElementById('pa-win-replay-btn').addEventListener('click', startNewRun);
        document.getElementById('pa-win-close-btn').addEventListener('click', closeGame);
        document.getElementById('pa-retry-btn').addEventListener('click', startNewRun);
        document.getElementById('pa-lose-close-btn').addEventListener('click', closeGame);
        document.getElementById('pa-resume-btn').addEventListener('click', togglePause);
        document.getElementById('pa-pause-restart-btn').addEventListener('click', startNewRun);

        document.getElementById('pa-fs-btn').addEventListener('click', toggleFullscreen);
        document.getElementById('pa-mute-btn').addEventListener('click', toggleMute);
        document.getElementById('pa-pause-btn').addEventListener('click', togglePause);
        document.getElementById('pa-close-btn').addEventListener('click', closeGame);

        // Teclado
        window.addEventListener('keydown', function (e) {
            var ov = document.getElementById('persecucion-alberto-overlay');
            if (!ov || !ov.classList.contains('open')) return;
            var k = e.key;
            if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); keys.left = true; }
            else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); keys.right = true; }
            else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') {
                e.preventDefault();
                if (state === 'idle' || state === 'lost_lives' || state === 'lost_fuel') startNewRun();
                else keys.up = true;
            }
            else if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); keys.down = true; }
            else if (k === 'p' || k === 'P' || k === 'Escape') {
                if (state === 'playing') { e.preventDefault(); togglePause(); }
            }
            else if (k === 'Enter') {
                if (state === 'idle' || state === 'lost_lives' || state === 'lost_fuel' || state === 'won') {
                    e.preventDefault(); startNewRun();
                }
            }
        });

        window.addEventListener('keyup', function (e) {
            var k = e.key;
            if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = false;
            else if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = false;
            else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') keys.up = false;
            else if (k === 'ArrowDown' || k === 's' || k === 'S') keys.down = false;
        });

        // Botones táctiles móvil
        function bindHoldBtn(id, keyName) {
            var btn = document.getElementById(id);
            if (!btn) return;
            var down = function (ev) { ev.preventDefault(); keys[keyName] = true; btn.classList.add('active'); };
            var up = function () { keys[keyName] = false; btn.classList.remove('active'); };
            btn.addEventListener('pointerdown', down);
            btn.addEventListener('pointerup', up);
            btn.addEventListener('pointercancel', up);
            btn.addEventListener('pointerleave', up);
        }
        bindHoldBtn('pa-btn-left', 'left');
        bindHoldBtn('pa-btn-right', 'right');
        bindHoldBtn('pa-btn-gas', 'up');
        bindHoldBtn('pa-btn-brake', 'down');

        // Arrastre táctil directo sobre el canvas
        canvas.addEventListener('touchstart', function (e) {
            if (e.touches.length > 0) touchDragX = e.touches[0].clientX;
        }, { passive: true });
        canvas.addEventListener('touchmove', function (e) {
            if (state !== 'playing' || isPaused || touchDragX === null || e.touches.length === 0) return;
            var curX = e.touches[0].clientX;
            var deltaLogical = (curX - touchDragX) / Math.max(0.2, scale);
            jeep.x = Math.max(ROAD_LEFT - 10, Math.min(ROAD_RIGHT + 10, jeep.x + deltaLogical));
            touchDragX = curX;
        }, { passive: true });
        canvas.addEventListener('touchend', function () { touchDragX = null; }, { passive: true });

        document.addEventListener('fullscreenchange', function () { setTimeout(resize, 80); });
    }

    // ------------------------------------------------------------
    // 12. ABRIR / CERRAR E INICIALIZACIÓN
    // ------------------------------------------------------------
    function openGame() {
        var ov = document.getElementById('persecucion-alberto-overlay');
        if (!ov) return;
        if (window.interruptBgMusic) window.interruptBgMusic();

        ov.classList.add('open');
        state = 'idle';
        isPaused = false;
        updatePauseBtn();

        resetRun();
        showScreen('pa-start-screen');

        setTimeout(function () {
            refreshAllProcessedSprites();
            resize();
            drawScene();
            updateHUD();
        }, 40);

        if (sndMusic && !isMuted) {
            sndMusic.currentTime = 0;
            sndMusic.play().catch(function () {});
        }
    }

    function closeGame() {
        var ov = document.getElementById('persecucion-alberto-overlay');
        if (ov) ov.classList.remove('open');
        if (aniFrame) cancelAnimationFrame(aniFrame);
        stopAllAudio();
        state = 'idle';
        isPaused = false;
        showScreen(null);

        if (window.releaseBgMusic) window.releaseBgMusic();

        var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
        if (isFs) {
            try {
                if (document.exitFullscreen) document.exitFullscreen().catch(function () {});
                else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
            } catch (e) {}
        }
    }

    function init() {
        injectStyles();
        initAudio();
        buildOverlay();
        loadAllImages(function () {
            if (state !== 'idle') drawScene();
        });

        window.addEventListener('resize', function () {
            var ov = document.getElementById('persecucion-alberto-overlay');
            if (ov && ov.classList.contains('open')) resize();
        });
    }

    window.openPersecucionAlberto = openGame;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
