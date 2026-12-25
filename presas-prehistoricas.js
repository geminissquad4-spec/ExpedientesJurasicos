(function () {
    'use strict';

    // =========================================================================
    // ¡PRESAS PREHISTÓRICAS! — Plataformas estilo Mario Bros. en Isla Sorna
    // Protagonista: Vic Hoskins | 4 Niveles | Dardos 1-5 | 4 Jefes Finales
    // =========================================================================

    // Los archivos se cargan de forma independiente desde la raíz;
    // si alguno no está en la raíz, se intenta automáticamente la subcarpeta.
    const ASSET_DIR = '';
    const ASSET_FALLBACK_DIR = 'PRESAS PREHISTORICAS/';
    const W = 1200;
    const H = 676;
    const GROUND_Y = 588;

    const GRAVITY = 1600;
    const VIC_SPEED = 335;
    const VIC_JUMP_V = -735;
    const MAX_LIVES = 6;
    const MAX_AIM_RAD = Math.PI / 4; // Rango de apuntado ±45°

    // Cajas delimitadoras exactas (alpha > 25) de todos los PNG para recorte limpio
    const SPRITE_BOUNDS = {
        'Ankylosaurus Attack.png': { sx: 98, sy: 130, sw: 1040, sh: 583 },
        'Ankylosaurus Sleep.png': { sx: 77, sy: 130, sw: 1259, sh: 469 },
        'Ankylosaurus Walk.png': { sx: 77, sy: 130, sw: 1256, sh: 583 },
        'Caja.png': { sx: 579, sy: 43, sw: 1243, sh: 1233 },
        'Ceratosaurus Attack.png': { sx: 63, sy: 197, sw: 1236, sh: 552 },
        'Ceratosaurus Sleep.png': { sx: 114, sy: 243, sw: 1208, sh: 422 },
        'Ceratosaurus Walk.png': { sx: 63, sy: 157, sw: 1273, sh: 591 },
        'Compsognathus Attack.png': { sx: 72, sy: 33, sw: 1184, sh: 724 },
        'Compsognathus Run.png': { sx: 74, sy: 148, sw: 1274, sh: 591 },
        'Compsognathus Sleep.png': { sx: 200, sy: 300, sw: 1050, sh: 333 },
        'Corythosaurus Attack.png': { sx: 40, sy: 191, sw: 1313, sh: 547 },
        'Corythosaurus Run.png': { sx: 40, sy: 191, sw: 1268, sh: 546 },
        'Corythosaurus Sleep.png': { sx: 74, sy: 191, sw: 1257, sh: 437 },
        'Dardo 1.png': { sx: 69, sy: 19, sw: 1204, sh: 712 },
        'Dardo 2.png': { sx: 321, sy: 43, sw: 722, sh: 665 },
        'Dardo 3.png': { sx: 149, sy: 112, sw: 1072, sh: 452 },
        'Dardo 4.png': { sx: 86, sy: 31, sw: 1215, sh: 688 },
        'Dardo 5.png': { sx: 23, sy: 8, sw: 1330, sh: 734 },
        'Pachycephalosaurus Attack.png': { sx: 13, sy: 70, sw: 1282, sh: 629 },
        'Pachycephalosaurus Run.png': { sx: 86, sy: 93, sw: 1208, sh: 605 },
        'Pachycephalosaurus Sleep.png': { sx: 86, sy: 267, sw: 1192, sh: 349 },
        'Pteranodon Attack.png': { sx: 252, sy: 19, sw: 809, sh: 718 },
        'Pteranodon Fly.png': { sx: 137, sy: 30, sw: 1171, sh: 712 },
        'Spinosaurus Attack.png': { sx: 86, sy: 82, sw: 1261, sh: 632 },
        'Spinosaurus Sleep.png': { sx: 52, sy: 197, sw: 1278, sh: 545 },
        'Spinosaurus Walk.png': { sx: 74, sy: 71, sw: 1262, sh: 643 },
        'Velociraptor 2 Attack.png': { sx: 97, sy: 36, sw: 1142, sh: 701 },
        'Velociraptor 2 Run.png': { sx: 34, sy: 71, sw: 1239, sh: 654 },
        'Velociraptor 2 Sleep.png': { sx: 103, sy: 397, sw: 1210, sh: 345 },
        'Velociraptor Attack.png': { sx: 41, sy: 62, sw: 1286, sh: 649 },
        'Velociraptor Run.png': { sx: 41, sy: 88, sw: 1298, sh: 643 },
        'Velociraptor Sleep.png': { sx: 195, sy: 205, sw: 1135, sh: 412 },
        'Vic Jump.png': { sx: 487, sy: 88, sw: 523, sh: 631 },
        'Vic loose.png': { sx: 292, sy: 375, sw: 970, sh: 344 },
        'Vic model.png': { sx: 487, sy: 88, sw: 523, sh: 643 }
    };

    // Configuración de Dardos 1 al 5 (todos apuntan abajo-izquierda nativamente)
    const DARTS = {
        1: { id: 1, name: 'Dardo 1', file: 'Dardo 1.png', dmg: 1, speed: 760, cooldown: 0.28, color: '#38bdf8', angle: 0.50 },
        2: { id: 2, name: 'Dardo 2', file: 'Dardo 2.png', dmg: 1.5, speed: 800, cooldown: 0.25, color: '#a855f7', angle: 0.72 },
        3: { id: 3, name: 'Dardo 3', file: 'Dardo 3.png', dmg: 2, speed: 840, cooldown: 0.23, color: '#10b981', angle: 0.35 },
        4: { id: 4, name: 'Dardo 4', file: 'Dardo 4.png', dmg: 2.5, speed: 880, cooldown: 0.21, color: '#84cc16', angle: 0.50 },
        5: { id: 5, name: 'Dardo 5', file: 'Dardo 5.png', dmg: 3.5, speed: 940, cooldown: 0.19, color: '#0ea5e9', angle: 0.49 }
    };

    // Definición de especies con orientación nativa verificada (1 = derecha, -1 = izquierda)
    const SPECIES = {
        compsognathus: {
            label: 'Compsognathus',
            moveImg: 'Compsognathus Run.png',
            attackImg: 'Compsognathus Attack.png',
            sleepImg: 'Compsognathus Sleep.png',
            sfx: 'Compsognathus SFX.mp4',
            nativeFacing: 1,
            height: 64,
            speed: 145,
            attackSpeed: 280,
            hp: 2,
            points: 120,
            flying: false
        },
        pachycephalosaurus: {
            label: 'Pachycephalosaurus',
            moveImg: 'Pachycephalosaurus Run.png',
            attackImg: 'Pachycephalosaurus Attack.png',
            sleepImg: 'Pachycephalosaurus Sleep.png',
            sfx: 'Pachycephalosaurus SFX.mp4',
            nativeFacing: -1,
            height: 92,
            speed: 135,
            attackSpeed: 310,
            hp: 4,
            points: 180,
            flying: false
        },
        pteranodon: {
            label: 'Pteranodon',
            moveImg: 'Pteranodon Fly.png',
            attackImg: 'Pteranodon Attack.png',
            sleepImg: null,
            sfx: 'Pteranodon SFX.mp4',
            nativeFacing: -1,
            height: 92,
            speed: 165,
            attackSpeed: 300,
            hp: 4.5,
            points: 220,
            flying: true
        },
        velociraptor1: {
            label: 'Velociraptor',
            moveImg: 'Velociraptor Run.png',
            attackImg: 'Velociraptor Attack.png',
            sleepImg: 'Velociraptor Sleep.png',
            sfx: 'Velociraptor SFX.mp4',
            nativeFacing: 1,
            height: 98,
            speed: 180,
            attackSpeed: 350,
            hp: 6,
            points: 260,
            flying: false,
            canJump: true
        },
        velociraptor2: {
            label: 'Velociraptor Alfa',
            moveImg: 'Velociraptor 2 Run.png',
            attackImg: 'Velociraptor 2 Attack.png',
            sleepImg: 'Velociraptor 2 Sleep.png',
            sfx: 'Velociraptor 2 SFX.mp4',
            nativeFacing: 1,
            height: 102,
            speed: 195,
            attackSpeed: 375,
            hp: 7,
            points: 300,
            flying: false,
            canJump: true
        },
        corythosaurus: {
            label: 'Corythosaurus',
            moveImg: 'Corythosaurus Run.png',
            attackImg: 'Corythosaurus Attack.png',
            sleepImg: 'Corythosaurus Sleep.png',
            sfx: 'Corythosaurus SFX.mp4',
            nativeFacing: 1,
            height: 176,
            speed: 150,
            attackSpeed: 365,
            hp: 15,
            points: 800,
            isBoss: true
        },
        ankylosaurus: {
            label: 'Ankylosaurus',
            moveImg: 'Ankylosaurus Walk.png',
            attackImg: 'Ankylosaurus Attack.png',
            sleepImg: 'Ankylosaurus Sleep.png',
            sfx: 'Ankylosaurus SFX.mp4',
            nativeFacing: -1,
            height: 156,
            speed: 135,
            attackSpeed: 345,
            hp: 24,
            points: 1200,
            isBoss: true
        },
        ceratosaurus: {
            label: 'Ceratosaurus',
            moveImg: 'Ceratosaurus Walk.png',
            attackImg: 'Ceratosaurus Attack.png',
            sleepImg: 'Ceratosaurus Sleep.png',
            sfx: 'Ceratosaurus SFX.mp4',
            nativeFacing: 1,
            height: 184,
            speed: 175,
            attackSpeed: 410,
            hp: 34,
            points: 1600,
            isBoss: true
        },
        spinosaurus: {
            label: 'Spinosaurus',
            moveImg: 'Spinosaurus Walk.png',
            attackImg: 'Spinosaurus Attack.png',
            sleepImg: 'Spinosaurus Sleep.png',
            sfx: 'Spinosaurus SFX.mp4',
            nativeFacing: -1,
            height: 305,
            speed: 185,
            attackSpeed: 445,
            hp: 52,
            points: 2500,
            isBoss: true
        }
    };

    // 4 Niveles completos
    const LEVELS = [
        {
            num: 1,
            title: 'NIVEL 1: RASTRO EN LA SELVA',
            subtitle: 'Isla Sorna — Sector Este',
            huellasImg: 'Corythosaurus Huellas.jpg',
            huellasTitle: 'RASTRO DE CORYTHOSAURUS',
            huellasDesc: 'Vic Hoskins descubre huellas frescas de Corythosaurus entre la maleza. Equipa tu Dardo 1, duerme a los Compsognathus, encuentra el Dardo 2 en la caja dorada y captura al jefe.',
            bgImg: 'Fondo 1.jpg',
            startDart: 1,
            missionDart: 2,
            bossKey: 'corythosaurus',
            themeColor: '#22c55e',
            groundTop: '#2e6b34',
            groundBody: '#3d2817',
            platColor: '#5c4028',
            platTop: '#4ade80',
            width: 3900,
            arenaX: 2700,
            platforms: [
                { x: 320, y: 472, w: 180 },
                { x: 580, y: 378, w: 170 },
                { x: 860, y: 470, w: 200 },
                { x: 1180, y: 390, w: 190 },
                { x: 1470, y: 472, w: 180 },
                { x: 1740, y: 365, w: 210 },
                { x: 2060, y: 468, w: 190 },
                { x: 2330, y: 382, w: 170 },
                // Plataformas en la arena del jefe
                { x: 2880, y: 455, w: 185 },
                { x: 3480, y: 455, w: 185 },
                { x: 3180, y: 350, w: 190 }
            ],
            crates: [
                { x: 380, y: 350, reward: 'darts' },
                { x: 640, y: 256, reward: 'life' },
                { x: 930, y: 350, reward: 'points' },
                { x: 1245, y: 268, reward: 'life' },
                { x: 1530, y: 350, reward: 'darts' },
                { x: 1815, y: 245, reward: 'mission_dart' },
                { x: 2125, y: 348, reward: 'darts' },
                { x: 2385, y: 262, reward: 'life' },
                { x: 2945, y: 332, reward: 'darts' },
                { x: 3245, y: 228, reward: 'life' },
                { x: 3545, y: 332, reward: 'darts' }
            ],
            minions: [
                { type: 'compsognathus', x: 640, y: GROUND_Y, minX: 480, maxX: 820 },
                { type: 'compsognathus', x: 660, y: 378, minX: 590, maxX: 740 },
                { type: 'compsognathus', x: 960, y: GROUND_Y, minX: 790, maxX: 1180 },
                { type: 'compsognathus', x: 1260, y: 390, minX: 1190, maxX: 1355 },
                { type: 'compsognathus', x: 1460, y: GROUND_Y, minX: 1280, maxX: 1700 },
                { type: 'compsognathus', x: 1840, y: 365, minX: 1755, maxX: 1935 },
                { type: 'compsognathus', x: 1980, y: GROUND_Y, minX: 1760, maxX: 2220 },
                { type: 'compsognathus', x: 2380, y: GROUND_Y, minX: 2200, maxX: 2620 }
            ]
        },
        {
            num: 2,
            title: 'NIVEL 2: VALLE ACORAZADO',
            subtitle: 'Isla Sorna — Praderas del Sur',
            huellasImg: 'Ankylosaurus Huellas.jpg',
            huellasTitle: 'RASTRO DE ANKYLOSAURUS',
            huellasDesc: 'Con el Dardo 2 en tu rifle, sigues profundas pisadas acorazadas de Ankylosaurus. Los Pachycephalosaurus defienden el territorio: encuentra el Dardo 3 y duerme al gigante blindado.',
            bgImg: 'Fondo 2.jpg',
            startDart: 2,
            missionDart: 3,
            bossKey: 'ankylosaurus',
            themeColor: '#f59e0b',
            groundTop: '#85652c',
            groundBody: '#3b2b1d',
            platColor: '#5c4938',
            platTop: '#d97706',
            width: 4050,
            arenaX: 2850,
            platforms: [
                { x: 300, y: 472, w: 190 },
                { x: 590, y: 376, w: 190 },
                { x: 890, y: 474, w: 200 },
                { x: 1190, y: 366, w: 190 },
                { x: 1490, y: 468, w: 210 },
                { x: 1810, y: 362, w: 200 },
                { x: 2130, y: 466, w: 200 },
                { x: 2450, y: 374, w: 195 },
                // Arena jefe
                { x: 3020, y: 452, w: 190 },
                { x: 3640, y: 452, w: 190 },
                { x: 3325, y: 344, w: 200 }
            ],
            crates: [
                { x: 365, y: 350, reward: 'darts' },
                { x: 655, y: 254, reward: 'life' },
                { x: 960, y: 352, reward: 'darts' },
                { x: 1255, y: 244, reward: 'life' },
                { x: 1565, y: 346, reward: 'points' },
                { x: 1880, y: 240, reward: 'mission_dart' },
                { x: 2200, y: 344, reward: 'darts' },
                { x: 2515, y: 252, reward: 'life' },
                { x: 3085, y: 328, reward: 'darts' },
                { x: 3395, y: 222, reward: 'life' },
                { x: 3705, y: 328, reward: 'darts' }
            ],
            minions: [
                { type: 'pachycephalosaurus', x: 520, y: GROUND_Y, minX: 360, maxX: 820 },
                { type: 'pachycephalosaurus', x: 685, y: 376, minX: 605, maxX: 765 },
                { type: 'pachycephalosaurus', x: 1050, y: GROUND_Y, minX: 840, maxX: 1320 },
                { type: 'pachycephalosaurus', x: 1595, y: 468, minX: 1505, maxX: 1685 },
                { type: 'pachycephalosaurus', x: 1750, y: GROUND_Y, minX: 1480, maxX: 2020 },
                { type: 'pachycephalosaurus', x: 2230, y: 466, minX: 2145, maxX: 2315 },
                { type: 'pachycephalosaurus', x: 2480, y: GROUND_Y, minX: 2220, maxX: 2740 }
            ]
        },
        {
            num: 3,
            title: 'NIVEL 3: CAÑÓN DE LOS CIELOS',
            subtitle: 'Isla Sorna — Acantilados del Norte',
            huellasImg: 'Ceratosaurus Huellas.jpg',
            huellasTitle: 'RASTRO DE CERATOSAURUS',
            huellasDesc: 'Armado con el Dardo 3, sigues garras de Ceratosaurus bajo cielos infestados de Pteranodones. Esquiva sus picados aéreos, consigue el Dardo 4 y captura al depredador cornudo.',
            bgImg: 'Fondo 3.jpg',
            startDart: 3,
            missionDart: 4,
            bossKey: 'ceratosaurus',
            themeColor: '#ef4444',
            groundTop: '#7c5338',
            groundBody: '#382218',
            platColor: '#593a2b',
            platTop: '#f87171',
            width: 4150,
            arenaX: 2950,
            platforms: [
                { x: 290, y: 468, w: 185 },
                { x: 560, y: 365, w: 185 },
                { x: 870, y: 458, w: 195 },
                { x: 1170, y: 348, w: 190 },
                { x: 1480, y: 464, w: 200 },
                { x: 1800, y: 356, w: 200 },
                { x: 2130, y: 456, w: 195 },
                { x: 2470, y: 362, w: 200 },
                // Arena jefe
                { x: 3115, y: 448, w: 190 },
                { x: 3745, y: 448, w: 190 },
                { x: 3430, y: 338, w: 205 }
            ],
            crates: [
                { x: 355, y: 346, reward: 'darts' },
                { x: 625, y: 244, reward: 'life' },
                { x: 940, y: 336, reward: 'darts' },
                { x: 1235, y: 226, reward: 'life' },
                { x: 1550, y: 342, reward: 'points' },
                { x: 1870, y: 234, reward: 'mission_dart' },
                { x: 2200, y: 334, reward: 'darts' },
                { x: 2540, y: 240, reward: 'life' },
                { x: 3180, y: 325, reward: 'darts' },
                { x: 3500, y: 216, reward: 'life' },
                { x: 3810, y: 325, reward: 'darts' }
            ],
            minions: [
                { type: 'pteranodon', x: 540, y: 250, minX: 340, maxX: 820 },
                { type: 'pteranodon', x: 920, y: 220, minX: 700, maxX: 1200 },
                { type: 'pteranodon', x: 1320, y: 265, minX: 1080, maxX: 1620 },
                { type: 'pteranodon', x: 1700, y: 210, minX: 1460, maxX: 1980 },
                { type: 'pteranodon', x: 2080, y: 255, minX: 1850, maxX: 2360 },
                { type: 'pteranodon', x: 2460, y: 225, minX: 2200, maxX: 2740 },
                { type: 'pteranodon', x: 2720, y: 260, minX: 2480, maxX: 2900 }
            ]
        },
        {
            num: 4,
            title: 'NIVEL 4: DOMINIO DEL SPINOSAURUS',
            subtitle: 'Isla Sorna — Territorio Alfa',
            huellasImg: 'Spinosaurus Huellas.jpg',
            huellasTitle: 'RASTRO DE SPINOSAURUS',
            huellasDesc: 'Has llegado a la guarida del depredador supremo de Isla Sorna. Manadas de Velociraptores custodian el paso hacia el Dardo 5: obtén el sedante definitivo y derriba al Spinosaurus.',
            bgImg: 'Fondo 4.jpg',
            startDart: 4,
            missionDart: 5,
            bossKey: 'spinosaurus',
            themeColor: '#38bdf8',
            groundTop: '#2c5e5a',
            groundBody: '#1e2b2b',
            platColor: '#334a47',
            platTop: '#38bdf8',
            width: 4300,
            arenaX: 3100,
            platforms: [
                { x: 300, y: 470, w: 185 },
                { x: 580, y: 368, w: 185 },
                { x: 890, y: 465, w: 200 },
                { x: 1200, y: 356, w: 195 },
                { x: 1520, y: 464, w: 205 },
                { x: 1850, y: 354, w: 200 },
                { x: 2180, y: 462, w: 205 },
                { x: 2530, y: 360, w: 200 },
                { x: 2820, y: 462, w: 170 },
                // Arena jefe final (plataformas bajas al alcance del Spinosaurus + plataformas altas seguras)
                { x: 3190, y: 462, w: 195 },
                { x: 3915, y: 462, w: 195 },
                { x: 3530, y: 348, w: 240 },
                { x: 3215, y: 238, w: 195 },
                { x: 3890, y: 238, w: 195 }
            ],
            crates: [
                { x: 365, y: 348, reward: 'darts' },
                { x: 645, y: 246, reward: 'life' },
                { x: 960, y: 342, reward: 'darts' },
                { x: 1265, y: 234, reward: 'life' },
                { x: 1590, y: 342, reward: 'darts' },
                { x: 1920, y: 232, reward: 'mission_dart' },
                { x: 2250, y: 340, reward: 'points' },
                { x: 2600, y: 238, reward: 'life' },
                { x: 3285, y: 126, reward: 'darts' },
                { x: 3622, y: 226, reward: 'life' },
                { x: 3960, y: 126, reward: 'darts' }
            ],
            minions: [
                { type: 'velociraptor1', x: 520, y: GROUND_Y, minX: 350, maxX: 820 },
                { type: 'velociraptor2', x: 670, y: 368, minX: 595, maxX: 750 },
                { type: 'velociraptor1', x: 1050, y: GROUND_Y, minX: 840, maxX: 1320 },
                { type: 'velociraptor2', x: 1295, y: 356, minX: 1215, maxX: 1380 },
                { type: 'velociraptor1', x: 1640, y: GROUND_Y, minX: 1400, maxX: 1940 },
                { type: 'velociraptor2', x: 1950, y: 354, minX: 1865, maxX: 2035 },
                { type: 'velociraptor1', x: 2280, y: GROUND_Y, minX: 2040, maxX: 2520 },
                { type: 'velociraptor2', x: 2680, y: GROUND_Y, minX: 2450, maxX: 2980 }
            ]
        }
    ];

    // =========================================================================
    // ESTILOS CSS DEL OVERLAY
    // =========================================================================
    const STYLE_ID = 'presas-prehistoricas-styles';
    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const st = document.createElement('style');
        st.id = STYLE_ID;
        st.textContent = `
            #presas-prehistoricas-overlay {
                position: fixed;
                inset: 0;
                z-index: 10000;
                background: radial-gradient(circle at 50% 35%, #112418 0%, #050a07 100%);
                display: none;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                font-family: 'Segoe UI', 'Orbitron', system-ui, sans-serif;
                color: #f1f5f9;
                user-select: none;
                overflow: hidden;
            }
            #presas-prehistoricas-overlay.open {
                display: flex;
            }
            .pp-shell {
                width: min(1240px, 98vw);
                max-height: 98vh;
                display: flex;
                flex-direction: column;
                background: #0a140f;
                border: 2px solid rgba(74, 222, 128, 0.35);
                border-radius: 14px;
                box-shadow: 0 24px 70px rgba(0, 0, 0, 0.85), 0 0 36px rgba(34, 197, 94, 0.16);
                overflow: hidden;
            }
            #presas-prehistoricas-overlay:fullscreen .pp-shell,
            #presas-prehistoricas-overlay:-webkit-full-screen .pp-shell {
                width: 100vw;
                height: 100vh;
                max-height: 100vh;
                border-radius: 0;
                border: none;
            }
            .pp-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 9px 14px;
                background: linear-gradient(90deg, #0d2117 0%, #152b1f 55%, #0c1913 100%);
                border-bottom: 1px solid rgba(74, 222, 128, 0.25);
                flex-wrap: wrap;
            }
            .pp-title-group {
                display: flex;
                align-items: center;
                gap: 10px;
            }
            .pp-badge {
                font-size: 11px;
                font-weight: 800;
                letter-spacing: 1.4px;
                text-transform: uppercase;
                padding: 3px 8px;
                border-radius: 999px;
                background: rgba(34, 197, 94, 0.18);
                border: 1px solid rgba(74, 222, 128, 0.5);
                color: #86efac;
            }
            .pp-title {
                font-size: 17px;
                font-weight: 900;
                letter-spacing: 1px;
                color: #facc15;
                text-shadow: 0 2px 10px rgba(250, 204, 21, 0.35);
            }
            .pp-header-btns {
                display: flex;
                align-items: center;
                gap: 7px;
                flex-wrap: wrap;
            }
            .pp-btn {
                background: rgba(255, 255, 255, 0.08);
                color: #e2e8f0;
                border: 1px solid rgba(255, 255, 255, 0.18);
                border-radius: 8px;
                padding: 6px 11px;
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
                transition: transform 0.12s, background 0.15s, border-color 0.15s;
            }
            .pp-btn:hover {
                background: rgba(74, 222, 128, 0.2);
                border-color: rgba(74, 222, 128, 0.55);
                transform: translateY(-1px);
            }
            .pp-btn-danger {
                background: rgba(239, 68, 68, 0.18);
                border-color: rgba(248, 113, 113, 0.5);
                color: #fecaca;
            }
            .pp-btn-danger:hover {
                background: rgba(239, 68, 68, 0.36);
                border-color: #f87171;
            }
            .pp-stage-wrap {
                position: relative;
                width: 100%;
                aspect-ratio: 1200 / 676;
                background: #040907;
                display: flex;
                align-items: center;
                justify-content: center;
                overflow: hidden;
                flex: 1 1 auto;
            }
            #pp-canvas {
                width: 100%;
                height: 100%;
                display: block;
                object-fit: contain;
                background: #050b08;
            }
            /* Pantallas modales dentro del stage */
            .pp-modal {
                position: absolute;
                inset: 0;
                display: none;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                padding: 20px;
                background: rgba(4, 10, 7, 0.86);
                backdrop-filter: blur(5px);
                z-index: 6;
                text-align: center;
            }
            .pp-modal.visible {
                display: flex;
            }
            .pp-card {
                width: min(740px, 94%);
                background: linear-gradient(160deg, rgba(16, 36, 25, 0.96), rgba(9, 19, 14, 0.98));
                border: 2px solid rgba(250, 204, 21, 0.55);
                border-radius: 16px;
                padding: 22px 26px;
                box-shadow: 0 18px 50px rgba(0, 0, 0, 0.75);
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 12px;
            }
            .pp-card h2 {
                margin: 0;
                font-size: clamp(22px, 3vw, 32px);
                color: #facc15;
                letter-spacing: 1px;
                text-shadow: 0 3px 14px rgba(250, 204, 21, 0.35);
            }
            .pp-card p {
                margin: 0;
                font-size: clamp(13px, 1.55vw, 15px);
                line-height: 1.5;
                color: #dcfce7;
                max-width: 620px;
            }
            .pp-cover-preview {
                width: min(320px, 65%);
                max-height: 185px;
                object-fit: cover;
                border-radius: 10px;
                border: 2px solid rgba(74, 222, 128, 0.45);
                box-shadow: 0 8px 25px rgba(0, 0, 0, 0.6);
            }
            .pp-huellas-preview {
                width: min(500px, 90%);
                max-height: 255px;
                object-fit: cover;
                border-radius: 12px;
                border: 2px solid rgba(250, 204, 21, 0.65);
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.75);
            }
            .pp-lose-sprite {
                max-height: 120px;
                object-fit: contain;
                filter: drop-shadow(0 8px 18px rgba(239, 68, 68, 0.5));
            }
            .pp-controls-grid {
                display: flex;
                flex-wrap: wrap;
                justify-content: center;
                gap: 8px;
                margin-top: 2px;
            }
            .pp-key-chip {
                font-size: 12px;
                background: rgba(255, 255, 255, 0.08);
                border: 1px solid rgba(74, 222, 128, 0.35);
                border-radius: 8px;
                padding: 5px 10px;
                color: #bbf7d0;
                font-weight: 700;
            }
            .pp-cta-row {
                display: flex;
                gap: 12px;
                flex-wrap: wrap;
                justify-content: center;
                margin-top: 4px;
            }
            .pp-cta {
                background: linear-gradient(135deg, #22c55e, #15803d);
                color: #ffffff;
                border: 2px solid #86efac;
                border-radius: 10px;
                padding: 11px 26px;
                font-size: 15px;
                font-weight: 900;
                letter-spacing: 0.8px;
                cursor: pointer;
                box-shadow: 0 6px 22px rgba(34, 197, 94, 0.42);
                transition: transform 0.14s, filter 0.14s;
            }
            .pp-cta:hover {
                transform: translateY(-2px) scale(1.03);
                filter: brightness(1.08);
            }
            .pp-cta-gold {
                background: linear-gradient(135deg, #eab308, #b45309);
                border-color: #fef08a;
                box-shadow: 0 6px 22px rgba(234, 179, 8, 0.4);
            }
            .pp-cta-sec {
                background: rgba(255, 255, 255, 0.1);
                border-color: rgba(255, 255, 255, 0.35);
                box-shadow: none;
            }
            .pp-stats-pills {
                display: flex;
                gap: 10px;
                flex-wrap: wrap;
                justify-content: center;
            }
            .pp-stat-pill {
                background: rgba(15, 23, 42, 0.75);
                border: 1px solid rgba(250, 204, 21, 0.4);
                border-radius: 10px;
                padding: 6px 14px;
                font-size: 13px;
                font-weight: 800;
                color: #fef08a;
            }
        `;
        document.head.appendChild(st);
    }

    // =========================================================================
    // MOTOR DE RECURSOS (IMÁGENES + AUDIO)
    // =========================================================================
    const imgCache = {};
    function loadImage(file) {
        if (!file) return null;
        if (imgCache[file]) return imgCache[file];
        const img = new Image();
        img.onerror = () => {
            if (!img.dataset.fb) {
                img.dataset.fb = '1';
                img.src = encodeURI(ASSET_FALLBACK_DIR + file);
            }
        };
        img.src = encodeURI(ASSET_DIR + file);
        imgCache[file] = img;
        return img;
    }

    function createAudio(file) {
        const a = new Audio(encodeURI(ASSET_DIR + file));
        a.addEventListener('error', () => {
            if (!a.dataset.fb) {
                a.dataset.fb = '1';
                a.src = encodeURI(ASSET_FALLBACK_DIR + file);
                if (!isMuted && gameState === 'playing') {
                    a.play().catch(() => {});
                }
            }
        });
        return a;
    }

    function preloadAllAssets() {
        Object.keys(SPRITE_BOUNDS).forEach(loadImage);
        LEVELS.forEach(lvl => {
            loadImage(lvl.bgImg);
            loadImage(lvl.huellasImg);
        });
    }

    // Audio de fondo (Hunt.mp4) + SFX por especie + tonos sintetizados
    let bgMusicEl = null;
    let isMuted = false;
    const sfxLastPlayed = {};
    const activeSfxEls = [];
    let audioCtx = null;

    function getAudioCtx() {
        if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) audioCtx = new Ctx();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function playTone(freq, dur, type, vol, slideTo) {
        if (isMuted) return;
        const ctx = getAudioCtx();
        if (!ctx) return;
        try {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = type || 'triangle';
            osc.frequency.setValueAtTime(freq, ctx.currentTime);
            if (slideTo) {
                osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
            }
            gain.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + dur + 0.02);
        } catch (e) {}
    }

    function startHuntMusic() {
        if (!bgMusicEl) {
            bgMusicEl = createAudio('Hunt.mp4');
            bgMusicEl.loop = true;
            bgMusicEl.volume = 0.34;
        }
        bgMusicEl.muted = isMuted;
        if (bgMusicEl.paused) {
            bgMusicEl.play().catch(() => {});
        }
    }

    function stopHuntMusic(resetTime) {
        if (!bgMusicEl) return;
        try {
            bgMusicEl.pause();
            if (resetTime) bgMusicEl.currentTime = 0;
        } catch (e) {}
    }

    function stopAllSfx() {
        while (activeSfxEls.length) {
            const el = activeSfxEls.pop();
            try { el.pause(); el.currentTime = 0; } catch (e) {}
        }
    }

    function playSpeciesSfx(sfxFile, cooldownMs) {
        if (isMuted || !sfxFile) return;
        const now = performance.now();
        const cd = cooldownMs || 1350;
        if (sfxLastPlayed[sfxFile] && now - sfxLastPlayed[sfxFile] < cd) return;
        sfxLastPlayed[sfxFile] = now;
        try {
            const a = createAudio(sfxFile);
            a.volume = 0.72;
            activeSfxEls.push(a);
            a.onended = () => {
                const idx = activeSfxEls.indexOf(a);
                if (idx >= 0) activeSfxEls.splice(idx, 1);
            };
            a.play().catch(() => {});
        } catch (e) {}
    }

    // =========================================================================
    // UTILIDAD DE DIBUJO CON RECORTE EXACTO Y VOLTEO HORIZONTAL
    // =========================================================================
    function drawCroppedSprite(ctx, file, cx, bottomY, targetH, facing, nativeFacing, opts) {
        const img = loadImage(file);
        const b = SPRITE_BOUNDS[file];
        if (!img || !img.complete || img.naturalWidth === 0 || !b) return null;

        const aspect = b.sw / b.sh;
        const drawH = targetH;
        const drawW = targetH * aspect;
        const flipX = (facing && nativeFacing && facing !== nativeFacing) ? -1 : 1;

        ctx.save();
        ctx.translate(cx, bottomY - drawH / 2);
        if (opts && opts.rotation) ctx.rotate(opts.rotation);
        ctx.scale(flipX, 1);
        if (opts && typeof opts.alpha === 'number') ctx.globalAlpha = opts.alpha;
        if (opts && opts.filter) ctx.filter = opts.filter;
        ctx.drawImage(img, b.sx, b.sy, b.sw, b.sh, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();

        return { w: drawW, h: drawH };
    }

    function drawDartSprite(ctx, dartId, x, y, dir, scaleW, pitch) {
        const cfg = DARTS[dartId] || DARTS[1];
        const img = loadImage(cfg.file);
        const b = SPRITE_BOUNDS[cfg.file];
        const p = pitch || 0;
        if (!img || !img.complete || img.naturalWidth === 0 || !b) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(dir === 1 ? p : -p);
            ctx.fillStyle = cfg.color;
            ctx.fillRect(-16, -4, 32, 8);
            ctx.restore();
            return;
        }
        const drawW = scaleW || 56;
        const drawH = drawW * (b.sh / b.sw);

        ctx.save();
        ctx.translate(x, y);
        // Rotación por inclinación de disparo (±45°): dir === 1 rota +pitch, dir === -1 rota -pitch
        ctx.rotate(dir === 1 ? p : -p);
        // Fórmula verificada: aguja nativa abajo-izquierda -> rotate(+angle) alinea a izquierda pura;
        // scale(-dir, 1) refleja a derecha pura cuando dir === 1.
        ctx.scale(-dir, 1);
        ctx.rotate(cfg.angle);
        ctx.drawImage(img, b.sx, b.sy, b.sw, b.sh, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
    }

    // =========================================================================
    // ESTADO DEL JUEGO
    // =========================================================================
    let overlayEl = null;
    let canvasEl = null;
    let ctx = null;
    let rafId = null;
    let lastTs = 0;

    let gameState = 'start'; // start | huellas | playing | paused | level_clear | gameover | victory
    let levelIdx = 0;
    let score = 0;
    let sleptCount = 0;
    let totalCaptures = 0;

    let cameraX = 0;
    let bossArenaLocked = false;
    let bossIntroTimer = 0;
    let bossDefeatTimer = 0;
    let levelTime = 0;
    let screenShake = 0;
    let gateWarnTimer = 0;
    let missionDartCollected = false;

    const keys = { left: false, right: false, jump: false, fire: false, aimUp: false, aimDown: false };
    let jumpQueued = false;
    let mouseAimActive = false;
    let mouseAimPitch = 0;

    let vic = null;
    let platforms = [];
    let crates = [];
    let pickups = [];
    let minions = [];
    let boss = null;
    let darts = [];
    let particles = [];
    let floatingTexts = [];

    function resetVicForLevel(lvl, keepLives) {
        const lives = keepLives && vic ? Math.max(1, vic.lives) : 3;
        vic = {
            x: 110,
            y: GROUND_Y,
            vx: 0,
            vy: 0,
            w: 48,
            h: 102,
            facing: 1,
            aimPitch: 0,
            onGround: true,
            lives: lives,
            dartTier: lvl.startDart,
            ammo: 24,
            reloadTimer: 0,
            fireCooldown: 0,
            invulnTimer: 0,
            hurtFlash: 0,
            walkCycle: 0,
            dead: false
        };
    }

    function buildLevel(idx, keepLives) {
        levelIdx = idx;
        const lvl = LEVELS[idx];
        resetVicForLevel(lvl, keepLives);

        cameraX = 0;
        bossArenaLocked = false;
        bossIntroTimer = 0;
        bossDefeatTimer = 0;
        levelTime = 0;
        screenShake = 0;
        gateWarnTimer = 0;
        missionDartCollected = false;

        platforms = lvl.platforms.map(p => ({ x: p.x, y: p.y, w: p.w, h: 22 }));
        crates = lvl.crates.map((c, i) => ({
            id: i,
            x: c.x,
            y: c.y - 40, // Espacio libre sobre la plataforma para subir sin golpear la cabeza antes
            w: 56,
            h: 56,
            reward: c.reward,
            opened: false,
            bumpOffset: 0,
            bumpVel: 0
        }));
        pickups = [];
        darts = [];
        particles = [];
        floatingTexts = [];

        minions = lvl.minions.map((m, i) => {
            const sp = SPECIES[m.type];
            return {
                id: i,
                type: m.type,
                sp: sp,
                x: m.x,
                y: m.y,
                baseY: m.y,
                vx: (i % 2 === 0 ? -1 : 1) * sp.speed,
                vy: 0,
                facing: i % 2 === 0 ? -1 : 1,
                minX: m.minX,
                maxX: m.maxX,
                hp: sp.hp,
                maxHp: sp.hp,
                state: 'patrol', // patrol | attack | sleep
                stateTimer: 0,
                attackCd: 1.0 + (i % 3) * 0.45,
                jumpCd: 0.75 + (i % 3) * 0.4,
                onGround: !sp.flying,
                sleepTimer: 0,
                hitFlash: 0,
                swoopTargetY: GROUND_Y - 40,
                phase: i * 1.3
            };
        });

        // Jefe final del nivel (espera en la arena del final)
        const bSp = SPECIES[lvl.bossKey];
        boss = {
            type: lvl.bossKey,
            sp: bSp,
            x: lvl.width - 240,
            y: GROUND_Y,
            vx: 0,
            vy: 0,
            facing: -1,
            hp: bSp.hp,
            maxHp: bSp.hp,
            active: false,
            state: 'idle', // idle | walk | telegraph | attack | recover | sleep
            stateTimer: 0,
            attackCd: 1.8,
            hitFlash: 0,
            walkCycle: 0
        };
    }

    // =========================================================================
    // EFECTOS VISUALES Y TEXTOS FLOTANTES
    // =========================================================================
    function addFloatText(x, y, text, color, size) {
        floatingTexts.push({
            x: x,
            y: y,
            text: text,
            color: color || '#fef08a',
            size: size || 20,
            life: 1.15,
            maxLife: 1.15
        });
    }

    function spawnParticles(x, y, color, count, speed) {
        const n = count || 10;
        const spd = speed || 170;
        for (let i = 0; i < n; i++) {
            const ang = Math.random() * Math.PI * 2;
            const mag = (0.3 + Math.random() * 0.7) * spd;
            particles.push({
                x: x,
                y: y,
                vx: Math.cos(ang) * mag,
                vy: Math.sin(ang) * mag - 60,
                r: 3 + Math.random() * 4,
                color: color,
                life: 0.45 + Math.random() * 0.35,
                maxLife: 0.8
            });
        }
    }

    function spawnZzz(x, y) {
        floatingTexts.push({
            x: x + (Math.random() - 0.5) * 30,
            y: y,
            text: 'Zzz',
            color: '#7dd3fc',
            size: 18 + Math.random() * 8,
            life: 0.9,
            maxLife: 0.9
        });
    }

    // =========================================================================
    // INTERACCIÓN CON CAJAS (ESTILO MARIO BROS.) Y PICKUPS
    // =========================================================================
    function openCrate(crate) {
        if (crate.opened) return;
        crate.opened = true;
        crate.bumpVel = -210;

        const lvl = LEVELS[levelIdx];
        const cx = crate.x + crate.w / 2;
        const cy = crate.y - 6;

        if (crate.reward === 'mission_dart') {
            playTone(523, 0.12, 'triangle', 0.16, 784);
            setTimeout(() => playTone(784, 0.22, 'triangle', 0.16, 1046), 110);
            pickups.push({
                kind: 'mission_dart',
                dartId: lvl.missionDart,
                x: cx,
                y: cy,
                vy: -260,
                bob: 0
            });
            spawnParticles(cx, cy, '#facc15', 20, 220);
            addFloatText(cx, cy - 26, `¡DARDO ${lvl.missionDart}!`, '#facc15', 24);
        } else if (crate.reward === 'life') {
            playTone(587, 0.1, 'sine', 0.15, 880);
            pickups.push({
                kind: 'life',
                x: cx,
                y: cy,
                vy: -230,
                bob: 0
            });
            spawnParticles(cx, cy, '#f43f5e', 14, 180);
        } else if (crate.reward === 'darts') {
            playTone(440, 0.09, 'square', 0.1, 660);
            pickups.push({
                kind: 'darts',
                x: cx,
                y: cy,
                vy: -220,
                bob: 0
            });
            spawnParticles(cx, cy, '#38bdf8', 12, 160);
        } else {
            playTone(660, 0.08, 'triangle', 0.13, 990);
            pickups.push({
                kind: 'points',
                x: cx,
                y: cy,
                vy: -220,
                bob: 0
            });
            spawnParticles(cx, cy, '#facc15', 12, 160);
        }
    }

    function collectPickup(p) {
        const lvl = LEVELS[levelIdx];
        if (p.kind === 'mission_dart') {
            missionDartCollected = true;
            vic.dartTier = p.dartId;
            vic.ammo = Math.max(vic.ammo + 18, 28);
            score += 400;
            playTone(660, 0.12, 'triangle', 0.18, 1320);
            addFloatText(vic.x, vic.y - 115, `¡EQUIPADO: DARDO ${p.dartId}! (+400)`, '#facc15', 23);
            spawnParticles(vic.x, vic.y - 50, '#fde047', 24, 240);
        } else if (p.kind === 'life') {
            if (vic.lives < MAX_LIVES) {
                vic.lives += 1;
                addFloatText(vic.x, vic.y - 110, '❤️ +1 VIDA', '#fb7185', 22);
            } else {
                score += 300;
                addFloatText(vic.x, vic.y - 110, '❤️ VIDA MÁX (+300 PTS)', '#fb7185', 21);
            }
            playTone(523, 0.12, 'sine', 0.16, 1046);
            spawnParticles(vic.x, vic.y - 50, '#fb7185', 14, 170);
        } else if (p.kind === 'darts') {
            vic.ammo = Math.min(vic.ammo + 14, 60);
            score += 50;
            playTone(480, 0.09, 'triangle', 0.13, 720);
            addFloatText(vic.x, vic.y - 110, `💉 +14 DARDOS (Nv.${lvl.num})`, '#38bdf8', 20);
            spawnParticles(vic.x, vic.y - 50, '#38bdf8', 12, 150);
        } else if (p.kind === 'points') {
            score += 250;
            playTone(784, 0.09, 'triangle', 0.14, 1175);
            addFloatText(vic.x, vic.y - 110, '⭐ +250 PUNTOS', '#facc15', 21);
            spawnParticles(vic.x, vic.y - 50, '#facc15', 12, 150);
        }
    }

    // =========================================================================
    // DISPARO DE DARDOS (CON APUNTADO ±45°) Y DAÑO A VIC
    // =========================================================================
    function getCurrentAimPitch() {
        if (keys.aimUp && !keys.aimDown) return -MAX_AIM_RAD;
        if (keys.aimDown && !keys.aimUp) return MAX_AIM_RAD;
        if (mouseAimActive) {
            return Math.max(-MAX_AIM_RAD, Math.min(MAX_AIM_RAD, mouseAimPitch));
        }
        return 0;
    }

    function fireDart(overridePitch) {
        if (!vic || vic.dead || vic.fireCooldown > 0) return;
        if (vic.ammo <= 0) {
            playTone(180, 0.07, 'sawtooth', 0.08, 120);
            return;
        }
        const cfg = DARTS[vic.dartTier] || DARTS[1];
        vic.ammo -= 1;
        vic.fireCooldown = cfg.cooldown;
        if (vic.ammo === 0) vic.reloadTimer = 1.25;

        const rawPitch = (typeof overridePitch === 'number') ? overridePitch : getCurrentAimPitch();
        const pitch = Math.max(-MAX_AIM_RAD, Math.min(MAX_AIM_RAD, rawPitch));
        vic.aimPitch = pitch;

        const cosP = Math.cos(pitch);
        const sinP = Math.sin(pitch);
        const muzzleX = vic.x + vic.facing * cosP * 34;
        const muzzleY = (vic.y - 58) + sinP * 28;
        darts.push({
            x: muzzleX,
            y: muzzleY,
            vx: vic.facing * cosP * cfg.speed,
            vy: sinP * cfg.speed,
            pitch: pitch,
            dir: vic.facing,
            dartId: vic.dartTier,
            dmg: cfg.dmg,
            color: cfg.color,
            life: 1.35
        });

        playTone(620 + vic.dartTier * 60, 0.08, 'triangle', 0.11, 260);
        spawnParticles(muzzleX, muzzleY, cfg.color, 4, 90);
    }

    function hurtVic(fromX) {
        if (!vic || vic.dead || vic.invulnTimer > 0) return;
        vic.lives -= 1;
        vic.invulnTimer = 1.65;
        vic.hurtFlash = 0.45;
        screenShake = 0.28;
        const knockDir = vic.x < fromX ? -1 : 1;
        vic.vx = knockDir * 240;
        vic.vy = -340;
        vic.onGround = false;

        playTone(220, 0.22, 'sawtooth', 0.18, 85);
        spawnParticles(vic.x, vic.y - 50, '#ef4444', 16, 210);
        addFloatText(vic.x, vic.y - 115, '💔 -1 VIDA', '#f87171', 23);

        if (vic.lives <= 0) {
            vic.lives = 0;
            vic.dead = true;
            vic.vx = 0;
            vic.vy = -260;
            stopHuntMusic(false);
            setTimeout(() => {
                if (gameState === 'playing') {
                    showGameOverModal();
                }
            }, 950);
        }
    }

    // =========================================================================
    // BUCLE DE ACTUALIZACIÓN (FÍSICA, IA DE ENEMIGOS Y JEFE)
    // =========================================================================
    function update(dt) {
        if (gameState !== 'playing') return;

        const lvl = LEVELS[levelIdx];
        levelTime += dt;
        if (screenShake > 0) screenShake = Math.max(0, screenShake - dt);
        if (gateWarnTimer > 0) gateWarnTimer = Math.max(0, gateWarnTimer - dt);
        if (bossIntroTimer > 0) bossIntroTimer = Math.max(0, bossIntroTimer - dt);

        // --- 1. ACTUALIZAR A VIC HOSKINS ---
        if (!vic.dead) {
            if (vic.fireCooldown > 0) vic.fireCooldown = Math.max(0, vic.fireCooldown - dt);
            if (vic.invulnTimer > 0) vic.invulnTimer = Math.max(0, vic.invulnTimer - dt);
            if (vic.hurtFlash > 0) vic.hurtFlash = Math.max(0, vic.hurtFlash - dt);

            // Recarga de emergencia si se acaban los dardos (evita bloqueo en jefe)
            if (vic.ammo <= 0) {
                vic.reloadTimer -= dt;
                if (vic.reloadTimer <= 0) {
                    vic.ammo = 6;
                    addFloatText(vic.x, vic.y - 112, '💉 RECARGA +6 DARDOS', '#7dd3fc', 18);
                    playTone(500, 0.1, 'triangle', 0.1, 750);
                }
            }

            let moveDir = 0;
            if (keys.left) moveDir -= 1;
            if (keys.right) moveDir += 1;

            if (moveDir !== 0) {
                vic.facing = moveDir;
                vic.vx = moveDir * VIC_SPEED;
                if (vic.onGround) vic.walkCycle += dt * 11;
            } else {
                vic.vx *= Math.pow(0.0005, dt);
                if (Math.abs(vic.vx) < 8) vic.vx = 0;
            }

            if ((keys.jump || jumpQueued) && vic.onGround) {
                vic.vy = VIC_JUMP_V;
                vic.onGround = false;
                jumpQueued = false;
                playTone(310, 0.12, 'triangle', 0.12, 590);
                spawnParticles(vic.x, vic.y - 4, '#a3e635', 5, 90);
            }
            jumpQueued = false;

            vic.aimPitch = getCurrentAimPitch();

            if (keys.fire) {
                fireDart();
            }

            const prevY = vic.y;
            const prevVy = vic.vy;
            vic.vy += GRAVITY * dt;
            vic.x += vic.vx * dt;
            // Integración exacta de aceleración constante: misma altura de salto a cualquier FPS
            vic.y += (prevVy + vic.vy) * 0.5 * dt;

            // Límites horizontales (respetando la arena bloqueada o puerta del jefe sin Dardo)
            const minX = bossArenaLocked ? lvl.arenaX + 26 : 28;
            let maxX = lvl.width - 34;
            if (!missionDartCollected && !bossArenaLocked) {
                if (vic.x > lvl.arenaX - 24) {
                    vic.x = lvl.arenaX - 24;
                    gateWarnTimer = 2.2;
                }
            }
            if (vic.x < minX) vic.x = minX;
            if (vic.x > maxX) vic.x = maxX;

            // Colisión con suelo y plataformas (plataformas de paso desde abajo, aterrizaje por arriba)
            vic.onGround = false;
            if (vic.y >= GROUND_Y) {
                vic.y = GROUND_Y;
                vic.vy = 0;
                vic.onGround = true;
            }

            if (vic.vy >= 0) {
                for (let i = 0; i < platforms.length; i++) {
                    const p = platforms[i];
                    if (vic.x + 18 > p.x && vic.x - 18 < p.x + p.w) {
                        if (prevY <= p.y + 8 && vic.y >= p.y) {
                            vic.y = p.y;
                            vic.vy = 0;
                            vic.onGround = true;
                            break;
                        }
                    }
                }
            }

            // Colisión estilo Mario con Cajas (golpear por debajo con la cabeza o tocar/aterrizar)
            for (let i = 0; i < crates.length; i++) {
                const c = crates[i];
                const vicLeft = vic.x - 20;
                const vicRight = vic.x + 20;
                const vicTop = vic.y - vic.h + 10;
                const vicBot = vic.y;

                const overlapX = vicRight > c.x + 4 && vicLeft < c.x + c.w - 4;
                if (overlapX) {
                    // Golpe por debajo al saltar (Mario ? block) — solo rebota si la caja aún está cerrada
                    if (!c.opened && vic.vy < 0 && vicTop <= c.y + c.h && prevY - vic.h + 10 >= c.y + c.h - 14) {
                        vic.y = c.y + c.h + vic.h - 10;
                        vic.vy = 60;
                        openCrate(c);
                    } else if (vic.vy >= 0 && prevY <= c.y + 8 && vicBot >= c.y) {
                        // Aterrizar encima de la caja
                        vic.y = c.y;
                        vic.vy = 0;
                        vic.onGround = true;
                        if (!c.opened) openCrate(c);
                    } else if (!c.opened && vicBot > c.y + 8 && vicTop < c.y + c.h - 8) {
                        // Tocar caja al pasar
                        openCrate(c);
                    }
                }
            }

            // Activación de la Arena del Jefe Final
            if (!bossArenaLocked && missionDartCollected && vic.x >= lvl.arenaX + 70) {
                bossArenaLocked = true;
                boss.active = true;
                boss.state = 'walk';
                bossIntroTimer = 2.6;
                playSpeciesSfx(boss.sp.sfx, 100);
                addFloatText(lvl.arenaX + W / 2, 165, `⚠️ JEFE: ${boss.sp.label.toUpperCase()}`, '#facc15', 30);
            }
        } else {
            // Animación de derrota de Vic
            vic.vy += GRAVITY * dt;
            vic.y = Math.min(GROUND_Y, vic.y + vic.vy * dt);
        }

        // --- 2. CÁMARA SUAVE ---
        const targetCamX = bossArenaLocked
            ? lvl.arenaX
            : Math.max(0, Math.min(lvl.width - W, vic.x - W * 0.36));
        cameraX += (targetCamX - cameraX) * Math.min(1, dt * 7.5);

        // --- 3. ANIMACIÓN DE CAJAS Y PICKUPS ---
        for (let i = 0; i < crates.length; i++) {
            const c = crates[i];
            if (c.bumpOffset !== 0 || c.bumpVel !== 0) {
                c.bumpOffset += c.bumpVel * dt;
                c.bumpVel += 1200 * dt;
                if (c.bumpOffset >= 0) {
                    c.bumpOffset = 0;
                    c.bumpVel = 0;
                }
            }
        }

        for (let i = pickups.length - 1; i >= 0; i--) {
            const p = pickups[i];
            p.bob += dt * 5;
            p.vy += 900 * dt;
            p.y += p.vy * dt;
            // Frena suavemente sobre su caja/suelo
            if (p.vy > 0 && p.y >= GROUND_Y - 26) {
                p.y = GROUND_Y - 26;
                p.vy = 0;
            }
            // También se posa sobre plataformas
            if (p.vy > 0) {
                for (let j = 0; j < platforms.length; j++) {
                    const pl = platforms[j];
                    if (p.x > pl.x && p.x < pl.x + pl.w && p.y >= pl.y - 26 && p.y <= pl.y + 8) {
                        p.y = pl.y - 26;
                        p.vy = 0;
                    }
                }
            }
            // Recolección por Vic
            if (!vic.dead && Math.abs(p.x - vic.x) < 48 && Math.abs(p.y - (vic.y - 48)) < 58) {
                collectPickup(p);
                pickups.splice(i, 1);
            }
        }

        // --- 4. ACTUALIZAR DARDOS ---
        for (let i = darts.length - 1; i >= 0; i--) {
            const d = darts[i];
            d.x += d.vx * dt;
            d.y += (d.vy || 0) * dt;
            d.life -= dt;
            let hit = false;

            if (d.y >= GROUND_Y - 2) {
                spawnParticles(d.x, GROUND_Y - 4, d.color, 5, 90);
                hit = true;
            }

            // Disparar a una caja también la abre
            for (let cIdx = 0; cIdx < crates.length; cIdx++) {
                const c = crates[cIdx];
                if (!c.opened && d.x > c.x && d.x < c.x + c.w && d.y > c.y && d.y < c.y + c.h) {
                    openCrate(c);
                    hit = true;
                    break;
                }
            }

            // Impacto en esbirros
            if (!hit) {
                for (let mIdx = 0; mIdx < minions.length; mIdx++) {
                    const m = minions[mIdx];
                    if (m.state === 'sleep') continue;
                    const halfW = m.sp.height * 0.52;
                    const topY = m.y - m.sp.height;
                    if (d.x > m.x - halfW && d.x < m.x + halfW && d.y > topY && d.y < m.y) {
                        m.hp -= d.dmg;
                        m.hitFlash = 0.16;
                        hit = true;
                        spawnParticles(d.x, d.y, d.color, 8, 150);
                        if (m.hp <= 0) {
                            m.hp = 0;
                            m.state = 'sleep';
                            m.sleepTimer = 1.35;
                            m.vx = 0;
                            score += m.sp.points;
                            sleptCount += 1;
                            playTone(580, 0.14, 'sine', 0.14, 880);
                            spawnZzz(m.x, m.y - m.sp.height * 0.75);
                            addFloatText(m.x, m.y - m.sp.height - 10, `💤 +${m.sp.points}`, '#7dd3fc', 19);
                        } else {
                            playTone(340, 0.06, 'square', 0.08, 220);
                        }
                        break;
                    }
                }
            }

            // Impacto en el Jefe
            if (!hit && boss && boss.active && boss.state !== 'sleep') {
                const bHalfW = boss.sp.height * 0.62;
                const bTop = boss.y - boss.sp.height;
                if (d.x > boss.x - bHalfW && d.x < boss.x + bHalfW && d.y > bTop && d.y < boss.y) {
                    boss.hp -= d.dmg;
                    boss.hitFlash = 0.14;
                    hit = true;
                    spawnParticles(d.x, d.y, d.color, 10, 180);
                    if (boss.hp <= 0) {
                        boss.hp = 0;
                        boss.state = 'sleep';
                        boss.vx = 0;
                        bossDefeatTimer = 2.6;
                        score += boss.sp.points;
                        totalCaptures += 1;
                        screenShake = 0.35;
                        playTone(523, 0.16, 'triangle', 0.18, 784);
                        setTimeout(() => playTone(784, 0.3, 'triangle', 0.18, 1046), 150);
                        spawnParticles(boss.x, boss.y - boss.sp.height * 0.5, '#7dd3fc', 30, 260);
                        addFloatText(boss.x, boss.y - boss.sp.height - 15, `💤 ¡${boss.sp.label.toUpperCase()} DORMIDO! +${boss.sp.points}`, '#fde047', 26);
                    } else {
                        playTone(280, 0.06, 'triangle', 0.09, 200);
                    }
                }
            }

            if (hit || d.life <= 0 || d.x < cameraX - 80 || d.x > cameraX + W + 80 || d.y < 52 || d.y > H) {
                darts.splice(i, 1);
            }
        }

        // --- 5. ACTUALIZAR ESBIRROS (PATRULLA, ATAQUE + SFX, DORMIR -> PARPADEAR -> DESAPARECER) ---
        for (let i = minions.length - 1; i >= 0; i--) {
            const m = minions[i];
            if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);

            if (m.state === 'sleep') {
                m.sleepTimer -= dt;
                if (m.sp.flying && m.y < GROUND_Y - 10) {
                    m.y = Math.min(GROUND_Y - 10, m.y + 180 * dt);
                } else if (m.sp.canJump && !m.onGround) {
                    const prevMY = m.y;
                    const prevMVy = m.vy;
                    m.vy += GRAVITY * dt;
                    m.y += (prevMVy + m.vy) * 0.5 * dt;
                    if (m.y >= GROUND_Y) {
                        m.y = GROUND_Y;
                        m.vy = 0;
                        m.onGround = true;
                    } else if (m.vy >= 0) {
                        for (let pIdx = 0; pIdx < platforms.length; pIdx++) {
                            const p = platforms[pIdx];
                            if (m.x + 18 > p.x && m.x - 18 < p.x + p.w && prevMY <= p.y + 12 && m.y >= p.y) {
                                m.y = p.y;
                                m.vy = 0;
                                m.onGround = true;
                                break;
                            }
                        }
                    }
                }
                if (Math.random() < dt * 3.5) {
                    spawnZzz(m.x, m.y - m.sp.height * 0.7);
                }
                if (m.sleepTimer <= 0) {
                    spawnParticles(m.x, m.y - m.sp.height * 0.4, '#7dd3fc', 10, 120);
                    minions.splice(i, 1);
                }
                continue;
            }

            // Solo activar IA cuando está cerca de la cámara
            const onScreen = m.x > cameraX - 240 && m.x < cameraX + W + 240;
            if (!onScreen) continue;

            if (m.attackCd > 0) m.attackCd = Math.max(0, m.attackCd - dt);
            if (m.jumpCd > 0) m.jumpCd = Math.max(0, m.jumpCd - dt);

            const dx = vic.x - m.x;
            const dy = (vic.y - 50) - (m.y - m.sp.height * 0.5);
            const dist = Math.hypot(dx, dy);

            if (m.sp.flying) {
                // Pteranodon volador: patrulla sinusoidal y picado de ataque
                m.phase += dt * 3.2;
                if (m.state === 'patrol') {
                    m.x += m.vx * dt;
                    m.y = m.baseY + Math.sin(m.phase) * 28;
                    if (m.x <= m.minX) { m.x = m.minX; m.vx = Math.abs(m.sp.speed); }
                    if (m.x >= m.maxX) { m.x = m.maxX; m.vx = -Math.abs(m.sp.speed); }
                    m.facing = m.vx >= 0 ? 1 : -1;

                    if (!vic.dead && dist < 390 && m.attackCd <= 0) {
                        m.state = 'attack';
                        m.stateTimer = 1.2;
                        m.facing = dx >= 0 ? 1 : -1;
                        m.vx = m.facing * m.sp.attackSpeed;
                        m.swoopTargetY = Math.min(GROUND_Y - 26, Math.max(220, vic.y - 25));
                        playSpeciesSfx(m.sp.sfx, 1500);
                    }
                } else if (m.state === 'attack') {
                    m.stateTimer -= dt;
                    m.x += m.vx * dt;
                    const divePhase = 1 - Math.max(0, m.stateTimer) / 1.2;
                    const swoopCurve = Math.sin(divePhase * Math.PI);
                    m.y = m.baseY + (m.swoopTargetY - m.baseY) * swoopCurve;
                    if (m.stateTimer <= 0) {
                        m.state = 'patrol';
                        m.attackCd = 2.1;
                        m.vx = m.facing * m.sp.speed;
                    }
                }
            } else {
                // Esbirros terrestres (Compsognathus, Pachycephalosaurus, Velociraptores)
                const maxMinionX = lvl.arenaX - 55;

                // IA de salto a plataformas para Velociraptores
                if (m.sp.canJump && m.onGround && m.jumpCd <= 0 && !vic.dead && Math.abs(dx) < 380) {
                    let targetPlat = null;
                    let bestScore = Infinity;
                    const vicAbove = vic.y < m.y - 30;

                    for (let pIdx = 0; pIdx < platforms.length; pIdx++) {
                        const p = platforms[pIdx];
                        if (p.x + p.w >= lvl.arenaX - 20) continue; // No entrar a la arena del jefe
                        const pCenter = p.x + p.w / 2;
                        const horizToPlat = Math.abs(pCenter - m.x);
                        const vertDelta = m.y - p.y; // > 0 si la plataforma está arriba

                        if (vicAbove && vertDelta >= 35 && vertDelta <= 172 && horizToPlat <= 265) {
                            const scorePlat = Math.abs(pCenter - vic.x) + horizToPlat * 0.35;
                            if (scorePlat < bestScore) {
                                bestScore = scorePlat;
                                targetPlat = p;
                            }
                        } else if (!vicAbove && m.y >= GROUND_Y - 2 && vertDelta >= 45 && vertDelta <= 165 && horizToPlat <= 175 && Math.abs(dx) < 320) {
                            // Salto de emboscada a una plataforma cercana
                            if (horizToPlat < bestScore) {
                                bestScore = horizToPlat;
                                targetPlat = p;
                            }
                        } else if (m.y < GROUND_Y - 20 && Math.abs(vertDelta) <= 135 && horizToPlat >= 100 && horizToPlat <= 290 && Math.abs(pCenter - vic.x) < Math.abs(m.x - vic.x)) {
                            // Salto entre plataformas persiguiendo a Vic
                            const scorePlat = Math.abs(pCenter - vic.x);
                            if (scorePlat < bestScore) {
                                bestScore = scorePlat;
                                targetPlat = p;
                            }
                        }
                    }

                    if (targetPlat) {
                        const landX = Math.max(targetPlat.x + 28, Math.min(targetPlat.x + targetPlat.w - 28, vic.x));
                        const jumpDx = landX - m.x;
                        m.facing = jumpDx >= 0 ? 1 : -1;
                        const maxJumpVx = m.sp.attackSpeed * 0.92;
                        m.vx = Math.max(-maxJumpVx, Math.min(maxJumpVx, jumpDx / 0.62));
                        m.vy = -745;
                        m.onGround = false;
                        m.state = 'attack';
                        m.stateTimer = 0.85;
                        m.jumpCd = 1.35 + Math.random() * 0.55;
                        playSpeciesSfx(m.sp.sfx, 1500);
                        spawnParticles(m.x, m.y - 4, '#a3e635', 5, 95);
                    }
                }

                if (m.sp.canJump && !m.onGround) {
                    // Trayectoria aérea del Velociraptor
                    m.x += m.vx * dt;
                    if (m.stateTimer > 0) m.stateTimer -= dt;
                } else if (m.state === 'patrol') {
                    m.x += m.vx * dt;
                    if (m.x <= m.minX) { m.x = m.minX; m.vx = Math.abs(m.sp.speed); }
                    if (m.x >= m.maxX) { m.x = m.maxX; m.vx = -Math.abs(m.sp.speed); }
                    m.facing = m.vx >= 0 ? 1 : -1;

                    const sameElevation = Math.abs(vic.y - m.y) < 110;
                    if (!vic.dead && Math.abs(dx) < 260 && sameElevation && m.attackCd <= 0) {
                        m.state = 'attack';
                        m.stateTimer = 0.78;
                        m.facing = dx >= 0 ? 1 : -1;
                        m.vx = m.facing * m.sp.attackSpeed;
                        playSpeciesSfx(m.sp.sfx, 1400);
                    }
                } else if (m.state === 'attack') {
                    m.stateTimer -= dt;
                    m.x += m.vx * dt;
                    if (!m.sp.canJump) {
                        if (m.x < m.minX - 60) { m.x = m.minX - 60; m.stateTimer = 0; }
                        if (m.x > m.maxX + 60) { m.x = m.maxX + 60; m.stateTimer = 0; }
                    }
                    if (m.stateTimer <= 0) {
                        m.state = 'patrol';
                        m.attackCd = 1.65;
                        m.vx = m.facing * m.sp.speed;
                    }
                }

                // Gravedad y aterrizaje sobre plataformas/suelo para Velociraptores
                if (m.sp.canJump) {
                    if (m.x < 36) { m.x = 36; m.vx = Math.abs(m.vx); m.facing = 1; }
                    if (m.x > maxMinionX) { m.x = maxMinionX; m.vx = -Math.abs(m.vx); m.facing = -1; }

                    const prevMY = m.y;
                    const prevMVy = m.vy;
                    m.vy += GRAVITY * dt;
                    m.y += (prevMVy + m.vy) * 0.5 * dt;

                    const wasOnGround = m.onGround;
                    m.onGround = false;
                    if (m.y >= GROUND_Y) {
                        m.y = GROUND_Y;
                        m.vy = 0;
                        m.onGround = true;
                        if (!wasOnGround) {
                            m.minX = Math.max(40, m.x - 240);
                            m.maxX = Math.min(maxMinionX, m.x + 240);
                            if (m.state === 'patrol') m.vx = m.facing * m.sp.speed;
                        }
                    } else if (m.vy >= 0) {
                        for (let pIdx = 0; pIdx < platforms.length; pIdx++) {
                            const p = platforms[pIdx];
                            if (m.x + 18 > p.x && m.x - 18 < p.x + p.w && prevMY <= p.y + 12 && m.y >= p.y) {
                                m.y = p.y;
                                m.vy = 0;
                                m.onGround = true;
                                if (!wasOnGround) {
                                    m.minX = p.x + 16;
                                    m.maxX = p.x + p.w - 16;
                                    if (m.state === 'patrol') m.vx = m.facing * m.sp.speed;
                                }
                                break;
                            }
                        }
                    }
                }
            }

            // Daño a Vic por contacto
            if (!vic.dead && vic.invulnTimer <= 0) {
                const hitW = m.sp.height * 0.42 + 18;
                const mCenterY = m.y - m.sp.height * 0.48;
                const vCenterY = vic.y - vic.h * 0.5;
                if (Math.abs(vic.x - m.x) < hitW && Math.abs(vCenterY - mCenterY) < (m.sp.height * 0.42 + 34)) {
                    if (m.state !== 'attack') {
                        m.state = 'attack';
                        m.stateTimer = 0.45;
                        playSpeciesSfx(m.sp.sfx, 1200);
                    }
                    hurtVic(m.x);
                }
            }
        }

        // --- 6. ACTUALIZAR JEFE FINAL DEL NIVEL ---
        if (boss && boss.active) {
            if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);

            if (boss.state === 'sleep') {
                bossDefeatTimer -= dt;
                if (Math.random() < dt * 3.5) {
                    spawnZzz(boss.x, boss.y - boss.sp.height * 0.65);
                }
                if (bossDefeatTimer <= 0) {
                    if (levelIdx + 1 < LEVELS.length) {
                        gameState = 'level_clear';
                        showLevelClearModal();
                    } else {
                        gameState = 'victory';
                        stopHuntMusic(false);
                        showVictoryModal();
                    }
                }
            } else if (!vic.dead) {
                boss.walkCycle += dt * 7;
                const dx = vic.x - boss.x;
                const arenaLeft = lvl.arenaX + 95;
                const arenaRight = lvl.width - 95;

                if (boss.state === 'walk') {
                    boss.facing = dx >= 0 ? 1 : -1;
                    boss.vx = boss.facing * boss.sp.speed;
                    boss.x += boss.vx * dt;
                    boss.attackCd -= dt;
                    if (boss.attackCd <= 0 && Math.abs(dx) < 620) {
                        boss.state = 'telegraph';
                        boss.stateTimer = 0.48;
                        boss.vx = 0;
                        boss.facing = dx >= 0 ? 1 : -1;
                        playSpeciesSfx(boss.sp.sfx, 900);
                    }
                } else if (boss.state === 'telegraph') {
                    boss.stateTimer -= dt;
                    if (boss.stateTimer <= 0) {
                        boss.state = 'attack';
                        boss.stateTimer = 1.05;
                        boss.vx = boss.facing * boss.sp.attackSpeed;
                        screenShake = 0.14;
                    }
                } else if (boss.state === 'attack') {
                    boss.stateTimer -= dt;
                    boss.x += boss.vx * dt;
                    if (boss.x <= arenaLeft || boss.x >= arenaRight || boss.stateTimer <= 0) {
                        boss.state = 'recover';
                        boss.stateTimer = 0.65;
                        boss.vx = 0;
                    }
                } else if (boss.state === 'recover') {
                    boss.stateTimer -= dt;
                    if (boss.stateTimer <= 0) {
                        boss.state = 'walk';
                        boss.attackCd = Math.max(1.15, 2.1 - levelIdx * 0.22);
                    }
                }

                if (boss.x < arenaLeft) boss.x = arenaLeft;
                if (boss.x > arenaRight) boss.x = arenaRight;

                // Colisión del Jefe con Vic
                if (vic.invulnTimer <= 0) {
                    const bHitW = boss.sp.height * 0.46 + 18;
                    const bTop = boss.y - boss.sp.height * 0.78;
                    if (Math.abs(vic.x - boss.x) < bHitW && vic.y > bTop && (vic.y - vic.h) < boss.y) {
                        if (boss.state !== 'attack') {
                            playSpeciesSfx(boss.sp.sfx, 1000);
                        }
                        hurtVic(boss.x);
                    }
                }
            }
        }

        // --- 7. PARTÍCULAS Y TEXTOS FLOTANTES ---
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.life -= dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 420 * dt;
            if (p.life <= 0) particles.splice(i, 1);
        }
        for (let i = floatingTexts.length - 1; i >= 0; i--) {
            const ft = floatingTexts[i];
            ft.life -= dt;
            ft.y -= 42 * dt;
            if (ft.life <= 0) floatingTexts.splice(i, 1);
        }
    }

    // =========================================================================
    // RENDERIZADO DEL CANVAS
    // =========================================================================
    function drawParallaxBg(lvl) {
        const bg = loadImage(lvl.bgImg);
        if (!bg || !bg.complete || bg.naturalWidth === 0) {
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#0f281b');
            g.addColorStop(1, '#06100b');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);
            return;
        }
        const scale = Math.max(H / bg.naturalHeight, W / bg.naturalWidth);
        const tileW = Math.ceil(bg.naturalWidth * scale);
        const tileH = Math.ceil(bg.naturalHeight * scale);
        const parallaxX = cameraX * 0.35;
        const startTile = Math.floor(parallaxX / tileW);
        const offsetX = -(parallaxX - startTile * tileW);

        for (let i = 0; i <= 2; i++) {
            const tileIdx = startTile + i;
            const drawX = Math.floor(offsetX + i * tileW);
            ctx.save();
            if (Math.abs(tileIdx) % 2 === 1) {
                ctx.translate(drawX + tileW, 0);
                ctx.scale(-1, 1);
                ctx.drawImage(bg, 0, 0, tileW, tileH);
            } else {
                ctx.drawImage(bg, drawX, 0, tileW, tileH);
            }
            ctx.restore();
        }
        // Sutil velo inferior para dar contraste a plataformas y sprites
        const shade = ctx.createLinearGradient(0, 0, 0, H);
        shade.addColorStop(0, 'rgba(3, 10, 7, 0.28)');
        shade.addColorStop(0.65, 'rgba(3, 10, 7, 0.08)');
        shade.addColorStop(1, 'rgba(3, 10, 7, 0.45)');
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, W, H);
    }

    function drawWorldGeometry(lvl) {
        // Suelo estilo Mario Bros. selvático con bloques de piedra/tierra
        const gGrad = ctx.createLinearGradient(0, GROUND_Y, 0, H);
        gGrad.addColorStop(0, lvl.groundTop);
        gGrad.addColorStop(0.24, lvl.groundBody);
        gGrad.addColorStop(1, '#120c08');
        ctx.fillStyle = gGrad;
        ctx.fillRect(cameraX - 20, GROUND_Y, W + 40, H - GROUND_Y + 10);

        // Borde superior de césped/musgo
        ctx.fillStyle = lvl.platTop;
        ctx.fillRect(cameraX - 20, GROUND_Y, W + 40, 8);

        // Patrón de ladrillos/rocas en el suelo
        const brickW = 64;
        const startBrick = Math.floor((cameraX - 20) / brickW) * brickW;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.lineWidth = 2;
        for (let bx = startBrick; bx < cameraX + W + brickW; bx += brickW) {
            ctx.strokeRect(bx, GROUND_Y + 10, brickW, 38);
            ctx.strokeRect(bx + 32, GROUND_Y + 48, brickW, 40);
        }

        // Plataformas elevadas
        for (let i = 0; i < platforms.length; i++) {
            const p = platforms[i];
            if (p.x + p.w < cameraX - 40 || p.x > cameraX + W + 40) continue;

            ctx.save();
            // Sombra
            ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
            ctx.fillRect(p.x + 5, p.y + 7, p.w, p.h);

            // Cuerpo de plataforma
            ctx.fillStyle = lvl.platColor;
            ctx.fillRect(p.x, p.y, p.w, p.h);

            // Borde superior vivo
            ctx.fillStyle = lvl.platTop;
            ctx.fillRect(p.x, p.y, p.w, 6);

            // Detalles de tablones/piedras
            ctx.strokeStyle = 'rgba(0,0,0,0.4)';
            ctx.lineWidth = 2;
            ctx.strokeRect(p.x, p.y, p.w, p.h);
            for (let sx = p.x + 36; sx < p.x + p.w - 8; sx += 36) {
                ctx.beginPath();
                ctx.moveTo(sx, p.y + 6);
                ctx.lineTo(sx, p.y + p.h);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Indicador de entrada a la Arena del Jefe
        const gateX = lvl.arenaX;
        if (gateX > cameraX - 100 && gateX < cameraX + W + 100 && !bossArenaLocked) {
            ctx.save();
            ctx.strokeStyle = missionDartCollected ? '#4ade80' : '#f59e0b';
            ctx.lineWidth = 4;
            ctx.setLineDash([12, 8]);
            ctx.beginPath();
            ctx.moveTo(gateX, 140);
            ctx.lineTo(gateX, GROUND_Y);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
            ctx.fillRect(gateX - 104, 96, 208, 38);
            ctx.strokeStyle = missionDartCollected ? '#4ade80' : '#f59e0b';
            ctx.lineWidth = 2;
            ctx.strokeRect(gateX - 104, 96, 208, 38);
            ctx.fillStyle = missionDartCollected ? '#86efac' : '#fde047';
            ctx.font = 'bold 13px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(
                missionDartCollected ? '⚔️ ARENA DEL JEFE →' : `🔒 REQUIERE DARDO ${lvl.missionDart}`,
                gateX,
                120
            );
            ctx.restore();
        }
    }

    function drawCratesAndPickups(lvl) {
        const pulse = 0.5 + 0.5 * Math.sin(levelTime * 5.5);
        for (let i = 0; i < crates.length; i++) {
            const c = crates[i];
            if (c.x + c.w < cameraX - 60 || c.x > cameraX + W + 60) continue;

            const cy = c.y + c.bumpOffset;
            ctx.save();
            if (!c.opened && c.reward === 'mission_dart') {
                // Aura dorada para la caja del Dardo de Misión
                ctx.shadowColor = '#facc15';
                ctx.shadowBlur = 18 + pulse * 14;
                ctx.strokeStyle = `rgba(250, 204, 21, ${0.65 + pulse * 0.35})`;
                ctx.lineWidth = 3;
                ctx.strokeRect(c.x - 4, cy - 4, c.w + 8, c.h + 8);
            }
            if (c.opened) {
                ctx.globalAlpha = 0.42;
            }
            drawCroppedSprite(ctx, 'Caja.png', c.x + c.w / 2, cy + c.h, c.h, 1, 1);

            if (!c.opened && c.reward === 'mission_dart') {
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#fef08a';
                ctx.font = 'bold 12px "Segoe UI", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`★ DARDO ${lvl.missionDart} ★`, c.x + c.w / 2, cy - 10 - pulse * 5);
            }
            ctx.restore();
        }

        // Pickups emergiendo de las cajas
        for (let i = 0; i < pickups.length; i++) {
            const p = pickups[i];
            const py = p.y + Math.sin(p.bob) * 5;
            ctx.save();
            if (p.kind === 'mission_dart') {
                ctx.shadowColor = '#facc15';
                ctx.shadowBlur = 20;
                ctx.beginPath();
                ctx.arc(p.x, py, 28, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
                ctx.fill();
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 2.5;
                ctx.stroke();
                drawDartSprite(ctx, p.dartId, p.x, py, 1, 46);
            } else if (p.kind === 'life') {
                ctx.beginPath();
                ctx.arc(p.x, py, 20, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
                ctx.fill();
                ctx.strokeStyle = '#fb7185';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.font = 'bold 22px "Segoe UI", sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('❤️', p.x, py + 1);
            } else if (p.kind === 'darts') {
                ctx.beginPath();
                ctx.arc(p.x, py, 20, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
                ctx.fill();
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 2;
                ctx.stroke();
                drawDartSprite(ctx, vic.dartTier, p.x, py, 1, 34);
            } else {
                ctx.beginPath();
                ctx.arc(p.x, py, 20, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
                ctx.fill();
                ctx.strokeStyle = '#facc15';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.font = 'bold 21px "Segoe UI", sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('⭐', p.x, py + 1);
            }
            ctx.restore();
        }
    }

    function drawEntities() {
        // --- ESBIRROS ---
        for (let i = 0; i < minions.length; i++) {
            const m = minions[i];
            if (m.x < cameraX - 180 || m.x > cameraX + W + 180) continue;

            // Parpadeo antes de desaparecer cuando está dormido
            if (m.state === 'sleep') {
                const blink = Math.floor(m.sleepTimer * 14) % 2 === 0;
                if (!blink) continue;
            }

            let file = m.sp.moveImg;
            let drawH = m.sp.height;
            const opts = {};

            if (m.state === 'sleep') {
                if (m.sp.sleepImg) {
                    file = m.sp.sleepImg;
                    drawH = m.sp.height * 0.72;
                } else {
                    // Pteranodon no tiene Sleep.png: cae sedado con inclinación y brillo celeste
                    file = m.sp.moveImg;
                    opts.rotation = m.facing * 0.45;
                    opts.filter = 'brightness(1.2) saturate(0.45)';
                }
            } else if (m.state === 'attack' || (m.sp.canJump && !m.onGround)) {
                file = m.sp.attackImg;
                drawH = m.sp.height * 1.08;
            }

            if (m.hitFlash > 0) {
                opts.filter = 'brightness(2.2)';
            }

            // Sombra en el suelo
            if ((!m.sp.flying && m.onGround !== false) || m.state === 'sleep') {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
                ctx.beginPath();
                ctx.ellipse(m.x, m.y - 2, drawH * 0.45, 7, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            const bob = (m.state === 'patrol' && !m.sp.flying && m.onGround !== false) ? Math.abs(Math.sin(levelTime * 10 + m.phase)) * -4 : 0;
            drawCroppedSprite(ctx, file, m.x, m.y + bob, drawH, m.facing, m.sp.nativeFacing, opts);

            // Mini barra de sedación si ya recibió un dardo
            if (m.state !== 'sleep' && m.hp < m.maxHp) {
                const bw = 48;
                const bx = m.x - bw / 2;
                const by = m.y - drawH - 12;
                ctx.fillStyle = 'rgba(0,0,0,0.7)';
                ctx.fillRect(bx, by, bw, 6);
                ctx.fillStyle = '#38bdf8';
                ctx.fillRect(bx + 1, by + 1, (bw - 2) * (m.hp / m.maxHp), 4);
            }
        }

        // --- JEFE FINAL DEL NIVEL ---
        if (boss && (boss.active || boss.x < cameraX + W + 200)) {
            let file = boss.sp.moveImg;
            let drawH = boss.sp.height;
            const opts = {};
            let bob = 0;

            if (boss.state === 'sleep') {
                file = boss.sp.sleepImg;
                drawH = boss.sp.height * 0.78;
            } else if (boss.state === 'attack' || boss.state === 'telegraph') {
                file = boss.sp.attackImg;
                drawH = boss.sp.height * 1.05;
            } else if (boss.state === 'walk') {
                bob = Math.abs(Math.sin(boss.walkCycle)) * -6;
            }

            if (boss.hitFlash > 0) {
                opts.filter = 'brightness(2.1)';
            } else if (boss.state === 'telegraph') {
                opts.filter = 'drop-shadow(0 0 12px #ef4444)';
            }

            ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
            ctx.beginPath();
            ctx.ellipse(boss.x, boss.y - 2, drawH * 0.55, 11, 0, 0, Math.PI * 2);
            ctx.fill();

            drawCroppedSprite(ctx, file, boss.x, boss.y + bob, drawH, boss.facing, boss.sp.nativeFacing, opts);

            if (boss.state === 'telegraph') {
                ctx.save();
                ctx.fillStyle = '#ef4444';
                ctx.font = '900 28px "Segoe UI", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('⚠️ ¡ATAQUE!', boss.x, boss.y - drawH - 14);
                ctx.restore();
            }
        }

        // --- VIC HOSKINS ---
        if (vic) {
            const invBlink = vic.invulnTimer > 0 && !vic.dead && Math.floor(vic.invulnTimer * 16) % 2 === 0;
            let vFile = 'Vic model.png';
            let vH = vic.h;
            let bob = 0;
            const opts = {};

            if (vic.dead) {
                vFile = 'Vic loose.png';
                vH = 62;
            } else if (!vic.onGround) {
                vFile = 'Vic Jump.png';
            } else if (Math.abs(vic.vx) > 20) {
                bob = Math.abs(Math.sin(vic.walkCycle)) * -5;
            }

            if (invBlink) {
                opts.alpha = 0.4;
            }
            if (vic.hurtFlash > 0) {
                opts.filter = 'sepia(1) saturate(6) hue-rotate(-30deg)';
            }

            ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
            ctx.beginPath();
            ctx.ellipse(vic.x, vic.y - 2, 24, 6, 0, 0, Math.PI * 2);
            ctx.fill();

            drawCroppedSprite(ctx, vFile, vic.x, vic.y + bob, vH, vic.facing, 1, opts);

            // Línea guía de apuntado cuando se apunta en diagonal (±45°) o con mouse
            if (!vic.dead && (Math.abs(vic.aimPitch) > 0.03 || mouseAimActive)) {
                const pitch = vic.aimPitch || 0;
                const cosP = Math.cos(pitch);
                const sinP = Math.sin(pitch);
                const ox = vic.x + vic.facing * 26;
                const oy = vic.y - 58;
                const aimLen = 112;
                const tx = ox + vic.facing * cosP * aimLen;
                const ty = oy + sinP * aimLen;
                const dartCol = (DARTS[vic.dartTier] || DARTS[1]).color;

                ctx.save();
                ctx.strokeStyle = dartCol;
                ctx.globalAlpha = 0.78;
                ctx.lineWidth = 2;
                ctx.setLineDash([7, 6]);
                ctx.beginPath();
                ctx.moveTo(ox, oy);
                ctx.lineTo(tx, ty);
                ctx.stroke();
                ctx.setLineDash([]);

                ctx.beginPath();
                ctx.arc(tx, ty, 7, 0, Math.PI * 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(tx, ty, 2.2, 0, Math.PI * 2);
                ctx.fillStyle = dartCol;
                ctx.fill();

                const deg = Math.round(-pitch * 180 / Math.PI);
                if (deg !== 0) {
                    ctx.font = '800 11px "Segoe UI", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillStyle = '#fef08a';
                    ctx.fillText(`${deg > 0 ? '+' : ''}${deg}°`, tx, ty - 12);
                }
                ctx.restore();
            }
        }

        // --- DARDOS EN VUELO ---
        for (let i = 0; i < darts.length; i++) {
            const d = darts[i];
            const spd = Math.hypot(d.vx, d.vy || 0) || 1;
            const tailX = d.x - (d.vx / spd) * 38;
            const tailY = d.y - ((d.vy || 0) / spd) * 38;
            ctx.save();
            // Estela luminosa del dardo alineada al ángulo de disparo
            const trailGrad = ctx.createLinearGradient(tailX, tailY, d.x, d.y);
            trailGrad.addColorStop(0, 'rgba(255,255,255,0)');
            trailGrad.addColorStop(1, d.color);
            ctx.strokeStyle = trailGrad;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(d.x, d.y);
            ctx.stroke();

            drawDartSprite(ctx, d.dartId, d.x, d.y, d.dir, 54, d.pitch || 0);
            ctx.restore();
        }
    }

    function drawParticlesAndTexts() {
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        for (let i = 0; i < floatingTexts.length; i++) {
            const ft = floatingTexts[i];
            ctx.save();
            ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
            ctx.font = `900 ${ft.size}px "Segoe UI", sans-serif`;
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(0,0,0,0.85)';
            ctx.lineWidth = 4;
            ctx.strokeText(ft.text, ft.x, ft.y);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.restore();
        }
    }

    function drawHUD(lvl) {
        // Barra superior translúcida
        ctx.save();
        ctx.fillStyle = 'rgba(5, 13, 9, 0.78)';
        ctx.fillRect(0, 0, W, 62);
        ctx.fillStyle = 'rgba(74, 222, 128, 0.28)';
        ctx.fillRect(0, 61, W, 2);

        // 1. Vidas (izquierda)
        ctx.font = '800 13px "Segoe UI", sans-serif';
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'left';
        ctx.fillText('VIDAS', 18, 20);
        let hearts = '';
        for (let i = 0; i < MAX_LIVES; i++) {
            hearts += i < vic.lives ? '❤️' : '🖤';
        }
        ctx.font = '17px "Segoe UI", sans-serif';
        ctx.fillText(hearts, 14, 46);

        // 2. Dardo equipado y munición
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(174, 8, 204, 46);
        ctx.strokeStyle = DARTS[vic.dartTier].color;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(174, 8, 204, 46);
        drawDartSprite(ctx, vic.dartTier, 210, 31, 1, 48);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 15px "Segoe UI", sans-serif';
        ctx.fillText(`DARDO ${vic.dartTier}`, 248, 27);
        ctx.fillStyle = vic.ammo > 0 ? '#7dd3fc' : '#fca5a5';
        ctx.font = '700 13px "Segoe UI", sans-serif';
        ctx.fillText(vic.ammo > 0 ? `Munición: ${vic.ammo}` : 'Recargando...', 248, 46);

        // 3. Misión del Nivel (centro)
        const missionDone = missionDartCollected;
        ctx.fillStyle = missionDone ? 'rgba(34, 197, 94, 0.2)' : 'rgba(234, 179, 8, 0.18)';
        ctx.fillRect(390, 8, 424, 46);
        ctx.strokeStyle = missionDone ? '#4ade80' : '#facc15';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(390, 8, 424, 46);
        ctx.textAlign = 'center';
        ctx.fillStyle = missionDone ? '#86efac' : '#fde047';
        ctx.font = '900 13px "Segoe UI", sans-serif';
        const missionMsg = bossArenaLocked
            ? `⚔️ DUERME AL JEFE: ${boss.sp.label.toUpperCase()}`
            : (missionDone
                ? `✓ DARDO ${lvl.missionDart} OBTENIDO — ¡AVANZA AL JEFE!`
                : `🎯 MISIÓN: HALLA EL DARDO ${lvl.missionDart} EN LA CAJA DORADA`);
        ctx.fillText(missionMsg, 602, 27);

        // Progreso horizontal del nivel
        const prog = Math.max(0, Math.min(1, vic.x / (lvl.arenaX + 120)));
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(424, 37, 356, 9);
        ctx.fillStyle = missionDone ? '#4ade80' : '#facc15';
        ctx.fillRect(424, 37, 356 * prog, 9);

        // 4. Nivel y Puntuación (derecha)
        ctx.textAlign = 'right';
        ctx.fillStyle = '#86efac';
        ctx.font = '900 14px "Segoe UI", sans-serif';
        ctx.fillText(`NIVEL ${lvl.num}/4 · ${lvl.bossKey.toUpperCase()}`, W - 18, 24);
        ctx.fillStyle = '#facc15';
        ctx.font = '900 18px "Segoe UI", sans-serif';
        ctx.fillText(`⭐ ${score} PTS`, W - 18, 49);

        // 5. Barra de vida del Jefe cuando está activo
        if (boss && boss.active) {
            const bw = 540;
            const bx = (W - bw) / 2;
            const by = 74;
            ctx.fillStyle = 'rgba(10, 14, 18, 0.86)';
            ctx.fillRect(bx - 12, by - 6, bw + 24, 44);
            ctx.strokeStyle = boss.state === 'sleep' ? '#38bdf8' : '#ef4444';
            ctx.lineWidth = 2;
            ctx.strokeRect(bx - 12, by - 6, bw + 24, 44);

            ctx.textAlign = 'left';
            ctx.fillStyle = '#f8fafc';
            ctx.font = '900 13px "Segoe UI", sans-serif';
            ctx.fillText(`🦖 JEFE: ${boss.sp.label.toUpperCase()}`, bx, by + 10);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#fde047';
            ctx.fillText(boss.state === 'sleep' ? '💤 ¡CAPTURADO!' : `RESISTENCIA: ${Math.ceil(boss.hp)}/${boss.maxHp}`, bx + bw, by + 10);

            ctx.fillStyle = 'rgba(255,255,255,0.14)';
            ctx.fillRect(bx, by + 18, bw, 13);
            const ratio = Math.max(0, boss.hp / boss.maxHp);
            const hpGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
            hpGrad.addColorStop(0, '#ef4444');
            hpGrad.addColorStop(1, '#f97316');
            ctx.fillStyle = hpGrad;
            ctx.fillRect(bx, by + 18, bw * ratio, 13);
        }

        // Aviso si intenta entrar al jefe sin el Dardo de Misión
        if (gateWarnTimer > 0) {
            ctx.fillStyle = 'rgba(120, 53, 15, 0.92)';
            ctx.fillRect(W / 2 - 270, 130, 540, 44);
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2;
            ctx.strokeRect(W / 2 - 270, 130, 540, 44);
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 16px "Segoe UI", sans-serif';
            ctx.fillText(`⬅️ ¡RECOGE PRIMERO EL DARDO ${lvl.missionDart} EN LA CAJA DORADA!`, W / 2, 158);
        }

        ctx.restore();
    }

    function render() {
        if (!ctx) return;
        const lvl = LEVELS[levelIdx] || LEVELS[0];
        ctx.clearRect(0, 0, W, H);

        ctx.save();
        if (screenShake > 0) {
            const mag = screenShake * 18;
            ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
        }

        drawParallaxBg(lvl);

        ctx.save();
        ctx.translate(-Math.round(cameraX), 0);
        drawWorldGeometry(lvl);
        drawCratesAndPickups(lvl);
        drawEntities();
        drawParticlesAndTexts();
        ctx.restore();

        if (vic) drawHUD(lvl);
        ctx.restore();
    }

    // =========================================================================
    // MODALES INTERNOS (INICIO, HUELLAS, PAUSA, NIVEL SUPERADO, DERROTA, VICTORIA)
    // =========================================================================
    function hideAllModals() {
        overlayEl.querySelectorAll('.pp-modal').forEach(m => m.classList.remove('visible'));
    }

    function showStartModal() {
        gameState = 'start';
        hideAllModals();
        buildLevel(0, false);
        render();
        overlayEl.querySelector('#pp-modal-start').classList.add('visible');
    }

    function showHuellasModal(idx, keepLives) {
        gameState = 'huellas';
        hideAllModals();
        buildLevel(idx, keepLives);
        render();

        const lvl = LEVELS[idx];
        const modal = overlayEl.querySelector('#pp-modal-huellas');
        modal.querySelector('#pp-huellas-badge').textContent = lvl.title;
        modal.querySelector('#pp-huellas-title').textContent = `🐾 ${lvl.huellasTitle}`;
        const huellasImg = modal.querySelector('#pp-huellas-img');
        delete huellasImg.dataset.fb;
        huellasImg.onerror = () => {
            if (!huellasImg.dataset.fb) {
                huellasImg.dataset.fb = '1';
                huellasImg.src = encodeURI(ASSET_FALLBACK_DIR + lvl.huellasImg);
            }
        };
        huellasImg.src = encodeURI(ASSET_DIR + lvl.huellasImg);
        modal.querySelector('#pp-huellas-desc').textContent = lvl.huellasDesc;
        modal.querySelector('#pp-huellas-go').textContent = `▶ INICIAR NIVEL ${lvl.num}`;
        modal.classList.add('visible');
    }

    function beginCurrentLevel() {
        hideAllModals();
        gameState = 'playing';
        startHuntMusic();
        lastTs = performance.now();
    }

    function showPauseModal() {
        if (gameState !== 'playing') return;
        gameState = 'paused';
        stopHuntMusic(false);
        hideAllModals();
        overlayEl.querySelector('#pp-modal-pause').classList.add('visible');
    }

    function resumeFromPause() {
        if (gameState !== 'paused') return;
        hideAllModals();
        gameState = 'playing';
        startHuntMusic();
        lastTs = performance.now();
    }

    function showLevelClearModal() {
        hideAllModals();
        const lvl = LEVELS[levelIdx];
        const nextLvl = LEVELS[levelIdx + 1];
        const modal = overlayEl.querySelector('#pp-modal-clear');
        modal.querySelector('#pp-clear-title').textContent = `🏆 ¡${boss.sp.label.toUpperCase()} CAPTURADO!`;
        modal.querySelector('#pp-clear-desc').textContent = `Excelente trabajo, Vic. Has completado el Nivel ${lvl.num} con el Dardo ${lvl.missionDart}. Un nuevo rastro aparece adelante: ${nextLvl.huellasTitle}.`;
        modal.querySelector('#pp-clear-stats').innerHTML = `
            <span class="pp-stat-pill">⭐ Puntos: ${score}</span>
            <span class="pp-stat-pill">❤️ Vidas: ${vic.lives}</span>
            <span class="pp-stat-pill">💉 Siguiente Arma: Dardo ${nextLvl.startDart}</span>
        `;
        modal.classList.add('visible');
    }

    function showGameOverModal() {
        gameState = 'gameover';
        hideAllModals();
        const lvl = LEVELS[levelIdx];
        const modal = overlayEl.querySelector('#pp-modal-gameover');
        modal.querySelector('#pp-lose-desc').textContent = `Vic Hoskins fue superado en el Nivel ${lvl.num} (${lvl.title}). Los dinosaurios de Isla Sorna escaparon... ¡pero puedes volver a intentarlo!`;
        modal.querySelector('#pp-lose-stats').innerHTML = `
            <span class="pp-stat-pill">⭐ Puntos: ${score}</span>
            <span class="pp-stat-pill">💤 Esbirros dormidos: ${sleptCount}</span>
            <span class="pp-stat-pill">📍 Nivel alcanzado: ${lvl.num}/4</span>
        `;
        modal.classList.add('visible');
    }

    function showVictoryModal() {
        hideAllModals();
        const modal = overlayEl.querySelector('#pp-modal-victory');
        modal.querySelector('#pp-win-stats').innerHTML = `
            <span class="pp-stat-pill">⭐ Puntuación Final: ${score}</span>
            <span class="pp-stat-pill">🦖 Jefes Capturados: 4/4</span>
            <span class="pp-stat-pill">💤 Esbirros Dormidos: ${sleptCount}</span>
            <span class="pp-stat-pill">❤️ Vidas Restantes: ${vic.lives}</span>
        `;
        modal.classList.add('visible');
    }

    // =========================================================================
    // GAME LOOP PRINCIPAL
    // =========================================================================
    function loop(ts) {
        if (!overlayEl || !overlayEl.classList.contains('open')) {
            rafId = null;
            return;
        }
        const dt = Math.min(0.05, (ts - (lastTs || ts)) / 1000);
        lastTs = ts;

        if (gameState === 'playing') {
            update(dt);
        }
        render();
        rafId = requestAnimationFrame(loop);
    }

    // =========================================================================
    // CONSTRUCCIÓN DEL DOM Y CONTROLES
    // =========================================================================
    function buildOverlay() {
        if (overlayEl) return;
        injectStyles();

        overlayEl = document.createElement('div');
        overlayEl.id = 'presas-prehistoricas-overlay';
        overlayEl.innerHTML = `
            <div class="pp-shell">
                <div class="pp-header">
                    <div class="pp-title-group">
                        <span class="pp-badge">ISLA SORNA · IN-GEN</span>
                        <span class="pp-title">🎯 ¡PRESAS PREHISTÓRICAS!</span>
                    </div>
                    <div class="pp-header-btns">
                        <button type="button" class="pp-btn" id="pp-btn-pause">⏸ Pausar</button>
                        <button type="button" class="pp-btn" id="pp-btn-mute">🔊 Audio</button>
                        <button type="button" class="pp-btn" id="pp-btn-fs">⛶ Pantalla Completa</button>
                        <button type="button" class="pp-btn pp-btn-danger" id="pp-btn-close">✕ Salir</button>
                    </div>
                </div>

                <div class="pp-stage-wrap">
                    <canvas id="pp-canvas" width="${W}" height="${H}"></canvas>

                    <!-- MODAL INICIO -->
                    <div class="pp-modal visible" id="pp-modal-start">
                        <div class="pp-card">
                            <img class="pp-cover-preview" src="${encodeURI('PRESAS PREHISTORICAS.jpg')}" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src=encodeURI('Portadas/PRESAS PREHISTORICAS.jpg');}" alt="Presas Prehistóricas" />
                            <h2>🎯 ¡PRESAS PREHISTÓRICAS!</h2>
                            <p>
                                Ponte en la piel de <b>Vic Hoskins</b> en una expedición de captura por Isla Sorna.
                                Sigue las huellas, rompe cajas para obtener vidas, puntos y dardos mejorados, duerme a los dinosaurios en tu camino y vence a los 4 jefes finales hasta el temible <b>Spinosaurus</b>.
                            </p>
                            <div class="pp-controls-grid">
                                <span class="pp-key-chip">⬅️ ➡️ / A D : Mover</span>
                                <span class="pp-key-chip">⬆️ / W / Espacio : Saltar</span>
                                <span class="pp-key-chip">E / Q (↑) · S / ↓ : Apuntar ±45°</span>
                                <span class="pp-key-chip">F / X / Z / Clic : Disparar Dardo</span>
                                <span class="pp-key-chip">P : Pausa</span>
                            </div>
                            <div class="pp-cta-row">
                                <button type="button" class="pp-cta" id="pp-btn-start">▶ COMENZAR CACERÍA</button>
                            </div>
                        </div>
                    </div>

                    <!-- MODAL HUELLAS (INTRO DE CADA NIVEL) -->
                    <div class="pp-modal" id="pp-modal-huellas">
                        <div class="pp-card">
                            <span class="pp-badge" id="pp-huellas-badge">NIVEL 1</span>
                            <h2 id="pp-huellas-title">🐾 RASTRO DETECTADO</h2>
                            <img class="pp-huellas-preview" id="pp-huellas-img" src="" alt="Huellas" />
                            <p id="pp-huellas-desc"></p>
                            <div class="pp-cta-row">
                                <button type="button" class="pp-cta pp-cta-gold" id="pp-huellas-go">▶ SEGUIR RASTRO</button>
                            </div>
                        </div>
                    </div>

                    <!-- MODAL PAUSA -->
                    <div class="pp-modal" id="pp-modal-pause">
                        <div class="pp-card">
                            <h2>⏸ EXPEDICIÓN EN PAUSA</h2>
                            <p>Toma un respiro antes de continuar la captura en Isla Sorna.</p>
                            <div class="pp-cta-row">
                                <button type="button" class="pp-cta" id="pp-btn-resume">▶ CONTINUAR</button>
                                <button type="button" class="pp-cta pp-cta-sec" id="pp-btn-restart-lvl">↺ REINICIAR NIVEL</button>
                            </div>
                        </div>
                    </div>

                    <!-- MODAL NIVEL SUPERADO -->
                    <div class="pp-modal" id="pp-modal-clear">
                        <div class="pp-card">
                            <h2 id="pp-clear-title">🏆 ¡JEFE CAPTURADO!</h2>
                            <p id="pp-clear-desc"></p>
                            <div class="pp-stats-pills" id="pp-clear-stats"></div>
                            <div class="pp-cta-row">
                                <button type="button" class="pp-cta pp-cta-gold" id="pp-btn-next-level">▶ SIGUIENTE RASTRO</button>
                            </div>
                        </div>
                    </div>

                    <!-- MODAL GAME OVER -->
                    <div class="pp-modal" id="pp-modal-gameover">
                        <div class="pp-card" style="border-color: rgba(239,68,68,0.65);">
                            <img class="pp-lose-sprite" src="${encodeURI(ASSET_DIR + 'Vic loose.png')}" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src=encodeURI('${ASSET_FALLBACK_DIR}Vic loose.png');}" alt="Vic derrotado" />
                            <h2 style="color:#f87171;">💀 ¡VIC HOSKINS HA CAÍDO!</h2>
                            <p id="pp-lose-desc"></p>
                            <div class="pp-stats-pills" id="pp-lose-stats"></div>
                            <div class="pp-cta-row">
                                <button type="button" class="pp-cta" id="pp-btn-retry-lvl">↺ REINTENTAR NIVEL</button>
                                <button type="button" class="pp-cta pp-cta-sec" id="pp-btn-retry-all">🏠 DESDE NIVEL 1</button>
                            </div>
                        </div>
                    </div>

                    <!-- MODAL VICTORIA FINAL -->
                    <div class="pp-modal" id="pp-modal-victory">
                        <div class="pp-card" style="border-color: rgba(56,189,248,0.8);">
                            <span class="pp-badge">MISIÓN CUMPLIDA · ISLA SORNA</span>
                            <h2 style="color:#38bdf8;">🏆 ¡PRESAS PREHISTÓRICAS COMPLETADO!</h2>
                            <p>
                                ¡Increíble! Vic Hoskins ha dormido al colosal <b>Spinosaurus</b> y completado la captura de todas las especies objetivo de Isla Sorna: Corythosaurus, Ankylosaurus, Ceratosaurus y Spinosaurus.
                            </p>
                            <div class="pp-stats-pills" id="pp-win-stats"></div>
                            <div class="pp-cta-row">
                                <button type="button" class="pp-cta pp-cta-gold" id="pp-btn-play-again">▶ JUGAR DE NUEVO</button>
                                <button type="button" class="pp-cta pp-cta-sec" id="pp-btn-win-exit">SALIR</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(overlayEl);

        canvasEl = overlayEl.querySelector('#pp-canvas');
        ctx = canvasEl.getContext('2d');

        // Botones del header
        overlayEl.querySelector('#pp-btn-close').addEventListener('click', closeGame);
        overlayEl.querySelector('#pp-btn-win-exit').addEventListener('click', closeGame);
        overlayEl.querySelector('#pp-btn-pause').addEventListener('click', () => {
            if (gameState === 'playing') showPauseModal();
            else if (gameState === 'paused') resumeFromPause();
        });
        overlayEl.querySelector('#pp-btn-mute').addEventListener('click', () => {
            isMuted = !isMuted;
            if (bgMusicEl) bgMusicEl.muted = isMuted;
            if (isMuted) stopAllSfx();
            overlayEl.querySelector('#pp-btn-mute').textContent = isMuted ? '🔇 Silencio' : '🔊 Audio';
        });
        overlayEl.querySelector('#pp-btn-fs').addEventListener('click', () => {
            if (!document.fullscreenElement) {
                (overlayEl.requestFullscreen || overlayEl.webkitRequestFullscreen || (() => {})).call(overlayEl);
            } else {
                (document.exitFullscreen || document.webkitExitFullscreen || (() => {})).call(document);
            }
        });

        // Botones de flujo de juego
        overlayEl.querySelector('#pp-btn-start').addEventListener('click', () => {
            score = 0;
            sleptCount = 0;
            totalCaptures = 0;
            showHuellasModal(0, false);
        });
        overlayEl.querySelector('#pp-huellas-go').addEventListener('click', beginCurrentLevel);
        overlayEl.querySelector('#pp-btn-resume').addEventListener('click', resumeFromPause);
        overlayEl.querySelector('#pp-btn-restart-lvl').addEventListener('click', () => {
            showHuellasModal(levelIdx, false);
        });
        overlayEl.querySelector('#pp-btn-next-level').addEventListener('click', () => {
            showHuellasModal(levelIdx + 1, true);
        });
        overlayEl.querySelector('#pp-btn-retry-lvl').addEventListener('click', () => {
            showHuellasModal(levelIdx, false);
        });
        overlayEl.querySelector('#pp-btn-retry-all').addEventListener('click', () => {
            score = 0;
            sleptCount = 0;
            totalCaptures = 0;
            showHuellasModal(0, false);
        });
        overlayEl.querySelector('#pp-btn-play-again').addEventListener('click', () => {
            score = 0;
            sleptCount = 0;
            totalCaptures = 0;
            showHuellasModal(0, false);
        });

        // Apuntado con ratón (±45°) y disparo con clic directo sobre el canvas
        function computeMouseAim(e) {
            const rect = canvasEl.getBoundingClientRect();
            const mx = ((e.clientX - rect.left) / rect.width) * W + cameraX;
            const my = ((e.clientY - rect.top) / rect.height) * H;
            const dx = mx - vic.x;
            const dy = my - (vic.y - 58);
            const dir = dx >= 0 ? 1 : -1;
            const rawPitch = Math.atan2(dy, Math.max(12, Math.abs(dx)));
            const pitch = Math.max(-MAX_AIM_RAD, Math.min(MAX_AIM_RAD, rawPitch));
            return { dir, pitch };
        }

        canvasEl.addEventListener('mousemove', (e) => {
            if (gameState !== 'playing' || !vic || vic.dead) return;
            const aim = computeMouseAim(e);
            mouseAimActive = true;
            mouseAimPitch = aim.pitch;
            if (!keys.left && !keys.right) {
                vic.facing = aim.dir;
            }
        });
        canvasEl.addEventListener('mouseleave', () => {
            mouseAimActive = false;
            mouseAimPitch = 0;
        });
        canvasEl.addEventListener('mousedown', (e) => {
            if (gameState !== 'playing' || !vic || vic.dead) return;
            const aim = computeMouseAim(e);
            vic.facing = aim.dir;
            mouseAimActive = true;
            mouseAimPitch = aim.pitch;
            fireDart(aim.pitch);
        });
    }

    function onKeyDown(e) {
        if (!overlayEl || !overlayEl.classList.contains('open')) return;

        if (e.code === 'Escape') {
            if (gameState === 'playing') showPauseModal();
            else if (gameState === 'paused') resumeFromPause();
            return;
        }
        if (e.code === 'KeyP') {
            if (gameState === 'playing') showPauseModal();
            else if (gameState === 'paused') resumeFromPause();
            return;
        }

        if (gameState === 'huellas' && (e.code === 'Enter' || e.code === 'Space')) {
            e.preventDefault();
            beginCurrentLevel();
            return;
        }
        if (gameState === 'start' && (e.code === 'Enter' || e.code === 'Space')) {
            e.preventDefault();
            score = 0;
            sleptCount = 0;
            totalCaptures = 0;
            showHuellasModal(0, false);
            return;
        }

        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
            e.preventDefault();
        }
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') { keys.left = true; mouseAimActive = false; }
        if (e.code === 'ArrowRight' || e.code === 'KeyD') { keys.right = true; mouseAimActive = false; }
        if (e.code === 'ArrowUp' || e.code === 'KeyW') {
            if (!keys.jump) jumpQueued = true;
            keys.jump = true;
            keys.aimUp = true;
            mouseAimActive = false;
        }
        if (e.code === 'Space') {
            if (!keys.jump) jumpQueued = true;
            keys.jump = true;
        }
        if (e.code === 'KeyE' || e.code === 'KeyQ') {
            keys.aimUp = true;
            mouseAimActive = false;
        }
        if (e.code === 'ArrowDown' || e.code === 'KeyS') {
            keys.aimDown = true;
            mouseAimActive = false;
        }
        if (e.code === 'KeyF' || e.code === 'KeyJ' || e.code === 'KeyX' || e.code === 'KeyZ' || e.code === 'ControlLeft' || e.code === 'ControlRight') {
            keys.fire = true;
            if (gameState === 'playing') fireDart();
        }
    }

    function onKeyUp(e) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
        if (e.code === 'ArrowUp' || e.code === 'KeyW') {
            keys.jump = false;
            keys.aimUp = false;
        }
        if (e.code === 'Space') keys.jump = false;
        if (e.code === 'KeyE' || e.code === 'KeyQ') keys.aimUp = false;
        if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.aimDown = false;
        if (e.code === 'KeyF' || e.code === 'KeyJ' || e.code === 'KeyX' || e.code === 'KeyZ' || e.code === 'ControlLeft' || e.code === 'ControlRight') keys.fire = false;
    }

    function openGame() {
        buildOverlay();
        preloadAllAssets();
        keys.left = keys.right = keys.jump = keys.fire = keys.aimUp = keys.aimDown = false;
        mouseAimActive = false;
        mouseAimPitch = 0;
        jumpQueued = false;

        if (typeof window.interruptBgMusic === 'function') {
            window.interruptBgMusic();
        }

        overlayEl.classList.add('open');
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);

        showStartModal();
        lastTs = performance.now();
        if (!rafId) rafId = requestAnimationFrame(loop);
    }

    function closeGame() {
        if (!overlayEl) return;
        stopHuntMusic(true);
        stopAllSfx();
        overlayEl.classList.remove('open');
        document.body.style.overflow = '';
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        if (document.fullscreenElement === overlayEl) {
            (document.exitFullscreen || (() => {})).call(document);
        }
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        if (typeof window.releaseBgMusic === 'function') {
            window.releaseBgMusic();
        }
    }

    // Exponer API pública y helpers de diagnóstico para pruebas
    window.openPresasPrehistoricas = openGame;
    window.closePresasPrehistoricas = closeGame;
    window.__ppDebug = {
        getState: () => ({
            gameState,
            levelIdx,
            score,
            sleptCount,
            missionDartCollected,
            bossArenaLocked,
            vic: vic ? { x: vic.x, y: vic.y, facing: vic.facing, lives: vic.lives, dartTier: vic.dartTier, ammo: vic.ammo, onGround: vic.onGround } : null,
            minionsCount: minions.length,
            boss: boss ? { type: boss.type, hp: boss.hp, state: boss.state, active: boss.active, x: boss.x } : null
        }),
        jumpToLevel: (idx) => {
            showHuellasModal(idx, false);
        },
        collectMissionAndWarpToBoss: () => {
            const lvl = LEVELS[levelIdx];
            missionDartCollected = true;
            vic.dartTier = lvl.missionDart;
            vic.ammo = 40;
            vic.x = lvl.arenaX + 120;
            vic.y = GROUND_Y;
            cameraX = lvl.arenaX;
        }
    };
})();
