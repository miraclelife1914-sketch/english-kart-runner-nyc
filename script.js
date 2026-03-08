const WORD_LIST = [
    { en: 'APPLE', ko: '사과', choices: ['사과', '바나나', '포도', '오렌지', '수박'] },
    { en: 'SCHOOL', ko: '학교', choices: ['학교', '병원', '경찰서', '소방서', '우체국'] },
    { en: 'FRIEND', ko: '친구', choices: ['친구', '가족', '적', '선생님', '동생'] },
    { en: 'OCEAN', ko: '바다', choices: ['산', '강', '바다', '숲', '사막'] },
    { en: 'HAPPY', ko: '행복한', choices: ['슬픈', '행복한', '화난', '졸린', '놀란'] },
    { en: 'DREAM', ko: '꿈', choices: ['현실', '상상', '과거', '꿈', '미래'] },
    { en: 'STREET', ko: '거리', choices: ['집', '거리', '공원', '지붕', '창문'] },
    { en: 'WINTER', ko: '겨울', choices: ['봄', '여름', '가을', '겨울', '장마'] },
    { en: 'LIBRARY', ko: '도서관', choices: ['서점', '도서관', '카페', '식당', '공장'] },
    { en: 'SUCCESS', ko: '성공', choices: ['실패', '노력', '성공', '행운', '도전'] }
];

const gameState = {
    speed: 0,
    baseMaxSpeed: 2.5,
    maxSpeed: 2.5,
    acceleration: 0.015,
    friction: 0.988,
    steering: 0,
    currentWordIndex: 0,
    gameActive: false,
    canMove: false,
    isBooster: false,
    introState: 'FRONT_VIEW',
    introStartTime: 0,
    startTime: 0,
    isFinished: false,
    finishTime: 0,
    trackPath: null,
    records: []
};

let scene, camera, renderer, kart, characterGroup;
let mainArms = { right: {}, left: {} };
let leftWing, rightWing;
let quizGates = [];
let audiencePeople = [];
let clouds = [];
let birds = [];
let barricadeSegments = [];
let fireworksParticles = [];
let finishBanner = null;
let keys = {};

function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0c14);
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 30000);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    document.body.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const sun = new THREE.DirectionalLight(0xffffff, 0.7);
    sun.position.set(500, 1500, 500);
    sun.castShadow = true;
    scene.add(sun);

    createTrack();
    createKart();
    createAudienceAndBarriers();
    createNewYorkCity();
    createClouds();
    createBirds();
    createUtilityPoles();
    setupQuizGates();
    createFloatingFinishBanner();

    window.addEventListener('keydown', e => keys[e.code] = true);
    window.addEventListener('keyup', e => keys[e.code] = false);
    window.addEventListener('resize', onWindowResize);

    gameState.introStartTime = Date.now();
    animate();
}

function createTrack() {
    const floorGeo = new THREE.PlaneGeometry(20000, 20000);
    const floorMat = new THREE.MeshPhongMaterial({ color: 0x1a1a1a });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const trackPoints = [];
    for (let i = 0; i <= 100; i++) {
        const angle = (i / 100) * Math.PI * 2;
        const x = Math.cos(angle) * 1200;
        const z = Math.sin(angle) * 750;
        trackPoints.push(new THREE.Vector3(x, 0.1, z));
    }
    gameState.trackPath = new THREE.CatmullRomCurve3(trackPoints);

    const roadGeo = new THREE.TubeGeometry(gameState.trackPath, 400, 85, 2, true);
    const roadMesh = new THREE.Mesh(roadGeo, new THREE.MeshPhongMaterial({ color: 0x111111 }));
    roadMesh.scale.y = 0.01;
    roadMesh.position.y = 0.12;
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);
}

function createUtilityPoles() {
    const trackShape = gameState.trackPath;
    const poleCount = 60;
    for (let i = 0; i < poleCount; i++) {
        const t = i / poleCount;
        const pos = trackShape.getPointAt(t);
        const tangent = trackShape.getTangentAt(t);
        const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
        [-1, 1].forEach(side => {
            const poleGroup = new THREE.Group();
            const polePos = pos.clone().add(normal.clone().multiplyScalar(side * 110));
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.8, 55, 8), new THREE.MeshPhongMaterial({ color: 0x333333 }));
            trunk.position.y = 27.5;
            poleGroup.add(trunk);
            const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 18), new THREE.MeshPhongMaterial({ color: 0x333333 }));
            arm.position.set(0, 52, 9);
            poleGroup.add(arm);
            const lamp = new THREE.Mesh(new THREE.BoxGeometry(6, 2, 6), new THREE.MeshPhongMaterial({ color: 0x222222 }));
            lamp.position.set(0, 51.5, 17);
            poleGroup.add(lamp);
            const lightBulb = new THREE.Mesh(new THREE.SphereGeometry(2.5, 16, 16), new THREE.MeshPhongMaterial({ color: 0xffcc00, emissive: 0xffaa00, emissiveIntensity: 2.5 }));
            lightBulb.position.set(0, 48, 17);
            poleGroup.add(lightBulb);
            if (i % 3 === 0) {
                const pointLight = new THREE.PointLight(0xffaa00, 1.2, 180);
                pointLight.position.set(0, 44, 17);
                poleGroup.add(pointLight);
            }
            poleGroup.position.set(polePos.x, 0, polePos.z);
            poleGroup.lookAt(pos.x, 0, pos.z);
            scene.add(poleGroup);
        });
    }
}

function createNewYorkCity() {
    const buildColors = [0x34495e, 0x2c3e50, 0x7f8c8d, 0x95a5a6, 0x5d6d7e, 0x1c2833];
    const winCanvas = document.createElement('canvas');
    winCanvas.width = 128;
    winCanvas.height = 128;
    const wCtx = winCanvas.getContext('2d');
    wCtx.fillStyle = '#111';
    wCtx.fillRect(0, 0, 128, 128);
    wCtx.fillStyle = '#f1c40f';
    for (let x = 0; x < 128; x += 16) {
        for (let y = 0; y < 128; y += 16) {
            if (Math.random() > 0.6) wCtx.fillRect(x + 4, y + 4, 8, 8);
        }
    }
    const winTex = new THREE.CanvasTexture(winCanvas);
    winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;

    const createBuilding = (w, h, d, color, x, z) => {
        const group = new THREE.Group();
        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, d),
            [
                new THREE.MeshPhongMaterial({ color }),
                new THREE.MeshPhongMaterial({ color }),
                new THREE.MeshPhongMaterial({ map: winTex }),
                new THREE.MeshPhongMaterial({ color }),
                new THREE.MeshPhongMaterial({ color }),
                new THREE.MeshPhongMaterial({ color })
            ]
        );
        mesh.position.y = h / 2;
        group.add(mesh);
        if (h > 400) {
            const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 50), new THREE.MeshPhongMaterial({ color: 0xcc0000, emissive: 0xff0000 }));
            ant.position.y = h + 25;
            group.add(ant);
        }
        group.position.set(x, 0, z);
        return group;
    };

    for (let i = 0; i < 180; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 2200 + Math.random() * 2500;
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist * 0.75;
        const h = 300 + Math.random() * 800;
        const w = 60 + Math.random() * 90;
        scene.add(createBuilding(w, h, w, buildColors[i % buildColors.length], x, z));
    }
}

function createFloatingFinishBanner() {
    const lastIndex = WORD_LIST.length - 1;
    const t = (lastIndex + 2.5) / 14.5;
    const pos = gameState.trackPath.getPointAt(t);
    const tangent = gameState.trackPath.getTangentAt(t);
    finishBanner = new THREE.Group();

    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.fillStyle = '#ff3333';
    const checkSize = 32;
    const drawChecker = startX => {
        for (let x = 0; x < 256; x += checkSize) {
            for (let y = 0; y < 256; y += checkSize) {
                if (((x / checkSize) + (y / checkSize)) % 2 === 0) ctx.fillRect(startX + x, y, checkSize, checkSize);
            }
        }
    };
    drawChecker(0);
    drawChecker(768);
    ctx.fillStyle = '#ff3333';
    ctx.font = 'bold 160px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FINISH', 512, 128);

    const bannerPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(120, 30),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0.95, side: THREE.DoubleSide })
    );
    bannerPlane.position.y = 65;
    finishBanner.add(bannerPlane);
    finishBanner.position.copy(pos);
    finishBanner.lookAt(pos.clone().add(tangent));
    bannerPlane.rotation.y = Math.PI;
    finishBanner.add(new THREE.PointLight(0xff3333, 3, 150));

    const lineMesh = new THREE.Mesh(new THREE.PlaneGeometry(200, 10), new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }));
    lineMesh.rotation.x = -Math.PI / 2;
    lineMesh.position.y = 0.3;
    finishBanner.add(lineMesh);
    scene.add(finishBanner);
}

function createAudienceAndBarriers() {
    const trackShape = gameState.trackPath;
    const colors = [0xe63946, 0x457b9d, 0xf4a261, 0x2a9d8f];
    for (let i = 0; i < 400; i++) {
        const t = i / 400;
        const pos = trackShape.getPointAt(t);
        const tangent = trackShape.getTangentAt(t);
        const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

        [-1, 1].forEach(side => {
            const basePos = pos.clone().add(normal.clone().multiplyScalar(side * 85));
            const barrier = new THREE.Mesh(new THREE.BoxGeometry(16, 7, 5), new THREE.MeshPhongMaterial({ color: 0x444444 }));
            barrier.position.copy(basePos);
            barrier.position.y = 3.5;
            barrier.lookAt(pos);
            scene.add(barrier);
            barricadeSegments.push(barrier);

            if (i % 22 === 0) {
                const chr = new THREE.Group();
                const mat = new THREE.MeshPhongMaterial({ color: colors[i % colors.length] });
                chr.add(new THREE.Mesh(new THREE.CylinderGeometry(2.5, 3.2, 9, 12), mat));
                const hd = new THREE.Mesh(new THREE.SphereGeometry(3.0, 12, 12), mat);
                hd.position.y = 9.5;
                chr.add(hd);
                const s = new THREE.Group();
                s.position.set(3.5, 8, 0);
                chr.add(s);
                const e = new THREE.Group();
                e.position.y = 4.5;
                s.add(e);
                s.add(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.7, 6, 8), mat));
                e.add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.6, 6, 8), mat));
                chr.position.copy(basePos.clone().add(normal.clone().multiplyScalar(side * 15)));
                scene.add(chr);
                audiencePeople.push({ group: chr, shoulder: s, elbow: e, offset: Math.random() * 10 });
            }
        });
    }
}

function createClouds() {
    for (let i = 0; i < 25; i++) {
        const c = new THREE.Group();
        for (let j = 0; j < 6; j++) {
            const s = 60 + Math.random() * 80;
            const b = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.6, s), new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.2 }));
            b.position.set(Math.random() * 150 - 75, Math.random() * 30 - 15, Math.random() * 150 - 75);
            c.add(b);
        }
        c.position.set(Math.random() * 12000 - 6000, 1500 + Math.random() * 600, Math.random() * 12000 - 6000);
        scene.add(c);
        clouds.push(c);
    }
}

function createBirds() {
    for (let i = 0; i < 15; i++) {
        const b = new THREE.Group();
        const m = new THREE.MeshPhongMaterial({ color: 0x111111 });
        const lw = new THREE.Mesh(new THREE.BoxGeometry(4, 0.4, 6), m);
        lw.position.x = 2;
        b.add(lw);
        const rw = new THREE.Mesh(new THREE.BoxGeometry(4, 0.4, 6), m);
        rw.position.x = -2;
        b.add(rw);
        b.position.set(Math.random() * 5000 - 2500, 450 + Math.random() * 150, Math.random() * 5000 - 2500);
        b.userData = { speed: 1.5 + Math.random(), angle: Math.random() * Math.PI * 2, lw, rw };
        scene.add(b);
        birds.push(b);
    }
}

function setupQuizGates() {
    for (let i = 0; i < 10; i++) {
        const t = (i + 2.5) / 14.5;
        const pos = gameState.trackPath.getPointAt(t);
        const tangent = gameState.trackPath.getTangentAt(t);
        const g = new THREE.Group();
        g.position.copy(pos);
        g.lookAt(pos.clone().add(tangent));
        const word = WORD_LIST[i];

        for (let j = 0; j < 5; j++) {
            const box = new THREE.Mesh(
                new THREE.BoxGeometry(20, 20, 20),
                new THREE.MeshPhongMaterial({ color: 0x00ffff, transparent: true, opacity: 0.85, emissive: 0x00ffff, emissiveIntensity: 0.1 })
            );
            box.position.set((j - 2) * 30, 15, 0);
            const cv = document.createElement('canvas');
            cv.width = 512;
            cv.height = 256;
            const ctx = cv.getContext('2d');
            ctx.fillStyle = 'black';
            ctx.font = 'bold 180px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(word.choices[j], 256, 185);
            const label = new THREE.Mesh(
                new THREE.PlaneGeometry(16, 8),
                new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, side: THREE.DoubleSide })
            );
            label.position.z = -10.01;
            label.rotation.y = Math.PI;
            box.add(label);
            box.userData = { isCorrect: (word.choices[j] === word.ko), initialY: 15, floatOffset: j * 0.5 };
            g.add(box);
        }
        scene.add(g);
        quizGates.push(g);
    }
}

function createKart() {
    kart = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.4, 7.6), new THREE.MeshPhongMaterial({ color: 0x00ffff }));
    kart.add(body);
    const eng = new THREE.Mesh(new THREE.BoxGeometry(5.0, 3.2, 3.2), new THREE.MeshPhongMaterial({ color: 0xffffff }));
    eng.position.set(0, 2.8, -4.0);
    kart.add(eng);

    const utCv = document.createElement('canvas');
    utCv.width = 256;
    utCv.height = 256;
    const utCtx = utCv.getContext('2d');
    utCtx.fillStyle = '#111';
    utCtx.fillRect(0, 0, 256, 256);
    utCtx.fillStyle = '#00ffff';
    utCtx.font = 'bold 180px Arial';
    utCtx.textAlign = 'center';
    utCtx.textBaseline = 'middle';
    utCtx.fillText('UT', 128, 128);
    const utL = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(utCv) }));
    utL.position.set(0, 2.8, -5.62);
    utL.rotation.y = Math.PI;
    kart.add(utL);

    leftWing = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.4, 5.0), new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }));
    leftWing.position.set(3.0, 1.6, -1.2);
    leftWing.scale.set(0.01, 1, 1);
    kart.add(leftWing);
    rightWing = leftWing.clone();
    rightWing.position.set(-3.0, 1.6, -1.2);
    kart.add(rightWing);

    characterGroup = new THREE.Group();
    characterGroup.add(new THREE.Mesh(new THREE.SphereGeometry(2.0, 16, 16), new THREE.MeshPhongMaterial({ color: 0x3498db })));
    const suit = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.8, 1.8), new THREE.MeshPhongMaterial({ color: 0x2980b9 }));
    suit.position.y = -2.6;
    characterGroup.add(suit);
    const arm = s => {
        const sho = new THREE.Group();
        sho.position.set(s * 1.6, -1.4, 0.4);
        const elb = new THREE.Group();
        elb.position.y = -2.2;
        sho.add(elb);
        sho.add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 2.2), new THREE.MeshPhongMaterial({ color: 0x2980b9 })));
        elb.add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 2.2), new THREE.MeshPhongMaterial({ color: 0x2980b9 })));
        characterGroup.add(sho);
        return { sho, elb };
    };
    mainArms.right = arm(1);
    mainArms.left = arm(-1);
    characterGroup.position.set(0, 5.0, -1.0);
    kart.add(characterGroup);

    [{ x: 3.6, z: 3.6 }, { x: -3.6, z: 3.6 }, { x: 3.6, z: -3.6 }, { x: -3.6, z: -3.6 }].forEach(p => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 1.6, 20), new THREE.MeshPhongMaterial({ color: 0x111111 }));
        w.rotation.z = Math.PI / 2;
        w.position.set(p.x, 1.8, p.z);
        kart.add(w);
    });
    kart.position.copy(gameState.trackPath.getPointAt(0));
    kart.lookAt(gameState.trackPath.getPointAt(0.01));
    scene.add(kart);
}

function launchFireworks() {
    const colors = [0xff0000, 0x00ff00, 0x0000ff, 0xffff00, 0xff00ff, 0x00ffff];
    const pos = kart.position.clone();
    for (let i = 0; i < 3; i++) {
        const origin = pos.clone().add(new THREE.Vector3((i - 1) * 60, 0, 0));
        for (let j = 0; j < 50; j++) {
            const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), new THREE.MeshBasicMaterial({ color: colors[Math.floor(Math.random() * colors.length)] }));
            p.position.copy(origin);
            p.userData = { vel: new THREE.Vector3((Math.random() - 0.5) * 15, 10 + Math.random() * 15, (Math.random() - 0.5) * 15), life: 1.0 };
            scene.add(p);
            fireworksParticles.push(p);
        }
    }
}

function formatTime(ms) {
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const cs = Math.floor((ms % 1000) / 10);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${cs.toString().padStart(2, '0')}`;
}

function handleIntro() {
    const elapsed = (Date.now() - gameState.introStartTime) / 1000;
    const dRotX = -Math.PI / 2.8;
    if (gameState.introState === 'FRONT_VIEW') {
        const camOffset = new THREE.Vector3(0, 8, 20);
        camera.position.lerp(camOffset.applyMatrix4(kart.matrixWorld), 0.1);
        camera.lookAt(kart.position.x, 6, kart.position.z);
        mainArms.right.sho.rotation.x = THREE.MathUtils.lerp(mainArms.right.sho.rotation.x, dRotX, 0.1);
        mainArms.right.elb.rotation.x = -0.6;
        mainArms.left.sho.rotation.x = THREE.MathUtils.lerp(mainArms.left.sho.rotation.x, dRotX, 0.1);
        mainArms.left.elb.rotation.x = -0.6;
        if (elapsed > 3.0) gameState.introState = 'DRIVING_CAM';
    } else if (gameState.introState === 'DRIVING_CAM') {
        const backCam = new THREE.Vector3(0, 25, -70).applyMatrix4(kart.matrixWorld);
        camera.position.lerp(backCam, 0.06);
        camera.lookAt(kart.position.x, 10, kart.position.z);
        if (elapsed > 5.5) {
            gameState.introState = 'LIGHTS';
            startCountdown();
        }
    }
}

function startCountdown() {
    const msg = document.getElementById('overlay-msg');
    const lights = { r: document.getElementById('light-red'), y: document.getElementById('light-yellow'), g: document.getElementById('light-green') };
    document.getElementById('traffic-light').style.opacity = 1;
    setTimeout(() => lights.r.classList.add('red'), 500);
    setTimeout(() => lights.y.classList.add('yellow'), 2000);
    setTimeout(() => {
        lights.r.classList.remove('red');
        lights.y.classList.remove('yellow');
        lights.g.classList.add('green');
        msg.innerText = 'GO!';
        msg.style.opacity = 1;
        gameState.gameActive = true;
        gameState.canMove = true;
        gameState.startTime = Date.now();
        updateQuizUI();
        setTimeout(() => {
            document.getElementById('traffic-light').style.opacity = 0;
            msg.style.opacity = 0;
        }, 1200);
    }, 3500);
}

function checkObjectCollisions() {
    const kp = kart.position;
    const th = 15.0;
    for (let i = 0; i < barricadeSegments.length; i++) {
        const b = barricadeSegments[i];
        const dx = kp.x - b.position.x;
        const dz = kp.z - b.position.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < th * th) {
            const p = new THREE.Vector3(dx, 0, dz).normalize();
            kart.position.x += p.x * 5.0;
            kart.position.z += p.z * 5.0;
            gameState.speed *= -0.4;
            return;
        }
    }
}

function finishRace() {
    if (gameState.isFinished) return;
    gameState.isFinished = true;
    gameState.canMove = false;
    gameState.speed = 0;
    gameState.finishTime = Date.now() - gameState.startTime;
    launchFireworks();
    gameState.records.push(gameState.finishTime);
    gameState.records.sort((a, b) => a - b);
    document.getElementById('current-finish-time').innerText = formatTime(gameState.finishTime);
    const list = document.getElementById('record-list');
    list.innerHTML = '';
    gameState.records.forEach((r, i) => {
        const li = document.createElement('li');
        li.className = `flex justify-between py-2 px-3 rounded-lg ${i === 0 ? 'bg-yellow-400/20 text-yellow-300 border border-yellow-400/50 shadow-lg' : 'text-gray-400 bg-slate-700/50'}`;
        li.innerHTML = `<span class="font-bold">${i === 0 ? '🏆 BEST' : `#${i + 1}`}</span> <span>${formatTime(r)}</span>`;
        list.appendChild(li);
    });
    document.getElementById('result-modal').style.display = 'block';
}

function restartGame() {
    gameState.currentWordIndex = 0;
    gameState.speed = 0;
    gameState.maxSpeed = gameState.baseMaxSpeed;
    gameState.gameActive = false;
    gameState.canMove = false;
    gameState.isFinished = false;
    gameState.introState = 'FRONT_VIEW';
    gameState.introStartTime = Date.now();
    document.getElementById('result-modal').style.display = 'none';
    kart.position.copy(gameState.trackPath.getPointAt(0));
    kart.rotation.set(0, 0, 0);
    quizGates.forEach(g => g.children.forEach(b => b.visible = true));
    updateProgressBar();
}

function updateProgressBar() {
    const progress = (gameState.currentWordIndex / WORD_LIST.length) * 100;
    document.getElementById('progress-bar').style.width = `${progress}%`;
    document.getElementById('stage-info').innerText = `Stage ${gameState.currentWordIndex} / 10`;
}

function updatePhysics() {
    const time = Date.now() * 0.004;
    if (gameState.introState !== 'LIGHTS' || !gameState.canMove) {
        handleIntro();
    } else if (!gameState.isFinished) {
        document.getElementById('timer-text').innerText = formatTime(Date.now() - gameState.startTime);

        const isGas = keys['ArrowUp'] || keys['KeyW'];
        const isBrake = keys['ArrowDown'] || keys['KeyS'];
        const isLeft = keys['ArrowLeft'] || keys['KeyA'];
        const isRight = keys['ArrowRight'] || keys['KeyD'];

        if (isGas) gameState.speed += gameState.acceleration;
        else if (isBrake) gameState.speed -= gameState.acceleration * 2;
        else gameState.speed *= gameState.friction;

        if (gameState.speed > gameState.maxSpeed) gameState.speed = gameState.maxSpeed;

        const sp = 0.012 * Math.min(Math.abs(gameState.speed) * 1.2, 1);
        if (isLeft) gameState.steering += sp;
        else if (isRight) gameState.steering -= sp;
        gameState.steering *= 0.82;

        kart.rotation.y += gameState.steering;
        kart.position.x += Math.sin(kart.rotation.y) * gameState.speed;
        kart.position.z += Math.cos(kart.rotation.y) * gameState.speed;
        kart.position.y = 0.12;
        checkObjectCollisions();
    }

    for (let i = fireworksParticles.length - 1; i >= 0; i--) {
        const p = fireworksParticles[i];
        p.position.add(p.userData.vel);
        p.userData.vel.y -= 0.3;
        p.userData.life -= 0.02;
        p.material.opacity = p.userData.life;
        if (p.userData.life <= 0) {
            scene.remove(p);
            fireworksParticles.splice(i, 1);
        }
    }

    clouds.forEach(c => {
        c.position.x += 0.2;
        if (c.position.x > 7500) c.position.x = -7500;
    });

    birds.forEach(b => {
        b.userData.angle += 0.01;
        b.position.x += Math.cos(b.userData.angle) * b.userData.speed;
        b.position.z += Math.sin(b.userData.angle) * b.userData.speed;
        const f = Math.sin(Date.now() * 0.025) * 0.6;
        b.userData.lw.rotation.z = f;
        b.userData.rw.rotation.z = -f;
    });

    const ts = gameState.isBooster ? 1.0 : 0.01;
    leftWing.scale.x = THREE.MathUtils.lerp(leftWing.scale.x, ts, 0.1);
    rightWing.scale.x = THREE.MathUtils.lerp(rightWing.scale.x, ts, 0.1);
    if (gameState.isBooster) {
        leftWing.position.x = THREE.MathUtils.lerp(leftWing.position.x, 7.6, 0.1);
        rightWing.position.x = THREE.MathUtils.lerp(rightWing.position.x, -7.6, 0.1);
    } else {
        leftWing.position.x = THREE.MathUtils.lerp(leftWing.position.x, 3.0, 0.05);
        rightWing.position.x = THREE.MathUtils.lerp(rightWing.position.x, -3.0, 0.05);
    }

    audiencePeople.forEach(p => {
        p.group.lookAt(kart.position.x, 9.5, kart.position.z);
        p.shoulder.rotation.x = -Math.PI / 1.8;
        p.elbow.rotation.x = Math.sin(time * 2.5 + p.offset) * 1.5;
    });

    quizGates.forEach(g => g.children.forEach(b => {
        if (b.userData.initialY) b.position.y = b.userData.initialY + Math.sin(time + b.userData.floatOffset) * 2.8;
    }));

    if (gameState.canMove && !gameState.isFinished) {
        const cg = quizGates[gameState.currentWordIndex];
        if (cg) {
            cg.children.forEach(b => {
                if (b.visible && b.userData.initialY && kart.position.distanceTo(b.getWorldPosition(new THREE.Vector3())) < 30) {
                    if (b.userData.isCorrect) {
                        b.visible = false;
                        gameState.currentWordIndex++;
                        updateProgressBar();
                        if (gameState.currentWordIndex >= WORD_LIST.length) {
                            finishRace();
                        } else {
                            applyBooster();
                            updateQuizUI();
                        }
                    } else {
                        restartGame();
                    }
                }
            });
        }
    }
    updateUI();
}

function applyBooster() {
    gameState.isBooster = true;
    gameState.maxSpeed = 6.0;
    gameState.speed += 3.5;
    document.getElementById('booster-active').style.opacity = 1;
    document.getElementById('booster-overlay').style.boxShadow = 'inset 0 0 250px rgba(0, 255, 255, 0.8)';
    setTimeout(() => {
        gameState.isBooster = false;
        gameState.maxSpeed = gameState.baseMaxSpeed;
        document.getElementById('booster-active').style.opacity = 0;
        document.getElementById('booster-overlay').style.boxShadow = 'inset 0 0 0px rgba(0, 255, 255, 0)';
    }, 600);
}

function updateQuizUI() {
    if (gameState.currentWordIndex < WORD_LIST.length) {
        document.getElementById('target-word').innerText = WORD_LIST[gameState.currentWordIndex].en;
    }
}

function updateUI() {
    if (gameState.introState === 'LIGHTS' || gameState.isFinished) {
        const targetFov = 75 + (gameState.speed / gameState.maxSpeed) * 35;
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 0.1);
        camera.updateProjectionMatrix();

        const camTarget = new THREE.Vector3(0, 25, -70).applyMatrix4(kart.matrixWorld);
        camera.position.lerp(camTarget, 0.15);
        camera.lookAt(kart.position.x, 10, kart.position.z);
    }
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);
    updatePhysics();
    renderer.render(scene, camera);
}

window.onload = init;
