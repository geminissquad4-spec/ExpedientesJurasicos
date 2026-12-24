// ============================================================
//  EXPEDIENTES JURÁSICOS — MISTERIOS EN LA ISLA
//  MINIJUEGO: ¡ATAQUE EN EL AVIARIO!
//  Inspirado en el clásico Galaga: Jackson, Laura, Samuel y Alex
//  cruzan el río del aviario en balsa mientras bandadas de
//  Cearadactylus se lanzan en picada. Jackson dispara ráfagas
//  de dardos tranquilizantes para evitar que se lleven a sus
//  3 compañeros (Laura, Samuel y Alex).
// ============================================================

(function () {
    'use strict';

    if (document.getElementById('ataque-aviario-overlay')) return;

    // ------------------------------------------------------------
    // 1. CONSTANTES DE DISEÑO (Arcade Galaga Layout)
    // ------------------------------------------------------------
    var LW = 1200;
    var LH = 676;

    // Área izquierda = río del aviario; derecha = tablero Galaga con vidas (retratos)
    var PLAY_W = 910;
    var PANEL_X = PLAY_W;
    var PANEL_W = LW - PLAY_W; // 290px

    // Perfil exacto del cauce azul del río en Rio_HD.jpg (96 muestras [izq, der] de 0..1)
    // Mantiene la balsa siempre navegando estrictamente dentro del agua del río
    var RIVER_BOUNDS = [
        [0.334, 0.707], [0.337, 0.717], [0.341, 0.728], [0.347, 0.739], [0.355, 0.752], [0.359, 0.760],
        [0.362, 0.779], [0.367, 0.778], [0.372, 0.777], [0.376, 0.777], [0.379, 0.777], [0.377, 0.759],
        [0.371, 0.756], [0.365, 0.749], [0.354, 0.738], [0.339, 0.725], [0.327, 0.714], [0.317, 0.706],
        [0.305, 0.699], [0.295, 0.692], [0.290, 0.685], [0.285, 0.677], [0.278, 0.667], [0.267, 0.655],
        [0.255, 0.646], [0.243, 0.639], [0.231, 0.634], [0.224, 0.631], [0.222, 0.627], [0.223, 0.623],
        [0.223, 0.619], [0.224, 0.618], [0.225, 0.620], [0.226, 0.625], [0.230, 0.633], [0.240, 0.642],
        [0.252, 0.650], [0.263, 0.663], [0.273, 0.675], [0.280, 0.685], [0.287, 0.696], [0.296, 0.705],
        [0.305, 0.709], [0.314, 0.713], [0.323, 0.718], [0.327, 0.724], [0.333, 0.733], [0.339, 0.744],
        [0.346, 0.756], [0.354, 0.767], [0.362, 0.775], [0.369, 0.778], [0.375, 0.778], [0.381, 0.777],
        [0.386, 0.777], [0.386, 0.777], [0.382, 0.775], [0.375, 0.772], [0.366, 0.766], [0.356, 0.754],
        [0.344, 0.742], [0.332, 0.731], [0.320, 0.723], [0.308, 0.716], [0.296, 0.710], [0.289, 0.702],
        [0.284, 0.692], [0.278, 0.681], [0.268, 0.668], [0.257, 0.656], [0.245, 0.646], [0.233, 0.637],
        [0.223, 0.629], [0.220, 0.623], [0.220, 0.617], [0.221, 0.611], [0.222, 0.606], [0.222, 0.602],
        [0.223, 0.605], [0.225, 0.611], [0.229, 0.618], [0.239, 0.627], [0.251, 0.639], [0.263, 0.648],
        [0.274, 0.658], [0.281, 0.670], [0.286, 0.680], [0.292, 0.685], [0.298, 0.687], [0.306, 0.687],
        [0.316, 0.686], [0.322, 0.687], [0.327, 0.688], [0.330, 0.692], [0.330, 0.697], [0.329, 0.702]
    ];

    function getRiverTileHeight() {
        if (imgs.rio && imgs.rio.complete && imgs.rio.naturalWidth > 0) {
            return Math.round(imgs.rio.naturalHeight * (PLAY_W / imgs.rio.naturalWidth));
        }
        return 1498;
    }

    function getRiverBoundsAtCanvasY(canvasY) {
        var tileH = getRiverTileHeight();
        var off = ((riverScrollY % tileH) + tileH) % tileH;
        var imgY = ((canvasY - off) % tileH + tileH) % tileH;
        var n = RIVER_BOUNDS.length;
        var f = (imgY / tileH) * n;
        var i0 = Math.floor(f) % n;
        var i1 = (i0 + 1) % n;
        var t = f - Math.floor(f);
        var lRatio = RIVER_BOUNDS[i0][0] * (1 - t) + RIVER_BOUNDS[i1][0] * t;
        var rRatio = RIVER_BOUNDS[i0][1] * (1 - t) + RIVER_BOUNDS[i1][1] * t;
        var pad = raft.w * 0.48;
        var minX = lRatio * PLAY_W + pad;
        var maxX = rRatio * PLAY_W - pad;
        if (minX > maxX) {
            var mid = (minX + maxX) * 0.5;
            minX = mid;
            maxX = mid;
        }
        return { minX: minX, maxX: maxX };
    }

    var ASSET_FOLDER = 'ATAQUE EN EL AVIARIO';

    // Recortes ajustados exactos (alpha > 25)
    var SPRITES = {
        balsa:    { sx: 860, sy: 50,  sw: 680,  sh: 1247 },
        ceara:    { sx: 140, sy: 24,  sw: 2120, sh: 1202 },
        jacksonB: { sx: 447, sy: 66,  sw: 425,  sh: 653  },
        lauraB:   { sx: 839, sy: 113, sw: 722,  sh: 1142 },
        samuelB:  { sx: 720, sy: 113, sw: 961,  sh: 1142 },
        alexB:    { sx: 720, sy: 113, sw: 961,  sh: 1142 },
        lauraA:   { sx: 300, sy: 1,   sw: 784,  sh: 763  },
        samuelA:  { sx: 446, sy: 1,   sw: 1120, sh: 1113 },
        alexA:    { sx: 448, sy: 3,   sw: 1118, sh: 1111 }
    };

    // Definición de las 5 parvadas (oleadas estilo Galaga; Fases 4 y 5 con dificultad aumentada)
    var WAVES = [
        { num: 1, name: 'PARVADA 1 — EXPLORADORES DEL DOMO',    count: 8,  alphas: 0,  alphaHp: 2, diveRate: 2.30, diveSpeed: 280, maxDiving: 2, doubleDive: 0.00, trackStrength: 1.6, swaySpeed: 1.65 },
        { num: 2, name: 'PARVADA 2 — BANDADA DEL CAÑÓN',        count: 11, alphas: 1,  alphaHp: 2, diveRate: 1.90, diveSpeed: 310, maxDiving: 2, doubleDive: 0.00, trackStrength: 1.7, swaySpeed: 1.75 },
        { num: 3, name: 'PARVADA 3 — CAZADORES EN PICADA',      count: 14, alphas: 2,  alphaHp: 2, diveRate: 1.60, diveSpeed: 340, maxDiving: 3, doubleDive: 0.10, trackStrength: 1.9, swaySpeed: 1.85 },
        { num: 4, name: 'PARVADA 4 — TORMENTA DE ALAS',         count: 20, alphas: 6,  alphaHp: 2, diveRate: 0.85, diveSpeed: 445, maxDiving: 4, doubleDive: 0.35, trackStrength: 2.7, swaySpeed: 2.15 },
        { num: 5, name: 'PARVADA 5 — BANDADA ALFA DEL AVIARIO', count: 26, alphas: 10, alphaHp: 3, diveRate: 0.62, diveSpeed: 510, maxDiving: 5, doubleDive: 0.55, trackStrength: 3.4, swaySpeed: 2.45 }
    ];

    // ------------------------------------------------------------
    // 2. ESTADO DEL JUEGO
    // ------------------------------------------------------------
    var state = 'idle'; // idle | playing | won | lost
    var isPaused = false;
    var isMuted = false;
    var aniFrame = null;
    var lastTime = 0;

    var currentWaveIdx = 0;
    var waveBannerTimer = 0;
    var waveBannerText = '';
    var nextWaveDelay = 0;
    var diveTimer = 2.0;

    var score = 0;
    var sedatedCount = 0;
    var combo = 0;
    var elapsedTime = 0;
    var riverScrollY = 0;

    // Balsa y Tripulación
    // Orden en la balsa:
    //   Adelante (izquierda -> derecha): Jackson (izq), Laura (der)
    //   Atrás    (izquierda -> derecha): Samuel (izq),  Alex (der)
    var raft = {
        x: PLAY_W * 0.5,
        y: LH - 110,
        w: 98,
        h: 176,
        speed: 365,
        tilt: 0,
        invulnTimer: 0,
        muzzleFlash: 0,
        burstQueue: 0,
        burstShotTimer: 0,
        burstCooldown: 0
    };

    // Las 3 vidas son Laura, Samuel y Alex (Jackson pilota y dispara)
    var companions = [];

    // Entidades activas
    var cearas = [];        // Cearadactylus de la parvada actual + secuestradores huyendo
    var darts = [];         // Dardos tranquilizantes disparados por Jackson
    var particles = [];
    var floatingTexts = [];
    var shakeTimer = 0;
    var shakeMag = 0;

    // Alerta de secuestro con retrato circular (Samuel A, Laura A, Alex A)
    var abductionAlert = null; // { key, name, timer, maxTimer }

    // Controles
    var keys = { left: false, right: false, fire: false };
    var touchDragX = null;

    // Canvas y sprites generados
    var canvas, ctx, stage;
    var scale = 1;
    var jacksonCanvas = null; // Sprite pixel-art top-down de Jackson con gorra roja y rifle tranquilizante

    // Imágenes y Audio
    var imgs = {
        rio:      new Image(),
        balsa:    new Image(),
        ceara:    new Image(),
        jacksonB: new Image(),
        lauraB:   new Image(),
        samuelB:  new Image(),
        alexB:    new Image(),
        lauraA:   new Image(),
        samuelA:  new Image(),
        alexA:    new Image()
    };

    var sndMusic = null;
    var sndCeara = null;
    var audioCtx = null;

    // ------------------------------------------------------------
    // 3. CARGA RESILIENTE DE RECURSOS Y SPRITE PIXEL-ART DE JACKSON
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

    function loadResilientImage(img, filename, onDone) {
        var list = assetCandidates(filename);
        var idx = 0;
        var finished = false;
        function done() {
            if (!finished) {
                finished = true;
                if (onDone) onDone(img);
            }
        }
        img.onload = done;
        img.onerror = function () {
            idx++;
            if (idx < list.length) {
                img.src = list[idx];
            } else {
                console.warn('[AtaqueAviario] No se pudo cargar:', filename);
                done();
            }
        };
        img.src = list[0];
    }

    // Genera un sprite pixel-art top-down (vista trasera) de Jackson con gorra roja,
    // camisa caqui con hombreras cafés y rifle de dardos tranquilizantes apuntando al frente,
    // igualando exactamente el estilo de Laura B, Samuel B y Alex B.
    function buildJacksonSprite() {
        var c = document.createElement('canvas');
        c.width = 48;
        c.height = 64;
        var g = c.getContext('2d');
        g.imageSmoothingEnabled = false;

        function px(x, y, w, h, col) {
            g.fillStyle = col;
            g.fillRect(x, y, w, h);
        }

        // Rifle de dardos tranquilizantes (sobresaliendo hacia arriba por su lado derecho)
        px(32, 2, 4, 24, '#111618');      // Borde negro cañón
        px(33, 3, 2, 22, '#4a5d66');      // Cañón metálico
        px(32, 5, 4, 4, '#00f5ff');       // Cámara de dardo tranquilizante brillante
        px(31, 22, 6, 8, '#5c3a21');      // Culata madera

        // Botas y piernas (pantalón verde oliva)
        px(13, 50, 8, 10, '#141414');
        px(14, 51, 6, 8, '#4a3525');
        px(25, 50, 8, 10, '#141414');
        px(26, 51, 6, 8, '#4a3525');
        px(14, 44, 18, 8, '#141414');
        px(15, 45, 7, 6, '#566844');
        px(24, 45, 7, 6, '#566844');

        // Torso camisa caqui con parche hombrera café y cinturón táctico
        px(10, 24, 26, 22, '#141414');    // Contorno negro
        px(12, 26, 22, 18, '#b59d6d');    // Camisa beige/caqui
        px(12, 26, 22, 5, '#7a5234');     // Hombreras cafés (como en la portada)
        px(12, 40, 22, 4, '#2a2622');     // Cinturón táctico
        px(16, 31, 14, 9, '#9e8557');     // Detalle espalda / mochila baja

        // Brazo izquierdo sujetando la balsa y brazo derecho sosteniendo el rifle
        px(6, 27, 6, 14, '#141414');
        px(7, 28, 4, 10, '#d89b6e');      // Piel brazo izquierdo
        px(34, 24, 7, 15, '#141414');
        px(35, 25, 5, 11, '#d89b6e');     // Brazo derecho en el rifle

        // Cabeza, cabello rubio/castaño atrás y gorra roja (igual que Jackson en la portada)
        px(14, 10, 18, 17, '#141414');    // Contorno cabeza
        px(15, 21, 16, 5, '#a67b45');     // Cabello castaño-rubio bajo la gorra
        px(15, 11, 16, 11, '#b8252a');    // Gorra roja
        px(17, 12, 12, 5, '#d9383a');     // Brillo superior gorra
        px(16, 9, 14, 3, '#8c1b1f');      // Visera apuntando hacia adelante (arriba)

        jacksonCanvas = c;
        if (!imgs.jacksonB || !imgs.jacksonB.complete || imgs.jacksonB.naturalWidth === 0) {
            var el = document.getElementById('aa-inst-jackson');
            if (el && !el.getAttribute('src')) el.src = c.toDataURL('image/png');
        }
    }

    function buildCroppedThumb(img, sp, elId) {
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
            var el = document.getElementById(elId);
            if (el) el.src = c.toDataURL('image/png');
        } catch (e) {}
    }

    function refreshAllThumbs() {
        buildCroppedThumb(imgs.balsa, SPRITES.balsa, 'aa-inst-balsa');
        buildCroppedThumb(imgs.jacksonB, SPRITES.jacksonB, 'aa-inst-jackson');
        buildCroppedThumb(imgs.ceara, SPRITES.ceara, 'aa-inst-ceara');
        buildCroppedThumb(imgs.lauraA, SPRITES.lauraA, 'aa-inst-lives');
    }

    function loadAllImages(cb) {
        var keysList = Object.keys(imgs);
        var loaded = 0;
        function oneDone() {
            if (++loaded >= keysList.length) {
                refreshAllThumbs();
                if (cb) cb();
            }
        }
        // Cargar Rio_HD.jpg en alta calidad (con respaldo automático a Rio.jpg)
        (function loadRiverHD() {
            var candidates = assetCandidates('Rio_HD.jpg').concat(assetCandidates('Rio.jpg'));
            var idx = 0;
            var finished = false;
            function done() {
                if (!finished) { finished = true; oneDone(); }
            }
            imgs.rio.onload = done;
            imgs.rio.onerror = function () {
                idx++;
                if (idx < candidates.length) imgs.rio.src = candidates[idx];
                else done();
            };
            imgs.rio.src = candidates[0];
        })();
        loadResilientImage(imgs.balsa,    'Balsa.png',               function (im) { buildCroppedThumb(im, SPRITES.balsa, 'aa-inst-balsa'); oneDone(); });
        loadResilientImage(imgs.ceara,    'Cearadactylus model.png', function (im) { buildCroppedThumb(im, SPRITES.ceara, 'aa-inst-ceara'); oneDone(); });
        loadResilientImage(imgs.jacksonB, 'Jackson B.png',           function (im) { buildCroppedThumb(im, SPRITES.jacksonB, 'aa-inst-jackson'); oneDone(); });
        loadResilientImage(imgs.lauraB,   'Laura B.png',             oneDone);
        loadResilientImage(imgs.samuelB, 'Samuel B.png',            oneDone);
        loadResilientImage(imgs.alexB,   'Alex B.png',              oneDone);
        loadResilientImage(imgs.lauraA,  'Laura A.png',             function (im) { buildCroppedThumb(im, SPRITES.lauraA, 'aa-inst-lives'); oneDone(); });
        loadResilientImage(imgs.samuelA, 'Samuel A.png',            oneDone);
        loadResilientImage(imgs.alexA,   'Alex A.png',              oneDone);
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
        sndMusic = createResilientAudio('JP THEME.mp4', true, 0.42);
        sndCeara = createResilientAudio('Cearadactylus SFX.mp4', false, 0.85);
    }

    function playCearaSFX(vol) {
        if (isMuted || !sndCeara) return;
        try {
            sndCeara.volume = typeof vol === 'number' ? vol : 0.85;
            sndCeara.currentTime = 0;
            sndCeara.play().catch(function () {});
        } catch (e) {}
    }

    function stopAllAudio() {
        [sndMusic, sndCeara].forEach(function (a) {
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
            if (f2 && f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(30, f2), ac.currentTime + dur);
            g.gain.setValueAtTime(vol || 0.1, ac.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
            osc.connect(g);
            g.connect(ac.destination);
            osc.start();
            osc.stop(ac.currentTime + dur);
        } catch (e) {}
    }

    function sfxDart() {
        playTone('triangle', 980, 320, 0.065, 0.09);
    }

    function sfxHitCeara(killed) {
        if (killed) {
            playTone('square', 420, 880, 0.09, 0.11);
        } else {
            playTone('sine', 520, 380, 0.07, 0.09);
        }
    }

    function sfxAbduct() {
        playTone('sawtooth', 320, 95, 0.42, 0.18);
        playCearaSFX(0.95);
    }

    function sfxVictory() {
        [523, 659, 784, 1046].forEach(function (f, i) {
            setTimeout(function () { playTone('square', f, f * 1.02, 0.16, 0.12); }, i * 115);
        });
    }

    // ------------------------------------------------------------
    // 4. ESTILOS CSS
    // ------------------------------------------------------------
    function injectStyles() {
        if (document.getElementById('ataque-aviario-styles')) return;
        var st = document.createElement('style');
        st.id = 'ataque-aviario-styles';
        st.textContent = [
            '#ataque-aviario-overlay {',
            '    position: fixed; inset: 0; z-index: 100000;',
            '    background: #040b0e; backdrop-filter: blur(10px);',
            '    display: none; flex-direction: column;',
            '    font-family: "Share Tech Mono", monospace; color: #eee;',
            '    user-select: none; -webkit-user-select: none;',
            '}',
            '#ataque-aviario-overlay.open { display: flex; animation: aa-fade 0.25s ease-out; }',
            '@keyframes aa-fade { from { opacity: 0; } to { opacity: 1; } }',
            '',
            '#aa-header {',
            '    flex-shrink: 0; display: flex; align-items: center; justify-content: space-between;',
            '    padding: 0.42rem 0.9rem; background: rgba(6, 18, 22, 0.96);',
            '    border-bottom: 2px solid rgba(0, 210, 211, 0.5);',
            '    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.85); z-index: 20;',
            '    gap: 0.5rem; flex-wrap: wrap; box-sizing: border-box;',
            '}',
            '#aa-header-left { display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; }',
            '#aa-title {',
            '    font-family: "Orbitron", monospace; font-size: 0.9rem; font-weight: 900;',
            '    color: #00e5ff; letter-spacing: 1.4px; text-transform: uppercase; white-space: nowrap;',
            '    text-shadow: 0 0 10px rgba(0, 229, 255, 0.45);',
            '}',
            '.aa-pill {',
            '    display: inline-flex; align-items: center; gap: 0.35rem;',
            '    padding: 0.2rem 0.55rem; border-radius: 4px; font-size: 0.76rem; font-weight: 700;',
            '    background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.2);',
            '    white-space: nowrap;',
            '}',
            '#aa-wave-pill { color: #ffd166; border-color: rgba(255, 209, 102, 0.5); background: rgba(255, 209, 102, 0.12); }',
            '#aa-lives-pill { color: #55efc4; border-color: rgba(46, 204, 113, 0.5); background: rgba(46, 204, 113, 0.12); }',
            '#aa-lives-pill.danger { color: #ff6b6b; border-color: #ff4757; background: rgba(231, 76, 60, 0.22); }',
            '#aa-score-pill { color: #00e5ff; border-color: rgba(0, 229, 255, 0.45); background: rgba(0, 229, 255, 0.12); }',
            '',
            '#aa-header-actions { display: flex; align-items: center; gap: 6px; margin-left: auto; flex-shrink: 0; }',
            '.aa-hdr-btn {',
            '    background: rgba(6, 24, 30, 0.88); border: 1.5px solid #00d2d3; color: #00d2d3;',
            '    font-family: "Share Tech Mono", monospace; font-size: 0.74rem; font-weight: 700;',
            '    padding: 0.28rem 0.62rem; border-radius: 4px; cursor: pointer; height: 30px;',
            '    display: inline-flex; align-items: center; justify-content: center; gap: 4px;',
            '    text-transform: uppercase; transition: all 0.2s ease; white-space: nowrap;',
            '    touch-action: manipulation; box-sizing: border-box;',
            '}',
            '.aa-hdr-btn:hover { background: rgba(0, 210, 211, 0.28); color: #fff; }',
            '.aa-hdr-btn-danger { border-color: #ff4757; color: #ff4757; background: rgba(255, 71, 87, 0.14); }',
            '.aa-hdr-btn-danger:hover { background: #ff4757; color: #fff; }',
            '',
            '#aa-canvas-wrap {',
            '    flex: 1; position: relative; display: flex; align-items: center; justify-content: center;',
            '    overflow: hidden; background: radial-gradient(circle at center, #0c1f24 0%, #03080a 100%);',
            '    min-height: 0;',
            '}',
            '#aa-canvas-stage {',
            '    position: relative; overflow: hidden;',
            '    box-shadow: 0 0 38px rgba(0, 0, 0, 0.95);',
            '    border: 2px solid rgba(0, 210, 211, 0.45); border-radius: 6px;',
            '}',
            '#aa-canvas { display: block; touch-action: none; }',
            '',
            '#aa-status-bar {',
            '    flex-shrink: 0; display: flex; align-items: center; justify-content: space-between;',
            '    padding: 0.4rem 1rem; background: rgba(6, 18, 22, 0.96);',
            '    border-top: 1px solid rgba(0, 210, 211, 0.4); font-size: 0.78rem;',
            '    gap: 0.8rem; flex-wrap: wrap; z-index: 15;',
            '}',
            '#aa-mission-text { color: #55efc4; font-weight: 700; letter-spacing: 0.5px; }',
            '#aa-tip-text { color: #9ec8cc; font-size: 0.76rem; }',
            '',
            '/* Controles táctiles móvil */',
            '#aa-touch-controls {',
            '    display: none; position: absolute; bottom: 14px; left: 14px; right: 14px;',
            '    justify-content: space-between; align-items: flex-end; pointer-events: none; z-index: 22;',
            '}',
            '.aa-touch-group { display: flex; gap: 10px; pointer-events: auto; }',
            '.aa-tbtn {',
            '    min-width: 58px; height: 54px; padding: 0 12px; border-radius: 10px;',
            '    background: rgba(8, 24, 30, 0.82); border: 2px solid rgba(0, 229, 255, 0.75);',
            '    color: #00e5ff; font-family: "Orbitron", monospace; font-size: 1.05rem; font-weight: 900;',
            '    display: flex; align-items: center; justify-content: center;',
            '    touch-action: none; cursor: pointer; backdrop-filter: blur(4px);',
            '}',
            '.aa-tbtn:active, .aa-tbtn.active { background: rgba(0, 229, 255, 0.45); color: #fff; transform: scale(0.94); }',
            '@media (pointer: coarse), (max-width: 900px) {',
            '    #aa-touch-controls { display: flex; }',
            '    #aa-title { font-size: 0.78rem; }',
            '    #aa-tip-text { display: none; }',
            '}',
            '',
            '/* Pantallas modales internas */',
            '.aa-screen {',
            '    position: absolute; inset: 0; z-index: 30;',
            '    display: none; flex-direction: column; align-items: center; justify-content: center;',
            '    text-align: center; background: rgba(4, 12, 16, 0.91); backdrop-filter: blur(8px);',
            '    padding: 1.2rem; box-sizing: border-box; overflow-y: auto;',
            '}',
            '.aa-screen.show { display: flex; animation: aa-pop 0.25s ease-out; }',
            '@keyframes aa-pop { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }',
            '.aa-screen-title {',
            '    font-family: "Orbitron", monospace; font-size: clamp(1.3rem, 3.5vw, 2.15rem);',
            '    font-weight: 900; letter-spacing: 2.2px; text-transform: uppercase; margin-bottom: 0.5rem;',
            '}',
            '.aa-screen-sub {',
            '    font-size: clamp(0.76rem, 1.6vw, 0.92rem); color: #cde2e6;',
            '    max-width: 670px; line-height: 1.55; margin-bottom: 1.1rem;',
            '}',
            '.aa-instruct-grid {',
            '    display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));',
            '    gap: 0.7rem; width: 100%; max-width: 680px; margin-bottom: 1.2rem;',
            '}',
            '.aa-inst-card {',
            '    background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(0, 210, 211, 0.35);',
            '    border-radius: 6px; padding: 0.65rem 0.6rem; display: flex; flex-direction: column;',
            '    align-items: center; gap: 0.3rem; font-size: 0.73rem; color: #ddd;',
            '}',
            '.aa-inst-card img { width: 58px; height: 58px; object-fit: contain; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.7)); }',
            '.aa-inst-card strong { color: #00e5ff; font-family: "Orbitron", monospace; font-size: 0.71rem; }',
            '.aa-btn-row { display: flex; gap: 0.75rem; flex-wrap: wrap; justify-content: center; }',
            '.aa-btn {',
            '    font-family: "Orbitron", monospace; font-size: 0.84rem; font-weight: 800;',
            '    letter-spacing: 1.4px; text-transform: uppercase; padding: 0.75rem 1.8rem;',
            '    border-radius: 5px; cursor: pointer; border: none; transition: all 0.2s ease;',
            '    display: inline-flex; align-items: center; justify-content: center; gap: 0.45rem;',
            '}',
            '.aa-btn-primary { background: linear-gradient(135deg, #00d2d3, #0984e3); color: #03151c; box-shadow: 0 0 20px rgba(0, 210, 211, 0.55); }',
            '.aa-btn-primary:hover { background: linear-gradient(135deg, #55efc4, #00d2d3); transform: translateY(-2px); box-shadow: 0 0 30px rgba(85, 239, 196, 0.85); }',
            '.aa-btn-secondary { background: transparent; border: 1.5px solid #00d2d3; color: #00d2d3; }',
            '.aa-btn-secondary:hover { background: rgba(0, 210, 211, 0.22); color: #fff; }'
        ].join('\n');
        document.head.appendChild(st);
    }

    // ------------------------------------------------------------
    // 5. CONSTRUCCIÓN DEL DOM DEL OVERLAY
    // ------------------------------------------------------------
    function buildOverlay() {
        var ov = document.createElement('div');
        ov.id = 'ataque-aviario-overlay';
        ov.innerHTML = [
            '<div id="aa-header">',
            '  <div id="aa-header-left">',
            '    <div id="aa-title">🦅 ¡ATAQUE EN EL AVIARIO!</div>',
            '    <div class="aa-pill" id="aa-wave-pill">PARVADA 1 / ' + WAVES.length + '</div>',
            '    <div class="aa-pill" id="aa-lives-pill">👥 TRIPULACIÓN: 3 / 3</div>',
            '    <div class="aa-pill" id="aa-score-pill">🎯 0 PTS</div>',
            '  </div>',
            '  <div id="aa-header-actions">',
            '    <button class="aa-hdr-btn" id="aa-fs-btn">⛶ PANTALLA</button>',
            '    <button class="aa-hdr-btn" id="aa-mute-btn">🔊 AUDIO</button>',
            '    <button class="aa-hdr-btn" id="aa-pause-btn">⏸ PAUSA</button>',
            '    <button class="aa-hdr-btn aa-hdr-btn-danger" id="aa-close-btn">✕ SALIR</button>',
            '  </div>',
            '</div>',

            '<div id="aa-canvas-wrap">',
            '  <div id="aa-canvas-stage">',
            '    <canvas id="aa-canvas" width="' + LW + '" height="' + LH + '"></canvas>',

            '    <!-- Controles táctiles móvil -->',
            '    <div id="aa-touch-controls">',
            '      <div class="aa-touch-group">',
            '        <button class="aa-tbtn" id="aa-btn-left" aria-label="Izquierda">◄</button>',
            '        <button class="aa-tbtn" id="aa-btn-right" aria-label="Derecha">►</button>',
            '      </div>',
            '      <div class="aa-touch-group">',
            '        <button class="aa-tbtn" id="aa-btn-fire" aria-label="Disparar Ráfaga">🎯 RÁFAGA</button>',
            '      </div>',
            '    </div>',

            '    <!-- Pantalla de Inicio -->',
            '    <div class="aa-screen show" id="aa-start-screen">',
            '      <div class="aa-screen-title" style="color:#00e5ff;">🦅 ¡ATAQUE EN EL AVIARIO!</div>',
            '      <div class="aa-screen-sub">',
            '        Inspirado en <strong style="color:#ffd166;">Galaga</strong>: <strong style="color:#55efc4;">Jackson, Laura, Samuel y Alex</strong> cruzan el río del aviario en balsa bajo el ataque de <strong style="color:#ff6b6b;">5 parvadas de Cearadactylus</strong>. Dispara ráfagas de dardos tranquilizantes y protege a tus 3 compañeros.',
            '      </div>',
            '      <div class="aa-instruct-grid">',
            '        <div class="aa-inst-card">',
            '          <img id="aa-inst-balsa" src="' + ASSET_FOLDER + '/Balsa.png" alt="Balsa" />',
            '          <strong>BALSA EN EL RÍO</strong>',
            '          <span>← / → (o A/D) navega por el río del aviario esquivando picadas</span>',
            '        </div>',
            '        <div class="aa-inst-card">',
            '          <img id="aa-inst-jackson" src="' + ASSET_FOLDER + '/Jackson B.png" alt="Jackson" />',
            '          <strong>RÁFAGAS DE DARDOS</strong>',
            '          <span>Espacio / ↑ / W / Clic para disparar ráfagas tranquilizantes</span>',
            '        </div>',
            '        <div class="aa-inst-card">',
            '          <img id="aa-inst-ceara" src="' + ASSET_FOLDER + '/Cearadactylus model.png" alt="Cearadactylus" />',
            '          <strong>5 PARVADAS GALAGA</strong>',
            '          <span>Formaciones en picada; los Alfa dorados resisten 2 dardos</span>',
            '        </div>',
            '        <div class="aa-inst-card">',
            '          <img id="aa-inst-lives" src="' + ASSET_FOLDER + '/Laura A.png" alt="Tripulación" />',
            '          <strong>3 VIDAS (EQUIPO)</strong>',
            '          <span>Laura, Samuel y Alex: si se llevan a los 3, pierdes la travesía</span>',
            '        </div>',
            '      </div>',
            '      <div class="aa-btn-row">',
            '        <button class="aa-btn aa-btn-primary" id="aa-start-btn">▶ CRUZAR EL AVIARIO</button>',
            '        <button class="aa-btn aa-btn-secondary" id="aa-start-fs-btn">⛶ PANTALLA COMPLETA</button>',
            '      </div>',
            '    </div>',

            '    <!-- Pantalla de Victoria -->',
            '    <div class="aa-screen" id="aa-win-screen">',
            '      <div class="aa-screen-title" style="color:#2ecc71;">🏆 ¡CRUZARON EL AVIARIO A SALVO!</div>',
            '      <div class="aa-screen-sub" id="aa-win-sub"></div>',
            '      <div class="aa-btn-row">',
            '        <button class="aa-btn aa-btn-primary" id="aa-win-replay-btn">↻ JUGAR DE NUEVO</button>',
            '        <button class="aa-btn aa-btn-secondary" id="aa-win-close-btn">✕ VOLVER A EXPEDIENTES</button>',
            '      </div>',
            '    </div>',

            '    <!-- Pantalla de Derrota -->',
            '    <div class="aa-screen" id="aa-lose-screen">',
            '      <div class="aa-screen-title" style="color:#ff6b6b;">🦅 ¡SE LLEVARON A TODA LA TRIPULACIÓN!</div>',
            '      <div class="aa-screen-sub" id="aa-lose-sub"></div>',
            '      <div class="aa-btn-row">',
            '        <button class="aa-btn aa-btn-primary" id="aa-retry-btn">↻ REINTENTAR TRAVESÍA</button>',
            '        <button class="aa-btn aa-btn-secondary" id="aa-lose-close-btn">✕ SALIR</button>',
            '      </div>',
            '    </div>',

            '    <!-- Pantalla de Pausa -->',
            '    <div class="aa-screen" id="aa-pause-screen">',
            '      <div class="aa-screen-title" style="color:#ffd166;">⏸ TRAVESÍA EN PAUSA</div>',
            '      <div class="aa-screen-sub">Las parvadas de Cearadactylus sobrevuelan el domo del aviario.</div>',
            '      <div class="aa-btn-row">',
            '        <button class="aa-btn aa-btn-primary" id="aa-resume-btn">▶ REANUDAR</button>',
            '        <button class="aa-btn aa-btn-secondary" id="aa-pause-restart-btn">↻ REINICIAR</button>',
            '      </div>',
            '    </div>',

            '  </div>',
            '</div>',

            '<div id="aa-status-bar">',
            '  <div id="aa-mission-text">OBJETIVO: Tranquiliza a las 5 parvadas de Cearadactylus y protege a Laura, Samuel y Alex.</div>',
            '  <div id="aa-tip-text">← / → (A/D) Mover Balsa · Espacio / ↑ / W / Clic: Ráfaga de Dardos · P: Pausa</div>',
            '</div>'
        ].join('\n');

        document.body.appendChild(ov);

        canvas = document.getElementById('aa-canvas');
        ctx = canvas.getContext('2d');
        stage = document.getElementById('aa-canvas-stage');

        bindEvents();
    }

    function showScreen(id) {
        ['aa-start-screen', 'aa-win-screen', 'aa-lose-screen', 'aa-pause-screen'].forEach(function (sid) {
            var el = document.getElementById(sid);
            if (el) el.classList.toggle('show', sid === id);
        });
    }

    // ------------------------------------------------------------
    // 6. INICIALIZACIÓN DE TRIPULACIÓN Y PARVADAS ESTILO GALAGA
    // ------------------------------------------------------------
    function resetRun() {
        currentWaveIdx = 0;
        score = 0;
        sedatedCount = 0;
        combo = 0;
        elapsedTime = 0;
        riverScrollY = 0;
        nextWaveDelay = 0;
        shakeTimer = 0;
        shakeMag = 0;
        abductionAlert = null;

        raft.x = PLAY_W * 0.5;
        raft.y = LH - 112;
        raft.tilt = 0;
        raft.invulnTimer = 0;
        raft.muzzleFlash = 0;
        raft.burstQueue = 0;
        raft.burstShotTimer = 0;
        raft.burstCooldown = 0;

        // Orden exacto en la balsa:
        // Adelante (izq -> der): Jackson (sx=-21, sy=-18), Laura (sx=+21, sy=-18)
        // Atrás    (izq -> der): Samuel  (sx=-21, sy=+30), Alex  (sx=+21, sy=+30)
        companions = [
            { id: 'laura',  name: 'LAURA',  bodyKey: 'lauraB',  faceKey: 'lauraA',  seatX:  21, seatY: -16, captured: false },
            { id: 'samuel', name: 'SAMUEL', bodyKey: 'samuelB', faceKey: 'samuelA', seatX: -21, seatY:  32, captured: false },
            { id: 'alex',   name: 'ALEX',   bodyKey: 'alexB',   faceKey: 'alexA',   seatX:  21, seatY:  32, captured: false }
        ];

        cearas = [];
        darts = [];
        particles = [];
        floatingTexts = [];

        keys.left = false;
        keys.right = false;
        keys.fire = false;

        spawnWave(0);
    }

    function aliveCompanionsCount() {
        var n = 0;
        for (var i = 0; i < companions.length; i++) {
            if (!companions[i].captured) n++;
        }
        return n;
    }

    // Genera una nueva parvada estilo Galaga con trayectorias curvas Bézier de entrada
    // y reproduce Cearadactylus SFX cada vez que aparece una nueva parvada!
    function spawnWave(waveIdx) {
        currentWaveIdx = waveIdx;
        var wDef = WAVES[waveIdx];
        waveBannerText = wDef.name;
        waveBannerTimer = 2.6;
        diveTimer = waveIdx >= 3 ? 1.35 : 2.2;

        // Reproducir Cearadactylus SFX al aparecer la nueva parvada
        playCearaSFX(0.88);

        var cols = wDef.count >= 20 ? 7 : Math.min(6, Math.ceil(wDef.count / 2));
        var rows = Math.ceil(wDef.count / cols);
        var spacingX = Math.min(66, 330 / Math.max(1, cols - 1));
        var startY = rows >= 4 ? 62 : 82;
        var rowGap = rows >= 4 ? 54 : 66;

        for (var i = 0; i < wDef.count; i++) {
            var r = Math.floor(i / cols);
            var c = i % cols;
            var rowCount = (r === rows - 1) ? (wDef.count - r * cols) : cols;
            var rowStartX = PLAY_W * 0.5 - ((rowCount - 1) * spacingX) * 0.5;
            var formX = rowStartX + c * spacingX;
            var formY = startY + r * rowGap;

            var fromLeft = (i % 2 === 0);
            var isAlpha = (i < wDef.alphas);
            var unitHp = isAlpha ? (wDef.alphaHp || 2) : 1;

            // Puntos de control Bézier para entrada elegante en arco estilo Galaga
            var p0x = fromLeft ? -80 : PLAY_W + 80;
            var p0y = 40 + (i % 4) * 55;
            var p1x = fromLeft ? PLAY_W * 0.78 : PLAY_W * 0.22;
            var p1y = 260 + (r * 35);
            var p2x = fromLeft ? PLAY_W * 0.26 : PLAY_W * 0.74;
            var p2y = formY + 95;

            cearas.push({
                id: i + '_' + waveIdx,
                isAlpha: isAlpha,
                hp: unitHp,
                maxHp: unitHp,
                w: isAlpha ? 98 : 82,
                h: isAlpha ? 56 : 47,
                x: p0x,
                y: p0y,
                angle: Math.PI, // Apunta hacia abajo inicialmente
                state: 'entering', // entering | formation | diving | returning | abducting | falling
                entryDelay: (waveIdx >= 3 ? 0.10 : 0.14) * i,
                entryT: 0,
                p0x: p0x, p0y: p0y,
                p1x: p1x, p1y: p1y,
                p2x: p2x, p2y: p2y,
                baseFormX: formX,
                baseFormY: formY,
                diveT: 0,
                diveStartX: formX,
                diveStartY: formY,
                diveCtrlX: PLAY_W * 0.5,
                diveCtrlY: 320,
                diveTargetX: raft.x,
                diveTargetY: raft.y,
                wingPhase: Math.random() * 6.28,
                hurtFlash: 0,
                carriedCompanion: null,
                vx: 0, vy: 0
            });
        }
    }

    function evalBezier(t, p0, p1, p2, p3) {
        var u = 1 - t;
        return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
    }

    function addFloatingText(text, x, y, color) {
        floatingTexts.push({
            text: text,
            x: Math.max(100, Math.min(PLAY_W - 100, x)),
            y: Math.max(36, Math.min(LH - 28, y)),
            color: color || '#fff',
            life: 1.35,
            maxLife: 1.35
        });
    }

    function emitBurst(x, y, col1, col2, count, spd) {
        for (var i = 0; i < count; i++) {
            var a = Math.random() * Math.PI * 2;
            var v = (spd || 110) * (0.4 + Math.random() * 0.8);
            particles.push({
                x: x, y: y,
                vx: Math.cos(a) * v,
                vy: Math.sin(a) * v,
                r: 2.5 + Math.random() * 3.2,
                color: i % 2 === 0 ? col1 : col2,
                life: 0.35 + Math.random() * 0.35,
                maxLife: 0.7
            });
        }
    }

    // ------------------------------------------------------------
    // 7. LÓGICA PRINCIPAL DE JUEGO (RÁFAGAS, PICADAS Y SECUESTROS)
    // ------------------------------------------------------------
    function triggerBurstFire() {
        if (raft.burstCooldown > 0 || raft.burstQueue > 0) return;
        // Ráfaga de 3 dardos tranquilizantes rápidos disparados por Jackson
        raft.burstQueue = 3;
        raft.burstShotTimer = 0;
        raft.burstCooldown = 0.34;
    }

    function fireSingleDart() {
        // Sale del rifle de Jackson (adelante a la izquierda en la balsa)
        var muzzleX = raft.x - 24;
        var muzzleY = raft.y - 36;
        var spread = (raft.burstQueue === 2) ? 0 : (raft.burstQueue === 3 ? -18 : 18);
        darts.push({
            x: muzzleX,
            y: muzzleY,
            vx: spread,
            vy: -760,
            life: 1.3
        });
        raft.muzzleFlash = 0.08;
        sfxDart();
        particles.push({
            x: muzzleX, y: muzzleY - 4,
            vx: (Math.random() - 0.5) * 40,
            vy: -140,
            r: 4, color: '#00f5ff', life: 0.12, maxLife: 0.12
        });
    }

    function updateGame(dt) {
        elapsedTime += dt;
        riverScrollY += 165 * dt;

        if (waveBannerTimer > 0) waveBannerTimer = Math.max(0, waveBannerTimer - dt);
        if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
        if (raft.invulnTimer > 0) raft.invulnTimer = Math.max(0, raft.invulnTimer - dt);
        if (raft.muzzleFlash > 0) raft.muzzleFlash = Math.max(0, raft.muzzleFlash - dt);
        if (raft.burstCooldown > 0) raft.burstCooldown = Math.max(0, raft.burstCooldown - dt);

        if (abductionAlert) {
            abductionAlert.timer -= dt;
            if (abductionAlert.timer <= 0) abductionAlert = null;
        }

        // 1. Movimiento de la balsa estrictamente dentro del cauce azul del río
        var moveDir = 0;
        if (keys.left) moveDir -= 1;
        if (keys.right) moveDir += 1;
        raft.x += moveDir * raft.speed * dt;
        var rBounds = getRiverBoundsAtCanvasY(raft.y);
        if (raft.x < rBounds.minX) raft.x = rBounds.minX;
        if (raft.x > rBounds.maxX) raft.x = rBounds.maxX;

        var targetTilt = moveDir * 0.11;
        raft.tilt += (targetTilt - raft.tilt) * Math.min(1, dt * 11);

        // Espuma blanca del río detrás de la balsa
        if (Math.random() < 0.6) {
            particles.push({
                x: raft.x + (Math.random() - 0.5) * 64,
                y: raft.y + raft.h * 0.44,
                vx: (Math.random() - 0.5) * 28,
                vy: 120 + Math.random() * 60,
                r: 2.5 + Math.random() * 3.5,
                color: 'rgba(220, 248, 255, 0.75)',
                life: 0.35, maxLife: 0.35
            });
        }

        // 2. Sistema de ráfagas de dardos tranquilizantes de Jackson
        if (keys.fire) triggerBurstFire();
        if (raft.burstQueue > 0) {
            raft.burstShotTimer -= dt;
            if (raft.burstShotTimer <= 0) {
                fireSingleDart();
                raft.burstQueue--;
                raft.burstShotTimer = 0.068; // 68ms entre cada dardo de la ráfaga
            }
        }

        // 3. Actualizar dardos tranquilizantes
        for (var d = darts.length - 1; d >= 0; d--) {
            var dtObj = darts[d];
            dtObj.x += dtObj.vx * dt;
            dtObj.y += dtObj.vy * dt;
            dtObj.life -= dt;
            if (dtObj.y < -30 || dtObj.life <= 0) {
                darts.splice(d, 1);
            }
        }

        // 4. Ordenar picadas estilo Galaga
        var wDef = WAVES[currentWaveIdx];
        var activeDiving = 0;
        var formationPool = [];
        for (var ci = 0; ci < cearas.length; ci++) {
            var cItem = cearas[ci];
            if (cItem.state === 'diving') activeDiving++;
            else if (cItem.state === 'formation') formationPool.push(cItem);
        }

        function launchDiverFromPool(pool, offsetSpread) {
            if (pool.length === 0) return;
            var idx = Math.floor(Math.random() * pool.length);
            var attacker = pool.splice(idx, 1)[0];
            attacker.state = 'diving';
            attacker.diveT = 0;
            attacker.diveStartX = attacker.x;
            attacker.diveStartY = attacker.y;
            var swingSign = (attacker.x < PLAY_W * 0.5) ? 1 : -1;
            attacker.diveCtrlX = Math.max(80, Math.min(PLAY_W - 80, attacker.x + swingSign * (120 + Math.random() * 140)));
            attacker.diveCtrlY = attacker.y + 180;
            attacker.diveTargetX = raft.x + (offsetSpread || 0) + (Math.random() - 0.5) * 38;
            attacker.diveTargetY = raft.y - 6;
            activeDiving++;
        }

        if (formationPool.length > 0 && activeDiving < wDef.maxDiving) {
            diveTimer -= dt;
            if (diveTimer <= 0) {
                launchDiverFromPool(formationPool, 0);
                // En fases avanzadas (especialmente 4 y 5), pueden lanzarse 2 en picada coordinada
                if (formationPool.length > 0 && activeDiving < wDef.maxDiving && Math.random() < wDef.doubleDive) {
                    launchDiverFromPool(formationPool, Math.random() < 0.5 ? -42 : 42);
                }
                diveTimer = wDef.diveRate * (0.72 + Math.random() * 0.48);
            }
        }

        // Oscilación grupal clásica de Galaga en la formación superior (más ágil en fases 4 y 5)
        var swayX = Math.sin(elapsedTime * (wDef.swaySpeed || 1.65)) * 46;
        var swayY = Math.cos(elapsedTime * ((wDef.swaySpeed || 1.65) * 1.25)) * 10;

        // 5. Actualizar cada Cearadactylus
        var combatAlive = 0;
        for (var i = cearas.length - 1; i >= 0; i--) {
            var c = cearas[i];
            c.wingPhase += dt * (c.state === 'diving' ? 16 : 9);
            if (c.hurtFlash > 0) c.hurtFlash = Math.max(0, c.hurtFlash - dt);

            var prevX = c.x;
            var prevY = c.y;

            if (c.state === 'entering') {
                combatAlive++;
                if (c.entryDelay > 0) {
                    c.entryDelay -= dt;
                    continue;
                }
                c.entryT += dt * 0.62;
                var targetFX = c.baseFormX + swayX;
                var targetFY = c.baseFormY + swayY;
                if (c.entryT >= 1) {
                    c.x = targetFX;
                    c.y = targetFY;
                    c.state = 'formation';
                    c.angle = Math.PI; // Mirando abajo hacia la balsa
                } else {
                    c.x = evalBezier(c.entryT, c.p0x, c.p1x, c.p2x, targetFX);
                    c.y = evalBezier(c.entryT, c.p0y, c.p1y, c.p2y, targetFY);
                    c.angle = Math.atan2(c.y - prevY, c.x - prevX) + Math.PI * 0.5;
                }
            } else if (c.state === 'formation') {
                combatAlive++;
                c.x = c.baseFormX + swayX;
                c.y = c.baseFormY + swayY;
                c.angle = Math.PI + Math.sin(elapsedTime * 2.2 + c.wingPhase) * 0.08;
            } else if (c.state === 'diving') {
                combatAlive++;
                var speedFactor = (wDef.diveSpeed / 640);
                c.diveT += dt * speedFactor;

                // Sigue el movimiento de la balsa durante la picada (más agresivo en fases 4 y 5)
                if (c.diveT < (currentWaveIdx >= 3 ? 0.68 : 0.55)) {
                    c.diveTargetX += (raft.x - c.diveTargetX) * Math.min(1, dt * (wDef.trackStrength || 1.6));
                }

                // Trayectoria cuadrática/cúbica hacia la balsa y luego sale por abajo para regresar arriba
                var t = c.diveT;
                if (t <= 1.0) {
                    var u = 1 - t;
                    c.x = u * u * c.diveStartX + 2 * u * t * c.diveCtrlX + t * t * c.diveTargetX;
                    c.y = u * u * c.diveStartY + 2 * u * t * c.diveCtrlY + t * t * c.diveTargetY;
                } else {
                    // Continúa saliendo por abajo si falló el ataque
                    c.y += wDef.diveSpeed * 1.15 * dt;
                    c.x += Math.sin(t * 5) * 80 * dt;
                }
                c.angle = Math.atan2(c.y - prevY, c.x - prevX) + Math.PI * 0.5;

                // ¿Alcanzó la balsa? -> ¡SE LLEVA A UN PERSONAJE!
                var distToRaft = Math.hypot(c.x - raft.x, c.y - raft.y);
                if (distToRaft < 58 && raft.invulnTimer <= 0) {
                    var victim = abductCompanionFromRaft();
                    if (victim) {
                        c.state = 'abducting';
                        c.carriedCompanion = victim;
                        c.vx = (c.x < PLAY_W * 0.5) ? -65 : 65;
                        c.vy = -255;
                        c.angle = 0; // Vuela hacia arriba cargando al personaje
                        continue;
                    }
                }

                // Si pasó por debajo de la pantalla sin chocar, vuelve por arriba a su formación
                if (c.y > LH + 70) {
                    c.y = -60;
                    c.x = c.baseFormX + swayX;
                    c.state = 'returning';
                }
            } else if (c.state === 'returning') {
                combatAlive++;
                var tx = c.baseFormX + swayX;
                var ty = c.baseFormY + swayY;
                var dx = tx - c.x;
                var dy = ty - c.y;
                var dist = Math.hypot(dx, dy);
                if (dist < 10) {
                    c.x = tx;
                    c.y = ty;
                    c.state = 'formation';
                    c.angle = Math.PI;
                } else {
                    c.x += (dx / dist) * 260 * dt;
                    c.y += (dy / dist) * 260 * dt;
                    c.angle = Math.atan2(dy, dx) + Math.PI * 0.5;
                }
            } else if (c.state === 'abducting') {
                // Vuela hacia arriba llevándose al personaje secuestrado en sus garras!
                c.x += c.vx * dt;
                c.y += c.vy * dt;
                c.angle = Math.atan2(c.vy, c.vx) + Math.PI * 0.5;
                if (c.y < -120) {
                    cearas.splice(i, 1);
                }
                continue;
            } else if (c.state === 'falling') {
                // Tranquilizado: cae girando suavemente hacia el río
                c.x += c.vx * dt;
                c.y += c.vy * dt;
                c.vy += 320 * dt;
                c.angle += 7 * dt;
                if (c.y > LH + 70) {
                    cearas.splice(i, 1);
                }
                continue;
            }

            // Colisión con dardos tranquilizantes de Jackson
            if (c.state !== 'abducting' && c.state !== 'falling') {
                for (var di = darts.length - 1; di >= 0; di--) {
                    var dr = darts[di];
                    if (Math.abs(dr.x - c.x) < c.w * 0.44 && Math.abs(dr.y - c.y) < c.h * 0.48) {
                        darts.splice(di, 1);
                        c.hp--;
                        c.hurtFlash = 0.16;

                        if (c.hp <= 0) {
                            c.state = 'falling';
                            c.vx = (Math.random() - 0.5) * 140;
                            c.vy = 90;
                            sedatedCount++;
                            combo++;
                            var pts = (c.isAlpha ? 250 : 100) + Math.min(150, combo * 10);
                            score += pts;
                            sfxHitCeara(true);
                            emitBurst(c.x, c.y, '#00f5ff', '#55efc4', 14, 130);
                            addFloatingText('💤 +' + pts, c.x, c.y - 16, c.isAlpha ? '#ffd166' : '#55efc4');
                        } else {
                            sfxHitCeara(false);
                            emitBurst(dr.x, dr.y, '#ffd166', '#00f5ff', 8, 95);
                            addFloatingText('¡ALFA IMPACTADO!', c.x, c.y - 22, '#ffd166');
                        }
                        break;
                    }
                }
            }
        }

        // 6. Actualizar partículas y textos
        for (var p = particles.length - 1; p >= 0; p--) {
            var pt = particles[p];
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.life -= dt;
            if (pt.life <= 0) particles.splice(p, 1);
        }
        for (var ftIdx = floatingTexts.length - 1; ftIdx >= 0; ftIdx--) {
            var ft = floatingTexts[ftIdx];
            ft.y -= 32 * dt;
            ft.life -= dt;
            if (ft.life <= 0) floatingTexts.splice(ftIdx, 1);
        }

        // 7. Verificar fin de parvada -> Siguiente parvada o Victoria
        if (combatAlive === 0 && state === 'playing') {
            if (nextWaveDelay <= 0) {
                nextWaveDelay = 1.65;
            } else {
                nextWaveDelay -= dt;
                if (nextWaveDelay <= 0) {
                    if (currentWaveIdx < WAVES.length - 1) {
                        spawnWave(currentWaveIdx + 1);
                    } else {
                        score += aliveCompanionsCount() * 600;
                        updateHUD();
                        triggerWin();
                        return;
                    }
                }
            }
        }

        updateHUD();
    }

    function abductCompanionFromRaft() {
        var remaining = [];
        for (var i = 0; i < companions.length; i++) {
            if (!companions[i].captured) remaining.push(companions[i]);
        }
        if (remaining.length === 0) return null;

        // Toma un compañero que aún esté en la balsa (Laura, Samuel o Alex)
        var victim = remaining[Math.floor(Math.random() * remaining.length)];
        victim.captured = true;
        combo = 0;
        raft.invulnTimer = 2.0;
        shakeTimer = 0.45;
        shakeMag = 11;
        sfxAbduct();
        emitBurst(raft.x + victim.seatX, raft.y + victim.seatY, '#ff4757', '#ffd166', 20, 150);

        // Desplegar el círculo de su rostro (Laura A, Samuel A o Alex A)
        abductionAlert = {
            key: victim.faceKey,
            name: victim.name,
            timer: 2.7,
            maxTimer: 2.7
        };

        addFloatingText('🦅 ¡SE LLEVARON A ' + victim.name + '!', raft.x, raft.y - 75, '#ff4757');

        if (aliveCompanionsCount() <= 0) {
            // Breve pausa dramática para ver el retrato del último compañero capturado
            updateHUD();
            setTimeout(function () {
                if (state === 'playing') triggerLose();
            }, 950);
        }
        return victim;
    }

    // ------------------------------------------------------------
    // 8. RENDERIZADO DEL RÍO, BALSA, PERSONAJES, CEARADACTYLUS Y TABLERO
    // ------------------------------------------------------------
    function drawScene() {
        if (!ctx) return;
        ctx.save();

        // Área principal del aviario y río
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, PLAY_W, LH);
        ctx.clip();

        if (shakeTimer > 0) {
            var sx = (Math.random() - 0.5) * 2 * shakeMag * (shakeTimer / 0.45);
            var sy = (Math.random() - 0.5) * 2 * shakeMag * (shakeTimer / 0.45);
            ctx.translate(sx, sy);
        }

        drawScrollingRiver();
        drawParticles();
        drawRaftAndCrew();
        drawDarts();
        drawCearadactylusFlock();
        drawFloatingTexts();
        drawWaveBanner();
        drawAbductionCircleOverlay();

        ctx.restore();

        // Tablero lateral Galaga con las 3 vidas circulares (Laura A, Samuel A, Alex A)
        drawGalagaSidePanel();

        ctx.restore();
    }

    function drawScrollingRiver() {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        if (imgs.rio.complete && imgs.rio.naturalWidth > 0) {
            var tileH = getRiverTileHeight();
            var off = ((Math.floor(riverScrollY) % tileH) + tileH) % tileH;

            // Scroll vertical continuo y SIEMPRE DERECHO (sin invertir árboles ni orillas)
            ctx.drawImage(imgs.rio, 0, off - tileH, PLAY_W, tileH);
            ctx.drawImage(imgs.rio, 0, off, PLAY_W, tileH);
        } else {
            ctx.fillStyle = '#143828';
            ctx.fillRect(0, 0, PLAY_W, LH);
            ctx.fillStyle = '#1b85c9';
            ctx.fillRect(PLAY_W * 0.3, 0, PLAY_W * 0.4, LH);
        }

        // Neblina sutil del domo del aviario en la parte superior
        var mist = ctx.createLinearGradient(0, 0, 0, 120);
        mist.addColorStop(0, 'rgba(180, 235, 240, 0.16)');
        mist.addColorStop(1, 'rgba(180, 235, 240, 0)');
        ctx.fillStyle = mist;
        ctx.fillRect(0, 0, PLAY_W, 120);
        ctx.restore();
    }

    function drawRaftAndCrew() {
        var spBalsa = SPRITES.balsa;
        ctx.save();
        ctx.translate(raft.x, raft.y);
        ctx.rotate(raft.tilt);

        // Parpadeo breve de inmunidad tras ataque
        if (raft.invulnTimer > 0 && Math.floor(elapsedTime * 14) % 2 === 0) {
            ctx.globalAlpha = 0.65;
        }

        // Sombra en el agua + estela alrededor de la balsa
        ctx.fillStyle = 'rgba(0, 25, 45, 0.42)';
        ctx.beginPath();
        ctx.ellipse(5, 8, raft.w * 0.56, raft.h * 0.51, 0, 0, Math.PI * 2);
        ctx.fill();

        // 1. Balsa (Balsa.png)
        if (imgs.balsa.complete && imgs.balsa.naturalWidth > 0) {
            ctx.drawImage(imgs.balsa, spBalsa.sx, spBalsa.sy, spBalsa.sw, spBalsa.sh, -raft.w * 0.5, -raft.h * 0.5, raft.w, raft.h);
        } else {
            ctx.fillStyle = '#f1c40f';
            ctx.fillRect(-raft.w * 0.5, -raft.h * 0.5, raft.w, raft.h);
        }

        // 2. Personajes en la balsa en el ORDEN EXACTO pedido:
        //    ADELANTE (izq -> der): Jackson (-21, -16) y Laura (+21, -16)
        //    ATRÁS    (izq -> der): Samuel  (-21, +32) y Alex  (+21, +32)

        // Jackson (Jackson B.png — siempre al frente-izquierda disparando ráfagas)
        if (imgs.jacksonB.complete && imgs.jacksonB.naturalWidth > 0) {
            var jSp = SPRITES.jacksonB;
            var jh = 48;
            var jw = jh * (jSp.sw / jSp.sh);
            ctx.drawImage(imgs.jacksonB, jSp.sx, jSp.sy, jSp.sw, jSp.sh, -21 - jw * 0.5, -16 - jh * 0.5, jw, jh);
        } else if (jacksonCanvas) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(jacksonCanvas, -21 - 21, -16 - 28, 42, 56);
        }

        // Destello en la boca del rifle de Jackson al disparar
        if (raft.muzzleFlash > 0) {
            ctx.fillStyle = '#00f5ff';
            ctx.shadowColor = '#00f5ff';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.arc(-24, -38, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }

        // Laura (frente-derecha), Samuel (atrás-izquierda), Alex (atrás-derecha)
        for (var i = 0; i < companions.length; i++) {
            var comp = companions[i];
            if (comp.captured) continue;
            var img = imgs[comp.bodyKey];
            var sp = SPRITES[comp.bodyKey];
            if (img && img.complete && img.naturalWidth > 0) {
                var ch = 46;
                var cw = ch * (sp.sw / sp.sh);
                ctx.drawImage(img, sp.sx, sp.sy, sp.sw, sp.sh, comp.seatX - cw * 0.5, comp.seatY - ch * 0.5, cw, ch);
            }
        }

        ctx.restore();
    }

    function drawDarts() {
        ctx.save();
        for (var i = 0; i < darts.length; i++) {
            var d = darts[i];
            // Estela luminosa del dardo tranquilizante
            var grad = ctx.createLinearGradient(d.x, d.y, d.x, d.y + 24);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.35, '#00f5ff');
            grad.addColorStop(1, 'rgba(0, 245, 255, 0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x, d.y + 24);
            ctx.stroke();

            // Punta de aguja brillante
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(d.x, d.y, 3, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    function drawCearadactylusFlock() {
        var sp = SPRITES.ceara;
        for (var i = 0; i < cearas.length; i++) {
            var c = cearas[i];
            if (c.state === 'entering' && c.entryDelay > 0) continue;

            // Aleteo sutil horizontal
            var wingScaleX = 1 + Math.sin(c.wingPhase) * 0.08;

            ctx.save();
            ctx.translate(c.x, c.y);

            // Si lleva a un personaje secuestrado, dibuja al personaje en sus garras!
            if (c.state === 'abducting' && c.carriedCompanion) {
                var comp = c.carriedCompanion;
                var cImg = imgs[comp.bodyKey];
                var cSp = SPRITES[comp.bodyKey];
                if (cImg && cImg.complete && cImg.naturalWidth > 0) {
                    var ch = 46;
                    var cw = ch * (cSp.sw / cSp.sh);
                    ctx.drawImage(cImg, cSp.sx, cSp.sy, cSp.sw, cSp.sh, -cw * 0.5, 10, cw, ch);
                }
            }

            // Sombra proyectada sobre el agua
            if (c.state !== 'falling') {
                ctx.fillStyle = 'rgba(0, 15, 25, 0.25)';
                ctx.beginPath();
                ctx.ellipse(14, 24, c.w * 0.35, c.h * 0.25, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.rotate(c.angle);
            ctx.scale(wingScaleX, 1);

            if (c.state === 'falling') {
                ctx.globalAlpha = 0.72;
            }

            // Aura dorada para Cearadactylus Alfa (2 HP) o destello rojo al bajar en picada
            if (c.isAlpha && c.state !== 'falling') {
                ctx.shadowColor = '#ffd166';
                ctx.shadowBlur = 16;
            } else if (c.state === 'diving') {
                ctx.shadowColor = '#ff4757';
                ctx.shadowBlur = 14;
            }

            if (imgs.ceara.complete && imgs.ceara.naturalWidth > 0) {
                ctx.drawImage(imgs.ceara, sp.sx, sp.sy, sp.sw, sp.sh, -c.w * 0.5, -c.h * 0.5, c.w, c.h);
            } else {
                ctx.fillStyle = c.isAlpha ? '#f39c12' : '#7f8c8d';
                ctx.beginPath();
                ctx.arc(0, 0, 24, 0, Math.PI * 2);
                ctx.fill();
            }

            // Destello blanco breve al recibir dardo (Alfa con 1 HP restante)
            if (c.hurtFlash > 0) {
                ctx.fillStyle = 'rgba(0, 245, 255, 0.55)';
                ctx.beginPath();
                ctx.arc(0, 0, c.h * 0.45, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.restore();

            // Barra pequeña de vida para los Cearadactylus Alfa
            if (c.isAlpha && c.hp > 0 && c.state !== 'falling' && c.state !== 'abducting') {
                ctx.fillStyle = 'rgba(0,0,0,0.75)';
                ctx.fillRect(c.x - 20, c.y - c.h * 0.5 - 10, 40, 5);
                ctx.fillStyle = '#ffd166';
                ctx.fillRect(c.x - 19, c.y - c.h * 0.5 - 9, 38 * (c.hp / c.maxHp), 3);
            }
        }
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
        ctx.font = 'bold 15px "Orbitron", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (var i = 0; i < floatingTexts.length; i++) {
            var ft = floatingTexts[i];
            ctx.globalAlpha = Math.min(1, ft.life / (ft.maxLife * 0.5));
            ctx.fillStyle = 'rgba(0,0,0,0.85)';
            ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
        }
        ctx.restore();
    }

    function drawWaveBanner() {
        if (waveBannerTimer <= 0) return;
        var alpha = Math.min(1, waveBannerTimer / 0.6);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(4, 16, 22, 0.85)';
        ctx.fillRect(PLAY_W * 0.5 - 265, 220, 530, 56);
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2;
        ctx.strokeRect(PLAY_W * 0.5 - 265, 220, 530, 56);
        ctx.fillStyle = '#ffd166';
        ctx.font = '900 17px "Orbitron", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🦅 ' + waveBannerText, PLAY_W * 0.5, 248);
        ctx.restore();
    }

    // Despliega el círculo grande del rostro (Laura A, Samuel A o Alex A) al ser secuestrado!
    function drawAbductionCircleOverlay() {
        if (!abductionAlert) return;
        var a = abductionAlert;
        var alpha = Math.min(1, a.timer / 0.55);
        var cx = PLAY_W * 0.5;
        var cy = 325;
        var radius = 64;
        var pulse = 1 + Math.sin(elapsedTime * 18) * 0.05;

        ctx.save();
        ctx.globalAlpha = alpha;

        // Fondo de alerta detrás del retrato circular
        ctx.fillStyle = 'rgba(42, 6, 10, 0.88)';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(cx - 210, cy - 92, 420, 210, 12) : ctx.fillRect(cx - 210, cy - 92, 420, 210);
        ctx.fill();
        ctx.strokeStyle = '#ff4757';
        ctx.lineWidth = 3;
        ctx.strokeRect(cx - 210, cy - 92, 420, 210);

        // Retrato circular (Laura A.png, Samuel A.png o Alex A.png)
        var fImg = imgs[a.key];
        var fSp = SPRITES[a.key];
        ctx.save();
        ctx.translate(cx, cy - 12);
        ctx.scale(pulse, pulse);

        ctx.shadowColor = '#ff4757';
        ctx.shadowBlur = 22;
        if (fImg && fImg.complete && fImg.naturalWidth > 0) {
            ctx.drawImage(fImg, fSp.sx, fSp.sy, fSp.sw, fSp.sh, -radius, -radius, radius * 2, radius * 2);
        } else {
            ctx.fillStyle = '#ff4757';
            ctx.beginPath();
            ctx.arc(0, 0, radius, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        // Texto de alerta
        ctx.fillStyle = '#ff6b6b';
        ctx.font = '900 17px "Orbitron", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('⚠️ ¡SE LLEVARON A ' + a.name + '!', cx, cy + 78);
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 12px "Share Tech Mono", monospace';
        ctx.fillText('COMPAÑEROS RESTANTES EN BALSA: ' + aliveCompanionsCount() + ' / 3', cx, cy + 101);

        ctx.restore();
    }

    // Tablero lateral estilo Galaga con los 3 círculos de vida (Laura A, Samuel A, Alex A)
    function drawGalagaSidePanel() {
        var px = PANEL_X;
        var pw = PANEL_W;

        ctx.save();
        ctx.fillStyle = '#061015';
        ctx.fillRect(px, 0, pw, LH);
        ctx.fillStyle = '#00d2d3';
        ctx.fillRect(px, 0, 3, LH);

        // Encabezado
        ctx.fillStyle = '#0b1e26';
        ctx.fillRect(px + 3, 0, pw - 3, 46);
        ctx.fillStyle = '#00e5ff';
        ctx.font = 'bold 13px "Orbitron", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('RADAR DEL AVIARIO', px + pw * 0.5, 27);

        // 1. PARVADA ACTUAL Y PROGRESO
        drawPanelCard(px + 16, 62, pw - 32, 92, 'PARVADA GALAGA', '#ffd166');
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 24px "Orbitron", monospace';
        ctx.textAlign = 'center';
        ctx.fillText((currentWaveIdx + 1) + ' / ' + WAVES.length, px + pw * 0.5, 112);

        // Barra de progreso de travesía
        var wavePct = (currentWaveIdx + (1 - Math.min(1, cearas.filter(function (c) { return c.state !== 'abducting' && c.state !== 'falling'; }).length / WAVES[currentWaveIdx].count))) / WAVES.length;
        ctx.fillStyle = '#09181f';
        ctx.fillRect(px + 30, 130, pw - 60, 11);
        ctx.fillStyle = '#2ecc71';
        ctx.fillRect(px + 30, 130, (pw - 60) * Math.max(0, Math.min(1, wavePct)), 11);

        // 2. VIDAS (LOS 3 CÍRCULOS DE ROSTRO: LAURA A, SAMUEL A, ALEX A)
        drawPanelCard(px + 16, 170, pw - 32, 310, 'VIDAS — TRIPULACIÓN', '#55efc4');

        for (var i = 0; i < companions.length; i++) {
            var comp = companions[i];
            var rowY = 236 + i * 86;
            var circleX = px + 68;
            var r = 32;

            var fImg = imgs[comp.faceKey];
            var fSp = SPRITES[comp.faceKey];

            ctx.save();
            if (comp.captured) {
                ctx.globalAlpha = 0.38;
            }
            if (fImg && fImg.complete && fImg.naturalWidth > 0) {
                ctx.drawImage(fImg, fSp.sx, fSp.sy, fSp.sw, fSp.sh, circleX - r, rowY - r, r * 2, r * 2);
            } else {
                ctx.fillStyle = comp.captured ? '#555' : '#2ecc71';
                ctx.beginPath();
                ctx.arc(circleX, rowY, r, 0, Math.PI * 2);
                ctx.fill();
            }

            // Aro de estado alrededor del círculo
            ctx.globalAlpha = 1;
            ctx.strokeStyle = comp.captured ? '#ff4757' : '#2ecc71';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(circleX, rowY, r + 2, 0, Math.PI * 2);
            ctx.stroke();

            // Cruz roja si fue secuestrado
            if (comp.captured) {
                ctx.strokeStyle = '#ff4757';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.moveTo(circleX - 18, rowY - 18); ctx.lineTo(circleX + 18, rowY + 18);
                ctx.moveTo(circleX + 18, rowY - 18); ctx.lineTo(circleX - 18, rowY + 18);
                ctx.stroke();
            }

            // Nombre y estado a la derecha del círculo
            ctx.textAlign = 'left';
            ctx.fillStyle = comp.captured ? '#ff6b6b' : '#ffffff';
            ctx.font = 'bold 14px "Orbitron", monospace';
            ctx.fillText(comp.name, circleX + 46, rowY - 4);

            ctx.fillStyle = comp.captured ? '#ff4757' : '#55efc4';
            ctx.font = 'bold 11px "Share Tech Mono", monospace';
            ctx.fillText(comp.captured ? '✖ CAPTURADO' : '✔ EN LA BALSA', circleX + 46, rowY + 16);
            ctx.restore();
        }

        // 3. PUNTUACIÓN Y CEARADACTYLUS SEDADOS
        drawPanelCard(px + 16, 496, pw - 32, 160, 'REGISTRO DE DARDOS', '#00e5ff');
        ctx.textAlign = 'center';
        ctx.fillStyle = '#00f5ff';
        ctx.font = '900 26px "Orbitron", monospace';
        ctx.fillText(score + '', px + pw * 0.5, 552);
        ctx.fillStyle = '#a0e8f0';
        ctx.font = 'bold 11px "Share Tech Mono", monospace';
        ctx.fillText('PUNTUACIÓN', px + pw * 0.5, 572);

        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 13px "Share Tech Mono", monospace';
        ctx.fillText('💤 SEDADOS: ' + sedatedCount, px + pw * 0.5, 606);
        ctx.fillStyle = '#55efc4';
        ctx.fillText('🔥 RACHA: x' + Math.max(1, combo), px + pw * 0.5, 632);

        ctx.restore();
    }

    function drawPanelCard(x, y, w, h, title, color) {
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
        var alive = aliveCompanionsCount();
        var waveEl = document.getElementById('aa-wave-pill');
        if (waveEl) waveEl.textContent = 'PARVADA ' + (currentWaveIdx + 1) + ' / ' + WAVES.length;

        var livesEl = document.getElementById('aa-lives-pill');
        if (livesEl) {
            livesEl.textContent = '👥 TRIPULACIÓN: ' + alive + ' / 3';
            livesEl.classList.toggle('danger', alive <= 1);
        }

        var scoreEl = document.getElementById('aa-score-pill');
        if (scoreEl) scoreEl.textContent = '🎯 ' + score + ' PTS';

        var mText = document.getElementById('aa-mission-text');
        if (mText) {
            if (abductionAlert) {
                mText.style.color = '#ff6b6b';
                mText.textContent = '⚠️ ¡UN CEARADACTYLUS SE LLEVÓ A ' + abductionAlert.name + '! Protege al resto de la tripulación.';
            } else {
                mText.style.color = '#55efc4';
                mText.textContent = WAVES[currentWaveIdx].name + ' — Tranquiliza a todos con ráfagas de dardos.';
            }
        }
    }

    // ------------------------------------------------------------
    // 10. FLUJO DE PARTIDA, VICTORIA, DERROTA Y BUCLE
    // ------------------------------------------------------------
    function startNewRun() {
        isPaused = false;
        updatePauseBtn();
        state = 'playing';
        showScreen(null);
        resetRun();
        updateHUD();

        if (sndMusic && !isMuted) {
            sndMusic.currentTime = 0;
            sndMusic.play().catch(function () {});
        }

        lastTime = performance.now();
        if (aniFrame) cancelAnimationFrame(aniFrame);
        aniFrame = requestAnimationFrame(gameLoop);
    }

    function triggerWin() {
        state = 'won';
        if (aniFrame) cancelAnimationFrame(aniFrame);
        sfxVictory();

        var survivors = companions.filter(function (c) { return !c.captured; }).map(function (c) { return c.name; });
        var survText = survivors.length > 0 ? ('Jackson, ' + survivors.join(', ')) : 'Jackson';

        var winSub = document.getElementById('aa-win-sub');
        if (winSub) {
            winSub.innerHTML = '¡Excelente puntería! Superaste las <strong style="color:#ffd166;">5 parvadas de Cearadactylus</strong> y lograste cruzar el aviario.<br><br>' +
                '🛶 Supervivientes a bordo: <strong style="color:#55efc4;">' + survText + '</strong><br>' +
                '💤 Cearadactylus tranquilizados: <strong style="color:#00e5ff;">' + sedatedCount + '</strong> &nbsp;|&nbsp; ' +
                '🏆 Puntuación: <strong style="color:#ffd166;">' + score + '</strong>';
        }
        showScreen('aa-win-screen');
    }

    function triggerLose() {
        state = 'lost';
        if (aniFrame) cancelAnimationFrame(aniFrame);
        var loseSub = document.getElementById('aa-lose-sub');
        if (loseSub) {
            loseSub.innerHTML = 'Los Cearadactylus lograron llevarse a <strong style="color:#ff6b6b;">Laura, Samuel y Alex</strong> en la <strong style="color:#ffd166;">Parvada ' + (currentWaveIdx + 1) + '</strong>.<br>' +
                '¡Mantén las ráfagas de dardos tranquilizantes y derriba a los que bajan en picada antes de que alcancen la balsa!';
        }
        showScreen('aa-lose-screen');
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
    // 11. EVENTOS, CONTROLES Y REDIMENSIONAMIENTO
    // ------------------------------------------------------------
    function resize() {
        var wrap = document.getElementById('aa-canvas-wrap');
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
        var btn = document.getElementById('aa-pause-btn');
        if (btn) btn.textContent = isPaused ? '▶ SEGUIR' : '⏸ PAUSA';
    }

    function togglePause() {
        if (state !== 'playing') return;
        isPaused = !isPaused;
        updatePauseBtn();
        if (isPaused) {
            showScreen('aa-pause-screen');
            if (sndMusic) try { sndMusic.pause(); } catch (e) {}
        } else {
            showScreen(null);
            lastTime = performance.now();
            if (sndMusic && !isMuted) sndMusic.play().catch(function () {});
        }
    }

    function toggleMute() {
        isMuted = !isMuted;
        var btn = document.getElementById('aa-mute-btn');
        if (btn) btn.textContent = isMuted ? '🔇 MUDO' : '🔊 AUDIO';
        if (sndMusic) {
            if (isMuted) try { sndMusic.pause(); } catch (e) {}
            else if (state === 'playing' && !isPaused) sndMusic.play().catch(function () {});
        }
        if (sndCeara && isMuted) try { sndCeara.pause(); } catch (e) {}
    }

    function toggleFullscreen() {
        var ov = document.getElementById('ataque-aviario-overlay');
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
        document.getElementById('aa-start-btn').addEventListener('click', startNewRun);
        document.getElementById('aa-start-fs-btn').addEventListener('click', function () {
            toggleFullscreen();
            setTimeout(function () { resize(); startNewRun(); }, 120);
        });
        document.getElementById('aa-win-replay-btn').addEventListener('click', startNewRun);
        document.getElementById('aa-win-close-btn').addEventListener('click', closeGame);
        document.getElementById('aa-retry-btn').addEventListener('click', startNewRun);
        document.getElementById('aa-lose-close-btn').addEventListener('click', closeGame);
        document.getElementById('aa-resume-btn').addEventListener('click', togglePause);
        document.getElementById('aa-pause-restart-btn').addEventListener('click', startNewRun);

        document.getElementById('aa-fs-btn').addEventListener('click', toggleFullscreen);
        document.getElementById('aa-mute-btn').addEventListener('click', toggleMute);
        document.getElementById('aa-pause-btn').addEventListener('click', togglePause);
        document.getElementById('aa-close-btn').addEventListener('click', closeGame);

        // Teclado
        window.addEventListener('keydown', function (e) {
            var ov = document.getElementById('ataque-aviario-overlay');
            if (!ov || !ov.classList.contains('open')) return;
            var k = e.key;
            if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); keys.left = true; }
            else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); keys.right = true; }
            else if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') {
                e.preventDefault();
                if (state === 'idle' || state === 'lost' || state === 'won') startNewRun();
                else keys.fire = true;
            }
            else if (k === 'p' || k === 'P' || k === 'Escape') {
                if (state === 'playing') { e.preventDefault(); togglePause(); }
            }
            else if (k === 'Enter') {
                if (state === 'idle' || state === 'lost' || state === 'won') {
                    e.preventDefault(); startNewRun();
                }
            }
        });

        window.addEventListener('keyup', function (e) {
            var k = e.key;
            if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = false;
            else if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = false;
            else if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') keys.fire = false;
        });

        // Disparo con clic en el canvas
        canvas.addEventListener('pointerdown', function (e) {
            if (state === 'playing' && !isPaused) {
                keys.fire = true;
                triggerBurstFire();
            }
        });
        window.addEventListener('pointerup', function () { keys.fire = false; });

        // Botones táctiles móvil
        function bindHold(id, prop) {
            var btn = document.getElementById(id);
            if (!btn) return;
            var down = function (ev) { ev.preventDefault(); keys[prop] = true; btn.classList.add('active'); };
            var up = function () { keys[prop] = false; btn.classList.remove('active'); };
            btn.addEventListener('pointerdown', down);
            btn.addEventListener('pointerup', up);
            btn.addEventListener('pointercancel', up);
            btn.addEventListener('pointerleave', up);
        }
        bindHold('aa-btn-left', 'left');
        bindHold('aa-btn-right', 'right');
        bindHold('aa-btn-fire', 'fire');

        // Arrastre táctil directo para mover la balsa en móvil
        canvas.addEventListener('touchstart', function (e) {
            if (e.touches.length > 0) touchDragX = e.touches[0].clientX;
        }, { passive: true });
        canvas.addEventListener('touchmove', function (e) {
            if (state !== 'playing' || isPaused || touchDragX === null || e.touches.length === 0) return;
            var curX = e.touches[0].clientX;
            var deltaLogical = (curX - touchDragX) / Math.max(0.2, scale);
            var rBounds = getRiverBoundsAtCanvasY(raft.y);
            raft.x = Math.max(rBounds.minX, Math.min(rBounds.maxX, raft.x + deltaLogical));
            touchDragX = curX;
        }, { passive: true });
        canvas.addEventListener('touchend', function () { touchDragX = null; }, { passive: true });

        document.addEventListener('fullscreenchange', function () { setTimeout(resize, 80); });
    }

    // ------------------------------------------------------------
    // 12. ABRIR / CERRAR E INICIALIZACIÓN
    // ------------------------------------------------------------
    function openGame() {
        var ov = document.getElementById('ataque-aviario-overlay');
        if (!ov) return;
        if (window.interruptBgMusic) window.interruptBgMusic();

        ov.classList.add('open');
        state = 'idle';
        isPaused = false;
        updatePauseBtn();

        resetRun();
        // Al abrir la pantalla de inicio, evitar reproducir el SFX de parvada antes de dar Play
        if (sndCeara) { try { sndCeara.pause(); sndCeara.currentTime = 0; } catch (e) {} }
        showScreen('aa-start-screen');

        setTimeout(function () {
            refreshAllThumbs();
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
        var ov = document.getElementById('ataque-aviario-overlay');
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
        buildJacksonSprite();
        loadAllImages(function () {
            if (state !== 'idle') drawScene();
        });

        window.addEventListener('resize', function () {
            var ov = document.getElementById('ataque-aviario-overlay');
            if (ov && ov.classList.contains('open')) resize();
        });
    }

    window.openAtaqueAviario = openGame;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
