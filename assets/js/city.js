// =========================================================================
// 1. 全域狀態管理
// =========================================================================
const state = {
  paused: false,
  highQuality: !window.matchMedia('(pointer: coarse)').matches,
  timeOfDay: 'day',       // morning | day | sunset | night
  weather: 'clear',       // clear | rain | heat | festival
  camMode: 'free',        // free | train | drone | orbit
  audioEnabled: false,
  audioInitialized: false,
  volume: 0.65,
  greenhouseGrowLightForce: false,
  policy: {
    energy: 76,
    transit: 72,
    eco: 75,
    recycle: 74,
    ocean: 78
  },
  metrics: {
    score: 82,
    aqi: 22,
    pm25: 9,
    co2Reduce: 70,
    greenPowerMW: 168,
    greenRatio: 80,
    waterQuality: 86,
    spongeRate: 79,
    coralHealth: 84,
    recycleRate: 74,
    foodSelfRate: 72,
    forestCover: 72,
    carbonTons: 1.6
  },
  badges: new Set(),
  crisis: {
    active: null,
    timeLeft: 0,
    interval: null
  }
};

// =========================================================================
// 2. 升級版 Tone.js 程序化聲景與音效引擎
// =========================================================================
const SoundEngine = {
  masterGain: null,
  windNoise: null,
  windFilter: null,
  windGain: null,
  rainNoise: null,
  rainFilter: null,
  rainGain: null,
  marimba: null,
  uiSynth: null,
  ambientLoop: null,

  async init() {
    if (state.audioInitialized) return;
    try {
      await Tone.start();
      this.masterGain = new Tone.Gain(state.volume).toDestination();

      // 微風與水聲粉紅噪音
      this.windFilter = new Tone.Filter(380, 'lowpass').connect(this.masterGain);
      this.windGain = new Tone.Gain(0.03).connect(this.windFilter);
      this.windNoise = new Tone.Noise('pink').connect(this.windGain);

      // 雨聲白噪音
      this.rainFilter = new Tone.Filter(1200, 'bandpass').connect(this.masterGain);
      this.rainGain = new Tone.Gain(0.0).connect(this.rainFilter);
      this.rainNoise = new Tone.Noise('white').connect(this.rainGain);

      // 溫暖木琴和弦（對話、慶祝、夜間和弦）
      this.marimba = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.01, decay: 0.35, sustain: 0.06, release: 0.9 }
      }).connect(this.masterGain);
      this.marimba.volume.value = -9;

      // UI 與鳥鳴／蟲鳴／輕軌叮咚合成器
      this.uiSynth = new Tone.Synth({
        oscillator: { type: 'sine' },
        envelope: { attack: 0.005, decay: 0.1, sustain: 0, release: 0.14 }
      }).connect(this.masterGain);
      this.uiSynth.volume.value = -13;

      state.audioInitialized = true;
    } catch (err) {
      console.warn('Tone.js init skipped:', err);
    }
  },

  setVolume(val) {
    state.volume = val;
    if (this.masterGain) {
      this.masterGain.gain.rampTo(state.audioEnabled ? val : 0, 0.15);
    }
  },

  updateMix() {
    if (!state.audioInitialized || !state.audioEnabled) return;
    try {
      const isRain = state.weather === 'rain';
      this.rainGain.gain.rampTo(isRain ? 0.055 : 0.0, 0.8);
      this.windGain.gain.rampTo(isRain ? 0.015 : 0.03, 0.8);
    } catch (e) {}
  },

  async toggle(forceOn = null) {
    if (!state.audioInitialized) await this.init();
    if (!state.audioInitialized) return;
    state.audioEnabled = forceOn !== null ? forceOn : !state.audioEnabled;
    document.getElementById('audio-icon').textContent = state.audioEnabled ? '🔊' : '🔇';
    document.getElementById('btn-audio').setAttribute('aria-pressed', state.audioEnabled);

    if (state.audioEnabled) {
      try {
        this.masterGain.gain.rampTo(state.volume, 0.3);
        if (this.windNoise.state !== 'started') this.windNoise.start();
        if (this.rainNoise.state !== 'started') this.rainNoise.start();
        this.updateMix();
        if (!this.ambientLoop) {
          this.ambientLoop = setInterval(() => {
            if (!state.audioEnabled || state.paused) return;
            if (state.timeOfDay === 'night') {
              if (Math.random() < 0.4) this.playCricket();
            } else if (state.weather !== 'rain') {
              if (Math.random() < 0.45) this.playBird();
            }
          }, 3600);
        }
        this.playClick();
      } catch (e) {}
    } else {
      try {
        if (this.masterGain) this.masterGain.gain.rampTo(0, 0.25);
      } catch (e) {}
    }
  },

  playClick() {
    if (!state.audioEnabled || !this.uiSynth) return;
    try { this.uiSynth.triggerAttackRelease('C6', '32n'); } catch (e) {}
  },
  playWhoosh() {
    if (!state.audioEnabled || !this.uiSynth) return;
    try {
      this.uiSynth.triggerAttackRelease('G4', '16n');
      setTimeout(() => this.uiSynth.triggerAttackRelease('C5', '16n'), 70);
    } catch (e) {}
  },
  playTrainDing() {
    if (!state.audioEnabled || !this.marimba) return;
    try {
      const now = Tone.now();
      this.marimba.triggerAttackRelease('E5', '8n', now);
      this.marimba.triggerAttackRelease('C5', '4n', now + 0.16);
    } catch (e) {}
  },
  playNpcChord() {
    if (!state.audioEnabled || !this.marimba) return;
    try {
      const now = Tone.now();
      this.marimba.triggerAttackRelease(['C5', 'E5', 'G5'], '8n', now);
      this.marimba.triggerAttackRelease(['D5', 'G5', 'B5'], '8n', now + 0.14);
    } catch (e) {}
  },
  playSuccess() {
    if (!state.audioEnabled || !this.marimba) return;
    try {
      const now = Tone.now();
      ['C5', 'E5', 'G5', 'C6'].forEach((n, i) => {
        this.marimba.triggerAttackRelease(n, '8n', now + i * 0.085);
      });
    } catch (e) {}
  },
  playBird() {
    if (!state.audioEnabled || !this.uiSynth) return;
    try {
      const now = Tone.now();
      this.uiSynth.triggerAttackRelease('E6', '32n', now);
      this.uiSynth.triggerAttackRelease('A6', '32n', now + 0.08);
    } catch (e) {}
  },
  playCricket() {
    if (!state.audioEnabled || !this.marimba) return;
    try {
      this.marimba.triggerAttackRelease(['A4', 'E5'], '4n', Tone.now());
    } catch (e) {}
  }
};

// =========================================================================
// 3. Three.js 場景、攝影機、OrbitControls 與光源系統
// =========================================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xdbeafe, 0.0075);

const BASE_CAMERA_FOV = 42;
const camera = new THREE.PerspectiveCamera(BASE_CAMERA_FOV, 1, 0.5, 280);
const DEFAULT_CAM_POS = new THREE.Vector3(36, 26, 38);
const DEFAULT_TARGET = new THREE.Vector3(0, 1.5, 0);
camera.position.copy(DEFAULT_CAM_POS);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (error) {
  const loadingScreen = document.getElementById('loading-screen');
  loadingScreen.querySelector('p').textContent = '此瀏覽器目前無法使用 WebGL。請啟用圖形加速，或換用支援 WebGL 的瀏覽器。';
  document.getElementById('loading-bar').parentElement.remove();
  loadingScreen.setAttribute('role', 'alert');
  throw error;
}
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
container.appendChild(renderer.domElement);
applyRenderQuality();
resizeScene();

const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.target.copy(DEFAULT_TARGET);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.maxPolarAngle = Math.PI / 2 - 0.05;
controls.minPolarAngle = 0.18;
controls.minDistance = 8;
controls.maxDistance = 78;
controls.rotateSpeed = 0.75;
controls.zoomSpeed = 0.9;
controls.panSpeed = 0.65;
controls.update();

// 光源
const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x86efac, 0.88);
hemiLight.position.set(0, 45, 0);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.25);
sunLight.position.set(26, 38, 20);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 110;
const d = 27;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0008;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.35);
fillLight.position.set(-25, 18, -20);
scene.add(fillLight);

// 追蹤集合
const interactables = [];
const nightEmissives = [];
const nightPointLights = [];
const windRotors = [];
const solarPanels = [];
const energyPipes = [];
const pulseDots = [];
const steamParticles = [];
const fishList = [];
const birds = [];
const coralMeshes = [];
const cyclistList = [];
const npcObjects = [];
const screenCanvases = [];
const clouds = [];

const mat = (color, roughness = 0.75, metalness = 0.08, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

function addShadow(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

const dioramaGroup = new THREE.Group();
scene.add(dioramaGroup);

// =========================================================================
// 4. 升級版微縮浮空島地質剖面底座、地下共同管溝、雲朵與太陽能飛船
// =========================================================================
let airshipGroup = null;
let batteryGlowMat = null;

function buildDioramaBase() {
  const size = 38;

  // 1. 表土草地層
  const topGrass = addShadow(new THREE.Mesh(new THREE.BoxGeometry(size, 0.8, size), mat(0x86efac, 0.9, 0.02)), false, true);
  topGrass.position.y = -0.4;
  dioramaGroup.add(topGrass);

  // 2. 砂岩土壤層
  const sandstone = addShadow(new THREE.Mesh(new THREE.BoxGeometry(size - 0.15, 1.3, size - 0.15), mat(0xb45309, 0.95)), false, true);
  sandstone.position.y = -1.45;
  dioramaGroup.add(sandstone);

  // 3. 石灰岩層
  const limestone = addShadow(new THREE.Mesh(new THREE.BoxGeometry(size - 0.25, 1.1, size - 0.25), mat(0xd6d3d1, 0.9)), false, true);
  limestone.position.y = -2.65;
  dioramaGroup.add(limestone);

  // 4. 發光地下水層
  const aquifer = new THREE.Mesh(
    new THREE.BoxGeometry(size - 0.15, 0.8, size - 0.15),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.3,
      roughness: 0.2, transparent: true, opacity: 0.88
    })
  );
  aquifer.position.y = -3.6;
  dioramaGroup.add(aquifer);

  // 5. 深層玄武岩盤
  const bedrock = addShadow(new THREE.Mesh(new THREE.BoxGeometry(size - 0.45, 2.0, size - 0.45), mat(0x334155, 0.92)), false, true);
  bedrock.position.y = -5.0;
  dioramaGroup.add(bedrock);

  // 6. 地熱岩漿囊（位於左上方綠能高地正下方剖面露出）
  const magmaMat = new THREE.MeshStandardMaterial({
    color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.2, roughness: 0.3
  });
  const magma = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 12), magmaMat);
  magma.scale.set(1.4, 0.65, 1.2);
  magma.position.set(-12.5, -5.1, -12.5);
  dioramaGroup.add(magma);

  // 底座精緻外框
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(size + 0.6, 0.65, size + 0.6), mat(0x0f172a, 0.4, 0.35));
  plinth.position.y = -6.3;
  dioramaGroup.add(plinth);

  // 剖面側面「地下共同管溝」與動態光點脈衝
  const pipeConfigs = [
    { y: -1.3, z: size / 2 - 0.02, color: 0x10b981, axis: 'x' }, // 綠電管線
    { y: -1.8, z: size / 2 - 0.02, color: 0x38bdf8, axis: 'x' }, // 循環水網
    { y: -2.3, z: size / 2 - 0.02, color: 0xf97316, axis: 'x' }  // 地熱管線
  ];
  pipeConfigs.forEach((pc, idx) => {
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, size - 0.4, 8),
      mat(pc.color, 0.4, 0.4, { emissive: pc.color, emissiveIntensity: 0.25 })
    );
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0, pc.y, pc.z);
    dioramaGroup.add(pipe);

    // 每個管線放 4 顆流動光點脈衝
    for (let k = 0; k < 4; k++) {
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      dot.position.set(-18 + k * 9.5, pc.y, pc.z + 0.08);
      dot.userData = { speed: 4.5 + idx * 1.4, minX: -18.2, maxX: 18.2 };
      dioramaGroup.add(dot);
      pulseDots.push(dot);
    }
  });

  // 城市主道路網
  const roadMat = mat(0x475569, 0.85, 0.05);
  const rH1 = addShadow(new THREE.Mesh(new THREE.BoxGeometry(24, 0.08, 2.2), roadMat), false, true);
  rH1.position.set(-1, 0.04, 2.2);
  dioramaGroup.add(rH1);

  const rH2 = addShadow(new THREE.Mesh(new THREE.BoxGeometry(24, 0.08, 2.2), roadMat), false, true);
  rH2.position.set(-1, 0.04, -10.5);
  dioramaGroup.add(rH2);

  const rV1 = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 15.0), roadMat), false, true);
  rV1.position.set(-12, 0.04, -4.15);
  dioramaGroup.add(rV1);

  const rV2 = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 15.0), roadMat), false, true);
  rV2.position.set(10, 0.04, -4.15);
  dioramaGroup.add(rV2);

  // 專用綠色單車道（緊鄰內環道路）
  const bikeMat = mat(0x10b981, 0.8);
  const bH1 = new THREE.Mesh(new THREE.BoxGeometry(20, 0.09, 0.6), bikeMat);
  bH1.position.set(-1, 0.045, 0.8);
  dioramaGroup.add(bH1);
  const bH2 = new THREE.Mesh(new THREE.BoxGeometry(20, 0.09, 0.6), bikeMat);
  bH2.position.set(-1, 0.045, -9.1);
  dioramaGroup.add(bH2);

  // 周邊飄浮低多邊形雲朵
  for (let i = 0; i < 6; i++) {
    const cGroup = new THREE.Group();
    const cMat = mat(0xffffff, 0.9, 0.0, { transparent: true, opacity: 0.88 });
    const s1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 0), cMat);
    const s2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 0), cMat);
    s2.position.set(1.2, -0.2, 0.2);
    const s3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 0), cMat);
    s3.position.set(-1.2, -0.3, -0.1);
    cGroup.add(s1, s2, s3);
    const ang = (i * Math.PI * 2) / 6;
    cGroup.userData = { angle: ang, radius: 24 + (i % 2) * 4, y: 15 + (i % 3) * 2.2, speed: 0.045 + (i % 3) * 0.01 };
    dioramaGroup.add(cGroup);
    clouds.push(cGroup);
  }

  // 太陽能飛船（掛 SDGs 彩色旗幟）
  airshipGroup = new THREE.Group();
  const hull = addShadow(new THREE.Mesh(new THREE.SphereGeometry(1.6, 18, 12), mat(0xf8fafc, 0.3, 0.2)));
  hull.scale.set(2.1, 0.85, 0.85);
  airshipGroup.add(hull);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.36, 0.5, 16), mat(0x10b981, 0.4));
  stripe.rotation.z = Math.PI / 2;
  airshipGroup.add(stripe);
  const gondola = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 0.6), mat(0x1e293b, 0.5));
  gondola.position.y = -1.45;
  airshipGroup.add(gondola);
  // SDGs 彩色旗幟
  const flagColors = [0xe5243b, 0xdda63a, 0x4c9f38, 0x0a97d9, 0xfcc30b];
  flagColors.forEach((fc, i) => {
    const fl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.6, 0.04), mat(fc, 0.5));
    fl.position.set(-3.6 - i * 0.55, -0.2, 0);
    airshipGroup.add(fl);
  });
  dioramaGroup.add(airshipGroup);
}
buildDioramaBase();

// =========================================================================
// 5. 分區 ①：綠能高地與地熱儲能區（左上角）
// =========================================================================
function buildZone1Energy() {
  const group = new THREE.Group();
  dioramaGroup.add(group);

  const hill1 = addShadow(new THREE.Mesh(new THREE.BoxGeometry(11, 1.2, 10), mat(0x4ade80, 0.9)));
  hill1.position.set(-12.5, 0.6, -12.5);
  group.add(hill1);

  const hill2 = addShadow(new THREE.Mesh(new THREE.BoxGeometry(7.5, 1.1, 6.5), mat(0x22c55e, 0.9)));
  hill2.position.set(-13.5, 1.75, -13.5);
  group.add(hill2);

  // 3 座大型風力發電機
  [[-15.5, 2.3, -15.2], [-11.5, 2.3, -14.8], [-15.0, 2.3, -11.2]].forEach((pos, idx) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(pos[0], pos[1], pos[2]);
    const tower = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, 6.2, 12), mat(0xf8fafc, 0.35, 0.2)));
    tower.position.y = 3.1;
    tGroup.add(tower);
    const nacelle = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 1.05), mat(0xf1f5f9, 0.3, 0.25)));
    nacelle.position.set(0, 6.25, 0.1);
    tGroup.add(nacelle);
    const rotor = new THREE.Group();
    rotor.position.set(0, 6.25, 0.68);
    rotor.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), mat(0xe2e8f0, 0.3)));
    for (let b = 0; b < 3; b++) {
      const bp = new THREE.Group();
      bp.rotation.z = (b * Math.PI * 2) / 3;
      const blade = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.05), mat(0xffffff, 0.25)));
      blade.position.y = 1.3;
      bp.add(blade);
      rotor.add(bp);
    }
    rotor.rotation.z = idx * 0.9;
    tGroup.add(rotor);
    windRotors.push(rotor);

    tGroup.userData = {
      type: 'telemetry', id: 'wind_turbine',
      title: `高效能微縮風力發電機 #${idx + 1}`,
      sdg: 'SDG 7 潔淨能源・SDG 13 氣候行動',
      desc: '依再生能源政策與即時風速自動調整葉片轉速，提供全城穩定零碳電力。',
      getMetrics: () => [
        { k: '即時輸出', v: `${Math.round(state.policy.energy * 0.48)} MW` },
        { k: '葉片轉速', v: `${(12 + state.policy.energy * 0.2).toFixed(1)} RPM` },
        { k: '減碳效益', v: `${Math.round(state.policy.energy * 1.3)} 噸/日` },
        { k: '併網狀態', v: '穩定運行' }
      ]
    };
    interactables.push(tGroup);
    group.add(tGroup);
  });

  // 自動追日傾斜太陽能陣列
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const spGroup = new THREE.Group();
      spGroup.position.set(-10.0 + c * 1.4, 1.2, -9.2 + r * 1.3);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.5, 6), mat(0x94a3b8, 0.5));
      stand.position.y = 0.25;
      spGroup.add(stand);
      const panel = addShadow(new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.07, 0.8),
        mat(0x1d4ed8, 0.15, 0.65, { emissive: 0x1e40af, emissiveIntensity: 0.2 })
      ));
      panel.position.y = 0.55;
      panel.rotation.x = 0.42;
      spGroup.add(panel);
      solarPanels.push(panel);
      group.add(spGroup);
    }
  }

  // 儲能電站（帶充放電發光條）
  const bat = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 1.4), mat(0xf8fafc, 0.4, 0.3)));
  bat.position.set(-15.8, 1.85, -8.5);
  group.add(bat);
  batteryGlowMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.9 });
  const batBar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.28, 1.45), batteryGlowMat);
  batBar.position.set(-15.8, 1.95, -8.5);
  group.add(batBar);
  energyPipes.push(batteryGlowMat);

  // 新增：地熱發電廠（連通地下岩漿囊＋上升水蒸氣粒子）
  const geoGroup = new THREE.Group();
  geoGroup.position.set(-9.2, 1.2, -14.8);
  const geoBody = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 2.0), mat(0xe2e8f0, 0.5)));
  geoBody.position.y = 0.8;
  geoGroup.add(geoBody);
  const chimney = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 2.2, 12), mat(0x94a3b8, 0.6)));
  chimney.position.set(0.5, 2.1, 0);
  geoGroup.add(chimney);

  // 上升水蒸氣粒子
  for (let i = 0; i < 8; i++) {
    const st = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 })
    );
    st.position.set(0.5 + (Math.random() - 0.5) * 0.3, 3.2 + i * 0.45, (Math.random() - 0.5) * 0.3);
    st.userData = { baseY: 3.2, speed: 0.8 + Math.random() * 0.5 };
    geoGroup.add(st);
    steamParticles.push(st);
  }
  group.add(geoGroup);
}
buildZone1Energy();

// =========================================================================
// 6. 分區 ②：海綿生態水岸與藍碳濕地（河道、水車、淨水廠、滯洪池、魚群與白鷺鷥）
// =========================================================================
let riverMesh = null;
let waterWheel = null;
let spongePondMat = null;

function buildZone2Water() {
  const group = new THREE.Group();
  dioramaGroup.add(group);

  // 蜿蜒動態河道
  const riverGeo = new THREE.PlaneGeometry(30, 4.0, 28, 6);
  riverGeo.rotateX(-Math.PI / 2);
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.14,
    roughness: 0.18, metalness: 0.15, transparent: true, opacity: 0.86
  });
  riverMesh = new THREE.Mesh(riverGeo, riverMat);
  riverMesh.position.set(-4, 0.08, 6.8);
  riverMesh.receiveShadow = true;
  group.add(riverMesh);

  // 濕地木棧道與木拱橋
  const bridge = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 5.0), mat(0xb45309, 0.85)));
  bridge.position.set(-3.5, 0.65, 6.8);
  group.add(bridge);

  // 水車
  const wGroup = new THREE.Group();
  wGroup.position.set(-8.0, 0.8, 5.0);
  waterWheel = new THREE.Group();
  waterWheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.1, 8, 18), mat(0x78350f, 0.8)));
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.8, 0.3), mat(0x92400e, 0.8));
    p.rotation.z = (i * Math.PI) / 4;
    waterWheel.add(p);
  }
  wGroup.add(waterWheel);
  group.add(wGroup);

  // 圓頂淨水廠
  const plant = new THREE.Group();
  plant.position.set(-13.2, 0, 12.2);
  plant.add(addShadow(new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.0, 0.65, 20), mat(0xe2e8f0, 0.5))));
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.1, transparent: true, opacity: 0.45 })
  );
  dome.position.y = 0.35;
  plant.add(dome);
  plant.userData = {
    type: 'telemetry', id: 'water_plant',
    title: 'Geodesic 圓頂雨水淨水廠',
    sdg: 'SDG 6 淨水與衛生・SDG 15 陸域生態',
    desc: '整合生物薄膜過濾與雨水回收系統，將再生水供應全城灌溉與冷卻。',
    getMetrics: () => [
      { k: '水質指數 WQI', v: `${state.metrics.waterQuality} 分` },
      { k: '海綿滯洪率', v: `${state.metrics.spongeRate}%` },
      { k: '日再生水量', v: `${Math.round(3400 + state.policy.eco * 30)} 噸` },
      { k: '生態溶氧量', v: '9.1 mg/L' }
    ]
  };
  interactables.push(plant);
  group.add(plant);

  // 新增：海綿城市雨水花園與透水滯洪池（下雨時自動蓄水發光）
  spongePondMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9, emissive: 0x38bdf8, emissiveIntensity: 0.15, transparent: true, opacity: 0.78
  });
  const pond = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.2, 0.14, 18), spongePondMat);
  pond.position.set(-7.2, 0.08, 12.6);
  group.add(pond);

  // 水中游動的魚群
  for (let i = 0; i < 6; i++) {
    const fish = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 6), mat(i % 2 === 0 ? 0xf97316 : 0xfacc15, 0.4));
    fish.rotation.z = Math.PI / 2;
    fish.position.set(-12 + i * 3.5, 0.06, 6.2 + (i % 3) * 0.6);
    fish.userData = { speed: 1.2 + (i % 3) * 0.4, baseZ: 6.2 + (i % 3) * 0.6, phase: i };
    group.add(fish);
    fishList.push(fish);
  }

  // 空中盤旋白鷺鷥
  for (let i = 0; i < 4; i++) {
    const bird = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48, 6), mat(0xffffff, 0.5));
    body.rotation.x = Math.PI / 2;
    bird.add(body);
    const wL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.16), mat(0xf8fafc, 0.5));
    wL.position.x = -0.26;
    const wR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.16), mat(0xf8fafc, 0.5));
    wR.position.x = 0.26;
    bird.add(wL, wR);
    bird.userData = { angle: i * 1.57, radius: 8.5 + (i % 2) * 2.5, height: 11.2 + i * 0.7, wL, wR };
    dioramaGroup.add(bird);
    birds.push(bird);
  }
}
buildZone2Water();

// =========================================================================
// 7. 分區 ③：潮汐港灣與海洋守護區（右側延伸海灣、潮汐渦輪、淨海船、珊瑚苗圃）
// =========================================================================
let oceanMesh = null;
let tidalTurbine = null;
let cleanShip = null;

function buildZone3Ocean() {
  const group = new THREE.Group();
  dioramaGroup.add(group);

  // 半透明藍綠色微縮海灣（位於右下至右中）
  const bayGeo = new THREE.BoxGeometry(8.5, 0.65, 11.5);
  const bayMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.15,
    roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.72
  });
  oceanMesh = new THREE.Mesh(bayGeo, bayMat);
  oceanMesh.position.set(14.6, -0.05, 6.8);
  group.add(oceanMesh);

  // 水下旋轉潮汐發電渦輪
  tidalTurbine = new THREE.Group();
  tidalTurbine.position.set(14.5, -0.1, 3.8);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.6, 10), mat(0xe2e8f0, 0.3));
  hub.rotation.x = Math.PI / 2;
  tidalTurbine.add(hub);
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.3, 0.06), mat(0x38bdf8, 0.3));
    b.rotation.z = (i * Math.PI) / 2;
    tidalTurbine.add(b);
  }
  group.add(tidalTurbine);

  // 水下彩色珊瑚復育苗圃（隨水質變鮮豔）
  const coralColors = [0xf43f5e, 0xf97316, 0xec4899, 0xa855f7, 0xfacc15];
  for (let i = 0; i < 10; i++) {
    const cMat = mat(coralColors[i % coralColors.length], 0.6, 0.1, {
      emissive: coralColors[i % coralColors.length], emissiveIntensity: 0.2
    });
    const coral = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 + (i % 3) * 0.1, 0), cMat);
    coral.position.set(12.2 + (i % 4) * 1.45, -0.15, 7.5 + Math.floor(i / 4) * 1.7);
    group.add(coral);
    coralMeshes.push(coral);
  }

  // 海面巡航的太陽能淨海船
  cleanShip = new THREE.Group();
  const hull = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 1.85), mat(0xf8fafc, 0.3)));
  hull.position.y = 0.25;
  cleanShip.add(hull);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.35, 0.7), mat(0x0ea5e9, 0.2));
  cabin.position.set(0, 0.6, -0.2);
  cleanShip.add(cabin);
  const solarTop = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.9), mat(0x1d4ed8, 0.2, 0.6));
  solarTop.position.set(0, 0.82, -0.2);
  cleanShip.add(solarTop);
  // 前方打撈網架
  const net = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.45), mat(0x10b981, 0.5));
  net.position.set(0, 0.22, 1.05);
  cleanShip.add(net);
  cleanShip.position.set(14.5, 0.2, 7.5);

  cleanShip.userData = {
    type: 'telemetry', id: 'clean_ship',
    title: '太陽能自動淨海船',
    sdg: 'SDG 14 保育海洋生態・SDG 7 潔淨能源',
    desc: '搭載太陽能光電板與前置打撈輸送網，全自動巡航港灣清除海洋漂浮塑膠並監測珊瑚礁健康。',
    getMetrics: () => [
      { k: '今日打撈量', v: `${Math.round(12 + state.policy.ocean * 0.35)} kg` },
      { k: '珊瑚健康度', v: `${state.metrics.coralHealth}%` },
      { k: '潮汐發電', v: `${Math.round(state.policy.energy * 0.25)} MW` },
      { k: '能源模式', v: '100% 太陽能' }
    ]
  };
  interactables.push(cleanShip);
  group.add(cleanShip);
}
buildZone3Ocean();

// =========================================================================
// 8. 分區 ④：垂直森林與全齡共融社區（右上區）
// =========================================================================
let fireflyMesh = null;
const fireflyDummy = new THREE.Object3D();
const fireflyData = [];

function buildZone4Forest() {
  const group = new THREE.Group();
  dioramaGroup.add(group);

  // 垂直森林大樓（木構與玻璃）
  const tower = new THREE.Group();
  tower.position.set(6.5, 0, -6.5);
  for (let f = 0; f < 5; f++) {
    const w = 4.2 - f * 0.2;
    const h = 1.4;
    const body = addShadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat(0xfef3c7, 0.55)));
    body.position.y = f * h + h / 2;
    tower.add(body);

    const winMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc, emissive: 0xfef08a, emissiveIntensity: 0.0, roughness: 0.15, metalness: 0.5
    });
    nightEmissives.push(winMat);
    const win = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, h * 0.55, w + 0.05), winMat);
    win.position.y = f * h + h / 2;
    tower.add(win);

    const balc = addShadow(new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.16, w + 0.6), mat(0xd6d3d1, 0.7)));
    balc.position.y = f * h + 0.1;
    tower.add(balc);

    for (let b = 0; b < 4; b++) {
      const bush = addShadow(new THREE.Mesh(new THREE.DodecahedronGeometry(0.35, 0), mat(0x16a34a, 0.85)));
      const a = (b * Math.PI) / 2 + f * 0.4;
      bush.position.set(Math.cos(a) * (w / 2 + 0.15), f * h + 0.38, Math.sin(a) * (w / 2 + 0.15));
      tower.add(bush);
    }
  }
  tower.userData = {
    type: 'telemetry', id: 'vertical_forest',
    title: '垂直森林綠能大樓',
    sdg: 'SDG 11 永續城鄉・SDG 3 健康福祉',
    desc: '結合木構減碳建材與立體陽台植栽，自然遮蔭降溫並淨化空氣，打造全齡共融零碳社區。',
    getMetrics: () => [
      { k: '建築減碳率', v: `${Math.round(58 + state.policy.eco * 0.38)}%` },
      { k: '熱島降溫', v: '-3.8 °C' },
      { k: '社區綠覆率', v: `${state.metrics.forestCover}%` },
      { k: '無障礙評級', v: '鑽石級' }
    ]
  };
  interactables.push(tower);
  group.add(tower);

  // 太陽能智慧圖書館與創客中心
  const lib = new THREE.Group();
  lib.position.set(13.2, 0, -6.5);
  const libBody = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 2.6, 16), mat(0xd97706, 0.75)));
  libBody.position.y = 1.3;
  lib.add(libBody);
  const libWinMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0xfde047, emissiveIntensity: 0.0, transparent: true, opacity: 0.8 });
  nightEmissives.push(libWinMat);
  const libWin = new THREE.Mesh(new THREE.CylinderGeometry(2.26, 2.26, 1.3, 16), libWinMat);
  libWin.position.y = 1.3;
  lib.add(libWin);
  const libRoof = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.25, 16), mat(0x22c55e, 0.85)));
  libRoof.position.y = 2.7;
  lib.add(libRoof);
  group.add(lib);

  // 空中連廊（連接垂直森林與智慧圖書館）
  const skybridge = addShadow(new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.65, 1.0), mat(0xbae6fd, 0.2, 0.3, { transparent: true, opacity: 0.8 })));
  skybridge.position.set(9.9, 2.5, -6.5);
  group.add(skybridge);

  // 無障礙社區診所（帶紅十字標誌）
  const clinic = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.8, 2.4), mat(0xf8fafc, 0.5)));
  clinic.position.set(13.2, 0.9, -12.2);
  group.add(clinic);
  const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.08), mat(0xef4444, 0.4));
  cross1.position.set(13.2, 1.4, -10.98);
  const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.6, 0.08), mat(0xef4444, 0.4));
  cross2.position.set(13.2, 1.4, -10.98);
  group.add(cross1, cross2);

  // 太陽能智慧路燈（4 盞）
  [[-4.2, -1.5], [4.2, -1.5], [-4.2, -7.8], [4.2, -7.8]].forEach(([x, z]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.4, 6), mat(0x334155, 0.5));
    pole.position.set(x, 1.2, z);
    group.add(pole);
    const bMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.1 });
    nightEmissives.push(bMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), bMat);
    bulb.position.set(x, 2.45, z);
    group.add(bulb);
    const pl = new THREE.PointLight(0xfde047, 0, 9, 2);
    pl.position.set(x, 2.3, z);
    group.add(pl);
    nightPointLights.push(pl);
  });

  // 公園夜間飛舞螢火蟲（InstancedMesh）
  const ffGeo = new THREE.SphereGeometry(0.08, 6, 6);
  const ffMat = new THREE.MeshBasicMaterial({ color: 0xbef264 });
  fireflyMesh = new THREE.InstancedMesh(ffGeo, ffMat, 24);
  fireflyMesh.visible = false;
  for (let i = 0; i < 24; i++) {
    fireflyData.push({
      bx: 5 + (Math.random() - 0.5) * 9,
      by: 0.8 + Math.random() * 2.2,
      bz: -11 + (Math.random() - 0.5) * 6,
      phase: Math.random() * Math.PI * 2
    });
  }
  dioramaGroup.add(fireflyMesh);
}
buildZone4Forest();

// =========================================================================
// 9. InstancedMesh 批次樹木（效能優化）
// =========================================================================
let treeTrunkInst = null;
let treeCrownInst = null;
const treeCoords = [
  [-7.5, 3.4], [-4.8, 3.6], [2.4, 3.5], [5.8, 3.6], [-9.2, 9.8], [-5.2, 10.6],
  [-1.5, 10.8], [2.0, 10.8], [15.5, -14.0], [16.2, -10.0], [15.8, -3.5], [16.0, -1.0],
  [-16.2, 2.8], [-16.0, 9.2], [4.5, -14.2], [8.2, -13.8], [10.2, -14.5], [-3.8, -13.5],
  [0.8, -13.8], [-6.2, -13.2], [8.8, -2.2], [-9.5, -1.5]
];
const treeDummy = new THREE.Object3D();

function buildInstancedTrees() {
  const count = treeCoords.length;
  treeTrunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.16, 0.9, 6), mat(0x78350f, 0.9), count);
  treeCrownInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.76, 0), mat(0x16a34a, 0.85), count);
  treeTrunkInst.castShadow = true;
  treeCrownInst.castShadow = true;
  dioramaGroup.add(treeTrunkInst, treeCrownInst);
  updateTreeScale(1.0);
}

function updateTreeScale(s) {
  treeCoords.forEach(([x, z], i) => {
    treeDummy.position.set(x, 0.45 * s, z);
    treeDummy.scale.set(s, s, s);
    treeDummy.updateMatrix();
    treeTrunkInst.setMatrixAt(i, treeDummy.matrix);

    treeDummy.position.set(x, 1.38 * s, z);
    treeDummy.updateMatrix();
    treeCrownInst.setMatrixAt(i, treeDummy.matrix);
  });
  treeTrunkInst.instanceMatrix.needsUpdate = true;
  treeCrownInst.instanceMatrix.needsUpdate = true;
}
buildInstancedTrees();

// =========================================================================
// 10. 分區 ⑤：零碳智慧交通與立體路網（輕軌、巴士、單車騎士、無人機）
// =========================================================================
let trainCurve = null;
const trainCars = [];
let trainProgress = 0;
let trainStopTimer = 0;
let shuttleBus = null;
let busProgress = 0;
let droneGroup = null;
let droneScanMesh = null;
const droneRotors = [];

function buildZone5Transit() {
  const group = new THREE.Group();
  dioramaGroup.add(group);

  const pts = [
    new THREE.Vector3(-16.5, 1.6, 15.5),
    new THREE.Vector3(0, 1.6, 16.0),
    new THREE.Vector3(16.5, 1.6, 15.5),
    new THREE.Vector3(16.8, 1.6, 0),
    new THREE.Vector3(16.5, 1.6, -16.2),
    new THREE.Vector3(0, 1.6, -16.5),
    new THREE.Vector3(-16.5, 1.6, -16.2),
    new THREE.Vector3(-16.8, 1.6, 0)
  ];
  trainCurve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.35);

  const track = addShadow(new THREE.Mesh(new THREE.TubeGeometry(trainCurve, 120, 0.24, 8, true), mat(0xcbd5e1, 0.4, 0.4)));
  group.add(track);

  for (let i = 0; i < 20; i++) {
    const p = trainCurve.getPointAt(i / 20);
    const pillar = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, p.y, 6), mat(0x94a3b8, 0.6)));
    pillar.position.set(p.x, p.y / 2, p.z);
    group.add(pillar);
  }

  // 輕軌車站
  const st = addShadow(new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.3, 1.8), mat(0xf8fafc, 0.5)));
  st.position.set(0, 1.45, 14.7);
  group.add(st);
  const canopy = addShadow(new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.14, 2.0), mat(0x0ea5e9, 0.2, 0.5)));
  canopy.position.set(0, 2.8, 14.7);
  group.add(canopy);

  // 3 節太陽能輕軌列車
  for (let c = 0; c < 3; c++) {
    const car = new THREE.Group();
    const body = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.82, 2.05), mat(c === 0 ? 0x10b981 : 0x34d399, 0.25, 0.3)));
    body.position.y = 0.52;
    car.add(body);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 1.65), new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0xfef08a, emissiveIntensity: 0.35 }));
    win.position.y = 0.6;
    car.add(win);

    car.userData = {
      type: 'telemetry', id: 'light_rail',
      title: '太陽能電動輕軌列車',
      sdg: 'SDG 9 基礎建設・SDG 11 永續交通',
      desc: '全自動無人駕駛零碳輕軌，於車站停靠快充，大幅減少私人運具排放。',
      actionLabel: '🔔 輕軌鳴笛進站',
      onAction: () => { SoundEngine.playTrainDing(); showToast('🔔', '輕軌互動', '太陽能輕軌發出柔和進站叮咚聲！'); },
      getMetrics: () => [
        { k: '行駛時速', v: trainStopTimer > 0 ? '0 km/h (停靠)' : `${Math.round(36 + state.policy.transit * 0.45)} km/h` },
        { k: '日運量', v: `${Math.round(9000 + state.policy.transit * 105)} 人次` },
        { k: '能源來源', v: '100% 再生綠電' },
        { k: '碳排放', v: '0 g/km' }
      ]
    };
    interactables.push(car);
    dioramaGroup.add(car);
    trainCars.push(car);
  }

  // 無人電動接駁巴士
  shuttleBus = new THREE.Group();
  const bBody = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 1.7), mat(0x0284c7, 0.3, 0.25)));
  bBody.position.y = 0.5;
  shuttleBus.add(bBody);
  dioramaGroup.add(shuttleBus);

  // 專用單車道上的微縮單車騎士（3 位）
  for (let i = 0; i < 3; i++) {
    const cyc = new THREE.Group();
    const bike = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.14), mat(0xf59e0b, 0.4));
    bike.position.y = 0.2;
    const rider = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.42, 6), mat(0xec4899, 0.6));
    rider.position.y = 0.48;
    cyc.add(bike, rider);
    cyc.userData = { progress: i * 0.33, laneZ: i % 2 === 0 ? 0.8 : -9.1, dir: i % 2 === 0 ? 1 : -1 };
    dioramaGroup.add(cyc);
    cyclistList.push(cyc);
  }

  // 環境監測無人機
  droneGroup = new THREE.Group();
  droneGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.2, 0.55), mat(0xf8fafc, 0.3, 0.4)));
  [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].forEach(([rx, rz]) => {
    const prop = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.02, 0.06), mat(0x10b981, 0.4));
    prop.position.set(rx, 0.12, rz);
    droneGroup.add(prop);
    droneRotors.push(prop);
  });
  droneScanMesh = new THREE.Mesh(
    new THREE.ConeGeometry(1.2, 3.4, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.18, side: THREE.DoubleSide })
  );
  droneScanMesh.position.y = -1.8;
  droneGroup.add(droneScanMesh);

  droneGroup.userData = {
    type: 'telemetry', id: 'eco_drone',
    title: 'AI 環境監測無人機',
    sdg: 'SDG 13 氣候行動・SDG 15 陸域生態',
    desc: '巡航全城即時偵測 AQI、PM2.5 與熱島分布，同步回傳戰情中心。',
    actionLabel: '📡 發射多光譜掃描波',
    onAction: () => {
      SoundEngine.playWhoosh();
      gsap.fromTo(droneScanMesh.scale, { x: 1, z: 1 }, { x: 2.2, z: 2.2, duration: 0.45, yoyo: true, repeat: 1 });
      showToast('📡', '環境掃描完成', `即時 AQI ${state.metrics.aqi}｜PM2.5 ${state.metrics.pm25} µg/m³`);
    },
    getMetrics: () => [
      { k: '巡航高度', v: '45 公尺' },
      { k: '即時 AQI', v: `${state.metrics.aqi}` },
      { k: 'PM2.5', v: `${state.metrics.pm25} µg/m³` },
      { k: '電池電量', v: '91%' }
    ]
  };
  interactables.push(droneGroup);
  dioramaGroup.add(droneGroup);
}
buildZone5Transit();

// =========================================================================
// 11. 分區 ⑥：循環農工與零廢棄園區（水耕溫室、雙機械臂回收廠、修復市集）
// =========================================================================
const conveyorItems = [];
let robotArm1 = null, robotArm2 = null;
let growLightMat = null;

function buildZone6Circular() {
  const group = new THREE.Group();
  dioramaGroup.add(group);

  // 立體水耕溫室（夜間自動開啟粉紫紅生長燈）
  const gh = new THREE.Group();
  gh.position.set(7.6, 0, 12.2);
  gh.add(addShadow(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.7, 0.4, 16), mat(0xf1f5f9, 0.6))));
  for (let t = 0; t < 3; t++) {
    const rack = new THREE.Mesh(new THREE.CylinderGeometry(1.3 - t * 0.25, 1.3 - t * 0.25, 0.12, 12), mat(0x22c55e, 0.7));
    rack.position.y = 0.65 + t * 0.5;
    gh.add(rack);
  }
  growLightMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xd946ef, emissiveIntensity: 0.3 });
  const gLight = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), growLightMat);
  gLight.position.y = 1.9;
  gh.add(gLight);
  const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(2.55, 1), new THREE.MeshStandardMaterial({ color: 0xecfdf5, transparent: true, opacity: 0.35, roughness: 0.1 }));
  dome.position.y = 0.8;
  gh.add(dome);

  gh.userData = {
    type: 'telemetry', id: 'greenhouse',
    title: '立體水耕智慧溫室（植物工廠）',
    sdg: 'SDG 2 消除飢餓・SDG 12 責任生產',
    desc: '節水 90% 的立體水耕系統，夜間自動開啟粉紫紅光譜生長燈，縮短食物里程。',
    actionLabel: '💡 切換植物補光燈',
    onAction: () => {
      state.greenhouseGrowLightForce = !state.greenhouseGrowLightForce;
      SoundEngine.playClick();
      showToast('💡', '植物工廠補光燈', state.greenhouseGrowLightForce ? '已強制開啟粉紫紅補光模式！' : '已恢復自動日夜感應模式。');
    },
    getMetrics: () => [
      { k: '糧食自給率', v: `${state.metrics.foodSelfRate}%` },
      { k: '日產蔬果', v: '460 kg' },
      { k: '節水效率', v: '92%' },
      { k: '食物里程', v: '< 1.0 km' }
    ]
  };
  interactables.push(gh);
  group.add(gh);

  // 智慧回收廠 + 輸送帶 + 雙機械臂
  const rec = new THREE.Group();
  rec.position.set(7.5, 0, 2.2);
  const bld = addShadow(new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 2.6), mat(0xfef3c7, 0.6)));
  bld.position.set(1.2, 1.1, 0);
  rec.add(bld);
  const belt = addShadow(new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.35, 1.0), mat(0x334155, 0.8)));
  belt.position.set(-2.0, 0.45, 0);
  rec.add(belt);

  [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981].forEach((col, i) => {
    const box = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), mat(col, 0.4)));
    box.position.set(-3.7 + i * 1.05, 0.82, 0);
    rec.add(box);
    conveyorItems.push(box);
  });

  const makeArm = (zPos) => {
    const arm = new THREE.Group();
    arm.position.set(-1.8, 0.4, zPos);
    const a1 = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.1, 0.2), mat(0xf59e0b, 0.35)));
    a1.position.y = 0.55;
    arm.add(a1);
    rec.add(arm);
    return arm;
  };
  robotArm1 = makeArm(1.0);
  robotArm2 = makeArm(-1.0);
  group.add(rec);

  // 新增：修復咖啡館與循環市集 (Repair Café)
  const cafe = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 2.0), mat(0xfde68a, 0.7)));
  cafe.position.set(3.2, 0.7, 12.2);
  group.add(cafe);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.15, 1.0), mat(0xef4444, 0.6));
  awning.position.set(3.2, 1.35, 13.3);
  awning.rotation.x = 0.25;
  group.add(awning);
}
buildZone6Circular();

// =========================================================================
// 12. 分區 ⑦：SDGs 永續決策塔與市民廣場（城市核心）
// =========================================================================
let sdgHaloGroup = null;

function buildZone7Tower() {
  const group = new THREE.Group();
  group.position.set(-1.0, 0, -4.2);
  dioramaGroup.add(group);

  // 圓形露天市民議會劇場
  const plaza = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.0, 0.16, 32), mat(0xf1f5f9, 0.8)), false, true);
  plaza.position.y = 0.08;
  group.add(plaza);

  // 螺旋永續之塔
  for (let i = 0; i < 6; i++) {
    const tier = addShadow(new THREE.Mesh(
      new THREE.BoxGeometry(2.6 - i * 0.26, 0.95, 2.6 - i * 0.26),
      mat(i % 2 === 0 ? 0xf8fafc : 0xe0f2fe, 0.35, 0.2)
    ));
    tier.position.y = 0.6 + i * 0.95;
    tier.rotation.y = i * 0.35;
    group.add(tier);
  }

  // 塔頂懸浮 SDGs 17 色立體光環
  sdgHaloGroup = new THREE.Group();
  sdgHaloGroup.position.y = 7.4;
  const sdgColors = [
    0xe5243b, 0xdda63a, 0x4c9f38, 0xc5192d, 0xff3a21, 0x26bde2, 0xfcc30b, 0xa21942, 0xfd6925,
    0xdd1367, 0xfd9d24, 0xbf8b2e, 0x3f7e44, 0x0a97d9, 0x56c02b, 0x00689d, 0x19486a
  ];
  sdgColors.forEach((col, i) => {
    const ang = (i * Math.PI * 2) / 17;
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.32, 0.32),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.6 })
    );
    seg.position.set(Math.cos(ang) * 1.9, Math.sin(ang * 2) * 0.15, Math.sin(ang) * 1.9);
    sdgHaloGroup.add(seg);
  });
  group.add(sdgHaloGroup);

  group.userData = {
    type: 'telemetry', id: 'sdg_tower',
    title: 'SDGs 螺旋永續決策塔',
    sdg: 'SDG 16 和平正義・SDG 17 多元夥伴關係',
    desc: '微縮永續城的治理核心，塔頂懸浮 17 色永續光環，市民可在此參與開放式民主決策。',
    actionLabel: '🌈 啟動 17 色光環共鳴',
    onAction: () => {
      SoundEngine.playSuccess();
      gsap.to(sdgHaloGroup.rotation, { y: sdgHaloGroup.rotation.y + Math.PI * 2, duration: 1.2, ease: 'power2.out' });
      showToast('🌈', 'SDGs 光環共鳴', '17 項永續發展目標同步點亮！');
    },
    getMetrics: () => [
      { k: '城市永續總分', v: `${state.metrics.score} / 100` },
      { k: '公民參與度', v: `${state.policy.ocean}%` },
      { k: '開放資料集', v: '1,240 項' },
      { k: '國際夥伴城市', v: '42 座' }
    ]
  };
  interactables.push(group);
}
buildZone7Tower();

// =========================================================================
// 13. 6 座場內 3D 即時動態顯示器（CanvasTexture 每 0.5 秒重繪）
// =========================================================================
function create3DScreen(cfg) {
  const cvs = document.createElement('canvas');
  cvs.width = 512; cvs.height = 320;
  const ctx = cvs.getContext('2d');
  const tex = new THREE.CanvasTexture(cvs);
  tex.encoding = THREE.sRGBEncoding;

  const sGroup = new THREE.Group();
  sGroup.position.set(cfg.x, cfg.y, cfg.z);
  sGroup.rotation.y = cfg.rotY || 0;

  const stand = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.4, 8), mat(0x1e293b, 0.4)));
  stand.position.y = 0.7;
  sGroup.add(stand);

  const w = cfg.large ? 3.8 : 2.9;
  const h = cfg.large ? 2.4 : 1.85;
  const frame = addShadow(new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.16), mat(0x0f172a, 0.3, 0.6)));
  frame.position.y = 2.15;
  sGroup.add(frame);

  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  scr.position.set(0, 2.15, 0.1);
  sGroup.add(scr);

  dioramaGroup.add(sGroup);
  screenCanvases.push({ ctx, tex, draw: cfg.draw });
}

// 1. 市民廣場中央大型 SDGs 17 指標全息屏
create3DScreen({
  x: -1.0, y: 0, z: 0.4, rotY: 0, large: true,
  draw: (ctx) => {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#10b981'; ctx.font = 'bold 26px "Noto Sans TC"';
    ctx.fillText('🌈 SDGs 17 指標全息總覽', 24, 44);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 60px "Noto Sans TC"';
    ctx.fillText(`${state.metrics.score}`, 28, 128);
    ctx.fillStyle = '#94a3b8'; ctx.font = '20px "Noto Sans TC"';
    ctx.fillText('/ 100 永續總分', 120, 120);
    ctx.fillStyle = '#38bdf8'; ctx.fillText(`碳中和進度：${state.metrics.co2Reduce}%`, 28, 175);
    ctx.fillStyle = '#fbbf24'; ctx.fillText(`即時天氣：${state.weather.toUpperCase()}`, 28, 212);
    // 17 色進度條
    const cols = ['#e5243b','#dda63a','#4c9f38','#c5192d','#ff3a21','#26bde2','#fcc30b','#a21942','#fd6925','#dd1367','#fd9d24','#bf8b2e','#3f7e44','#0a97d9','#56c02b','#00689d','#19486a'];
    cols.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(24 + i * 27.5, 250, 22, 36);
    });
  }
});

// 2. 淨零碳排與碳匯平衡看板
create3DScreen({
  x: 3.5, y: 0, z: -2.2, rotY: -0.45,
  draw: (ctx) => {
    ctx.fillStyle = '#0c192c'; ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#34d399'; ctx.font = 'bold 25px "Noto Sans TC"';
    ctx.fillText('📉 淨零碳排與碳匯平衡', 24, 44);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 46px "Noto Sans TC"';
    ctx.fillText(`-${state.metrics.co2Reduce}% 減碳`, 24, 118);
    ctx.fillStyle = '#94a3b8'; ctx.font = '20px "Noto Sans TC"';
    ctx.fillText(`年碳排：${state.metrics.carbonTons}k 噸｜綠覆：${state.metrics.forestCover}%`, 24, 165);
    ctx.strokeStyle = '#10b981'; ctx.lineWidth = 5; ctx.beginPath();
    [260, 245, 230, 218, 205, 195].forEach((y, i) => {
      const x = 32 + i * 88;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y - (state.metrics.score - 70) * 0.5);
    });
    ctx.stroke();
  }
});

// 3. 微電網綠能發電配比看板
create3DScreen({
  x: -7.8, y: 0, z: -10.8, rotY: 0.45,
  draw: (ctx) => {
    ctx.fillStyle = '#111827'; ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 25px "Noto Sans TC"';
    ctx.fillText('⚡ 微電網綠能配比 & 儲能', 24, 44);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 48px "Noto Sans TC"';
    ctx.fillText(`${state.metrics.greenPowerMW} MW`, 24, 118);
    ctx.fillStyle = '#cbd5e1'; ctx.font = '20px "Noto Sans TC"';
    ctx.fillText(`風電 38%｜光電 32%｜地熱 18%｜潮汐 12%`, 24, 170);
    ctx.fillStyle = '#10b981'; ctx.fillText(`儲能電量 SOC：${Math.min(99, state.policy.energy + 16)}%`, 24, 218);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(24, 245, 460, 26);
    ctx.fillStyle = '#10b981'; ctx.fillRect(24, 245, 4.6 * state.metrics.greenRatio, 26);
  }
});

// 4. 水質、海綿滯洪與珊瑚健康看板
create3DScreen({
  x: -9.8, y: 0, z: 12.2, rotY: -0.35,
  draw: (ctx) => {
    ctx.fillStyle = '#082f49'; ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 25px "Noto Sans TC"';
    ctx.fillText('💧 水質、海綿與珊瑚監測', 24, 44);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 48px "Noto Sans TC"';
    ctx.fillText(`WQI ${state.metrics.waterQuality}`, 24, 118);
    ctx.fillStyle = '#bae6fd'; ctx.font = '22px "Noto Sans TC"';
    ctx.fillText(`海綿滯洪率：${state.metrics.spongeRate}%`, 24, 178);
    ctx.fillText(`港灣珊瑚健康：${state.metrics.coralHealth}%`, 24, 222);
    ctx.fillStyle = '#34d399'; ctx.fillText('● 藍碳生態系健康穩定', 24, 272);
  }
});

// 5. 零碳交通與 AQI 空氣品質看板
create3DScreen({
  x: -5.2, y: 0, z: 14.5, rotY: 0.2,
  draw: (ctx) => {
    ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#a5b4fc'; ctx.font = 'bold 25px "Noto Sans TC"';
    ctx.fillText('🚆 零碳交通 & AQI 監測', 24, 44);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 50px "Noto Sans TC"';
    ctx.fillText(`AQI ${state.metrics.aqi}`, 24, 120);
    ctx.fillStyle = '#e0e7ff'; ctx.font = '22px "Noto Sans TC"';
    ctx.fillText(`PM2.5：${state.metrics.pm25} µg/m³`, 24, 178);
    ctx.fillText(`低碳運具比例：${state.policy.transit}%`, 24, 222);
    ctx.fillStyle = '#34d399'; ctx.fillText('● 輕軌與單車路網順暢', 24, 272);
  }
});

// 6. 循環回收與水耕糧食看板
create3DScreen({
  x: 3.5, y: 0, z: 9.5, rotY: -0.4,
  draw: (ctx) => {
    ctx.fillStyle = '#1c1917'; ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#f59e0b'; ctx.font = 'bold 25px "Noto Sans TC"';
    ctx.fillText('♻️ 循環回收 & 水耕糧食', 24, 44);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 46px "Noto Sans TC"';
    ctx.fillText(`回收 ${state.metrics.recycleRate}%`, 24, 118);
    ctx.fillStyle = '#fde68a'; ctx.font = '22px "Noto Sans TC"';
    ctx.fillText(`水耕糧食自給率：${state.metrics.foodSelfRate}%`, 24, 178);
    ctx.fillText(`零廢棄修復市集：開放中`, 24, 222);
  }
});

// =========================================================================
// 14. 7 位可互動 3D 永續守護者人物
// =========================================================================
const NPC_DATA = [
  {
    id: 'lin', name: '林能源工程師', role: '綠能高地與地熱儲能區', sdg: 'SDG 7・13', avatar: '👩‍🔬',
    color: 0xf59e0b, hat: 0xfacc15, pos: [-10.2, 1.2, -6.2],
    speech: '歡迎來到綠能高地！我們整合風力、自動追日太陽能與深層地熱發電，並透過儲能電站平衡全城負載。',
    dynamicComment: () => state.policy.energy >= 80 ? '✨ 目前再生能源配比極佳，儲能電站滿載運作中！' : '💡 建議調高「再生能源配比」滑桿，能有效降低尖峰斷電風險。',
    quiz: { q: '地熱發電相較於太陽能與風力，最大的優勢是什麼？', options: ['不受日夜與天氣影響，可 24 小時穩定基載供電', '只能在冬天發電', '會產生大量黑煙'], answer: 0, ok: '答對了！地熱是極佳的零碳基載能源！' }
  },
  {
    id: 'chen', name: '陳水岸生態學家', role: '海綿生態水岸與藍碳濕地', sdg: 'SDG 6・15', avatar: '🧑‍🌾',
    color: 0x0ea5e9, hat: 0x38bdf8, pos: [-9.2, 0, 9.6],
    speech: '這座海綿城市雨水花園在下雨時會自動蓄水發光，過濾雨水並補充地下水層，讓魚群與白鷺鷥重返河岸！',
    dynamicComment: () => state.weather === 'rain' ? '🌧️ 正在強降雨！看看透水滯洪池正全力發揮蓄水功用！' : '🌿 目前河道生態穩定，可以試著切換「梅雨強降雨」觀察海綿城市運作。',
    quiz: { q: '海綿城市的透水滯洪池在極端強降雨時扮演什麼角色？', options: ['延緩洪峰並過濾儲存雨水', '加速淹水', '阻斷地下水補注'], answer: 0, ok: '完全正確！海綿建設能有效防洪抗旱。' }
  },
  {
    id: 'wang', name: '王海洋保育員', role: '潮汐港灣與海洋守護區', sdg: 'SDG 14・7', avatar: '🤿',
    color: 0x06b6d4, hat: 0x0284c7, pos: [11.2, 0, 9.2],
    speech: '你看海面上巡航的太陽能淨海船！我們一邊利用水下潮汐渦輪發電，一邊復育彩色珊瑚苗圃。',
    dynamicComment: () => state.metrics.coralHealth >= 85 ? '🪸 港灣水質清澈，水下珊瑚呈現最健康鮮豔的色彩！' : '🌊 調高「海洋保護」與「海綿建設」能讓珊瑚更繽紛喔！',
    quiz: { q: '下列哪項行動最有助於保護珊瑚礁生態系（SDG 14）？', options: ['減少海洋塑膠污染並減緩海水暖化', '增加沿岸未處理廢水排放', '過度捕撈礁岩魚類'], answer: 0, ok: '太棒了！潔淨海域與減碳是珊瑚存續的關鍵。' }
  },
  {
    id: 'zhang', name: '張垂直建築師', role: '垂直森林與全齡共融社區', sdg: 'SDG 11・3・4', avatar: '👷‍♂️',
    color: 0x10b981, hat: 0xffffff, pos: [9.8, 0, -4.0],
    speech: '這棟垂直森林大樓與智慧圖書館以空中連廊相接，全區無障礙設計，夜晚公園裡還會有螢火蟲飛舞！',
    dynamicComment: () => state.timeOfDay === 'night' ? '🌙 夜晚來臨，建築節能窗燈與公園螢火蟲都亮起來了！' : '🌳 垂直植栽讓室內降溫近 4 度，大大節省空調用電。',
    quiz: { q: '全齡共融社區（SDG 11）的核心精神包含？', options: ['無障礙空間、綠建築與終身學習資源共享', '只蓋高價豪宅', '移除所有社區公園'], answer: 0, ok: '答對了！讓長者、孩童與身障者都能安心生活。' }
  },
  {
    id: 'li', name: '李智慧交通調度員', role: '零碳智慧交通與立體路網', sdg: 'SDG 9・11', avatar: '🚆',
    color: 0x6366f1, hat: 0x4f46e5, pos: [-2.2, 0, 13.5],
    speech: '我們結合太陽能輕軌、無人電動巴士與專用單車道，讓市民輕鬆實踐零碳通勤！你可以點擊鏡頭模式「跟隨輕軌」體驗喔。',
    dynamicComment: () => state.metrics.aqi <= 25 ? '🍃 低碳運具比例高，今日空氣品質 AQI 非常優良！' : '🚲 調高「零碳大眾運輸」滑桿，能顯著降低城市霧霾！',
    quiz: { q: '推動綠色公共運輸與單車路網最直接的環境效益是？', options: ['大幅減少交通碳排與 PM2.5 懸浮微粒', '增加塞車時間', '提高化石燃料消耗'], answer: 0, ok: '沒錯！綠色交通是淨零城市的動脈。' }
  },
  {
    id: 'huang', name: '黃循環農創家', role: '循環農工與零廢棄園區', sdg: 'SDG 12・2', avatar: '👨‍🌾',
    color: 0x8b5cf6, hat: 0x22c55e, pos: [5.5, 0, 7.2],
    speech: '在這裡，AI 雙機械臂精準分類回收物，修復咖啡館鼓勵「以修代買」，水耕植物工廠則供應全城新鮮蔬果！',
    dynamicComment: () => state.policy.recycle >= 80 ? '♻️ 循環回收率表現亮眼，幾乎達成零廢棄目標！' : '🔧 試著點擊水耕溫室，可以手動切換粉紫紅植物補光燈喔！',
    quiz: { q: '「修復咖啡館（Repair Café）」主要實踐哪一項永續理念？', options: ['延長物品生命週期、減少廢棄物（SDG 12）', '鼓勵丟棄舊家電', '增加一次性包裝'], answer: 0, ok: '答對了！循環經濟從維修與共享開始。' }
  },
  {
    id: 'zhou', name: '周永續市民代表', role: 'SDGs 永續決策塔與市民廣場', sdg: 'SDG 16・17', avatar: '🏛️',
    color: 0xf43f5e, hat: 0xe11d48, pos: [1.6, 0.16, -2.5],
    speech: '歡迎來到螺旋永續決策塔！這裡是市民公開審議與跨界合作的廣場，塔頂的 17 色光環象徵我們攜手邁向淨零未來。',
    dynamicComment: () => state.metrics.score >= 88 ? '🏆 恭喜！本城永續總分已達模範等級，快去試試「淨零慶典」煙火！' : '🌈 點擊左側「SDGs 17」矩陣，可以一次瀏覽 17 項目標達成度！',
    quiz: { q: '要讓永續城市長期成功運作，SDG 16 與 17 強調什麼？', options: ['透明治理、公民參與及跨界夥伴合作', '封閉決策不公開數據', '放棄國際合作'], answer: 0, ok: '太棒了！多元夥伴關係是所有目標的基石！' }
  }
];

function buildNPCs() {
  NPC_DATA.forEach((npc, idx) => {
    const g = new THREE.Group();
    g.position.set(npc.pos[0], npc.pos[1], npc.pos[2]);

    [-0.14, 0.14].forEach(lx => {
      const leg = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.45, 6), mat(0x334155, 0.8)));
      leg.position.set(lx, 0.22, 0);
      g.add(leg);
    });
    const body = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.65, 10), mat(npc.color, 0.6)));
    body.position.y = 0.72;
    g.add(body);
    const head = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), mat(0xfde68a, 0.6)));
    head.position.y = 1.24;
    g.add(head);
    const hat = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(npc.hat, 0.4)));
    hat.position.y = 1.28;
    g.add(hat);
    const armR = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 6), mat(npc.color, 0.6)));
    armR.position.set(0.3, 0.85, 0);
    armR.rotation.z = -0.4;
    g.add(armR);
    const marker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.9 })
    );
    marker.position.y = 2.05;
    g.add(marker);

    g.userData = { type: 'npc', data: npc, armR, marker, phase: idx * 1.1 };
    interactables.push(g);
    npcObjects.push(g);
    dioramaGroup.add(g);
  });
}
buildNPCs();

// =========================================================================
// 15. 天氣粒子系統（3D 雨滴 InstancedMesh + 淨零慶典 3D 煙火粒子）
// =========================================================================
const RAIN_COUNT = 260;
const rainInst = new THREE.InstancedMesh(
  new THREE.CylinderGeometry(0.025, 0.025, 0.9, 4),
  new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.65 }),
  RAIN_COUNT
);
rainInst.visible = false;
const rainData = [];
const rainDummy = new THREE.Object3D();
for (let i = 0; i < RAIN_COUNT; i++) {
  rainData.push({ x: (Math.random() - 0.5) * 40, y: Math.random() * 22, z: (Math.random() - 0.5) * 40, s: 16 + Math.random() * 10 });
}
dioramaGroup.add(rainInst);

// 3D 彩色微縮煙火粒子
const FW_COUNT = 90;
const fwInst = new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.14, 6, 6),
  new THREE.MeshBasicMaterial({ color: 0xffffff }),
  FW_COUNT
);
fwInst.visible = false;
const fwData = [];
const fwDummy = new THREE.Object3D();
const fwColors = [0xf43f5e, 0xfacc15, 0x38bdf8, 0x34d399, 0xa855f7];
for (let i = 0; i < FW_COUNT; i++) {
  const col = new THREE.Color(fwColors[i % fwColors.length]);
  fwInst.setColorAt(i, col);
  fwData.push({ x: 0, y: 12, z: 0, vx: 0, vy: 0, vz: 0, life: Math.random() * 2 });
}
fwInst.instanceColor.needsUpdate = true;
dioramaGroup.add(fwInst);

function respawnFirework(p) {
  const cx = (Math.random() - 0.5) * 20;
  const cz = (Math.random() - 0.5) * 20;
  const cy = 11 + Math.random() * 6;
  const a = Math.random() * Math.PI * 2;
  const b = Math.random() * Math.PI;
  const spd = 2.5 + Math.random() * 3.5;
  p.x = cx; p.y = cy; p.z = cz;
  p.vx = Math.sin(b) * Math.cos(a) * spd;
  p.vy = Math.cos(b) * spd + 1.2;
  p.vz = Math.sin(b) * Math.sin(a) * spd;
  p.life = 1.2 + Math.random() * 0.8;
}

// =========================================================================
// 16. 鏡頭模式、7 分區飛越與鍵盤快捷鍵
// =========================================================================
const ZONES = {
  overview: { pos: [36, 26, 38],   target: [0, 1.5, 0] },
  energy:   { pos: [-22, 14, -2],  target: [-12.5, 2.5, -12.5] },
  water:    { pos: [-19, 11, 22],  target: [-9.5, 1.0, 10.5] },
  ocean:    { pos: [26, 11, 17],   target: [14.2, 0.5, 6.8] },
  forest:   { pos: [17, 13, 6],    target: [9.5, 3.0, -6.5] },
  transit:  { pos: [0, 13, 29],    target: [0, 1.5, 13.5] },
  circular: { pos: [16, 11, 22],   target: [6.5, 1.5, 9.0] },
  tower:    { pos: [9, 13, 9],     target: [-1.0, 3.5, -4.2] }
};

function setCamMode(mode) {
  state.camMode = mode;
  document.querySelectorAll('.cammode-btn').forEach(b => {
    const act = b.dataset.cammode === mode;
    b.className = act
      ? 'cammode-btn w-full text-left px-3 py-2 rounded-xl bg-emerald-500 text-white font-bold transition'
      : 'cammode-btn w-full text-left px-3 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 font-bold transition';
  });
  SoundEngine.playClick();
}

function flyCamera(posArr, targetArr, duration = 1.1) {
  if (state.camMode !== 'free') setCamMode('free');
  SoundEngine.playWhoosh();
  gsap.to(camera.position, { x: posArr[0], y: posArr[1], z: posArr[2], duration, ease: 'power2.inOut' });
  gsap.to(controls.target, { x: targetArr[0], y: targetArr[1], z: targetArr[2], duration, ease: 'power2.inOut' });
}

function updateZoneButtons(activeZone) {
  document.querySelectorAll('.zone-btn').forEach(btn => {
    const act = btn.dataset.zone === activeZone;
    btn.className = act
      ? 'zone-btn shrink-0 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-500 text-white shadow-sm transition'
      : 'zone-btn shrink-0 px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-white/80 transition';
    if (act) btn.setAttribute('aria-current', 'true');
    else btn.removeAttribute('aria-current');
  });
}

document.getElementById('btn-reset-cam').addEventListener('click', () => {
  flyCamera(ZONES.overview.pos, ZONES.overview.target);
  updateZoneButtons('overview');
});

document.querySelectorAll('.zone-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const z = btn.dataset.zone;
    if (ZONES[z]) { flyCamera(ZONES[z].pos, ZONES[z].target); updateZoneButtons(z); }
  });
});

document.querySelectorAll('.cammode-btn').forEach(btn => {
  btn.addEventListener('click', () => setCamMode(btn.dataset.cammode));
});

// 鍵盤快捷鍵（R 回全景、1-7 切換分區、Space 暫停/繼續）
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  if (k === 'r') { flyCamera(ZONES.overview.pos, ZONES.overview.target); updateZoneButtons('overview'); }
  else if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); state.paused = !state.paused; showToast(state.paused ? '⏸️' : '▶️', '動畫控制', state.paused ? '已暫停 3D 場景動畫' : '已恢復 3D 場景動畫'); }
  else if (['1','2','3','4','5','6','7'].includes(k)) {
    const keys = ['energy','water','ocean','forest','transit','circular','tower'];
    const z = keys[Number(k) - 1];
    flyCamera(ZONES[z].pos, ZONES[z].target);
    updateZoneButtons(z);
  }
});

// =========================================================================
// 17. 時段與天氣切換
// =========================================================================
const TIME_PRESETS = {
  morning: { bg: 'linear-gradient(180deg,#93c5fd 0%,#fbcfe8 55%,#fef08a 100%)', fog: 0xfce7f3, sunCol: 0xfde68a, sunInt: 1.05, sunPos: [34, 18, 12], hemiSky: 0xfbcfe8, hemiGnd: 0x6ee7b7, hemiInt: 0.78, glow: 0.15, lamp: 0.15 },
  day:     { bg: 'linear-gradient(180deg,#7dd3fc 0%,#e0f2fe 58%,#fef9c3 100%)', fog: 0xdbeafe, sunCol: 0xfffbeb, sunInt: 1.25, sunPos: [26, 38, 20], hemiSky: 0xe0f2fe, hemiGnd: 0x86efac, hemiInt: 0.88, glow: 0.0,  lamp: 0.0 },
  sunset:  { bg: 'linear-gradient(180deg,#312e81 0%,#f97316 55%,#fde047 100%)', fog: 0xfdba74, sunCol: 0xfb923c, sunInt: 1.15, sunPos: [-30, 14, 18], hemiSky: 0xfdba74, hemiGnd: 0x475569, hemiInt: 0.65, glow: 0.55, lamp: 0.7 },
  night:   { bg: 'linear-gradient(180deg,#020617 0%,#0f172a 55%,#1e293b 100%)', fog: 0x0f172a, sunCol: 0x93c5fd, sunInt: 0.35, sunPos: [-16, 30, -18], hemiSky: 0x1e293b, hemiGnd: 0x0f172a, hemiInt: 0.45, glow: 1.15, lamp: 1.6 }
};

function setTimeOfDay(mode) {
  state.timeOfDay = mode;
  const p = TIME_PRESETS[mode];
  document.body.style.background = p.bg;
  scene.fog.color.setHex(state.weather === 'heat' ? 0xfdba74 : p.fog);
  sunLight.color.setHex(p.sunCol);
  sunLight.intensity = p.sunInt;
  gsap.to(sunLight.position, { x: p.sunPos[0], y: p.sunPos[1], z: p.sunPos[2], duration: 1.0 });
  hemiLight.color.setHex(p.hemiSky);
  hemiLight.groundColor.setHex(p.hemiGnd);
  hemiLight.intensity = p.hemiInt;
  nightEmissives.forEach(m => { m.emissiveIntensity = p.glow; });
  nightPointLights.forEach(l => { l.intensity = p.lamp; });
  if (fireflyMesh) fireflyMesh.visible = (mode === 'night');
  document.querySelectorAll('.time-btn').forEach(b => {
    b.className = b.dataset.time === mode
      ? 'time-btn px-1.5 py-1 rounded-lg text-xs font-bold transition bg-white text-amber-600 shadow-sm'
      : 'time-btn px-1.5 py-1 rounded-lg text-xs font-bold transition text-slate-600 hover:bg-white/60';
  });
  SoundEngine.playClick();
}

function setWeather(mode) {
  state.weather = mode;
  rainInst.visible = (mode === 'rain');
  fwInst.visible = (mode === 'festival');
  if (mode === 'festival') fwData.forEach(respawnFirework);

  if (mode === 'heat') {
    scene.fog.color.setHex(0xfb923c);
    scene.fog.density = 0.014;
  } else if (mode === 'rain') {
    scene.fog.color.setHex(0x94a3b8);
    scene.fog.density = 0.013;
  } else {
    scene.fog.color.setHex(TIME_PRESETS[state.timeOfDay].fog);
    scene.fog.density = 0.004 + (100 - state.policy.transit) * 0.0001;
  }

  if (spongePondMat) {
    spongePondMat.emissiveIntensity = mode === 'rain' ? 0.95 : 0.15;
  }

  document.querySelectorAll('.weather-btn').forEach(b => {
    b.className = b.dataset.weather === mode
      ? 'weather-btn px-1.5 py-1 rounded-lg text-xs font-bold transition bg-white text-sky-600 shadow-sm'
      : 'weather-btn px-1.5 py-1 rounded-lg text-xs font-bold transition text-slate-600 hover:bg-white/60';
  });
  SoundEngine.playClick();
  SoundEngine.updateMix();
}

document.querySelectorAll('.time-btn').forEach(b => b.addEventListener('click', () => setTimeOfDay(b.dataset.time)));
document.querySelectorAll('.weather-btn').forEach(b => b.addEventListener('click', () => setWeather(b.dataset.weather)));

// =========================================================================
// 18. 永續政策模擬、雷達圖、SDGs 17 矩陣與危機挑戰系統
// =========================================================================
function recalculateSustainability() {
  const { energy, transit, eco, recycle, ocean } = state.policy;
  const m = state.metrics;

  m.greenRatio = Math.round(energy * 0.85 + 14);
  m.greenPowerMW = Math.round(energy * 2.1);
  m.waterQuality = Math.round(eco * 0.55 + ocean * 0.35 + 10);
  m.spongeRate = Math.round(eco * 0.85 + 10);
  m.coralHealth = Math.round(ocean * 0.65 + eco * 0.25 + 10);
  m.recycleRate = Math.round(recycle * 0.92 + 5);
  m.foodSelfRate = Math.round(recycle * 0.75 + eco * 0.2 + 4);
  m.forestCover = Math.round(eco * 0.82 + 8);
  m.co2Reduce = Math.round((energy * 0.3 + transit * 0.25 + recycle * 0.2 + eco * 0.15 + ocean * 0.1) * 0.96);
  m.aqi = Math.max(8, Math.round(90 - (transit * 0.4 + eco * 0.3 + energy * 0.2)));
  m.pm25 = Math.max(4, Math.round(m.aqi * 0.42));
  m.carbonTons = Math.max(0.3, (4.8 - m.co2Reduce * 0.045)).toFixed(1);
  m.score = Math.min(100, Math.round((energy + transit + eco + recycle + ocean) / 5 + 6));

  // 更新 HUD
  document.getElementById('hud-score-val').textContent = m.score;
  document.getElementById('hud-score-ring').style.strokeDashoffset = 113.1 * (1 - m.score / 100);
  document.getElementById('hud-aqi').textContent = m.aqi;
  document.getElementById('hud-co2').textContent = `-${m.co2Reduce}%`;
  document.getElementById('hud-badges').textContent = `${state.badges.size}/7`;

  // 更新儀表板
  document.getElementById('stat-green').textContent = `${m.greenRatio}%`;
  document.getElementById('stat-water').textContent = m.waterQuality;
  document.getElementById('stat-recycle').textContent = `${m.recycleRate}%`;
  document.getElementById('stat-forest').textContent = `${m.forestCover}%`;
  document.getElementById('stat-coral').textContent = `${m.coralHealth}%`;
  document.getElementById('stat-carbon').textContent = `${m.carbonTons}k`;

  // 即時驅動 3D 場景
  updateTreeScale(0.72 + (eco / 100) * 0.45);
  if (riverMesh) riverMesh.material.color.setHSL(0.55, 0.45 + (eco / 100) * 0.45, 0.55);
  if (oceanMesh) oceanMesh.material.color.setHSL(0.52, 0.5 + (ocean / 100) * 0.45, 0.48);
  coralMeshes.forEach(c => { c.material.emissiveIntensity = 0.05 + (m.coralHealth / 100) * 0.7; });
  if (state.weather === 'clear') scene.fog.density = 0.004 + (100 - transit) * 0.0001;
  if (batteryGlowMat) batteryGlowMat.emissiveIntensity = 0.2 + (energy / 100) * 1.1;

  drawRadarChart();
  renderSDG17Matrix();
  checkCrisisCondition();
}

function drawRadarChart() {
  const cvs = document.getElementById('radar-canvas');
  if (!cvs) return;
  const ctx = cvs.getContext('2d');
  const w = cvs.width, h = cvs.height, cx = w / 2, cy = h / 2 + 4, r = 62;
  ctx.clearRect(0, 0, w, h);
  const labels = ['潔淨能源', '綠色交通', '循環食農', '海綿綠化', '海洋保育', '空氣品質'];
  const vals = [state.metrics.greenRatio, state.policy.transit, state.metrics.recycleRate, state.metrics.forestCover, state.metrics.coralHealth, Math.min(100, 112 - state.metrics.aqi)];

  [0.33, 0.66, 1.0].forEach(lv => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      const x = cx + Math.cos(a) * r * lv, y = cy + Math.sin(a) * r * lv;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1; ctx.stroke();
  });

  ctx.beginPath();
  vals.forEach((v, i) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
    const rr = (r * Math.min(100, v)) / 100;
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(16,185,129,0.28)'; ctx.fill();
  ctx.strokeStyle = '#10b981'; ctx.lineWidth = 2.2; ctx.stroke();

  ctx.fillStyle = '#334155'; ctx.font = 'bold 11px "Noto Sans TC"'; ctx.textAlign = 'center';
  labels.forEach((lbl, i) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
    ctx.fillText(lbl, cx + Math.cos(a) * (r + 22), cy + Math.sin(a) * (r + 17) + 4);
  });
}

// SDGs 17 官方色彩矩陣
const SDG17_LIST = [
  { id: 1,  name: '消除貧窮', col: '#e5243b', zone: 'forest',   val: () => state.policy.ocean },
  { id: 2,  name: '消除飢餓', col: '#dda63a', zone: 'circular', val: () => state.metrics.foodSelfRate },
  { id: 3,  name: '健康福祉', col: '#4c9f38', zone: 'forest',   val: () => Math.min(100, 110 - state.metrics.aqi) },
  { id: 4,  name: '優質教育', col: '#c5192d', zone: 'forest',   val: () => state.policy.ocean },
  { id: 5,  name: '性別平權', col: '#ff3a21', zone: 'tower',    val: () => state.policy.ocean },
  { id: 6,  name: '淨水衛生', col: '#26bde2', zone: 'water',    val: () => state.metrics.waterQuality },
  { id: 7,  name: '潔淨能源', col: '#fcc30b', zone: 'energy',   val: () => state.metrics.greenRatio },
  { id: 8,  name: '合適工作', col: '#a21942', zone: 'circular', val: () => state.policy.recycle },
  { id: 9,  name: '創新基建', col: '#fd6925', zone: 'transit',  val: () => state.policy.transit },
  { id: 10, name: '減少不平', col: '#dd1367', zone: 'forest',   val: () => state.policy.ocean },
  { id: 11, name: '永續城鄉', col: '#fd9d24', zone: 'forest',   val: () => state.metrics.score },
  { id: 12, name: '責任消費', col: '#bf8b2e', zone: 'circular', val: () => state.metrics.recycleRate },
  { id: 13, name: '氣候行動', col: '#3f7e44', zone: 'energy',   val: () => state.metrics.co2Reduce },
  { id: 14, name: '水下生命', col: '#0a97d9', zone: 'ocean',    val: () => state.metrics.coralHealth },
  { id: 15, name: '陸域生態', col: '#56c02b', zone: 'water',    val: () => state.metrics.forestCover },
  { id: 16, name: '和平正義', col: '#00689d', zone: 'tower',    val: () => state.policy.ocean },
  { id: 17, name: '夥伴關係', col: '#19486a', zone: 'tower',    val: () => state.metrics.score }
];

function renderSDG17Matrix() {
  const grid = document.getElementById('sdg17-grid');
  if (!grid) return;
  grid.innerHTML = SDG17_LIST.map(s => `
    <button data-sdgzone="${s.zone}" class="sdg17-btn rounded-xl p-1.5 text-white font-bold text-left shadow-sm hover:scale-105 transition" style="background:${s.col}">
      <div class="flex justify-between items-center"><span>SDG ${s.id}</span><span>${s.val()}%</span></div>
      <div class="truncate mt-0.5 opacity-95">${s.name}</div>
    </button>
  `).join('');
  grid.querySelectorAll('.sdg17-btn').forEach(b => {
    b.addEventListener('click', () => {
      const z = b.dataset.sdgzone;
      flyCamera(ZONES[z].pos, ZONES[z].target);
      updateZoneButtons(z);
    });
  });
}

// 3 項突發危機挑戰
const CRISIS_DEFS = {
  flood: {
    title: '🌧️ 暴雨淹水警報',
    goalText: '請將「海綿建設」調至 ≥88% 且「海洋保護」≥82%',
    weather: 'rain',
    check: () => state.policy.eco >= 88 && state.policy.ocean >= 82
  },
  blackout: {
    title: '⚡ 夏季尖峰斷電危機',
    goalText: '請將「再生能源」調至 ≥90% 且「零碳運輸」≥80%',
    weather: 'heat',
    check: () => state.policy.energy >= 90 && state.policy.transit >= 80
  },
  heatwaste: {
    title: '🔥 廢棄物與熱島危機',
    goalText: '請將「循環回收」調至 ≥88% 且「海綿綠化」≥85%',
    weather: 'heat',
    check: () => state.policy.recycle >= 88 && state.policy.eco >= 85
  }
};

function startCrisis(key) {
  stopCrisis();
  const def = CRISIS_DEFS[key];
  state.crisis.active = key;
  state.crisis.timeLeft = 45;
  setWeather(def.weather);

  document.getElementById('crisis-title').textContent = def.title;
  document.getElementById('crisis-goal').textContent = def.goalText;
  document.getElementById('crisis-timer').textContent = '45s';
  document.getElementById('crisis-banner').classList.remove('hidden');

  // 自動打開政策面板方便操作
  setDrawer('panel-dashboard');

  state.crisis.interval = setInterval(() => {
    state.crisis.timeLeft--;
    document.getElementById('crisis-timer').textContent = `${state.crisis.timeLeft}s`;
    if (state.crisis.timeLeft <= 0) {
      stopCrisis();
      showToast('⏰', '危機挑戰時間到', '別氣餒，再試一次調整永續政策吧！');
    }
  }, 1000);
}

function checkCrisisCondition() {
  if (!state.crisis.active) return;
  const def = CRISIS_DEFS[state.crisis.active];
  if (def.check()) {
    stopCrisis();
    SoundEngine.playSuccess();
    setWeather('festival');
    showToast('🏆', '危機成功化解！', `已順利度過「${def.title}」，全城施放淨零慶典煙火！`);
  }
}

function stopCrisis() {
  if (state.crisis.interval) clearInterval(state.crisis.interval);
  state.crisis.active = null;
  document.getElementById('crisis-banner').classList.add('hidden');
}

document.querySelectorAll('.crisis-start-btn').forEach(b => b.addEventListener('click', () => startCrisis(b.dataset.crisis)));
document.getElementById('btn-crisis-abort').addEventListener('click', stopCrisis);

// 綁定 5 條政策滑桿
['energy', 'transit', 'eco', 'recycle', 'ocean'].forEach(key => {
  document.getElementById(`slider-${key}`).addEventListener('input', (e) => {
    const v = Number(e.target.value);
    state.policy[key] = v;
    document.getElementById(`val-${key}`).textContent = `${v}%`;
    recalculateSustainability();
  });
});

// =========================================================================
// 19. Raycaster 點擊互動、人物對話框與設施遙測卡
// =========================================================================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let tapStart = null;

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (!state.audioInitialized) SoundEngine.init();
  tapStart = e.isPrimary && e.button === 0 ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
});
renderer.domElement.addEventListener('pointercancel', () => { tapStart = null; });
renderer.domElement.addEventListener('pointerup', (e) => {
  const start = tapStart;
  tapStart = null;
  if (!start || e.pointerId !== start.id || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(interactables, true);
  if (hits.length > 0) {
    let obj = hits[0].object;
    while (obj && !obj.userData.type) obj = obj.parent;
    if (!obj) return;
    if (obj.userData.type === 'npc') openNpcModal(obj);
    else if (obj.userData.type === 'telemetry') openTelemetryCard(obj);
  }
});

const npcModal = document.getElementById('npc-modal');
const teleCard = document.getElementById('telemetry-card');
let currentNpcSpeech = '';

function openNpcModal(npcGroup) {
  if (compactLayout.matches) setDrawer();
  teleCard.classList.add('hidden');
  const d = npcGroup.userData.data;
  const dyn = d.dynamicComment();
  currentNpcSpeech = `${d.name}說：${d.speech}${dyn}`;

  flyCamera([d.pos[0] + 6, d.pos[1] + 5, d.pos[2] + 7], [d.pos[0], d.pos[1] + 1.2, d.pos[2]], 0.95);
  gsap.fromTo(npcGroup.position, { y: d.pos[1] }, { y: d.pos[1] + 0.45, duration: 0.25, yoyo: true, repeat: 1 });
  SoundEngine.playNpcChord();

  document.getElementById('npc-avatar').textContent = d.avatar;
  document.getElementById('npc-name').textContent = d.name;
  document.getElementById('npc-role').textContent = d.role;
  document.getElementById('npc-sdg').textContent = d.sdg;
  document.getElementById('npc-speech').textContent = d.speech;
  document.getElementById('npc-dynamic-comment').textContent = dyn;
  document.getElementById('npc-quiz-q').textContent = d.quiz.q;

  const optBox = document.getElementById('npc-quiz-options');
  const fb = document.getElementById('npc-quiz-feedback');
  optBox.innerHTML = '';
  fb.classList.add('hidden');

  d.quiz.options.forEach((opt, i) => {
    const b = document.createElement('button');
    b.className = 'text-left text-xs px-3 py-2 rounded-xl bg-white hover:bg-emerald-100 border border-slate-200 font-medium transition';
    b.textContent = `${['A', 'B', 'C'][i]}. ${opt}`;
    b.addEventListener('click', () => {
      fb.classList.remove('hidden');
      if (i === d.quiz.answer) {
        fb.className = 'text-xs font-bold mt-2 text-emerald-700';
        fb.textContent = `✅ ${d.quiz.ok}`;
        SoundEngine.playSuccess();
        if (!state.badges.has(d.id)) {
          state.badges.add(d.id);
          document.getElementById('hud-badges').textContent = `${state.badges.size}/7`;
          showToast('🏅', '永續徽章解鎖！', `已獲得「${d.name}」的永續守護徽章 (${state.badges.size}/7)`);
        }
      } else {
        fb.className = 'text-xs font-bold mt-2 text-rose-600';
        fb.textContent = '❌ 再想想看喔！提示：永續城市強調循環、節能與共生。';
        SoundEngine.playClick();
      }
    });
    optBox.appendChild(b);
  });
  npcModal.classList.remove('hidden');
}

document.getElementById('btn-npc-close').addEventListener('click', () => {
  npcModal.classList.add('hidden');
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
});
document.getElementById('btn-npc-speak').addEventListener('click', () => {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(currentNpcSpeech);
    u.lang = 'zh-TW'; u.rate = 1.05;
    window.speechSynthesis.speak(u);
  }
});

function openTelemetryCard(obj) {
  if (compactLayout.matches) setDrawer();
  npcModal.classList.add('hidden');
  const u = obj.userData;
  SoundEngine.playClick();
  document.getElementById('tele-sdg').textContent = u.sdg;
  document.getElementById('tele-title').textContent = u.title;
  document.getElementById('tele-desc').textContent = u.desc;
  document.getElementById('tele-metrics').innerHTML = u.getMetrics().map(m => `
    <div class="bg-slate-800/80 rounded-xl p-2 border border-slate-700">
      <div class="text-[10px] text-slate-400">${m.k}</div>
      <div class="text-xs font-black text-emerald-300 mt-0.5">${m.v}</div>
    </div>
  `).join('');

  const actBtn = document.getElementById('btn-tele-action');
  if (u.onAction) {
    actBtn.textContent = u.actionLabel || '✨ 觸發互動';
    actBtn.classList.remove('hidden');
    actBtn.onclick = u.onAction;
  } else {
    actBtn.classList.add('hidden');
  }
  teleCard.classList.remove('hidden');
}
document.getElementById('btn-tele-close').addEventListener('click', () => teleCard.classList.add('hidden'));

// =========================================================================
// 20. 抽屜控制、畫質切換與 Toast
// =========================================================================
const compactLayout = window.matchMedia('(max-width: 767px)');
const drawerButtons = document.querySelectorAll('.city-tools [aria-controls]');
const environmentButton = document.getElementById('btn-environment');
const environmentPanel = document.getElementById('hud-environment');

function setDrawer(openId) {
  drawerButtons.forEach(button => {
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    const open = panel.id === openId;
    panel.classList.toggle('hidden', !open);
    button.setAttribute('aria-expanded', open);
  });
  if (openId && compactLayout.matches) {
    npcModal.classList.add('hidden');
    teleCard.classList.add('hidden');
  }
}

drawerButtons.forEach(button => button.addEventListener('click', () => {
  SoundEngine.playClick();
  const openId = button.getAttribute('aria-expanded') === 'true' ? undefined : button.getAttribute('aria-controls');
  setDrawer(openId);
}));
document.querySelectorAll('.close-drawer').forEach(button => button.addEventListener('click', () => {
  document.querySelector('.city-tools [aria-expanded="true"]')?.focus();
  setDrawer();
}));

environmentButton.addEventListener('click', () => {
  const expanded = environmentButton.getAttribute('aria-expanded') === 'true';
  environmentButton.setAttribute('aria-expanded', !expanded);
});
document.addEventListener('click', event => {
  if (!environmentButton.contains(event.target) && !environmentPanel.contains(event.target)) {
    environmentButton.setAttribute('aria-expanded', 'false');
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && environmentButton.getAttribute('aria-expanded') === 'true') {
    environmentButton.setAttribute('aria-expanded', 'false');
    environmentButton.focus();
  }
});
compactLayout.addEventListener('change', event => {
  environmentButton.setAttribute('aria-expanded', 'false');
  if (event.matches && document.querySelector('.city-card:not(.hidden)')) setDrawer();
});

document.getElementById('btn-audio').addEventListener('click', () => SoundEngine.toggle());
document.getElementById('slider-volume').addEventListener('input', (e) => SoundEngine.setVolume(Number(e.target.value) / 100));

function applyRenderQuality() {
  renderer.shadowMap.enabled = state.highQuality;
  renderer.setPixelRatio(state.highQuality ? Math.min(window.devicePixelRatio, 2) : 1);
  document.getElementById('quality-label').textContent = state.highQuality ? '✨ 高畫質' : '⚡ 精簡效能';
}

document.getElementById('btn-quality').addEventListener('click', () => {
  state.highQuality = !state.highQuality;
  applyRenderQuality();
  SoundEngine.playClick();
});

function showToast(icon, title, msg) {
  document.getElementById('toast-icon').textContent = icon;
  document.getElementById('toast-title').textContent = title;
  document.getElementById('toast-text').textContent = msg;
  const box = document.getElementById('toast-box');
  box.classList.remove('opacity-0', '-translate-y-4');
  setTimeout(() => box.classList.add('opacity-0', '-translate-y-4'), 3400);
}

// =========================================================================
// 21. 主動畫迴圈（60 FPS 流暢渲染）
// =========================================================================
const clock = new THREE.Clock();
let lastScreenUpdate = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = state.paused ? 0 : Math.min(clock.getDelta(), 0.05);
  const t = clock.getElapsedTime();

  if (!state.paused) {
    // 1. 地下共同管溝脈衝光點
    pulseDots.forEach(d => {
      d.position.x += dt * d.userData.speed;
      if (d.position.x > d.userData.maxX) d.position.x = d.userData.minX;
    });

    // 2. 雲朵與太陽能飛船巡航
    clouds.forEach(c => {
      c.userData.angle += dt * c.userData.speed;
      c.position.set(Math.cos(c.userData.angle) * c.userData.radius, c.userData.y, Math.sin(c.userData.angle) * c.userData.radius);
    });
    if (airshipGroup) {
      const a = t * 0.14;
      airshipGroup.position.set(Math.cos(a) * 21, 16.5 + Math.sin(t * 1.2) * 0.4, Math.sin(a) * 21);
      airshipGroup.rotation.y = -a;
    }

    // 3. 風機、追日太陽能與地熱蒸氣
    const windSpd = 0.8 + (state.policy.energy / 100) * 2.8;
    windRotors.forEach(r => { r.rotation.z -= dt * windSpd; });
    const sunTilt = state.timeOfDay === 'morning' ? 0.55 : state.timeOfDay === 'sunset' ? -0.4 : 0.25;
    solarPanels.forEach(p => { p.rotation.x += (sunTilt - p.rotation.x) * dt * 2; });
    steamParticles.forEach(s => {
      s.position.y += dt * s.userData.speed;
      if (s.position.y > 6.5) s.position.y = s.userData.baseY;
    });

    // 4. 水車、河道波紋、魚群、白鷺鷥
    if (waterWheel) waterWheel.rotation.z -= dt * 1.4;
    if (riverMesh) {
      const pos = riverMesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setY(i, Math.sin(pos.getX(i) * 0.6 + t * 2.4) * 0.05);
      pos.needsUpdate = true;
    }
    fishList.forEach(f => {
      f.position.x += dt * f.userData.speed;
      if (f.position.x > 10) f.position.x = -16;
      f.position.z = f.userData.baseZ + Math.sin(t * 3 + f.userData.phase) * 0.25;
    });
    birds.forEach(b => {
      const u = b.userData;
      u.angle += dt * 0.4;
      b.position.set(Math.cos(u.angle) * u.radius, u.height + Math.sin(t * 2 + u.angle) * 0.35, Math.sin(u.angle) * u.radius);
      b.rotation.y = -u.angle;
      const fl = Math.sin(t * 11 + u.angle) * 0.45;
      u.wL.rotation.z = fl; u.wR.rotation.z = -fl;
    });

    // 5. 潮汐渦輪與太陽能淨海船
    if (tidalTurbine) tidalTurbine.rotation.z -= dt * 2.2;
    if (cleanShip) {
      const sa = t * 0.45;
      cleanShip.position.set(14.5 + Math.cos(sa) * 2.1, 0.22 + Math.sin(t * 3) * 0.03, 7.5 + Math.sin(sa) * 2.8);
      cleanShip.rotation.y = -sa;
    }

    // 6. 輕軌、巴士、單車騎士、無人機
    if (trainCurve && trainCars.length === 3) {
      if (trainStopTimer > 0) trainStopTimer -= dt;
      else {
        const spd = 0.026 + (state.policy.transit / 100) * 0.042;
        const prevP = trainProgress;
        trainProgress = (trainProgress + dt * spd) % 1;
        if (prevP < 0.125 && trainProgress >= 0.125) trainStopTimer = 1.5;
      }
      trainCars.forEach((car, idx) => {
        const p = (trainProgress - idx * 0.02 + 1) % 1;
        car.position.copy(trainCurve.getPointAt(p));
        car.lookAt(trainCurve.getPointAt((p + 0.005) % 1));
      });
    }
    if (shuttleBus) {
      busProgress = (busProgress + dt * (0.04 + state.policy.transit * 0.0005)) % 4;
      let bx = 0, bz = 0, rot = 0;
      if (busProgress < 1) { bx = -12 + busProgress * 22; bz = 2.2; rot = Math.PI / 2; }
      else if (busProgress < 2) { bx = 10; bz = 2.2 - (busProgress - 1) * 12.7; rot = Math.PI; }
      else if (busProgress < 3) { bx = 10 - (busProgress - 2) * 22; bz = -10.5; rot = -Math.PI / 2; }
      else { bx = -12; bz = -10.5 + (busProgress - 3) * 12.7; rot = 0; }
      shuttleBus.position.set(bx, 0.08, bz);
      shuttleBus.rotation.y = rot;
    }
    cyclistList.forEach(c => {
      c.userData.progress = (c.userData.progress + dt * (0.08 + state.policy.transit * 0.001)) % 1;
      const x = c.userData.dir > 0 ? -10 + c.userData.progress * 18 : 8 - c.userData.progress * 18;
      c.position.set(x, 0.08, c.userData.laneZ);
      c.rotation.y = c.userData.dir > 0 ? 0 : Math.PI;
    });
    if (droneGroup) {
      droneGroup.position.set(Math.sin(t * 0.42) * 12, 10.2 + Math.sin(t * 2) * 0.35, Math.sin(t * 0.84) * 7.5);
      droneGroup.rotation.y = Math.cos(t * 0.42) * 0.4;
      droneRotors.forEach(p => { p.rotation.y += dt * 28; });
    }

    // 7. 回收輸送帶、雙機械臂、水耕補光燈與 SDGs 17 色光環
    const recSpd = 0.7 + (state.policy.recycle / 100) * 1.4;
    conveyorItems.forEach(b => { b.position.x += dt * recSpd; if (b.position.x > 0) b.position.x = -3.8; });
    if (robotArm1 && robotArm2) {
      robotArm1.rotation.y = Math.sin(t * recSpd * 1.5) * 0.8;
      robotArm2.rotation.y = -Math.sin(t * recSpd * 1.5) * 0.8;
    }
    if (growLightMat) {
      growLightMat.emissiveIntensity = (state.timeOfDay === 'night' || state.greenhouseGrowLightForce) ? 1.4 : 0.2;
    }
    if (sdgHaloGroup) sdgHaloGroup.rotation.y += dt * 0.65;

    // 8. 人物待機動畫
    npcObjects.forEach(npc => {
      const u = npc.userData;
      u.marker.rotation.y = t * 1.8 + u.phase;
      u.marker.position.y = 2.05 + Math.sin(t * 3 + u.phase) * 0.1;
      u.armR.rotation.z = -0.4 + Math.sin(t * 4 + u.phase) * 0.25;
    });

    // 9. 螢火蟲、雨滴與煙火粒子
    if (fireflyMesh && fireflyMesh.visible) {
      fireflyData.forEach((f, i) => {
        fireflyDummy.position.set(f.bx + Math.sin(t * 1.5 + f.phase) * 0.8, f.by + Math.sin(t * 2.2 + f.phase) * 0.35, f.bz + Math.cos(t * 1.3 + f.phase) * 0.8);
        fireflyDummy.updateMatrix();
        fireflyMesh.setMatrixAt(i, fireflyDummy.matrix);
      });
      fireflyMesh.instanceMatrix.needsUpdate = true;
    }
    if (rainInst.visible) {
      rainData.forEach((r, i) => {
        r.y -= dt * r.s;
        if (r.y < 0) r.y = 22;
        rainDummy.position.set(r.x, r.y, r.z);
        rainDummy.updateMatrix();
        rainInst.setMatrixAt(i, rainDummy.matrix);
      });
      rainInst.instanceMatrix.needsUpdate = true;
    }
    if (fwInst.visible) {
      fwData.forEach((p, i) => {
        p.life -= dt;
        if (p.life <= 0) respawnFirework(p);
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.vy -= 4.2 * dt;
        fwDummy.position.set(p.x, p.y, p.z);
        const sc = Math.max(0.01, p.life);
        fwDummy.scale.set(sc, sc, sc);
        fwDummy.updateMatrix();
        fwInst.setMatrixAt(i, fwDummy.matrix);
      });
      fwInst.instanceMatrix.needsUpdate = true;
    }

    // 10. 多元鏡頭模式更新
    if (state.camMode === 'train' && trainCars[0]) {
      const tp = trainCars[0].position;
      camera.position.lerp(new THREE.Vector3(tp.x + 6, tp.y + 4.5, tp.z + 6), 0.06);
      controls.target.lerp(tp, 0.1);
    } else if (state.camMode === 'drone' && droneGroup) {
      const dp = droneGroup.position;
      camera.position.lerp(new THREE.Vector3(dp.x + 5, dp.y + 3.5, dp.z + 5), 0.06);
      controls.target.lerp(new THREE.Vector3(dp.x, 1.5, dp.z), 0.08);
    } else if (state.camMode === 'orbit') {
      const a = t * 0.16;
      camera.position.lerp(new THREE.Vector3(Math.cos(a) * 42, 24, Math.sin(a) * 42), 0.03);
      controls.target.lerp(DEFAULT_TARGET, 0.05);
    }

    // 11. 每 0.5 秒刷新 6 座 3D 場內螢幕
    if (t - lastScreenUpdate > 0.5) {
      screenCanvases.forEach(sc => { sc.draw(sc.ctx); sc.tex.needsUpdate = true; });
      lastScreenUpdate = t;
    }
  }

  controls.update();
  renderer.render(scene, camera);
}

function resizeScene() {
  const width = container.clientWidth;
  const height = container.clientHeight;
  if (!width || !height) return;
  camera.aspect = width / height;
  // 直向畫面維持足夠的水平視野，讓城市全景仍可辨識。
  const halfFov = THREE.MathUtils.degToRad(BASE_CAMERA_FOV / 2);
  const aspectCorrection = Math.min(1, camera.aspect * 0.9);
  camera.fov = Math.min(90, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(halfFov) / aspectCorrection)));
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}
new ResizeObserver(resizeScene).observe(container);

window.addEventListener('load', () => {
  recalculateSustainability();
  screenCanvases.forEach(sc => { sc.draw(sc.ctx); sc.tex.needsUpdate = true; });
  animate();
  const bar = document.getElementById('loading-bar');
  const scr = document.getElementById('loading-screen');
  if (bar) bar.style.width = '100%';
  setTimeout(() => {
    if (scr) { scr.style.opacity = '0'; setTimeout(() => scr.remove(), 700); }
  }, 400);
}, { once: true });
