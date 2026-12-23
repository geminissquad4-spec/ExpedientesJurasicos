// ============================================================
//  EXPEDIENTES JURÁSICOS — MISTERIOS EN LA ISLA
//  MINIJUEGO: ¡ESCAPE DEL TÚNEL!
//  Juego estilo Pac-Man en 4 niveles de laberintos subterráneos
//  de Isla Nublar. Ayuda a Laura a escapar de los Troodones
//  usando bengalas (7s de ventaja con Falme On) y medicina
//  para curar el veneno.
// ============================================================

(function () {
    'use strict';

    if (document.getElementById('escape-tunel-overlay')) return;

    // ------------------------------------------------------------
    // 1. CONSTANTES Y CONFIGURACIÓN DEL LABERINTO
    // ------------------------------------------------------------
    var COLS = 23;
    var ROWS = 13;
    var TILE = 52;
    var LW = COLS * TILE; // 1196
    var LH = ROWS * TILE; // 676

    var FLARE_DURATION = 7.0; // Exactamente 7 segundos de ventaja
    var MAX_HP = 100;
    var BITE_DAMAGE = 14;
    var BASE_POISON_RATE = 5.5; // HP por segundo mientras está envenenada
    var MAX_POISON_RATE = 10.5;
    var MEDKIT_HEAL = 45;
    var BITE_COOLDOWN = 1.85; // Inmunidad breve tras mordida para evitar muerte instantánea

    // Recortes exactos (alpha > 25) para eliminar márgenes transparentes
    // Laura Model.png y Troodon Model.png miran a la IZQUIERDA originalmente
    var SPRITES = {
        laura:    { sx: 854, sy: 111, sw: 758,  sh: 1192 },
        troodon:  { sx: 179, sy: 148, sw: 2117, sh: 1090 },
        flameOff: { sx: 719, sy: 612, sw: 602,  sh: 603  },
        flameOn:  { sx: 719, sy: 132, sw: 1072, sh: 1084 },
        medicine: { sx: 208, sy: 95,  sw: 595,  sh: 833  }
    };

    // 4 niveles validados con BFS (100% alcanzables y 0 callejones sin salida)
    var LEVELS = [
        {
            num: 1,
            name: 'SECTOR NORTE — CONDUCTOS DE DRENAJE',
            subtitle: 'Recolecta todas las balizas de emergencia para abrir la compuerta de salida.',
            lauraSpeed: 215,
            troodonSpeed: 132,
            fleeSpeed: 104,
            wallTint: '#3e4742',
            brickAccent: '#564336',
            pipeColor: '#7a5236',
            map: [
                '#######################',
                '#F.........E.........F#',
                '#.###.####.#.####.###.#',
                '#..M..#.........#..M..#',
                '#.###.#.###.###.#.###.#',
                '#.....B.........B.....#',
                '#.###.##.T   T.##.###.#',
                '#.....##.#####.##.....#',
                '#.###.............###.#',
                '#.....#.###.###.#.....#',
                '#.###.#....P....#.###.#',
                '#F....#....M....#....F#',
                '#######################'
            ]
        },
        {
            num: 2,
            name: 'SUBNIVEL B — GALERÍA GEOTÉRMICA',
            subtitle: '3 Troodones patrullan los conductos. Usa los túneles laterales para despistarlos.',
            lauraSpeed: 222,
            troodonSpeed: 146,
            fleeSpeed: 112,
            wallTint: '#483f3a',
            brickAccent: '#6b422d',
            pipeColor: '#a35c2a',
            map: [
                '#######################',
                '#F...#.....E.....#...F#',
                '#.##.#.####.####.#.##.#',
                '#..M...#.......#...M..#',
                '#.##.###.#BBB#.###.##.#',
                '#........#...#........#',
                ' .###.##..TTT..##.###. ',
                '#........#####........#',
                '#.###.##.......##.###.#',
                '#.#...#..##.##..#...#.#',
                '#.#M..#....P....#..M#.#',
                '#F....###.....###....F#',
                '#######################'
            ]
        },
        {
            num: 3,
            name: 'GALERÍA DE SERVICIO INGEN',
            subtitle: 'Pasillos estrechos y maquinaria abandonada. Administra bien tus bengalas y antídotos.',
            lauraSpeed: 228,
            troodonSpeed: 158,
            fleeSpeed: 118,
            wallTint: '#374247',
            brickAccent: '#465457',
            pipeColor: '#738285',
            map: [
                '#######################',
                '#F.........E.........F#',
                '#.####.#.#####.#.####.#',
                '#..M...#.......#...M..#',
                '#.#.##.#########.##.#.#',
                '#...#....B...B....#...#',
                ' .###.B#..TTT..#B.###. ',
                '#...#..#.#####.#..#...#',
                '#.#.##.....P.....##.#.#',
                '#.#..###.#...#.###..#.#',
                '#.##..M..#...#..M..##.#',
                '#F.....###...###.....F#',
                '#######################'
            ]
        },
        {
            num: 4,
            name: 'NÚCLEO DEL TÚNEL — SALIDA A LA SUPERFICIE',
            subtitle: '¡La manada completa de 4 Troodones te acecha! Abre la compuerta final y escapa.',
            lauraSpeed: 234,
            troodonSpeed: 170,
            fleeSpeed: 124,
            wallTint: '#473636',
            brickAccent: '#633830',
            pipeColor: '#9c4d35',
            map: [
                '#######################',
                '#F...#.....E.....#...F#',
                '#.##.#.###.#.###.#.##.#',
                '#M.#...#.......#...#.M#',
                '#..###.#.##.##.#.###..#',
                '#......#..T.T..#......#',
                ' .###.##.T F T.##.###. ',
                '#.....B#########B.....#',
                '#.##.###...P...###.##.#',
                '#.#M.....#...#.....M#.#',
                '#.#.####.#BBB#.####.#.#',
                '#F...................F#',
                '#######################'
            ]
        }
    ];

    // ------------------------------------------------------------
    // 2. ESTADO GLOBAL DEL JUEGO
    // ------------------------------------------------------------
    var state = 'idle'; // idle | playing | level_clear | won | lost
    var currentLevelIdx = 0;
    var score = 0;
    var totalElapsed = 0;
    var levelElapsed = 0;
    var isPaused = false;
    var isMuted = false;

    var grid = []; // 2D array de caracteres originales del nivel
    var pellets = []; // 2D boolean (true = baliza sin recoger)
    var pelletsTotal = 0;
    var pelletsCollected = 0;
    var flares = [];   // { col, row, active: true }
    var medkits = [];  // { col, row, active: true }
    var exitTile = { col: 11, row: 1, open: false };

    // Jugadora (Laura)
    var laura = {
        x: 0, y: 0,
        dx: 0, dy: 0,
        desiredDx: 0, desiredDy: 0,
        facing: -1, // -1 = izquierda (nativo), 1 = derecha (invertido)
        lastDy: 0,
        hp: MAX_HP,
        isPoisoned: false,
        poisonRate: 0,
        biteCooldown: 0,
        flareTimer: 0,
        walkPhase: 0
    };

    // Enemigos (Troodones)
    var troodons = [];

    // Efectos visuales y temporizadores
    var particles = [];
    var floatingTexts = [];
    var shakeTimer = 0;
    var shakeMag = 0;
    var poisonFlash = 0;
    var healFlash = 0;
    var flareFlash = 0;
    var emergencyMedTimer = 0;

    // Audio periódico de Troodon SFX
    var troodonSfxTimer = 4.5;

    // Canvas y render
    var canvas, ctx, stage;
    var wallCanvas = null; // Offscreen pre-render de paredes y obstáculos
    var scale = 1;
    var aniFrame = null;
    var lastTime = 0;

    // Controles táctiles (swipe)
    var touchStartX = null;
    var touchStartY = null;

    // Imágenes y Audio
    var imgs = {
        bg:       new Image(),
        laura:    new Image(),
        troodon:  new Image(),
        flameOff: new Image(),
        flameOn:  new Image(),
        medicine: new Image()
    };
    var imgUrls = {
        flameOff: 'Escape del tunel/Falme Off.png',
        flameOn:  'Escape del tunel/Falme On.png',
        laura:    'Escape del tunel/Laura Model.png',
        troodon:  'Escape del tunel/Troodon Model.png',
        medicine: 'Escape del tunel/Medicine.png'
    };

    // Genera miniaturas recortadas (sin márgenes transparentes) para iconos del HUD y pantalla inicial
    function buildCroppedThumbnail(img, sp) {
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
            var cx = c.getContext('2d');
            cx.drawImage(img, sp.sx, sp.sy, sp.sw, sp.sh, 0, 0, c.width, c.height);
            return c.toDataURL('image/png');
        } catch (e) {
            return img.src;
        }
    }

    function refreshCroppedIcons() {
        var map = [
            { key: 'laura',    img: imgs.laura,    sp: SPRITES.laura,    sel: '#et-inst-laura' },
            { key: 'flameOn',  img: imgs.flameOn,  sp: SPRITES.flameOn,  sel: '#et-inst-flare' },
            { key: 'troodon',  img: imgs.troodon,  sp: SPRITES.troodon,  sel: '#et-inst-troodon' },
            { key: 'medicine', img: imgs.medicine, sp: SPRITES.medicine, sel: '#et-inst-med' },
            { key: 'flameOff', img: imgs.flameOff, sp: SPRITES.flameOff, sel: null }
        ];
        map.forEach(function (item) {
            if (item.img && item.img.complete && item.img.naturalWidth > 0) {
                imgUrls[item.key] = buildCroppedThumbnail(item.img, item.sp);
                if (item.sel) {
                    var el = document.querySelector(item.sel);
                    if (el) el.src = imgUrls[item.key];
                }
            }
        });
        var flareIcon = document.getElementById('et-flare-icon');
        if (flareIcon) {
            var isLit = laura.flareTimer > 0;
            flareIcon.dataset.state = isLit ? 'on' : 'off';
            flareIcon.src = isLit ? imgUrls.flameOn : imgUrls.flameOff;
        }
    }

    var sndMusic = null;
    var sndTroodon = null;
    var audioCtx = null;

    // ------------------------------------------------------------
    // 3. CARGA RESILIENTE DE RECURSOS (IMÁGENES Y AUDIO)
    // ------------------------------------------------------------
    function getAssetCandidates(filename) {
        var enc = encodeURIComponent(filename);
        return [
            'Escape del tunel/' + filename,
            'Escape%20del%20tunel/' + enc,
            filename,
            enc
        ];
    }

    function loadImageWithCandidates(img, filename, keyForUrl, onDone) {
        var list = getAssetCandidates(filename);
        var idx = 0;
        var finished = false;
        function done() {
            if (!finished) {
                finished = true;
                if (onDone) onDone();
            }
        }
        img.onload = function () {
            if (keyForUrl) imgUrls[keyForUrl] = img.src;
            done();
        };
        img.onerror = function () {
            idx++;
            if (idx < list.length) {
                img.src = list[idx];
            } else {
                console.warn('[EscapeDelTunel] No se pudo cargar imagen:', filename);
                done();
            }
        };
        img.src = list[0];
    }

    function loadAllImages(cb) {
        var keys = Object.keys(imgs);
        var count = 0;
        function oneDone() {
            if (++count >= keys.length && cb) cb();
        }
        loadImageWithCandidates(imgs.bg,       'Fondo Tunel.jpg',   null,       oneDone);
        loadImageWithCandidates(imgs.laura,    'Laura Model.png',   null,       oneDone);
        loadImageWithCandidates(imgs.troodon,  'Troodon Model.png', null,       oneDone);
        loadImageWithCandidates(imgs.flameOff, 'Falme Off.png',     'flameOff', oneDone);
        loadImageWithCandidates(imgs.flameOn,  'Falme On.png',      'flameOn',  oneDone);
        loadImageWithCandidates(imgs.medicine, 'Medicine.png',      null,       oneDone);
    }

    function createResilientAudio(filename, loop, vol) {
        var list = getAssetCandidates(filename);
        var idx = 0;
        var a = new Audio();
        a.loop = !!loop;
        a.volume = typeof vol === 'number' ? vol : 0.6;
        a.preload = 'auto';
        a.addEventListener('error', function () {
            idx++;
            if (idx < list.length) {
                a.src = list[idx];
            }
        });
        a.src = list[0];
        return a;
    }

    function initAudio() {
        sndMusic = createResilientAudio('Tunel Song.mp4', true, 0.42);
        sndTroodon = createResilientAudio('Troodon SFX.mp4', false, 0.65);
    }

    function playTroodonSFX(vol) {
        if (isMuted || !sndTroodon) return;
        try {
            sndTroodon.volume = typeof vol === 'number' ? vol : 0.6;
            sndTroodon.currentTime = 0;
            sndTroodon.play().catch(function () {});
        } catch (e) {}
    }

    function stopAllAudio() {
        [sndMusic, sndTroodon].forEach(function (a) {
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

    function playSynthTone(type, freq1, freq2, dur, vol) {
        if (isMuted) return;
        try {
            var ac = getAudioCtx();
            if (!ac) return;
            var osc = ac.createOscillator();
            var gain = ac.createGain();
            osc.type = type || 'sine';
            osc.frequency.setValueAtTime(freq1, ac.currentTime);
            if (freq2 && freq2 !== freq1) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq2), ac.currentTime + dur);
            }
            gain.gain.setValueAtTime(vol || 0.12, ac.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
            osc.connect(gain);
            gain.connect(ac.destination);
            osc.start();
            osc.stop(ac.currentTime + dur);
        } catch (e) {}
    }

    function sfxPellet() {
        playSynthTone('triangle', 520 + (pelletsCollected % 5) * 35, 760, 0.06, 0.07);
    }

    function sfxFlareOn() {
        // Ignición de bengala: ruido + destello ascendente
        playSynthTone('sawtooth', 180, 920, 0.28, 0.14);
        setTimeout(function () { playSynthTone('triangle', 680, 1240, 0.22, 0.10); }, 90);
    }

    function sfxFlareOff() {
        playSynthTone('sine', 460, 140, 0.35, 0.12);
    }

    function sfxMedicine() {
        playSynthTone('sine', 523, 659, 0.12, 0.13);
        setTimeout(function () { playSynthTone('sine', 659, 784, 0.14, 0.13); }, 100);
        setTimeout(function () { playSynthTone('sine', 784, 1046, 0.22, 0.14); }, 200);
    }

    function sfxExitOpen() {
        playSynthTone('square', 330, 440, 0.14, 0.10);
        setTimeout(function () { playSynthTone('square', 440, 660, 0.16, 0.10); }, 130);
        setTimeout(function () { playSynthTone('square', 660, 880, 0.28, 0.12); }, 270);
    }

    function sfxBite() {
        playSynthTone('sawtooth', 220, 70, 0.32, 0.18);
        playTroodonSFX(0.9);
    }

    function sfxScareTroodon() {
        playSynthTone('triangle', 740, 1180, 0.15, 0.11);
    }

    // ------------------------------------------------------------
    // 4. INYECCIÓN DE ESTILOS CSS
    // ------------------------------------------------------------
    function injectStyles() {
        if (document.getElementById('escape-tunel-styles')) return;
        var style = document.createElement('style');
        style.id = 'escape-tunel-styles';
        style.textContent = [
            '#escape-tunel-overlay {',
            '    position: fixed; inset: 0; z-index: 100000;',
            '    background: #060908; backdrop-filter: blur(10px);',
            '    display: none; flex-direction: column;',
            '    font-family: "Share Tech Mono", monospace; color: #eee;',
            '    user-select: none; -webkit-user-select: none;',
            '}',
            '#escape-tunel-overlay.open { display: flex; animation: et-fade-in 0.25s ease-out; }',
            '@keyframes et-fade-in { from { opacity: 0; } to { opacity: 1; } }',
            '',
            '/* Header superior */',
            '#et-header {',
            '    flex-shrink: 0; display: flex; align-items: center; justify-content: space-between;',
            '    padding: 0.45rem 0.9rem; background: rgba(8, 16, 12, 0.96);',
            '    border-bottom: 2px solid rgba(243, 156, 18, 0.45);',
            '    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.85); z-index: 20;',
            '    gap: 0.5rem; flex-wrap: wrap; box-sizing: border-box;',
            '}',
            '#et-header-left { display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; }',
            '#et-title {',
            '    font-family: "Orbitron", monospace; font-size: 0.9rem; font-weight: 900;',
            '    color: #f39c12; letter-spacing: 1.5px; text-transform: uppercase; white-space: nowrap;',
            '    text-shadow: 0 0 10px rgba(243, 156, 18, 0.45);',
            '}',
            '.et-pill {',
            '    display: inline-flex; align-items: center; gap: 0.35rem;',
            '    padding: 0.2rem 0.55rem; border-radius: 4px; font-size: 0.76rem; font-weight: 700;',
            '    background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.2);',
            '    white-space: nowrap;',
            '}',
            '#et-level-pill { color: #f1c40f; border-color: rgba(241, 196, 15, 0.45); background: rgba(241, 196, 15, 0.12); }',
            '#et-beacons-pill { color: #2ecc71; border-color: rgba(46, 204, 113, 0.45); background: rgba(46, 204, 113, 0.12); }',
            '#et-beacons-pill.exit-open { color: #05180d; background: #2ecc71; border-color: #55efc4; animation: et-pulse 0.7s infinite alternate; }',
            '@keyframes et-pulse { from { box-shadow: 0 0 6px rgba(46,204,113,0.4); } to { box-shadow: 0 0 18px rgba(85,239,196,0.95); } }',
            '',
            '/* Barra de vida y veneno */',
            '#et-hp-box {',
            '    display: inline-flex; align-items: center; gap: 0.45rem;',
            '    padding: 0.2rem 0.55rem; border-radius: 4px;',
            '    background: rgba(15, 28, 20, 0.9); border: 1px solid rgba(46, 204, 113, 0.45);',
            '}',
            '#et-hp-box.poisoned {',
            '    background: rgba(34, 10, 44, 0.92); border-color: #a855f7;',
            '    box-shadow: 0 0 14px rgba(168, 85, 247, 0.65);',
            '    animation: et-poison-blink 0.6s infinite alternate;',
            '}',
            '@keyframes et-poison-blink { from { border-color: #a855f7; } to { border-color: #22c55e; } }',
            '#et-hp-label { font-size: 0.74rem; font-weight: 700; color: #2ecc71; white-space: nowrap; }',
            '#et-hp-box.poisoned #et-hp-label { color: #d8b4fe; }',
            '#et-hp-track {',
            '    width: 105px; height: 11px; background: rgba(0,0,0,0.7);',
            '    border-radius: 3px; overflow: hidden; border: 1px solid rgba(255,255,255,0.2);',
            '}',
            '#et-hp-fill {',
            '    height: 100%; width: 100%; background: linear-gradient(90deg, #27ae60, #2ecc71);',
            '    transition: width 0.12s linear;',
            '}',
            '#et-hp-fill.low { background: linear-gradient(90deg, #c0392b, #e74c3c); }',
            '#et-hp-fill.poisoned { background: repeating-linear-gradient(45deg, #22c55e, #22c55e 6px, #9333ea 6px, #9333ea 12px); }',
            '',
            '/* Indicador de Bengala (Falme Off / Falme On) */',
            '#et-flare-box {',
            '    display: inline-flex; align-items: center; gap: 0.4rem;',
            '    padding: 0.16rem 0.55rem; border-radius: 4px;',
            '    background: rgba(25, 16, 10, 0.9); border: 1px solid rgba(243, 156, 18, 0.35);',
            '    transition: all 0.2s ease;',
            '}',
            '#et-flare-box.lit {',
            '    background: rgba(120, 35, 8, 0.92); border-color: #ff9f43;',
            '    box-shadow: 0 0 16px rgba(255, 120, 20, 0.75);',
            '}',
            '#et-flare-icon { width: 26px; height: 26px; object-fit: contain; display: block; }',
            '#et-flare-text { font-size: 0.74rem; font-weight: 700; color: #bbb; white-space: nowrap; }',
            '#et-flare-box.lit #et-flare-text { color: #ffd166; }',
            '#et-flare-bar-wrap {',
            '    width: 62px; height: 8px; background: rgba(0,0,0,0.65);',
            '    border-radius: 3px; overflow: hidden; border: 1px solid rgba(255,160,60,0.35);',
            '}',
            '#et-flare-bar-fill {',
            '    height: 100%; width: 0%; background: linear-gradient(90deg, #ff5e00, #ffd166);',
            '}',
            '',
            '/* Botones de cabecera */',
            '#et-header-actions { display: flex; align-items: center; gap: 6px; margin-left: auto; flex-shrink: 0; }',
            '.et-hdr-btn {',
            '    background: rgba(24, 16, 6, 0.85); border: 1.5px solid #f39c12; color: #f39c12;',
            '    font-family: "Share Tech Mono", monospace; font-size: 0.74rem; font-weight: 700;',
            '    padding: 0.28rem 0.62rem; border-radius: 4px; cursor: pointer; height: 30px;',
            '    display: inline-flex; align-items: center; justify-content: center; gap: 4px;',
            '    text-transform: uppercase; transition: all 0.2s ease; white-space: nowrap;',
            '    touch-action: manipulation; box-sizing: border-box;',
            '}',
            '.et-hdr-btn:hover { background: rgba(243, 156, 18, 0.25); color: #fff; }',
            '.et-hdr-btn-danger { border-color: #ff4757; color: #ff4757; background: rgba(255, 71, 87, 0.12); }',
            '.et-hdr-btn-danger:hover { background: #ff4757; color: #fff; }',
            '',
            '/* Stage y Canvas */',
            '#et-canvas-wrap {',
            '    flex: 1; position: relative; display: flex; align-items: center; justify-content: center;',
            '    overflow: hidden; background: radial-gradient(circle at center, #0e1410 0%, #030504 100%);',
            '    min-height: 0;',
            '}',
            '#et-canvas-stage {',
            '    position: relative; overflow: hidden;',
            '    box-shadow: 0 0 36px rgba(0, 0, 0, 0.95);',
            '    border: 2px solid rgba(243, 156, 18, 0.35); border-radius: 6px;',
            '}',
            '#et-canvas { display: block; touch-action: none; }',
            '',
            '/* Barra inferior */',
            '#et-status-bar {',
            '    flex-shrink: 0; display: flex; align-items: center; justify-content: space-between;',
            '    padding: 0.4rem 1rem; background: rgba(8, 16, 12, 0.96);',
            '    border-top: 1px solid rgba(243, 156, 18, 0.35); font-size: 0.78rem;',
            '    gap: 0.8rem; flex-wrap: wrap; z-index: 15;',
            '}',
            '#et-mission-text { color: #f39c12; font-weight: 700; letter-spacing: 0.6px; }',
            '#et-tip-text { color: #a8c7b5; font-size: 0.76rem; }',
            '',
            '/* Controles D-Pad táctiles (visibles en móvil o pantallas estrechas) */',
            '#et-dpad-wrap {',
            '    display: none; position: absolute; bottom: 14px; right: 14px; z-index: 22;',
            '    width: 144px; height: 144px; pointer-events: auto;',
            '}',
            '.et-dpad-btn {',
            '    position: absolute; width: 46px; height: 46px; border-radius: 10px;',
            '    background: rgba(12, 24, 18, 0.78); border: 2px solid rgba(243, 156, 18, 0.65);',
            '    color: #f39c12; font-size: 1.2rem; font-weight: 900;',
            '    display: flex; align-items: center; justify-content: center;',
            '    touch-action: none; cursor: pointer; backdrop-filter: blur(4px);',
            '    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.7);',
            '}',
            '.et-dpad-btn:active, .et-dpad-btn.active { background: rgba(243, 156, 18, 0.45); color: #fff; transform: scale(0.94); }',
            '#et-dpad-up    { top: 0; left: 49px; }',
            '#et-dpad-down  { bottom: 0; left: 49px; }',
            '#et-dpad-left  { top: 49px; left: 0; }',
            '#et-dpad-right { top: 49px; right: 0; }',
            '@media (pointer: coarse), (max-width: 900px) {',
            '    #et-dpad-wrap { display: block; }',
            '    #et-title { font-size: 0.78rem; }',
            '    #et-hp-track { width: 72px; }',
            '    #et-flare-bar-wrap { width: 46px; }',
            '    #et-tip-text { display: none; }',
            '}',
            '',
            '/* Pantallas modales internas (Inicio, Nivel Completado, Victoria, Derrota, Pausa) */',
            '.et-screen {',
            '    position: absolute; inset: 0; z-index: 30;',
            '    display: none; flex-direction: column; align-items: center; justify-content: center;',
            '    text-align: center; background: rgba(4, 10, 8, 0.9); backdrop-filter: blur(8px);',
            '    padding: 1.2rem; box-sizing: border-box; overflow-y: auto;',
            '}',
            '.et-screen.show { display: flex; animation: et-pop 0.25s ease-out; }',
            '@keyframes et-pop { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }',
            '.et-screen-title {',
            '    font-family: "Orbitron", monospace; font-size: clamp(1.3rem, 3.6vw, 2.2rem);',
            '    font-weight: 900; letter-spacing: 2.5px; text-transform: uppercase; margin-bottom: 0.5rem;',
            '}',
            '.et-screen-sub {',
            '    font-size: clamp(0.76rem, 1.6vw, 0.92rem); color: #d0d8d4;',
            '    max-width: 650px; line-height: 1.55; margin-bottom: 1.1rem;',
            '}',
            '.et-instruct-grid {',
            '    display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));',
            '    gap: 0.7rem; width: 100%; max-width: 660px; margin-bottom: 1.25rem;',
            '}',
            '.et-inst-card {',
            '    background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(243, 156, 18, 0.3);',
            '    border-radius: 6px; padding: 0.65rem 0.6rem; display: flex; flex-direction: column;',
            '    align-items: center; gap: 0.3rem; font-size: 0.74rem; color: #ddd;',
            '}',
            '.et-inst-card img { width: 58px; height: 58px; object-fit: contain; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.65)); }',
            '.et-inst-card strong { color: #f39c12; font-family: "Orbitron", monospace; font-size: 0.72rem; }',
            '.et-btn-row { display: flex; gap: 0.75rem; flex-wrap: wrap; justify-content: center; }',
            '.et-btn {',
            '    font-family: "Orbitron", monospace; font-size: 0.84rem; font-weight: 800;',
            '    letter-spacing: 1.5px; text-transform: uppercase; padding: 0.75rem 1.8rem;',
            '    border-radius: 5px; cursor: pointer; border: none; transition: all 0.2s ease;',
            '    display: inline-flex; align-items: center; justify-content: center; gap: 0.45rem;',
            '}',
            '.et-btn-primary { background: linear-gradient(135deg, #f39c12, #e67e22); color: #0c0904; box-shadow: 0 0 20px rgba(243, 156, 18, 0.5); }',
            '.et-btn-primary:hover { background: linear-gradient(135deg, #ffd166, #f39c12); transform: translateY(-2px); box-shadow: 0 0 30px rgba(255, 209, 102, 0.8); }',
            '.et-btn-secondary { background: transparent; border: 1.5px solid #f39c12; color: #f39c12; }',
            '.et-btn-secondary:hover { background: rgba(243, 156, 18, 0.2); color: #fff; }',
            '.et-btn-green { background: linear-gradient(135deg, #2ecc71, #27ae60); color: #04160a; box-shadow: 0 0 20px rgba(46, 204, 113, 0.5); }',
            '.et-btn-green:hover { background: linear-gradient(135deg, #55efc4, #2ecc71); transform: translateY(-2px); }'
        ].join('\n');
        document.head.appendChild(style);
    }

    // ------------------------------------------------------------
    // 5. CONSTRUCCIÓN DEL DOM DEL OVERLAY
    // ------------------------------------------------------------
    function buildOverlay() {
        var ov = document.createElement('div');
        ov.id = 'escape-tunel-overlay';
        ov.innerHTML = [
            '<div id="et-header">',
            '  <div id="et-header-left">',
            '    <div id="et-title">🔥 ¡ESCAPE DEL TÚNEL!</div>',
            '    <div class="et-pill" id="et-level-pill">NIVEL 1 / 4</div>',
            '    <div id="et-hp-box">',
            '      <span id="et-hp-label">❤️ 100%</span>',
            '      <div id="et-hp-track"><div id="et-hp-fill"></div></div>',
            '    </div>',
            '    <div id="et-flare-box">',
            '      <img id="et-flare-icon" src="Escape del tunel/Falme Off.png" alt="Bengala" />',
            '      <span id="et-flare-text">APAGADA</span>',
            '      <div id="et-flare-bar-wrap"><div id="et-flare-bar-fill"></div></div>',
            '    </div>',
            '    <div class="et-pill" id="et-beacons-pill">⚡ 0 / 0</div>',
            '  </div>',
            '  <div id="et-header-actions">',
            '    <button class="et-hdr-btn" id="et-fs-btn" title="Pantalla Completa">⛶ PANTALLA</button>',
            '    <button class="et-hdr-btn" id="et-mute-btn" title="Silenciar Audio">🔊 AUDIO</button>',
            '    <button class="et-hdr-btn" id="et-pause-btn" title="Pausar Juego">⏸ PAUSA</button>',
            '    <button class="et-hdr-btn et-hdr-btn-danger" id="et-close-btn" title="Salir del Minijuego">✕ SALIR</button>',
            '  </div>',
            '</div>',

            '<div id="et-canvas-wrap">',
            '  <div id="et-canvas-stage">',
            '    <canvas id="et-canvas" width="' + LW + '" height="' + LH + '"></canvas>',

            '    <!-- D-Pad táctil móvil -->',
            '    <div id="et-dpad-wrap">',
            '      <button class="et-dpad-btn" id="et-dpad-up" aria-label="Arriba">▲</button>',
            '      <button class="et-dpad-btn" id="et-dpad-down" aria-label="Abajo">▼</button>',
            '      <button class="et-dpad-btn" id="et-dpad-left" aria-label="Izquierda">◄</button>',
            '      <button class="et-dpad-btn" id="et-dpad-right" aria-label="Derecha">►</button>',
            '    </div>',

            '    <!-- Pantalla de Inicio -->',
            '    <div class="et-screen show" id="et-start-screen">',
            '      <div class="et-screen-title" style="color:#f39c12;">🔥 ¡ESCAPE DEL TÚNEL!</div>',
            '      <div class="et-screen-sub">',
            '        Ayuda a <strong style="color:#ffd166;">Laura</strong> a escapar de los <strong style="color:#2ecc71;">4 niveles</strong> de los túneles subterráneos de Isla Nublar, infestados de letales <strong style="color:#ff6b6b;">Troodones venenosos</strong>. Recolecta las balizas de energía para abrir la compuerta de salida.',
            '      </div>',
            '      <div class="et-instruct-grid">',
            '        <div class="et-inst-card">',
            '          <img id="et-inst-laura" src="Escape del tunel/Laura Model.png" onerror="this.src=\'Laura Model.png\'" alt="Laura" />',
            '          <strong>CONTROLES</strong>',
            '          <span>Flechas / WASD o desliza en pantalla para guiar a Laura</span>',
            '        </div>',
            '        <div class="et-inst-card">',
            '          <img id="et-inst-flare" src="Escape del tunel/Falme On.png" onerror="this.src=\'Falme On.png\'" alt="Bengala" />',
            '          <strong>BENGALAS (7s)</strong>',
            '          <span>Enciende bengalas para ahuyentar a los Troodones durante 7 segundos</span>',
            '        </div>',
            '        <div class="et-inst-card">',
            '          <img id="et-inst-troodon" src="Escape del tunel/Troodon Model.png" onerror="this.src=\'Troodon Model.png\'" alt="Troodon" />',
            '          <strong>VENENO TROODON</strong>',
            '          <span>Si te muerden inyectan veneno que vacía tu barra de vida</span>',
            '        </div>',
            '        <div class="et-inst-card">',
            '          <img id="et-inst-med" src="Escape del tunel/Medicine.png" onerror="this.src=\'Medicine.png\'" alt="Medicina" />',
            '          <strong>MEDICINA</strong>',
            '          <span>Recoge los botiquines del mapa para curar el veneno y sanar</span>',
            '        </div>',
            '      </div>',
            '      <div class="et-btn-row">',
            '        <button class="et-btn et-btn-primary" id="et-start-btn">▶ INICIAR ESCAPE (NIVEL 1)</button>',
            '        <button class="et-btn et-btn-secondary" id="et-start-fs-btn">⛶ JUGAR EN PANTALLA COMPLETA</button>',
            '      </div>',
            '    </div>',

            '    <!-- Pantalla de Nivel Completado -->',
            '    <div class="et-screen" id="et-level-screen">',
            '      <div class="et-screen-title" style="color:#2ecc71;" id="et-level-screen-title">✅ ¡SECTOR SUPERADO!</div>',
            '      <div class="et-screen-sub" id="et-level-screen-sub"></div>',
            '      <div class="et-btn-row">',
            '        <button class="et-btn et-btn-green" id="et-next-level-btn">▶ CONTINUAR AL SIGUIENTE NIVEL</button>',
            '      </div>',
            '    </div>',

            '    <!-- Pantalla de Victoria Final -->',
            '    <div class="et-screen" id="et-win-screen">',
            '      <div class="et-screen-title" style="color:#2ecc71;">🏆 ¡LAURA ESCAPÓ DE LOS TÚNELES!</div>',
            '      <div class="et-screen-sub" id="et-win-sub"></div>',
            '      <div class="et-btn-row">',
            '        <button class="et-btn et-btn-primary" id="et-win-replay-btn">↻ JUGAR DE NUEVO</button>',
            '        <button class="et-btn et-btn-secondary" id="et-win-close-btn">✕ VOLVER A EXPEDIENTES</button>',
            '      </div>',
            '    </div>',

            '    <!-- Pantalla de Derrota (Veneno) -->',
            '    <div class="et-screen" id="et-lose-screen">',
            '      <div class="et-screen-title" style="color:#ff6b6b;">☠️ LAURA SUCUMBIÓ AL VENENO</div>',
            '      <div class="et-screen-sub" id="et-lose-sub"></div>',
            '      <div class="et-btn-row">',
            '        <button class="et-btn et-btn-primary" id="et-retry-level-btn">↻ REINTENTAR ESTE NIVEL</button>',
            '        <button class="et-btn et-btn-secondary" id="et-restart-all-btn">⏮ REINICIAR DESDE NIVEL 1</button>',
            '      </div>',
            '    </div>',

            '    <!-- Pantalla de Pausa -->',
            '    <div class="et-screen" id="et-pause-screen">',
            '      <div class="et-screen-title" style="color:#f39c12;">⏸ SIMULACIÓN EN PAUSA</div>',
            '      <div class="et-screen-sub">Los Troodones esperan en la oscuridad de los túneles de Isla Nublar.</div>',
            '      <div class="et-btn-row">',
            '        <button class="et-btn et-btn-primary" id="et-resume-btn">▶ REANUDAR</button>',
            '        <button class="et-btn et-btn-secondary" id="et-pause-restart-btn">↻ REINICIAR NIVEL</button>',
            '      </div>',
            '    </div>',

            '  </div>',
            '</div>',

            '<div id="et-status-bar">',
            '  <div id="et-mission-text">OBJETIVO: Recolecta las balizas para abrir la salida.</div>',
            '  <div id="et-tip-text">WASD / Flechas para mover · Bengalas = 7s de ventaja · Medicina = Cura veneno</div>',
            '</div>'
        ].join('\n');

        document.body.appendChild(ov);

        canvas = document.getElementById('et-canvas');
        ctx = canvas.getContext('2d');
        stage = document.getElementById('et-canvas-stage');

        bindEvents();
    }

    function showScreen(id) {
        var ids = ['et-start-screen', 'et-level-screen', 'et-win-screen', 'et-lose-screen', 'et-pause-screen'];
        ids.forEach(function (sid) {
            var el = document.getElementById(sid);
            if (el) el.classList.toggle('show', sid === id);
        });
    }

    // ------------------------------------------------------------
    // 6. GENERACIÓN DE NIVEL, PAREDES Y OBSTÁCULOS
    // ------------------------------------------------------------
    function isSolidChar(ch) {
        return ch === '#' || ch === 'B';
    }

    function isTileWalkable(col, row) {
        if (row < 0 || row >= ROWS) return false;
        var wrappedCol = ((col % COLS) + COLS) % COLS;
        return !isSolidChar(grid[row][wrappedCol]);
    }

    function tileCenter(col, row) {
        return { x: col * TILE + TILE * 0.5, y: row * TILE + TILE * 0.5 };
    }

    function loadLevel(idx) {
        currentLevelIdx = idx;
        var lvl = LEVELS[idx];

        grid = [];
        pellets = [];
        pelletsTotal = 0;
        pelletsCollected = 0;
        flares = [];
        medkits = [];
        troodons = [];
        particles = [];
        floatingTexts = [];
        levelElapsed = 0;
        emergencyMedTimer = 0;
        shakeTimer = 0;
        poisonFlash = 0;
        healFlash = 0;
        flareFlash = 0;
        troodonSfxTimer = 3.8 + Math.random() * 4.0;

        var troodonRoles = ['chaser', 'ambusher', 'flanker', 'patrol'];
        var troodonIdx = 0;

        for (var r = 0; r < ROWS; r++) {
            var rowChars = lvl.map[r].split('');
            grid.push(rowChars);
            var pelletRow = [];
            for (var c = 0; c < COLS; c++) {
                var ch = rowChars[c];
                var hasPellet = (ch === '.');
                pelletRow.push(hasPellet);
                if (hasPellet) pelletsTotal++;

                var center = tileCenter(c, r);
                if (ch === 'P') {
                    laura.x = center.x;
                    laura.y = center.y;
                    laura.dx = 0;
                    laura.dy = 0;
                    laura.desiredDx = 0;
                    laura.desiredDy = 0;
                    laura.facing = -1;
                    laura.lastDy = 0;
                    laura.hp = MAX_HP;
                    laura.isPoisoned = false;
                    laura.poisonRate = 0;
                    laura.biteCooldown = 0;
                    laura.flareTimer = 0;
                    laura.walkPhase = 0;
                } else if (ch === 'T') {
                    var role = troodonRoles[troodonIdx % troodonRoles.length];
                    var initDir = (troodonIdx % 2 === 0) ? -1 : 1;
                    troodons.push({
                        id: troodonIdx,
                        role: role,
                        x: center.x,
                        y: center.y,
                        homeCol: c,
                        homeRow: r,
                        dx: initDir,
                        dy: 0,
                        facing: initDir, // -1 izquierda, 1 derecha
                        lastDy: 0,
                        speedMult: 0.96 + (troodonIdx % 3) * 0.05,
                        releaseDelay: 0.7 + troodonIdx * 0.75,
                        stunnedTimer: 0,
                        walkPhase: troodonIdx * 1.3,
                        lastDecisionTile: ''
                    });
                    troodonIdx++;
                } else if (ch === 'F') {
                    flares.push({ col: c, row: r, active: true, pulse: Math.random() * 6.28 });
                } else if (ch === 'M') {
                    medkits.push({ col: c, row: r, active: true, pulse: Math.random() * 6.28 });
                } else if (ch === 'E') {
                    exitTile = { col: c, row: r, open: false };
                }
            }
            pellets.push(pelletRow);
        }

        prerenderMazeWalls(lvl);
        updateHUD();
    }

    // Pre-renderiza las paredes de concreto/ladrillo y obstáculos industriales del túnel
    function prerenderMazeWalls(lvl) {
        if (!wallCanvas) {
            wallCanvas = document.createElement('canvas');
            wallCanvas.width = LW;
            wallCanvas.height = LH;
        }
        var wctx = wallCanvas.getContext('2d');
        wctx.clearRect(0, 0, LW, LH);

        // 1. Sombras proyectadas por las paredes sobre el suelo
        wctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
        for (var r = 0; r < ROWS; r++) {
            for (var c = 0; c < COLS; c++) {
                if (isSolidChar(grid[r][c])) {
                    wctx.fillRect(c * TILE + 5, r * TILE + 7, TILE, TILE);
                }
            }
        }

        // 2. Paredes de mampostería (#) y obstáculos industriales (B)
        for (var r = 0; r < ROWS; r++) {
            for (var c = 0; c < COLS; c++) {
                var ch = grid[r][c];
                var x = c * TILE;
                var y = r * TILE;

                if (ch === '#') {
                    drawTunnelWallTile(wctx, x, y, c, r, lvl);
                } else if (ch === 'B') {
                    drawIndustrialObstacle(wctx, x, y, c, r);
                }
            }
        }

        // 3. Flechas sutiles en pasadizos laterales si la fila 6 es abierta
        if (!isSolidChar(grid[6][0]) && !isSolidChar(grid[6][COLS - 1])) {
            wctx.save();
            wctx.fillStyle = 'rgba(243, 156, 18, 0.45)';
            wctx.font = 'bold 14px "Share Tech Mono", monospace';
            wctx.textAlign = 'center';
            wctx.textBaseline = 'middle';
            wctx.fillText('◄', TILE * 0.35, 6 * TILE + TILE * 0.5);
            wctx.fillText('►', LW - TILE * 0.35, 6 * TILE + TILE * 0.5);
            wctx.restore();
        }
    }

    function drawTunnelWallTile(wctx, x, y, col, row, lvl) {
        var seed = (col * 37 + row * 73) % 100;
        var hasTop = row > 0 && grid[row - 1][col] === '#';
        var hasBot = row < ROWS - 1 && grid[row + 1][col] === '#';
        var hasLeft = col > 0 && grid[row][col - 1] === '#';
        var hasRight = col < COLS - 1 && grid[row][col + 1] === '#';

        // Base de bloque de concreto/ladrillo húmedo
        wctx.fillStyle = lvl.wallTint;
        wctx.fillRect(x, y, TILE, TILE);

        // Textura de ladrillos pixel-art
        wctx.fillStyle = lvl.brickAccent;
        var bh = 13;
        for (var by = 0; by < TILE; by += bh) {
            var offset = ((by / bh) % 2 === 0) ? 0 : 12;
            for (var bx = -12 + offset; bx < TILE; bx += 24) {
                var rx = Math.max(x + 1, x + bx + 1);
                var rw = Math.min(x + TILE - 1, x + bx + 22) - rx;
                if (rw > 3) {
                    wctx.fillRect(rx, y + by + 1, rw, bh - 2);
                }
            }
        }

        // Sombreado interno y humedad/musgo
        wctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        wctx.fillRect(x, y + TILE - 6, TILE, 6);
        wctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        wctx.fillRect(x, y, TILE, 4);

        if (seed < 32) {
            // Musgo verdoso húmedo en esquinas
            wctx.fillStyle = 'rgba(54, 118, 52, 0.42)';
            wctx.fillRect(x + (seed % 20) + 4, y + ((seed * 3) % 24) + 4, 12, 8);
            wctx.fillRect(x + (seed % 20) + 10, y + ((seed * 3) % 24) + 10, 8, 6);
        }

        // Tubería metálica decorativa en tramos largos horizontales
        if (hasLeft && hasRight && !hasTop && (row % 2 === 0)) {
            wctx.fillStyle = lvl.pipeColor;
            wctx.fillRect(x, y + 8, TILE, 7);
            wctx.fillStyle = 'rgba(255, 235, 200, 0.22)';
            wctx.fillRect(x, y + 9, TILE, 2);
            wctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
            wctx.fillRect(x, y + 14, TILE, 2);
            if (col % 2 === 0) {
                wctx.fillStyle = '#2d2926';
                wctx.fillRect(x + TILE * 0.5 - 3, y + 6, 6, 11);
            }
        }

        // Bordes exteriores definidos (biselado industrial)
        wctx.strokeStyle = '#141917';
        wctx.lineWidth = 2;
        if (!hasTop) {
            wctx.fillStyle = 'rgba(220, 230, 215, 0.16)';
            wctx.fillRect(x, y, TILE, 3);
            wctx.beginPath(); wctx.moveTo(x, y + 1); wctx.lineTo(x + TILE, y + 1); wctx.stroke();
        }
        if (!hasBot) {
            wctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
            wctx.fillRect(x, y + TILE - 4, TILE, 4);
            wctx.beginPath(); wctx.moveTo(x, y + TILE - 1); wctx.lineTo(x + TILE, y + TILE - 1); wctx.stroke();
        }
        if (!hasLeft) {
            wctx.beginPath(); wctx.moveTo(x + 1, y); wctx.lineTo(x + 1, y + TILE); wctx.stroke();
        }
        if (!hasRight) {
            wctx.beginPath(); wctx.moveTo(x + TILE - 1, y); wctx.lineTo(x + TILE - 1, y + TILE); wctx.stroke();
        }

        // Remaches en esquinas expuestas
        if (!hasTop && !hasLeft) {
            wctx.fillStyle = '#8b938d';
            wctx.fillRect(x + 5, y + 5, 3, 3);
        }
        if (!hasTop && !hasRight) {
            wctx.fillStyle = '#8b938d';
            wctx.fillRect(x + TILE - 8, y + 5, 3, 3);
        }
    }

    function drawIndustrialObstacle(wctx, x, y, col, row) {
        var variant = (col + row) % 3;
        wctx.save();
        // Base con franja de advertencia industrial
        wctx.fillStyle = '#1c201e';
        wctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
        wctx.strokeStyle = '#f39c12';
        wctx.lineWidth = 2;
        wctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);

        if (variant === 0) {
            // Caja de suministros InGen de madera reforzada
            wctx.fillStyle = '#7c552e';
            wctx.fillRect(x + 6, y + 6, TILE - 12, TILE - 12);
            wctx.strokeStyle = '#3d2814';
            wctx.lineWidth = 3;
            wctx.strokeRect(x + 7, y + 7, TILE - 14, TILE - 14);
            wctx.beginPath();
            wctx.moveTo(x + 8, y + 8); wctx.lineTo(x + TILE - 8, y + TILE - 8);
            wctx.moveTo(x + TILE - 8, y + 8); wctx.lineTo(x + 8, y + TILE - 8);
            wctx.stroke();
            // Sello amarillo
            wctx.fillStyle = '#e6b800';
            wctx.fillRect(x + TILE * 0.5 - 6, y + TILE * 0.5 - 4, 12, 8);
        } else if (variant === 1) {
            // Barriles metálicos oxidados (obstáculo de túnel)
            var cx = x + TILE * 0.5;
            var cy = y + TILE * 0.5;
            wctx.fillStyle = '#6c3428';
            wctx.beginPath(); wctx.arc(cx, cy, 17, 0, Math.PI * 2); wctx.fill();
            wctx.lineWidth = 3;
            wctx.strokeStyle = '#291713';
            wctx.stroke();
            wctx.fillStyle = '#994c38';
            wctx.beginPath(); wctx.arc(cx - 2, cy - 2, 11, 0, Math.PI * 2); wctx.fill();
            // Tapa de barril
            wctx.fillStyle = '#2b2b2b';
            wctx.beginPath(); wctx.arc(cx + 5, cy - 5, 3, 0, Math.PI * 2); wctx.fill();
            // Símbolo peligro
            wctx.fillStyle = '#f1c40f';
            wctx.fillRect(cx - 5, cy + 1, 10, 4);
        } else {
            // Generador eléctrico / panel de contención bloqueado
            wctx.fillStyle = '#425259';
            wctx.fillRect(x + 6, y + 6, TILE - 12, TILE - 12);
            wctx.strokeStyle = '#1f282c';
            wctx.lineWidth = 2.5;
            wctx.strokeRect(x + 6, y + 6, TILE - 12, TILE - 12);
            // Rejillas de ventilación
            wctx.fillStyle = '#1c2427';
            for (var gy = y + 12; gy <= y + TILE - 14; gy += 6) {
                wctx.fillRect(x + 11, gy, TILE - 22, 3);
            }
            // Luz piloto roja
            wctx.fillStyle = '#ff4757';
            wctx.beginPath(); wctx.arc(x + TILE - 12, y + 11, 3, 0, Math.PI * 2); wctx.fill();
        }
        wctx.restore();
    }

    // ------------------------------------------------------------
    // 7. LÓGICA DE MOVIMIENTO TIPO PAC-MAN E IA DE TROODONES
    // ------------------------------------------------------------
    function applyFacingFromDirection(entity, newDx, newDy) {
        if (newDx < 0) {
            entity.facing = -1; // Mira izquierda (nativo)
        } else if (newDx > 0) {
            entity.facing = 1;  // Mira derecha (invertido horizontalmente)
        } else if (newDy !== 0) {
            // Al invertir dirección vertical (arriba <-> abajo), también invierte la imagen
            if (entity.lastDy !== 0 && newDy !== entity.lastDy) {
                entity.facing = -entity.facing;
            }
            entity.lastDy = newDy;
        }
    }

    function updateLaura(dt) {
        var lvl = LEVELS[currentLevelIdx];
        var speed = lvl.lauraSpeed * (laura.flareTimer > 0 ? 1.07 : 1.0);

        // Cooldown de mordida y temporizador de bengala
        if (laura.biteCooldown > 0) laura.biteCooldown = Math.max(0, laura.biteCooldown - dt);

        if (laura.flareTimer > 0) {
            laura.flareTimer -= dt;
            // Chispas y humo mientras la bengala está encendida
            if (Math.random() < 0.65) {
                var fx = laura.x + laura.facing * 16;
                var fy = laura.y - 10;
                particles.push({
                    x: fx + (Math.random() - 0.5) * 8,
                    y: fy + (Math.random() - 0.5) * 6,
                    vx: (Math.random() - 0.5) * 45 - laura.dx * 20,
                    vy: -25 - Math.random() * 55,
                    r: 2 + Math.random() * 3.5,
                    color: Math.random() < 0.7 ? '#ff9f1a' : '#fff200',
                    life: 0.35 + Math.random() * 0.3,
                    maxLife: 0.65
                });
            }
            if (laura.flareTimer <= 0) {
                laura.flareTimer = 0;
                sfxFlareOff();
                addFloatingText('¡BENGALA APAGADA! ¡CORRE!', laura.x, laura.y - 30, '#ff9f43');
            }
        }

        // Veneno activo: disminuye la barra de vida continuamente
        if (laura.isPoisoned) {
            laura.hp -= laura.poisonRate * dt;
            // Burbujas tóxicas alrededor de Laura
            if (Math.random() < 0.35) {
                particles.push({
                    x: laura.x + (Math.random() - 0.5) * 26,
                    y: laura.y + (Math.random() - 0.5) * 20,
                    vx: (Math.random() - 0.5) * 18,
                    vy: -18 - Math.random() * 28,
                    r: 2.5 + Math.random() * 3,
                    color: Math.random() < 0.5 ? '#22c55e' : '#a855f7',
                    life: 0.5 + Math.random() * 0.4,
                    maxLife: 0.9
                });
            }

            // Salvaguarda anti-bloqueo: si está envenenada y ya no quedan medicinas, genera una de emergencia
            var activeMeds = 0;
            for (var m = 0; m < medkits.length; m++) if (medkits[m].active) activeMeds++;
            if (activeMeds === 0) {
                emergencyMedTimer += dt;
                if (emergencyMedTimer >= 4.2) {
                    emergencyMedTimer = 0;
                    spawnEmergencyMedkit();
                }
            }

            if (laura.hp <= 0) {
                laura.hp = 0;
                updateHUD();
                triggerLose();
                return;
            }
        }

        // Posición en cuadrícula
        var col = Math.floor(laura.x / TILE);
        var row = Math.floor(laura.y / TILE);
        var center = tileCenter(col, row);
        var distToCenterX = Math.abs(laura.x - center.x);
        var distToCenterY = Math.abs(laura.y - center.y);
        var snapTol = Math.max(7, speed * dt * 1.45);

        // 1. Reversión inmediata 180° en cualquier punto del pasillo
        if (laura.desiredDx !== 0 && laura.desiredDx === -laura.dx && laura.dy === 0) {
            laura.dx = laura.desiredDx;
            applyFacingFromDirection(laura, laura.dx, 0);
        } else if (laura.desiredDy !== 0 && laura.desiredDy === -laura.dy && laura.dx === 0) {
            laura.dy = laura.desiredDy;
            applyFacingFromDirection(laura, 0, laura.dy);
        }

        // 2. Giro asistido en intersecciones (cornering Pac-Man)
        if ((laura.desiredDx !== 0 || laura.desiredDy !== 0) &&
            (laura.desiredDx !== laura.dx || laura.desiredDy !== laura.dy)) {
            if (distToCenterX <= snapTol && distToCenterY <= snapTol) {
                if (isTileWalkable(col + laura.desiredDx, row + laura.desiredDy)) {
                    laura.x = center.x;
                    laura.y = center.y;
                    laura.dx = laura.desiredDx;
                    laura.dy = laura.desiredDy;
                    applyFacingFromDirection(laura, laura.dx, laura.dy);
                }
            }
        }

        // 3. Avanzar en la dirección actual respetando paredes
        if (laura.dx !== 0 || laura.dy !== 0) {
            var nextX = laura.x + laura.dx * speed * dt;
            var nextY = laura.y + laura.dy * speed * dt;

            // Alinear eje perpendicular al carril
            if (laura.dx !== 0) nextY = center.y;
            if (laura.dy !== 0) nextX = center.x;

            // Verificar colisión contra la casilla siguiente al pasar el centro
            var nextCol = col + laura.dx;
            var nextRow = row + laura.dy;
            var canContinue = isTileWalkable(nextCol, nextRow);

            if (!canContinue) {
                if ((laura.dx > 0 && nextX >= center.x) ||
                    (laura.dx < 0 && nextX <= center.x) ||
                    (laura.dy > 0 && nextY >= center.y) ||
                    (laura.dy < 0 && nextY <= center.y)) {
                    nextX = center.x;
                    nextY = center.y;
                    laura.dx = 0;
                    laura.dy = 0;
                }
            }

            laura.x = nextX;
            laura.y = nextY;

            // Pasadizo lateral wrap-around (estilo Pac-Man)
            if (laura.x < -TILE * 0.35) laura.x = LW + TILE * 0.3;
            else if (laura.x > LW + TILE * 0.35) laura.x = -TILE * 0.3;

            if (laura.dx !== 0 || laura.dy !== 0) {
                laura.walkPhase += dt * 13;
            }
        }

        // 4. Recolección de elementos en el laberinto
        checkCollectibles();
    }

    function spawnEmergencyMedkit() {
        var best = null;
        var bestDist = -1;
        for (var r = 1; r < ROWS - 1; r++) {
            for (var c = 1; c < COLS - 1; c++) {
                if (!isSolidChar(grid[r][c]) && grid[r][c] !== 'E') {
                    var ctr = tileCenter(c, r);
                    var d = Math.hypot(ctr.x - laura.x, ctr.y - laura.y);
                    if (d > TILE * 4 && d > bestDist) {
                        bestDist = d;
                        best = { col: c, row: r };
                    }
                }
            }
        }
        if (best) {
            medkits.push({ col: best.col, row: best.row, active: true, pulse: 0 });
            var pos = tileCenter(best.col, best.row);
            addFloatingText('💊 ¡MEDICINA DE EMERGENCIA!', pos.x, pos.y - 20, '#2ecc71');
            sfxMedicine();
        }
    }

    function checkCollectibles() {
        var col = Math.floor(laura.x / TILE);
        var row = Math.floor(laura.y / TILE);
        if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return;

        // Balizas de energía (pellets Pac-Man)
        if (pellets[row] && pellets[row][col]) {
            var pCtr = tileCenter(col, row);
            if (Math.hypot(laura.x - pCtr.x, laura.y - pCtr.y) < TILE * 0.48) {
                pellets[row][col] = false;
                pelletsCollected++;
                score += 10;
                sfxPellet();

                // Chispita dorada
                for (var i = 0; i < 4; i++) {
                    particles.push({
                        x: pCtr.x, y: pCtr.y,
                        vx: (Math.random() - 0.5) * 70,
                        vy: (Math.random() - 0.5) * 70,
                        r: 2.2, color: '#ffd166', life: 0.25, maxLife: 0.25
                    });
                }

                // ¿Todas las balizas recolectadas? ¡Abrir la compuerta de salida!
                if (pelletsCollected >= pelletsTotal && !exitTile.open) {
                    exitTile.open = true;
                    sfxExitOpen();
                    var eCtr = tileCenter(exitTile.col, exitTile.row);
                    addFloatingText('🚪 ¡SALIDA DESBLOQUEADA! ¡ESCAPA!', eCtr.x, eCtr.y + 18, '#2ecc71');
                    addFloatingText('¡VE A LA SALIDA VERDE!', laura.x, laura.y - 34, '#55efc4');
                }
            }
        }

        // Bengalas (Falme Off -> enciende Falme On por 7 segundos!)
        for (var f = 0; f < flares.length; f++) {
            var fl = flares[f];
            if (!fl.active) continue;
            var fCtr = tileCenter(fl.col, fl.row);
            if (Math.hypot(laura.x - fCtr.x, laura.y - fCtr.y) < TILE * 0.58) {
                fl.active = false;
                laura.flareTimer = FLARE_DURATION;
                flareFlash = 0.4;
                score += 100;
                sfxFlareOn();
                addFloatingText('🔥 ¡BENGALA ENCENDIDA! (7s)', fCtr.x, fCtr.y - 24, '#ffd166');

                // Hacer que todos los Troodones den media vuelta inmediata y huyan
                for (var t = 0; t < troodons.length; t++) {
                    var tr = troodons[t];
                    if (tr.dx !== 0 || tr.dy !== 0) {
                        tr.dx = -tr.dx;
                        tr.dy = -tr.dy;
                        applyFacingFromDirection(tr, tr.dx, tr.dy);
                        tr.lastDecisionTile = '';
                    }
                }

                // Explosión de chispas de ignición
                for (var s = 0; s < 18; s++) {
                    var ang = (Math.PI * 2 * s) / 18;
                    particles.push({
                        x: fCtr.x, y: fCtr.y,
                        vx: Math.cos(ang) * (70 + Math.random() * 80),
                        vy: Math.sin(ang) * (70 + Math.random() * 80),
                        r: 3 + Math.random() * 2.5,
                        color: s % 2 === 0 ? '#ff6b00' : '#ffe66d',
                        life: 0.45, maxLife: 0.45
                    });
                }
            }
        }

        // Medicina (Medicine.png -> cura el veneno y recupera vida)
        for (var m = 0; m < medkits.length; m++) {
            var mk = medkits[m];
            if (!mk.active) continue;
            var mCtr = tileCenter(mk.col, mk.row);
            if (Math.hypot(laura.x - mCtr.x, laura.y - mCtr.y) < TILE * 0.58) {
                // Solo consume si está envenenada o herida, o si ya tiene 100% la recoge igual dando bono
                mk.active = false;
                var wasPoisoned = laura.isPoisoned;
                laura.isPoisoned = false;
                laura.poisonRate = 0;
                laura.hp = Math.min(MAX_HP, laura.hp + MEDKIT_HEAL);
                healFlash = 0.45;
                score += 120;
                sfxMedicine();
                addFloatingText(
                    wasPoisoned ? '💊 ¡VENENO CURADO! +45% VIDA' : '💊 ¡BOTIQUÍN! +45% VIDA',
                    mCtr.x, mCtr.y - 24, '#2ecc71'
                );
                for (var h = 0; h < 14; h++) {
                    var ha = Math.random() * Math.PI * 2;
                    particles.push({
                        x: mCtr.x, y: mCtr.y,
                        vx: Math.cos(ha) * (40 + Math.random() * 65),
                        vy: Math.sin(ha) * (40 + Math.random() * 65),
                        r: 3, color: '#55efc4', life: 0.5, maxLife: 0.5
                    });
                }
            }
        }

        // Compuerta de salida (E)
        if (exitTile.open) {
            var exCtr = tileCenter(exitTile.col, exitTile.row);
            if (Math.hypot(laura.x - exCtr.x, laura.y - exCtr.y) < TILE * 0.55) {
                score += 500 + Math.round(laura.hp * 3);
                triggerLevelComplete();
            }
        }
    }

    function chooseTroodonDirection(tr, col, row, isFleeing) {
        var dirs = [
            { dx: 1, dy: 0 },
            { dx: -1, dy: 0 },
            { dx: 0, dy: 1 },
            { dx: 0, dy: -1 }
        ];

        // Filtrar direcciones caminables
        var valid = [];
        for (var i = 0; i < dirs.length; i++) {
            var d = dirs[i];
            if (isTileWalkable(col + d.dx, row + d.dy)) {
                valid.push(d);
            }
        }
        if (valid.length === 0) return { dx: 0, dy: 0 };

        // Evitar revertir 180° a menos que sea la única opción
        var nonReverse = [];
        for (var j = 0; j < valid.length; j++) {
            if (!(valid[j].dx === -tr.dx && valid[j].dy === -tr.dy)) {
                nonReverse.push(valid[j]);
            }
        }
        var pool = nonReverse.length > 0 ? nonReverse : valid;

        // Objetivo táctico según estado (huyendo de bengala vs persiguiendo)
        var targetX = laura.x;
        var targetY = laura.y;

        if (!isFleeing) {
            if (tr.role === 'ambusher') {
                targetX = laura.x + laura.dx * TILE * 3.5;
                targetY = laura.y + laura.dy * TILE * 3.5;
            } else if (tr.role === 'flanker') {
                // Alterna entre flanquear y perseguir directo
                if (Math.floor(levelElapsed / 6) % 2 === 0) {
                    targetX = laura.x - laura.dx * TILE * 2.5 + laura.dy * TILE * 2.5;
                    targetY = laura.y - laura.dy * TILE * 2.5 + laura.dx * TILE * 2.5;
                }
            } else if (tr.role === 'patrol') {
                var dist = Math.hypot(tr.x - laura.x, tr.y - laura.y);
                if (dist < TILE * 3.5) {
                    // Cuando está muy cerca, busca cerrar el paso hacia la salida
                    var ex = tileCenter(exitTile.col, exitTile.row);
                    targetX = (laura.x + ex.x) * 0.5;
                    targetY = (laura.y + ex.y) * 0.5;
                }
            }
        }

        // Pequeña aleatoriedad para evitar que dos Troodones se fusionen exactamente
        if (Math.random() < 0.14 && !isFleeing) {
            return pool[Math.floor(Math.random() * pool.length)];
        }

        var bestDir = pool[0];
        var bestScore = isFleeing ? -Infinity : Infinity;

        for (var k = 0; k < pool.length; k++) {
            var cand = pool[k];
            var nc = ((col + cand.dx) % COLS + COLS) % COLS;
            var nr = row + cand.dy;
            var ctr = tileCenter(nc, nr);
            var distSq = (ctr.x - targetX) * (ctr.x - targetX) + (ctr.y - targetY) * (ctr.y - targetY);

            if (isFleeing) {
                if (distSq > bestScore) {
                    bestScore = distSq;
                    bestDir = cand;
                }
            } else {
                if (distSq < bestScore) {
                    bestScore = distSq;
                    bestDir = cand;
                }
            }
        }
        return bestDir;
    }

    function updateTroodons(dt) {
        var lvl = LEVELS[currentLevelIdx];
        var isFleeing = laura.flareTimer > 0;

        for (var i = 0; i < troodons.length; i++) {
            var tr = troodons[i];

            if (tr.releaseDelay > 0) {
                tr.releaseDelay -= dt;
                continue;
            }

            if (tr.stunnedTimer > 0) {
                tr.stunnedTimer -= dt;
                continue;
            }

            var baseSpd = isFleeing ? lvl.fleeSpeed : lvl.troodonSpeed;
            var speed = baseSpd * tr.speedMult;

            var col = Math.floor(tr.x / TILE);
            var row = Math.floor(tr.y / TILE);
            var clampedCol = Math.max(0, Math.min(COLS - 1, col));
            var clampedRow = Math.max(0, Math.min(ROWS - 1, row));
            var center = tileCenter(clampedCol, clampedRow);

            var snapTol = Math.max(5, speed * dt * 1.35);
            var tileKey = clampedCol + ',' + clampedRow;

            if (Math.abs(tr.x - center.x) <= snapTol && Math.abs(tr.y - center.y) <= snapTol) {
                if (tr.lastDecisionTile !== tileKey || !isTileWalkable(clampedCol + tr.dx, clampedRow + tr.dy)) {
                    tr.x = center.x;
                    tr.y = center.y;
                    var chosen = chooseTroodonDirection(tr, clampedCol, clampedRow, isFleeing);
                    if (chosen.dx !== tr.dx || chosen.dy !== tr.dy) {
                        tr.dx = chosen.dx;
                        tr.dy = chosen.dy;
                        applyFacingFromDirection(tr, tr.dx, tr.dy);
                    }
                    tr.lastDecisionTile = tileKey;
                }
            }

            tr.x += tr.dx * speed * dt;
            tr.y += tr.dy * speed * dt;

            // Alinear al centro del pasillo
            if (tr.dx !== 0) tr.y = center.y;
            if (tr.dy !== 0) tr.x = center.x;

            // Wrap lateral (conductos laterales)
            if (tr.x < -TILE * 0.35) {
                tr.x = LW + TILE * 0.3;
                tr.lastDecisionTile = '';
            } else if (tr.x > LW + TILE * 0.35) {
                tr.x = -TILE * 0.3;
                tr.lastDecisionTile = '';
            }

            tr.walkPhase += dt * (isFleeing ? 16 : 11);

            // Colisión con Laura
            var d = Math.hypot(tr.x - laura.x, tr.y - laura.y);
            if (d < TILE * 0.62) {
                if (isFleeing) {
                    // Si Laura alcanza a un Troodon asustado con la bengala encendida, huye de regreso a su nido
                    var home = tileCenter(tr.homeCol, tr.homeRow);
                    tr.x = home.x;
                    tr.y = home.y;
                    tr.stunnedTimer = 2.8;
                    tr.lastDecisionTile = '';
                    score += 150;
                    sfxScareTroodon();
                    addFloatingText('🔥 ¡TROODON AHUYENTADO! +150', laura.x, laura.y - 32, '#ffd166');
                    for (var p = 0; p < 12; p++) {
                        var ang = Math.random() * Math.PI * 2;
                        particles.push({
                            x: laura.x, y: laura.y,
                            vx: Math.cos(ang) * 90, vy: Math.sin(ang) * 90,
                            r: 3, color: '#ff9f43', life: 0.4, maxLife: 0.4
                        });
                    }
                } else if (laura.biteCooldown <= 0) {
                    // ¡Mordida venenosa de Troodon!
                    laura.biteCooldown = BITE_COOLDOWN;
                    laura.hp = Math.max(0, laura.hp - BITE_DAMAGE);
                    laura.isPoisoned = true;
                    laura.poisonRate = Math.min(MAX_POISON_RATE, laura.poisonRate === 0 ? BASE_POISON_RATE : laura.poisonRate + 2.0);
                    poisonFlash = 0.65;
                    shakeTimer = 0.38;
                    shakeMag = 9;
                    sfxBite();

                    addFloatingText('☠️ ¡VENENO INYECTADO! BUSCA MEDICINA', laura.x, laura.y - 34, '#d8b4fe');

                    // El Troodon retrocede brevemente tras morder
                    tr.dx = -tr.dx;
                    tr.dy = -tr.dy;
                    applyFacingFromDirection(tr, tr.dx, tr.dy);
                    tr.lastDecisionTile = '';
                    tr.stunnedTimer = 0.65;

                    for (var b = 0; b < 14; b++) {
                        var ba = Math.random() * Math.PI * 2;
                        particles.push({
                            x: laura.x, y: laura.y,
                            vx: Math.cos(ba) * (55 + Math.random() * 65),
                            vy: Math.sin(ba) * (55 + Math.random() * 65),
                            r: 3.2, color: b % 2 === 0 ? '#22c55e' : '#a855f7',
                            life: 0.55, maxLife: 0.55
                        });
                    }

                    if (laura.hp <= 0) {
                        updateHUD();
                        triggerLose();
                        return;
                    }
                }
            }
        }
    }

    function addFloatingText(text, x, y, color) {
        floatingTexts.push({
            text: text,
            x: Math.max(110, Math.min(LW - 110, x)),
            y: Math.max(36, Math.min(LH - 24, y)),
            color: color || '#fff',
            life: 1.5,
            maxLife: 1.5
        });
    }

    function updateEffects(dt) {
        if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
        if (poisonFlash > 0) poisonFlash = Math.max(0, poisonFlash - dt);
        if (healFlash > 0) healFlash = Math.max(0, healFlash - dt);
        if (flareFlash > 0) flareFlash = Math.max(0, flareFlash - dt);

        for (var i = particles.length - 1; i >= 0; i--) {
            var p = particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;
            if (p.life <= 0) particles.splice(i, 1);
        }

        for (var j = floatingTexts.length - 1; j >= 0; j--) {
            var ft = floatingTexts[j];
            ft.y -= 26 * dt;
            ft.life -= dt;
            if (ft.life <= 0) floatingTexts.splice(j, 1);
        }
    }

    function updateGame(dt) {
        totalElapsed += dt;
        levelElapsed += dt;

        // Reproducción periódica del audio Troodon SFX
        troodonSfxTimer -= dt;
        if (troodonSfxTimer <= 0) {
            playTroodonSFX(0.55);
            troodonSfxTimer = 8.0 + Math.random() * 6.0; // Cada 8 a 14 segundos
        }

        updateLaura(dt);
        if (state !== 'playing') return;
        updateTroodons(dt);
        if (state !== 'playing') return;
        updateEffects(dt);
        updateHUD();
    }

    // ------------------------------------------------------------
    // 8. RENDERIZADO DEL CANVAS
    // ------------------------------------------------------------
    function drawScene() {
        if (!ctx) return;
        ctx.save();

        // Sacudida de cámara tras mordida
        if (shakeTimer > 0) {
            var sx = (Math.random() - 0.5) * 2 * shakeMag * (shakeTimer / 0.38);
            var sy = (Math.random() - 0.5) * 2 * shakeMag * (shakeTimer / 0.38);
            ctx.translate(sx, sy);
        }

        // 1. Fondo del túnel (Fondo Tunel.jpg)
        if (imgs.bg.complete && imgs.bg.naturalWidth > 0) {
            ctx.drawImage(imgs.bg, 0, 0, LW, LH);
            // Oscurecimiento atmosférico sutil para que sprites y balizas resalten
            ctx.fillStyle = 'rgba(4, 10, 8, 0.36)';
            ctx.fillRect(0, 0, LW, LH);
        } else {
            ctx.fillStyle = '#1b211e';
            ctx.fillRect(0, 0, LW, LH);
        }

        // 2. Paredes y obstáculos pre-renderizados
        if (wallCanvas) {
            ctx.drawImage(wallCanvas, 0, 0);
        }

        // 3. Compuerta de salida (E)
        drawExitGate();

        // 4. Balizas de energía (estilo Pac-Man pellets)
        drawPellets();

        // 5. Bengalas apagadas (Falme Off.png) en el mapa
        drawFlares();

        // 6. Medicinas (Medicine.png) en el mapa
        drawMedkits();

        // 7. Troodones (con inversión de imagen según dirección)
        drawTroodons();

        // 8. Laura (con inversión de imagen según dirección + Falme On.png cuando la bengala está encendida)
        drawLaura();

        // 9. Partículas
        drawParticles();

        // 10. Iluminación dinámica del túnel (bengala encendida vs oscuridad + efecto veneno)
        drawAtmosphereAndLighting();

        // 11. Textos flotantes
        drawFloatingTexts();

        ctx.restore();
    }

    function drawExitGate() {
        var x = exitTile.col * TILE;
        var y = exitTile.row * TILE;
        var cx = x + TILE * 0.5;
        var cy = y + TILE * 0.5;
        var pulse = 0.5 + 0.5 * Math.sin(levelElapsed * 6);

        ctx.save();
        if (exitTile.open) {
            // Compuerta abierta en verde brillante
            var grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, TILE * 0.95);
            grad.addColorStop(0, 'rgba(46, 204, 113, ' + (0.65 + pulse * 0.25) + ')');
            grad.addColorStop(1, 'rgba(46, 204, 113, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(cx, cy, TILE * 0.95, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(10, 50, 28, 0.88)';
            ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
            ctx.strokeStyle = '#55efc4';
            ctx.lineWidth = 3;
            ctx.strokeRect(x + 4, y + 4, TILE - 8, TILE - 8);

            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 11px "Orbitron", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('SALIDA', cx, cy - 5);
            ctx.fillStyle = '#55efc4';
            ctx.font = 'bold 14px "Share Tech Mono", monospace';
            ctx.fillText('▲', cx, cy + 10 - pulse * 3);
        } else {
            // Compuerta sellada en rojo
            ctx.fillStyle = 'rgba(40, 12, 12, 0.85)';
            ctx.fillRect(x + 5, y + 5, TILE - 10, TILE - 10);
            ctx.strokeStyle = 'rgba(231, 76, 60, 0.75)';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 5, y + 5, TILE - 10, TILE - 10);

            ctx.fillStyle = '#ff6b6b';
            ctx.font = 'bold 9px "Orbitron", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('SALIDA', cx, cy - 6);
            ctx.fillText('🔒', cx, cy + 8);
        }
        ctx.restore();
    }

    function drawPellets() {
        var remaining = pelletsTotal - pelletsCollected;
        var pulse = 0.5 + 0.5 * Math.sin(levelElapsed * 7);
        var radius = remaining <= 12 ? (5.2 + pulse * 1.8) : 4.2;

        ctx.save();
        for (var r = 0; r < ROWS; r++) {
            for (var c = 0; c < COLS; c++) {
                if (!pellets[r][c]) continue;
                var cx = c * TILE + TILE * 0.5;
                var cy = r * TILE + TILE * 0.5;

                // Halo brillante
                ctx.fillStyle = remaining <= 12 ? 'rgba(85, 239, 196, 0.35)' : 'rgba(255, 209, 102, 0.28)';
                ctx.beginPath();
                ctx.arc(cx, cy, radius + 4, 0, Math.PI * 2);
                ctx.fill();

                // Núcleo de baliza
                ctx.fillStyle = remaining <= 12 ? '#55efc4' : '#ffd166';
                ctx.beginPath();
                ctx.arc(cx, cy, radius, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    function drawFlares() {
        var sp = SPRITES.flameOff;
        for (var i = 0; i < flares.length; i++) {
            var fl = flares[i];
            if (!fl.active) continue;
            var ctr = tileCenter(fl.col, fl.row);
            var bob = Math.sin(levelElapsed * 5 + fl.pulse) * 3;
            var glow = 0.45 + 0.35 * Math.sin(levelElapsed * 6 + fl.pulse);

            ctx.save();
            // Aura naranja pulsante para ubicar bengalas fácilmente
            var g = ctx.createRadialGradient(ctr.x, ctr.y, 2, ctr.x, ctr.y, 24);
            g.addColorStop(0, 'rgba(255, 140, 30, ' + glow + ')');
            g.addColorStop(1, 'rgba(255, 100, 0, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(ctr.x, ctr.y, 24, 0, Math.PI * 2);
            ctx.fill();

            if (imgs.flameOff.complete && imgs.flameOff.naturalWidth > 0) {
                var size = 34;
                ctx.drawImage(imgs.flameOff, sp.sx, sp.sy, sp.sw, sp.sh, ctr.x - size * 0.5, ctr.y - size * 0.5 + bob, size, size);
            } else {
                ctx.fillStyle = '#e74c3c';
                ctx.fillRect(ctr.x - 4, ctr.y - 12 + bob, 8, 24);
            }
            ctx.restore();
        }
    }

    function drawMedkits() {
        var sp = SPRITES.medicine;
        for (var i = 0; i < medkits.length; i++) {
            var mk = medkits[i];
            if (!mk.active) continue;
            var ctr = tileCenter(mk.col, mk.row);
            var bob = Math.sin(levelElapsed * 4.5 + mk.pulse) * 3;
            var glow = laura.isPoisoned ? (0.65 + 0.35 * Math.sin(levelElapsed * 10)) : 0.35;

            ctx.save();
            var g = ctx.createRadialGradient(ctr.x, ctr.y, 2, ctr.x, ctr.y, laura.isPoisoned ? 30 : 22);
            g.addColorStop(0, 'rgba(46, 204, 113, ' + glow + ')');
            g.addColorStop(1, 'rgba(46, 204, 113, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(ctr.x, ctr.y, laura.isPoisoned ? 30 : 22, 0, Math.PI * 2);
            ctx.fill();

            if (imgs.medicine.complete && imgs.medicine.naturalWidth > 0) {
                var h = 34;
                var w = h * (sp.sw / sp.sh);
                ctx.drawImage(imgs.medicine, sp.sx, sp.sy, sp.sw, sp.sh, ctr.x - w * 0.5, ctr.y - h * 0.5 + bob, w, h);
            } else {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(ctr.x - 10, ctr.y - 12 + bob, 20, 24);
                ctx.fillStyle = '#e74c3c';
                ctx.fillRect(ctr.x - 2, ctr.y - 6 + bob, 4, 12);
                ctx.fillRect(ctr.x - 6, ctr.y - 2 + bob, 12, 4);
            }
            ctx.restore();
        }
    }

    function drawTroodons() {
        var sp = SPRITES.troodon;
        var isFleeing = laura.flareTimer > 0;
        var flareEndingSoon = isFleeing && laura.flareTimer <= 2.0;

        for (var i = 0; i < troodons.length; i++) {
            var tr = troodons[i];
            var bob = Math.sin(tr.walkPhase) * 2.5;
            var blinkWarn = flareEndingSoon && (Math.floor(levelElapsed * 12) % 2 === 0);

            ctx.save();
            ctx.translate(tr.x, tr.y + bob);

            // Sombra en el suelo
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.beginPath();
            ctx.ellipse(0, 17, 19, 7, 0, 0, Math.PI * 2);
            ctx.fill();

            // Halo según estado (huyendo de bengala vs acechando)
            if (isFleeing) {
                ctx.fillStyle = blinkWarn ? 'rgba(255, 255, 255, 0.35)' : 'rgba(52, 152, 219, 0.32)';
                ctx.beginPath();
                ctx.arc(0, 0, 26, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillStyle = 'rgba(180, 40, 255, 0.16)';
                ctx.beginPath();
                ctx.arc(0, 0, 24, 0, Math.PI * 2);
                ctx.fill();
            }

            if (tr.stunnedTimer > 0) {
                ctx.globalAlpha = 0.45;
            }

            // Inversión horizontal cuando cambia de dirección
            // Troodon Model.png mira originalmente a la IZQUIERDA (facing === -1 -> scaleX = 1)
            // Cuando mira a la DERECHA (facing === 1 -> scaleX = -1)
            ctx.save();
            ctx.scale(tr.facing === 1 ? -1 : 1, 1);

            if (isFleeing) {
                // Ligero temblor al huir del fuego
                ctx.rotate(Math.sin(levelElapsed * 24 + i) * 0.08);
            }

            if (imgs.troodon.complete && imgs.troodon.naturalWidth > 0) {
                var drawW = 70;
                var drawH = drawW * (sp.sh / sp.sw);
                ctx.drawImage(imgs.troodon, sp.sx, sp.sy, sp.sw, sp.sh, -drawW * 0.5, -drawH * 0.5, drawW, drawH);

                // Ojo brillante en la oscuridad cuando está persiguiendo
                if (!isFleeing && tr.stunnedTimer <= 0) {
                    ctx.fillStyle = '#d4ff00';
                    ctx.shadowColor = '#d4ff00';
                    ctx.shadowBlur = 8;
                    ctx.beginPath();
                    ctx.arc(-drawW * 0.33, -drawH * 0.28, 2.3, 0, Math.PI * 2);
                    ctx.fill();
                }
            } else {
                ctx.fillStyle = isFleeing ? '#3498db' : '#8e44ad';
                ctx.beginPath();
                ctx.arc(0, 0, 16, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();

            // Símbolo de pánico sobre el Troodon mientras huye de la bengala
            if (isFleeing && tr.stunnedTimer <= 0) {
                ctx.fillStyle = blinkWarn ? '#ff6b6b' : '#74b9ff';
                ctx.font = 'bold 14px "Orbitron", monospace';
                ctx.textAlign = 'center';
                ctx.fillText('!', 0, -23);
            }

            ctx.restore();
        }
    }

    function drawLaura() {
        var sp = SPRITES.laura;
        var spFlareOn = SPRITES.flameOn;
        var bob = (laura.dx !== 0 || laura.dy !== 0) ? Math.sin(laura.walkPhase) * 2.5 : 0;

        ctx.save();
        ctx.translate(laura.x, laura.y + bob);

        // Parpadeo de invulnerabilidad breve tras recibir mordida
        if (laura.biteCooldown > 0 && Math.floor(levelElapsed * 16) % 2 === 0) {
            ctx.globalAlpha = 0.55;
        }

        // Sombra en el suelo
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(0, 21, 15, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Halo verde/morado si está envenenada
        if (laura.isPoisoned) {
            ctx.strokeStyle = (Math.floor(levelElapsed * 8) % 2 === 0) ? 'rgba(34, 197, 94, 0.85)' : 'rgba(168, 85, 247, 0.85)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, 25, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Inversión horizontal cuando Laura cambia de dirección
        // Laura Model.png mira originalmente a la IZQUIERDA (facing === -1 -> scaleX = 1)
        // Cuando mira a la DERECHA (facing === 1 -> scaleX = -1)
        ctx.save();
        ctx.scale(laura.facing === 1 ? -1 : 1, 1);

        if (imgs.laura.complete && imgs.laura.naturalWidth > 0) {
            var drawH = 58;
            var drawW = drawH * (sp.sw / sp.sh);
            ctx.drawImage(imgs.laura, sp.sx, sp.sy, sp.sw, sp.sh, -drawW * 0.5, -drawH * 0.5 - 2, drawW, drawH);
        } else {
            ctx.fillStyle = '#f1c40f';
            ctx.beginPath();
            ctx.arc(0, 0, 16, 0, Math.PI * 2);
            ctx.fill();
        }

        // Si la bengala está ENCENDIDA -> dibuja Falme On.png en la mano de Laura!
        if (laura.flareTimer > 0 && imgs.flameOn.complete && imgs.flameOn.naturalWidth > 0) {
            var flicker = 1 + Math.sin(levelElapsed * 35) * 0.08;
            var fSize = 36 * flicker;
            // En coordenadas locales (Laura mirando izquierda), su mano adelantada está hacia -x
            ctx.save();
            ctx.translate(-17, -14);
            ctx.scale(-1, 1); // Orientar la llama hacia afuera
            ctx.drawImage(imgs.flameOn, spFlareOn.sx, spFlareOn.sy, spFlareOn.sw, spFlareOn.sh, -fSize * 0.5, -fSize * 0.6, fSize, fSize);
            ctx.restore();
        }

        ctx.restore();

        // Pequeña barra flotante de cuenta regresiva de bengala sobre Laura (7s)
        if (laura.flareTimer > 0) {
            var pct = Math.max(0, laura.flareTimer / FLARE_DURATION);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
            ctx.fillRect(-20, -35, 40, 6);
            ctx.fillStyle = laura.flareTimer <= 2.0 ? '#ff4757' : '#ffd166';
            ctx.fillRect(-19, -34, 38 * pct, 4);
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

    function drawAtmosphereAndLighting() {
        ctx.save();

        // Resplandor cálido de fuego cuando la bengala está encendida (7 segundos)
        if (laura.flareTimer > 0) {
            var flickerR = 175 + Math.sin(levelElapsed * 28) * 14;
            var fadeFactor = laura.flareTimer < 1.5 ? (0.45 + 0.55 * (laura.flareTimer / 1.5)) : 1.0;
            var fireGrad = ctx.createRadialGradient(laura.x, laura.y, 12, laura.x, laura.y, flickerR);
            fireGrad.addColorStop(0, 'rgba(255, 190, 60, ' + (0.34 * fadeFactor) + ')');
            fireGrad.addColorStop(0.5, 'rgba(255, 95, 20, ' + (0.16 * fadeFactor) + ')');
            fireGrad.addColorStop(1, 'rgba(255, 60, 0, 0)');
            ctx.fillStyle = fireGrad;
            ctx.fillRect(0, 0, LW, LH);
        } else {
            // Viñeta oscura sutil del túnel subterráneo
            var vig = ctx.createRadialGradient(laura.x, laura.y, 120, laura.x, laura.y, 680);
            vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
            vig.addColorStop(1, 'rgba(0, 5, 4, 0.45)');
            ctx.fillStyle = vig;
            ctx.fillRect(0, 0, LW, LH);
        }

        // Efecto de veneno activo en los bordes de pantalla
        if (laura.isPoisoned) {
            var pv = 0.22 + 0.14 * Math.sin(levelElapsed * 7);
            var pGrad = ctx.createRadialGradient(LW * 0.5, LH * 0.5, LH * 0.35, LW * 0.5, LH * 0.5, LW * 0.62);
            pGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
            pGrad.addColorStop(1, 'rgba(130, 30, 190, ' + pv + ')');
            ctx.fillStyle = pGrad;
            ctx.fillRect(0, 0, LW, LH);
        }

        // Destellos puntuales (mordida / medicina / ignición)
        if (poisonFlash > 0) {
            ctx.fillStyle = 'rgba(168, 85, 247, ' + (poisonFlash * 0.45) + ')';
            ctx.fillRect(0, 0, LW, LH);
        }
        if (healFlash > 0) {
            ctx.fillStyle = 'rgba(46, 204, 113, ' + (healFlash * 0.35) + ')';
            ctx.fillRect(0, 0, LW, LH);
        }
        if (flareFlash > 0) {
            ctx.fillStyle = 'rgba(255, 165, 30, ' + (flareFlash * 0.32) + ')';
            ctx.fillRect(0, 0, LW, LH);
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
            ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
            ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
        }
        ctx.restore();
    }

    // ------------------------------------------------------------
    // 9. ACTUALIZACIÓN DEL HUD
    // ------------------------------------------------------------
    function updateHUD() {
        var lvl = LEVELS[currentLevelIdx];

        var lvlPill = document.getElementById('et-level-pill');
        if (lvlPill) lvlPill.textContent = 'NIVEL ' + lvl.num + ' / ' + LEVELS.length;

        // Vida y Veneno
        var hpBox = document.getElementById('et-hp-box');
        var hpLabel = document.getElementById('et-hp-label');
        var hpFill = document.getElementById('et-hp-fill');
        var hpPct = Math.max(0, Math.ceil(laura.hp));
        if (hpBox) hpBox.classList.toggle('poisoned', laura.isPoisoned);
        if (hpLabel) {
            hpLabel.textContent = (laura.isPoisoned ? '☠️ VENENO ' : '❤️ ') + hpPct + '%';
        }
        if (hpFill) {
            hpFill.style.width = hpPct + '%';
            hpFill.classList.toggle('poisoned', laura.isPoisoned);
            hpFill.classList.toggle('low', !laura.isPoisoned && hpPct <= 35);
        }

        // Bengala (Falme Off.png <-> Falme On.png)
        var flareBox = document.getElementById('et-flare-box');
        var flareIcon = document.getElementById('et-flare-icon');
        var flareText = document.getElementById('et-flare-text');
        var flareBar = document.getElementById('et-flare-bar-fill');
        var isLit = laura.flareTimer > 0;

        if (flareBox) flareBox.classList.toggle('lit', isLit);
        if (flareIcon) {
            var targetSrc = isLit ? imgUrls.flameOn : imgUrls.flameOff;
            if (flareIcon.dataset.state !== (isLit ? 'on' : 'off')) {
                flareIcon.dataset.state = isLit ? 'on' : 'off';
                flareIcon.src = targetSrc;
            }
        }
        if (flareText) {
            flareText.textContent = isLit ? ('🔥 ' + laura.flareTimer.toFixed(1) + 's') : 'APAGADA';
        }
        if (flareBar) {
            flareBar.style.width = (isLit ? (laura.flareTimer / FLARE_DURATION) * 100 : 0) + '%';
        }

        // Balizas / Salida
        var bPill = document.getElementById('et-beacons-pill');
        if (bPill) {
            if (exitTile.open) {
                bPill.textContent = '🚪 ¡SALIDA ABIERTA!';
                bPill.classList.add('exit-open');
            } else {
                bPill.textContent = '⚡ ' + pelletsCollected + ' / ' + pelletsTotal;
                bPill.classList.remove('exit-open');
            }
        }

        // Barra inferior de estado
        var mText = document.getElementById('et-mission-text');
        if (mText) {
            if (laura.isPoisoned) {
                mText.style.color = '#d8b4fe';
                mText.textContent = '☠️ ¡LAURA ESTÁ ENVENENADA! Encuentra un botiquín de medicina antes de perder toda la vida.';
            } else if (laura.flareTimer > 0) {
                mText.style.color = '#ffd166';
                mText.textContent = '🔥 ¡BENGALA ACTIVA (' + laura.flareTimer.toFixed(1) + 's)! Los Troodones huyen de ti.';
            } else if (exitTile.open) {
                mText.style.color = '#55efc4';
                mText.textContent = '🚪 ¡COMPUERTA DESBLOQUEADA! Dirígete a la SALIDA verde para escapar del ' + lvl.name + '.';
            } else {
                mText.style.color = '#f39c12';
                mText.textContent = lvl.name + ' — Faltan ' + (pelletsTotal - pelletsCollected) + ' balizas.';
            }
        }
    }

    // ------------------------------------------------------------
    // 10. FLUJO DE NIVELES, VICTORIA, DERROTA Y BUCLE
    // ------------------------------------------------------------
    function startNewRun(startLevel) {
        if (typeof startLevel !== 'number') startLevel = 0;
        if (startLevel === 0) {
            score = 0;
            totalElapsed = 0;
        }
        isPaused = false;
        updatePauseBtn();
        loadLevel(startLevel);
        state = 'playing';
        showScreen(null);

        if (sndMusic && !isMuted) {
            sndMusic.play().catch(function () {});
        }

        lastTime = performance.now();
        if (aniFrame) cancelAnimationFrame(aniFrame);
        aniFrame = requestAnimationFrame(gameLoop);
    }

    function triggerLevelComplete() {
        if (aniFrame) cancelAnimationFrame(aniFrame);
        sfxExitOpen();

        if (currentLevelIdx < LEVELS.length - 1) {
            state = 'level_clear';
            var doneLvl = LEVELS[currentLevelIdx];
            var nextLvl = LEVELS[currentLevelIdx + 1];

            var titleEl = document.getElementById('et-level-screen-title');
            var subEl = document.getElementById('et-level-screen-sub');
            if (titleEl) titleEl.textContent = '✅ ¡NIVEL ' + doneLvl.num + ' COMPLETADO!';
            if (subEl) {
                subEl.innerHTML = 'Laura atravesó <strong>' + doneLvl.name + '</strong> con <strong style="color:#2ecc71;">' + Math.ceil(laura.hp) + '% de vida</strong>.<br>' +
                    'Siguiente sector: <strong style="color:#ffd166;">NIVEL ' + nextLvl.num + ' — ' + nextLvl.name + '</strong>.<br>' +
                    '<span style="color:#aaa;">' + nextLvl.subtitle + '</span>';
            }
            showScreen('et-level-screen');
        } else {
            state = 'won';
            var mins = Math.floor(totalElapsed / 60);
            var secs = Math.floor(totalElapsed % 60);
            var timeStr = (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
            var winSub = document.getElementById('et-win-sub');
            if (winSub) {
                winSub.innerHTML = '¡Increíble! Ayudaste a <strong>Laura</strong> a superar los <strong>4 niveles</strong> de los túneles de Isla Nublar y escapar de la manada de Troodones.<br><br>' +
                    '⏱️ Tiempo total: <strong style="color:#ffd166;">' + timeStr + '</strong> &nbsp;|&nbsp; 🏆 Puntuación: <strong style="color:#55efc4;">' + score + '</strong>';
            }
            showScreen('et-win-screen');
        }
    }

    function triggerLose() {
        state = 'lost';
        if (aniFrame) cancelAnimationFrame(aniFrame);
        var lvl = LEVELS[currentLevelIdx];
        var loseSub = document.getElementById('et-lose-sub');
        if (loseSub) {
            loseSub.innerHTML = 'El veneno de los Troodones drenó toda la barra de vida de Laura en el <strong style="color:#ffd166;">Nivel ' + lvl.num + ' (' + lvl.name + ')</strong>.<br>' +
                'Recuerda usar las <strong>bengalas (7 segundos)</strong> para ahuyentarlos y buscar la <strong>medicina</strong> en cuanto te muerdan.';
        }
        showScreen('et-lose-screen');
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
    function setDirection(dx, dy) {
        if (state !== 'playing' || isPaused) return;
        laura.desiredDx = dx;
        laura.desiredDy = dy;
    }

    function resize() {
        var wrap = document.getElementById('et-canvas-wrap');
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
        var btn = document.getElementById('et-pause-btn');
        if (btn) btn.textContent = isPaused ? '▶ SEGUIR' : '⏸ PAUSA';
    }

    function togglePause() {
        if (state !== 'playing') return;
        isPaused = !isPaused;
        updatePauseBtn();
        if (isPaused) {
            showScreen('et-pause-screen');
            if (sndMusic) try { sndMusic.pause(); } catch (e) {}
        } else {
            showScreen(null);
            lastTime = performance.now();
            if (sndMusic && !isMuted) sndMusic.play().catch(function () {});
        }
    }

    function toggleMute() {
        isMuted = !isMuted;
        var btn = document.getElementById('et-mute-btn');
        if (btn) btn.textContent = isMuted ? '🔇 MUDO' : '🔊 AUDIO';
        if (sndMusic) {
            if (isMuted) {
                try { sndMusic.pause(); } catch (e) {}
            } else if (state === 'playing' && !isPaused) {
                sndMusic.play().catch(function () {});
            }
        }
        if (sndTroodon && isMuted) {
            try { sndTroodon.pause(); } catch (e) {}
        }
    }

    function toggleFullscreen() {
        var ov = document.getElementById('escape-tunel-overlay');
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
        // Botones de pantallas
        document.getElementById('et-start-btn').addEventListener('click', function () { startNewRun(0); });
        document.getElementById('et-start-fs-btn').addEventListener('click', function () {
            toggleFullscreen();
            setTimeout(function () { resize(); startNewRun(0); }, 120);
        });
        document.getElementById('et-next-level-btn').addEventListener('click', function () {
            startNewRun(currentLevelIdx + 1);
        });
        document.getElementById('et-win-replay-btn').addEventListener('click', function () { startNewRun(0); });
        document.getElementById('et-win-close-btn').addEventListener('click', closeGame);
        document.getElementById('et-retry-level-btn').addEventListener('click', function () { startNewRun(currentLevelIdx); });
        document.getElementById('et-restart-all-btn').addEventListener('click', function () { startNewRun(0); });
        document.getElementById('et-resume-btn').addEventListener('click', togglePause);
        document.getElementById('et-pause-restart-btn').addEventListener('click', function () { startNewRun(currentLevelIdx); });

        // Header
        document.getElementById('et-fs-btn').addEventListener('click', toggleFullscreen);
        document.getElementById('et-mute-btn').addEventListener('click', toggleMute);
        document.getElementById('et-pause-btn').addEventListener('click', togglePause);
        document.getElementById('et-close-btn').addEventListener('click', closeGame);

        // Teclado (Flechas + WASD + P/Esc + Enter/Espacio en pantallas)
        window.addEventListener('keydown', function (e) {
            var ov = document.getElementById('escape-tunel-overlay');
            if (!ov || !ov.classList.contains('open')) return;

            var k = e.key;
            if (k === 'ArrowUp' || k === 'w' || k === 'W') {
                e.preventDefault(); setDirection(0, -1);
            } else if (k === 'ArrowDown' || k === 's' || k === 'S') {
                e.preventDefault(); setDirection(0, 1);
            } else if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
                e.preventDefault(); setDirection(-1, 0);
            } else if (k === 'ArrowRight' || k === 'd' || k === 'D') {
                e.preventDefault(); setDirection(1, 0);
            } else if (k === 'p' || k === 'P' || k === 'Escape') {
                if (state === 'playing') {
                    e.preventDefault();
                    togglePause();
                }
            } else if (k === 'Enter' || k === ' ') {
                if (state === 'idle') {
                    e.preventDefault(); startNewRun(0);
                } else if (state === 'level_clear') {
                    e.preventDefault(); startNewRun(currentLevelIdx + 1);
                } else if (state === 'lost') {
                    e.preventDefault(); startNewRun(currentLevelIdx);
                }
            }
        });

        // Controles táctiles D-Pad
        function bindDpadBtn(id, dx, dy) {
            var btn = document.getElementById(id);
            if (!btn) return;
            var handler = function (ev) {
                ev.preventDefault();
                btn.classList.add('active');
                setDirection(dx, dy);
            };
            var release = function () { btn.classList.remove('active'); };
            btn.addEventListener('pointerdown', handler);
            btn.addEventListener('pointerup', release);
            btn.addEventListener('pointercancel', release);
            btn.addEventListener('pointerleave', release);
        }
        bindDpadBtn('et-dpad-up', 0, -1);
        bindDpadBtn('et-dpad-down', 0, 1);
        bindDpadBtn('et-dpad-left', -1, 0);
        bindDpadBtn('et-dpad-right', 1, 0);

        // Gestos swipe en el canvas
        canvas.addEventListener('touchstart', function (e) {
            if (e.touches.length > 0) {
                touchStartX = e.touches[0].clientX;
                touchStartY = e.touches[0].clientY;
            }
        }, { passive: true });

        canvas.addEventListener('touchmove', function (e) {
            if (touchStartX === null || touchStartY === null || e.touches.length === 0) return;
            var dx = e.touches[0].clientX - touchStartX;
            var dy = e.touches[0].clientY - touchStartY;
            if (Math.hypot(dx, dy) >= 22) {
                if (Math.abs(dx) > Math.abs(dy)) {
                    setDirection(dx > 0 ? 1 : -1, 0);
                } else {
                    setDirection(0, dy > 0 ? 1 : -1);
                }
                touchStartX = e.touches[0].clientX;
                touchStartY = e.touches[0].clientY;
            }
        }, { passive: true });

        canvas.addEventListener('touchend', function () {
            touchStartX = null;
            touchStartY = null;
        }, { passive: true });

        document.addEventListener('fullscreenchange', function () {
            setTimeout(resize, 80);
        });
    }

    // ------------------------------------------------------------
    // 12. ABRIR / CERRAR E INICIALIZACIÓN
    // ------------------------------------------------------------
    function openGame() {
        var ov = document.getElementById('escape-tunel-overlay');
        if (!ov) return;
        if (window.interruptBgMusic) window.interruptBgMusic();

        ov.classList.add('open');
        state = 'idle';
        isPaused = false;
        updatePauseBtn();

        loadLevel(0);
        showScreen('et-start-screen');

        setTimeout(function () {
            refreshCroppedIcons();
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
        var ov = document.getElementById('escape-tunel-overlay');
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
            refreshCroppedIcons();
            if (state !== 'idle') drawScene();
        });

        window.addEventListener('resize', function () {
            var ov = document.getElementById('escape-tunel-overlay');
            if (ov && ov.classList.contains('open')) resize();
        });
    }

    window.openEscapeTunel = openGame;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
