
(() => {
  "use strict";

  const $ = (selector, parent = document) =>
    parent.querySelector(selector);

  const $$ = (selector, parent = document) =>
    [...parent.querySelectorAll(selector)];

  const root = document.documentElement;
  const body = document.body;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  let activeZone = null;
  let currentStep = -1;
  let autoplayTimer = null;
  let vehicleAnimation = null;

  let cameraScale = 1;
  let cameraX = 0;
  let cameraY = 0;

  let audioContext = null;
  let activeSounds = [];
  let narrationRequestId = 0;

  const narrationAudio = new Audio();
  narrationAudio.preload = "auto";
  narrationAudio.playsInline = true;

  const splash = $("#appSplash");
  const welcome = $("#welcomeScreen");
  const shell = $("#appShell");

  const map = $("#simulationMap");
  const mapStage = $("#mapStage");

  const statusBadge = $("#statusBadge");
  const statusRegion = $("#statusRegion");
  const statusDesc = $("#statusDesc");

  const stepLabel = $("#simulationStepLabel");
  const stepCount = $("#simulationStepCount");
  const progressBar = $("#simulationProgressBar");

  const previousButton = $("#previousStepBtn");
  const nextButton = $("#nextStepBtn");
  const autoButton = $("#autoPlayBtn");
  const resetButton = $("#resetSimBtn");

  const TOTAL_STEPS = 6;

  /* =========================================
     DATA ZONA KEBAKARAN
  ========================================= */

  const zones = {
    A: {
      name: "Kawasan Hutan Zona A",
      x: 25,
      y: 27,
      route: [
        [88, 78],
        [80, 70],
        [70, 62],
        [60, 54],
        [50, 47],
        [40, 40],
        [32, 33],
        [25, 27]
      ],
      origins: {
        hamlet: [14, 46],
        village: [48, 12],
        district: [15, 12]
      }
    },

    B: {
      name: "Kawasan Hutan Zona B",
      x: 73,
      y: 28,
      route: [
        [88, 78],
        [90, 68],
        [89, 58],
        [86, 48],
        [82, 40],
        [78, 34],
        [73, 28]
      ],
      origins: {
        hamlet: [86, 46],
        village: [48, 12],
        district: [15, 12]
      }
    },

    C: {
      name: "Kawasan Hutan Zona C",
      x: 50,
      y: 72,
      route: [
        [88, 78],
        [78, 77],
        [68, 76],
        [60, 74],
        [50, 72]
      ],
      origins: {
        hamlet: [48, 87],
        village: [48, 12],
        district: [15, 12]
      }
    }
  };

  const steps = [
    {
      title: "Titik Kebakaran",
      badge: "Kebakaran terdeteksi",
      description:
        "Api muncul di kawasan hutan, kemudian membesar secara bertahap. Respons gugus menyesuaikan luas dan jenis kebakaran. Yang kecil bisa ditangani gugus dulu sesuai pelatihan, sedangkan yang besar, misalnya rumah, lahan luas, listrik, atau B3, tetap dilaporkan ke pemadam.",

      narration:
        "Tahap pertama, titik kebakaran. Api muncul di kawasan hutan, kemudian membesar secara bertahap. Respons gugus menyesuaikan luas dan jenis kebakaran. Yang kecil bisa ditangani gugus dulu sesuai pelatihan, sedangkan yang besar, misalnya rumah, lahan luas, listrik, atau B tiga, tetap dilaporkan ke pemadam.",

      duration: 15000,
      sound: "alert"
    },

    {
      title: "Respons Gugus Dusun",
      badge: "Gugus dusun bergerak",
      description:
        "Gugus dusun terdekat bergerak menuju titik kebakaran sebagai respons pertama dan membantu penanganan awal.",

      narration:
        "Tahap kedua, respons gugus dusun. Gugus dusun terdekat bergerak menuju titik kebakaran sebagai respons pertama dan membantu penanganan awal.",

      duration: 16000,
      sound: "radio"
    },

    {
      title: "Dukungan Gugus Desa",
      badge: "Gugus desa bergerak",
      description:
        "Gugus desa bergerak setelahnya untuk membantu koordinasi dan memberikan dukungan lapangan.",

      narration:
        "Tahap ketiga, dukungan gugus desa. Gugus desa bergerak setelah gugus dusun untuk membantu koordinasi dan memberikan dukungan lapangan.",

      duration: 17000,
      sound: "radio"
    },

    {
      title: "Koordinasi Gugus Kecamatan",
      badge: "Koordinasi kecamatan aktif",
      description:
        "Gugus kecamatan aktif mendukung koordinasi, sterilisasi area, dan mencari sumber air selagi pemadam menuju lokasi.",

      narration:
        "Tahap keempat, koordinasi gugus kecamatan. Gugus kecamatan aktif mendukung koordinasi, sterilisasi area, dan mencari sumber air selagi pemadam menuju lokasi.",

      duration: 19000,
      sound: "siren"
    },

    {
      title: "Kedatangan Damkar",
      badge: "Damkar tiba di lokasi",
      description:
        "Kendaraan pemadam kebakaran tiba di titik kejadian dan mengambil alih komando setelah tiba. Gugus tetap memberikan dukungan sesuai kebutuhan dan arahan petugas.",

      narration:
        "Tahap kelima, kedatangan Damkar. Pemadam kebakaran tiba di lokasi dan mengambil alih komando setelah tiba. Gugus tetap membantu sesuai kebutuhan dan arahan petugas.",

      duration: 20000,
      sound: "water"
    },

    {
      title: "Penanganan Lanjutan",
      badge: "Penanganan lanjutan",
      description:
        "Gugus membantu proses evakuasi, pendataan penyebab kebakaran, dan rehabilitasi korban sebagai bagian dari penanganan lanjutan.",

      narration:
        "Tahap keenam, penanganan lanjutan. Gugus membantu evakuasi, pendataan penyebab kebakaran, dan rehabilitasi korban.",

      duration: 17000,
      sound: "complete"
    }
  ];

  /* =========================================
     THEME
  ========================================= */

  function setTheme(theme) {
    if (!["day", "sunset", "night"].includes(theme)) return;

    root.dataset.theme = theme;
    body.dataset.theme = theme;

    $$("[data-theme-set]").forEach(button => {
      const active = button.dataset.themeSet === theme;

      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });

    const meta = $('meta[name="theme-color"]');

    if (meta) {
      meta.content = {
        day: "#e9eee9",
        sunset: "#241b1b",
        night: "#080f1d"
      }[theme];
    }
  }

  $$("[data-theme-set]").forEach(button => {
    button.addEventListener("click", () => {
      setTheme(button.dataset.themeSet);
    });
  });

  /* =========================================
     NAVIGATION
  ========================================= */

  function switchView(name) {
    const target = $("#view-" + name);

    if (!target) return;

    $$(".app-view").forEach(view => {
      view.classList.toggle("is-active", view === target);
    });

    $$("[data-view-target]").forEach(button => {
      const active = button.dataset.viewTarget === name;

      button.classList.toggle("is-active", active);
      button.setAttribute(
        "aria-current",
        active ? "page" : "false"
      );
    });

    if (name !== "simulasi") {
      resetSimulation();
    }

    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? "auto" : "smooth"
    });
  }

  $$("[data-view-target]").forEach(button => {
    button.addEventListener("click", () => {
      switchView(button.dataset.viewTarget);
    });
  });

  $("#enterAppBtn")?.addEventListener("click", () => {
    splash?.classList.add("is-hidden");
    welcome?.classList.add("is-visible");
    welcome?.setAttribute("aria-hidden", "false");
  });

  $("#enterProgramBtn")?.addEventListener("click", () => {
    splash?.classList.add("is-hidden");
    welcome?.classList.add("is-visible");
    welcome?.setAttribute("aria-hidden", "false");

    setTimeout(() => switchView("tentang"), 100);
  });

  $("#startSagaraBtn")?.addEventListener("click", () => {
    splash?.classList.add("is-hidden");

    welcome?.classList.remove("is-visible");
    welcome?.setAttribute("aria-hidden", "true");

    if (shell) shell.style.display = "flex";

    body.classList.remove("splash-open");

    switchView("beranda");
  });

  $("#backToSplashBtn")?.addEventListener("click", () => {
    welcome?.classList.remove("is-visible");
    welcome?.setAttribute("aria-hidden", "true");

    splash?.classList.remove("is-hidden");
  });

  $("#openSplashBtn")?.addEventListener("click", () => {
    if (shell) shell.style.display = "none";

    splash?.classList.remove("is-hidden");
    body.classList.add("splash-open");
  });

  /* =========================================
     AUDIO ENGINE
  ========================================= */

  function initializeAudio() {
    if (!audioContext) {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioContextClass) return false;

      audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    return true;
  }

  function tone(
    frequency,
    duration,
    volume = 0.035,
    type = "sine"
  ) {
    if (!initializeAudio()) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(
      volume,
      audioContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);

    activeSounds.push(oscillator);
  }

  function createNoise(
    volume = 0.025,
    filterFrequency = 1200
  ) {
    if (!initializeAudio()) return null;

    const length = audioContext.sampleRate * 2;

    const buffer = audioContext.createBuffer(
      1,
      length,
      audioContext.sampleRate
    );

    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();

    source.buffer = buffer;
    source.loop = true;

    filter.type = "lowpass";
    filter.frequency.value = filterFrequency;

    gain.gain.value = volume;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(audioContext.destination);

    source.start();

    activeSounds.push(source);

    return source;
  }

  function stopSounds() {
    activeSounds.forEach(sound => {
      try {
        clearInterval(sound);

        if (typeof sound.stop === "function") {
          sound.stop();
        }
      } catch (_) {
        // Suara sudah berhenti.
      }
    });

    activeSounds = [];
  }

  function stopNarration() {
    narrationRequestId++;

    narrationAudio.pause();
    narrationAudio.onended = null;
    narrationAudio.onerror = null;

    try {
      narrationAudio.currentTime = 0;
    } catch (_) {
      // Audio belum memiliki metadata.
    }
  }

  function stopAudio() {
    stopSounds();
    stopNarration();
  }

  function playSound(type) {
    stopSounds();

    if (!initializeAudio()) return;

    if (type === "alert") {
      tone(880, 0.35, 0.045);

      setTimeout(() => tone(660, 0.4, 0.035), 400);
    }

    if (type === "radio") {
      tone(420, 0.13, 0.025, "square");

      setTimeout(() => {
        tone(620, 0.12, 0.025, "square");
      }, 220);

      setTimeout(() => {
        tone(480, 0.1, 0.018, "square");
      }, 400);
    }

    if (type === "siren") {
      let high = false;

      const timer = setInterval(() => {
        high = !high;

        tone(
          high ? 920 : 620,
          0.48,
          0.035,
          "sawtooth"
        );
      }, 550);

      activeSounds.push(timer);
    }

    if (type === "water") {
      createNoise(0.035, 1800);

      let count = 0;

      const timer = setInterval(() => {
        tone(
          150 + Math.random() * 70,
          0.25,
          0.009,
          "sine"
        );

        count++;

        if (count >= 28) {
          clearInterval(timer);
        }
      }, 600);

      activeSounds.push(timer);
    }

    if (type === "complete") {
      tone(523, 0.35, 0.035);

      setTimeout(() => tone(659, 0.35, 0.035), 300);
      setTimeout(() => tone(784, 0.55, 0.035), 600);
    }
  }

  /* =========================================
     NARASI MP3
  ========================================= */

  function playNarration(stepIndex, onComplete = null) {
    const step = steps[stepIndex];

    if (!step) {
      if (typeof onComplete === "function") onComplete();
      return;
    }

    const requestId = ++narrationRequestId;
    let completed = false;

    const finish = () => {
      if (completed || requestId !== narrationRequestId) return;

      completed = true;

      narrationAudio.onended = null;
      narrationAudio.onerror = null;

      if (typeof onComplete === "function") {
        onComplete();
      }
    };

    narrationAudio.pause();
    narrationAudio.onended = finish;

    narrationAudio.onerror = () => {
      console.error(
        `Narasi tahap ${stepIndex + 1} gagal dimuat. Periksa file Audio/Narasi-${stepIndex + 1}.mp3 dan huruf besar-kecil nama folder/file.`
      );

      finish();
    };

    narrationAudio.src = new URL(
      `Audio/Narasi-${stepIndex + 1}.mp3`,
      document.baseURI
    ).href;

    narrationAudio.load();

    const playPromise = narrationAudio.play();

    if (
      playPromise &&
      typeof playPromise.catch === "function"
    ) {
      playPromise.catch(error => {
        if (requestId !== narrationRequestId) return;

        console.error(
          `Narasi tahap ${stepIndex + 1} tidak dapat diputar:`,
          error
        );

        finish();
      });
    }
  }

  /* =========================================
     BUILD MAP
  ========================================= */

  function buildMap() {
    if (!mapStage) return;

    mapStage.innerHTML = `
      <div class="iso-world">

        <div class="iso-ground"></div>

        <div class="iso-road road-east-west"></div>
        <div class="iso-road road-north-south"></div>
        <div class="iso-road road-diagonal-one"></div>
        <div class="iso-road road-diagonal-two"></div>

        <div class="iso-green green-one"></div>
        <div class="iso-green green-two"></div>
        <div class="iso-green green-three"></div>
        <div class="iso-green green-four"></div>

        <div class="iso-neighborhood neighborhood-a">
          <span>PERMUKIMAN DUSUN A</span>
        </div>

        <div class="iso-neighborhood neighborhood-b">
          <span>PERMUKIMAN DUSUN B</span>
        </div>

        <div class="iso-neighborhood neighborhood-c">
          <span>PERMUKIMAN DUSUN C</span>
        </div>

        ${Array.from({ length: 18 }, (_, i) => `
          <div class="iso-house house-${i + 1}">
            <div class="house-shadow"></div>
            <div class="house-body"></div>
            <div class="house-roof"></div>
          </div>
        `).join("")}

        ${Array.from({ length: 12 }, (_, i) => `
          <div class="iso-tree tree-${i + 1}">
            <span></span>
          </div>
        `).join("")}

        <div class="iso-building station-building">
          <div class="building-roof"></div>
          <div class="building-body"></div>
          <span>POS PEMADAM KEBAKARAN</span>
        </div>

        <div class="iso-building village-building">
          <div class="building-roof"></div>
          <div class="building-body"></div>
          <span>PUSAT KOORDINASI DESA</span>
        </div>

        <div class="iso-water water-one"><span></span></div>
        <div class="iso-water water-two"><span></span></div>

        <div
          class="iso-coordination coord-district"
          data-network="district"
        >
          <span>KOORDINATOR KECAMATAN</span>
        </div>

        <div
          class="iso-coordination coord-village"
          data-network="village"
        >
          <span>GUGUS RELAWAN DESA</span>
        </div>

        <div class="iso-relay relay-one" data-network="hamlet">
          RELAWAN DUSUN A
        </div>

        <div class="iso-relay relay-two" data-network="hamlet">
          RELAWAN DUSUN B
        </div>

        <div class="iso-relay relay-three" data-network="hamlet">
          RELAWAN DUSUN C
        </div>

        <div
          id="unitHamlet"
          class="sagara-response-unit"
          aria-label="Pergerakan Gugus Dusun"
          style="
            position:absolute;
            left:0;
            top:0;
            z-index:35;
            display:none;
            width:34px;
            height:34px;
            border-radius:50%;
            background:#2d9b70;
            border:2px solid #eafff5;
            color:white;
            font-size:12px;
            font-weight:800;
            align-items:center;
            justify-content:center;
            transform:translate(-50%,-50%);
            box-shadow:0 3px 12px #0008;
          "
        >
          D
          <span style="
            position:absolute;
            top:35px;
            left:50%;
            transform:translateX(-50%);
            white-space:nowrap;
            background:#10251f;
            color:white;
            padding:4px 7px;
            border-radius:4px;
            font-size:8px;
            font-weight:700;
          ">
            GUGUS DUSUN
          </span>
        </div>

        <div
          id="unitVillage"
          class="sagara-response-unit"
          aria-label="Pergerakan Gugus Desa"
          style="
            position:absolute;
            left:0;
            top:0;
            z-index:36;
            display:none;
            width:34px;
            height:34px;
            border-radius:50%;
            background:#347fc1;
            border:2px solid #eaf5ff;
            color:white;
            font-size:12px;
            font-weight:800;
            align-items:center;
            justify-content:center;
            transform:translate(-50%,-50%);
            box-shadow:0 3px 12px #0008;
          "
        >
          D
          <span style="
            position:absolute;
            top:35px;
            left:50%;
            transform:translateX(-50%);
            white-space:nowrap;
            background:#14263a;
            color:white;
            padding:4px 7px;
            border-radius:4px;
            font-size:8px;
            font-weight:700;
          ">
            GUGUS DESA
          </span>
        </div>

        <div
          id="unitDistrict"
          class="sagara-response-unit"
          aria-label="Pergerakan Gugus Kecamatan"
          style="
            position:absolute;
            left:0;
            top:0;
            z-index:37;
            display:none;
            width:34px;
            height:34px;
            border-radius:50%;
            background:#bd8b42;
            border:2px solid #fff3d9;
            color:white;
            font-size:12px;
            font-weight:800;
            align-items:center;
            justify-content:center;
            transform:translate(-50%,-50%);
            box-shadow:0 3px 12px #0008;
          "
        >
          K
          <span style="
            position:absolute;
            top:35px;
            left:50%;
            transform:translateX(-50%);
            white-space:nowrap;
            background:#382b18;
            color:white;
            padding:4px 7px;
            border-radius:4px;
            font-size:8px;
            font-weight:700;
          ">
            GUGUS KECAMATAN
          </span>
        </div>

        <div class="iso-fire" id="isoFire">
          <span class="fire-smoke"></span>
          <span class="fire-flame"></span>
        </div>

        <div class="iso-water-stream" id="isoWater"></div>

        <div class="iso-route" id="isoRoute"></div>

        <svg
          class="vehicle-route-svg"
          id="vehicleRouteSvg"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          style="
            position:absolute;
            inset:0;
            width:100%;
            height:100%;
            z-index:24;
            overflow:visible;
            pointer-events:none;
          "
        >
          <polyline
            id="routeHamlet"
            points=""
            fill="none"
            stroke="#2d9b70"
            stroke-width="1.3"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-dasharray="2 2"
          />

          <polyline
            id="routeVillage"
            points=""
            fill="none"
            stroke="#347fc1"
            stroke-width="1.3"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-dasharray="2 2"
          />

          <polyline
            id="routeDistrict"
            points=""
            fill="none"
            stroke="#bd8b42"
            stroke-width="1.3"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-dasharray="2 2"
          />

          <polyline
            id="vehicleRouteLine"
            points=""
            fill="none"
            stroke="#f4c47f"
            stroke-width="1.2"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-dasharray="2 2"
          />
        </svg>

        <button class="zone-pin pin-a" type="button" data-zone="A">
          <span class="pin-dot"></span>
          ZONA A
        </button>

        <button class="zone-pin pin-b" type="button" data-zone="B">
          <span class="pin-dot"></span>
          ZONA B
        </button>

        <button class="zone-pin pin-c" type="button" data-zone="C">
          <span class="pin-dot"></span>
          ZONA C
        </button>

        <div
          class="iso-truck truck-one"
          id="isoTruckOne"
          aria-label="Mobil pemadam kebakaran utama"
        >
          <span class="truck-tank"></span>
          <span class="truck-cabin"></span>
          <span class="truck-wheel wheel-one"></span>
          <span class="truck-wheel wheel-two"></span>
        </div>

        <div
          class="iso-truck truck-two"
          id="isoTruckTwo"
          aria-label="Mobil pendukung pemadam kebakaran"
        >
          <span class="truck-tank"></span>
          <span class="truck-cabin"></span>
          <span class="truck-wheel wheel-one"></span>
          <span class="truck-wheel wheel-two"></span>
        </div>

        <div class="iso-event-label" id="isoEventLabel">
          Pilih lokasi kejadian
        </div>

      </div>
    `;

    mapStage.classList.add("iso-map-stage");

    mapStage.querySelectorAll("[data-zone]").forEach(button => {
      button.addEventListener("click", () => {
        initializeAudio();
        selectZone(button.dataset.zone);
      });
    });
  }

  buildMap();

  /* =========================================
     MAP CAMERA
  ========================================= */

  function applyCamera() {
    const world = $(".iso-world", mapStage);

    if (!world) return;

    world.style.transform =
      `translate(${cameraX}px, ${cameraY}px) scale(${cameraScale})`;
  }

  function resetCamera() {
    cameraScale = 1;
    cameraX = 0;
    cameraY = 0;

    applyCamera();
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  $("#zoomInBtn")?.addEventListener("click", () => {
    cameraScale = clamp(cameraScale + 0.15, 1, 2.1);
    applyCamera();
  });

  $("#zoomOutBtn")?.addEventListener("click", () => {
    cameraScale = clamp(cameraScale - 0.15, 1, 2.1);
    applyCamera();
  });

  $("#resetCameraBtn")?.addEventListener("click", resetCamera);

  /* =========================================
     MAP POSITION AND ROUTE
  ========================================= */

  function position(element, x, y) {
    if (!element) return;

    element.style.left = x + "%";
    element.style.top = y + "%";
  }

  function moveTruck(truck, point, angle = 0, offset = 0) {
    if (!truck) return;

    const x = point[0] + offset;
    const y = point[1] + offset * 0.45;

    truck.style.left = x + "%";
    truck.style.top = y + "%";

    truck.style.transform =
      `translate(-50%, -50%) rotate(${angle}deg)`;
  }

  function moveUnit(unit, point) {
    if (!unit) return;

    unit.style.left = point[0] + "%";
    unit.style.top = point[1] + "%";
  }

  function renderRoute(route) {
    const line = $("#vehicleRouteLine");

    if (!line || !route) return;

    line.setAttribute(
      "points",
      route.map(point => point.join(",")).join(" ")
    );
  }

  function renderVolunteerRoute(id, route) {
    const line = $("#" + id);

    if (!line || !route) return;

    line.setAttribute(
      "points",
      route.map(point => point.join(",")).join(" ")
    );
  }

  function interpolateRoute(route, progress) {
    if (!route || route.length < 2) return [0, 0];

    if (progress <= 0) return route[0];
    if (progress >= 1) return route[route.length - 1];

    const segments = route.length - 1;
    const scaled = progress * segments;
    const index = Math.min(
      Math.floor(scaled),
      segments - 1
    );

    const local = scaled - index;

    const start = route[index];
    const end = route[index + 1];

    return [
      start[0] + (end[0] - start[0]) * local,
      start[1] + (end[1] - start[1]) * local
    ];
  }

  function routeAngle(route, progress) {
    const p1 = interpolateRoute(route, progress);

    const p2 = interpolateRoute(
      route,
      Math.min(1, progress + 0.01)
    );

    return Math.atan2(
      p2[1] - p1[1],
      p2[0] - p1[0]
    ) * 180 / Math.PI;
  }

  function makeVolunteerRoute(start, end, bend = 0) {
    const middleX = (start[0] + end[0]) / 2 + bend;
    const middleY = (start[1] + end[1]) / 2;

    return [
      start,
      [middleX, start[1]],
      [middleX, middleY],
      [end[0], middleY],
      end
    ];
  }

  function getVolunteerTargets(selected) {
    const fireX = selected.x;
    const fireY = selected.y;

    return {
      hamlet: [
        clamp(fireX - 7, 8, 92),
        clamp(fireY + 9, 10, 88)
      ],

      village: [
        clamp(fireX + 8, 8, 92),
        clamp(fireY + 8, 10, 88)
      ],

      district: [
        clamp(fireX + 12, 8, 92),
        clamp(fireY - 10, 10, 88)
      ]
    };
  }

  /* =========================================
     ANIMATION ENGINE
  ========================================= */

  function cancelVehicleAnimation() {
    if (vehicleAnimation !== null) {
      cancelAnimationFrame(vehicleAnimation);
      vehicleAnimation = null;
    }
  }

  function runMovement(tasks) {
    cancelVehicleAnimation();

    if (!tasks.length) return;

    if (reducedMotion) {
      tasks.forEach(task => {
        const point = task.route[task.route.length - 1];

        if (task.type === "truck") {
          moveTruck(
            task.element,
            point,
            routeAngle(task.route, 1),
            task.offset || 0
          );
        } else {
          moveUnit(task.element, point);
        }
      });

      return;
    }

    const startTime = performance.now();

    function animate(now) {
      let unfinished = false;

      tasks.forEach(task => {
        const elapsed = now - startTime - (task.delay || 0);

        if (elapsed < 0) {
          unfinished = true;
          return;
        }

        const progress = clamp(
          elapsed / task.duration,
          0,
          1
        );

        const eased = 1 - Math.pow(1 - progress, 2);

        const point = interpolateRoute(task.route, eased);

        if (task.type === "truck") {
          moveTruck(
            task.element,
            point,
            routeAngle(task.route, eased),
            task.offset || 0
          );
        } else {
          moveUnit(task.element, point);
        }

        if (progress < 1) {
          unfinished = true;
        }
      });

      if (unfinished) {
        vehicleAnimation = requestAnimationFrame(animate);
      } else {
        vehicleAnimation = null;

        $$(".iso-truck").forEach(truck => {
          truck.classList.remove("vehicle-moving");
        });
      }
    }

    vehicleAnimation = requestAnimationFrame(animate);
  }

  /* =========================================
     VOLUNTEER AND DAMKAR MOVEMENT
  ========================================= */

  function animateVehicles(stepIndex) {
    cancelVehicleAnimation();

    const selected = zones[activeZone];

    if (!selected) return;

    const hamlet = $("#unitHamlet");
    const village = $("#unitVillage");
    const district = $("#unitDistrict");

    const truckOne = $("#isoTruckOne");
    const truckTwo = $("#isoTruckTwo");

    const targets = getVolunteerTargets(selected);
    const origins = selected.origins;

    const hamletRoute = makeVolunteerRoute(
      origins.hamlet,
      targets.hamlet,
      activeZone === "B" ? -5 : 5
    );

    const villageRoute = makeVolunteerRoute(
      origins.village,
      targets.village,
      activeZone === "C" ? 5 : -5
    );

    const districtRoute = makeVolunteerRoute(
      origins.district,
      targets.district,
      activeZone === "A" ? 4 : -4
    );

    const truckRoute = selected.route;

    const truckStart = truckRoute[0];
    const truckEnd = truckRoute[truckRoute.length - 1];

    const movementTasks = [];

    const units = [
      hamlet,
      village,
      district
    ];

    units.forEach(unit => {
      if (unit) unit.style.display = "none";
    });

    if (truckOne) {
      truckOne.classList.remove("is-visible", "vehicle-moving");
      moveTruck(truckOne, truckStart, 0);
    }

    if (truckTwo) {
      truckTwo.classList.remove("is-visible", "vehicle-moving");
      moveTruck(truckTwo, truckStart, 0, -4);
    }

    renderVolunteerRoute("routeHamlet", []);
    renderVolunteerRoute("routeVillage", []);
    renderVolunteerRoute("routeDistrict", []);

    if (stepIndex >= 1) {
      hamlet.style.display = "flex";
      moveUnit(hamlet, origins.hamlet);

      renderVolunteerRoute("routeHamlet", hamletRoute);

      if (stepIndex === 1) {
        movementTasks.push({
          element: hamlet,
          route: hamletRoute,
          duration: 2600,
          type: "unit"
        });
      } else {
        moveUnit(hamlet, targets.hamlet);
      }
    }

    if (stepIndex >= 2) {
      village.style.display = "flex";
      moveUnit(village, origins.village);

      renderVolunteerRoute("routeVillage", villageRoute);

      if (stepIndex === 2) {
        movementTasks.push({
          element: village,
          route: villageRoute,
          duration: 2800,
          type: "unit"
        });
      } else {
        moveUnit(village, targets.village);
      }
    }

    if (stepIndex >= 3) {
      district.style.display = "flex";
      moveUnit(district, origins.district);

      renderVolunteerRoute("routeDistrict", districtRoute);

      if (stepIndex === 3) {
        movementTasks.push({
          element: district,
          route: districtRoute,
          duration: 3000,
          type: "unit"
        });
      } else {
        moveUnit(district, targets.district);
      }
    }

    if (stepIndex >= 4) {
      truckOne?.classList.add("is-visible", "vehicle-moving");
      truckTwo?.classList.add("is-visible", "vehicle-moving");

      renderRoute(truckRoute);

      if (stepIndex === 4) {
        movementTasks.push({
          element: truckOne,
          route: truckRoute,
          duration: 5600,
          type: "truck"
        });

        movementTasks.push({
          element: truckTwo,
          route: truckRoute,
          duration: 5600,
          delay: 650,
          offset: -4,
          type: "truck"
        });
      } else {
        moveTruck(
          truckOne,
          truckEnd,
          routeAngle(truckRoute, 1)
        );

        moveTruck(
          truckTwo,
          truckEnd,
          routeAngle(truckRoute, 1),
          -4
        );

        truckOne?.classList.remove("vehicle-moving");
        truckTwo?.classList.remove("vehicle-moving");
      }
    } else {
      renderRoute([]);
    }

    runMovement(movementTasks);
  }

  /* =========================================
     SELECT ZONE
  ========================================= */

  function selectZone(zone) {
    if (!zones[zone]) return;

    stopAutoplay();
    stopAudio();
    cancelVehicleAnimation();

    activeZone = zone;

    const selected = zones[zone];

    $$(".iso-fire, .iso-water-stream").forEach(element => {
      element.classList.remove("visible", "active");
    });

    position($("#isoFire"), selected.x, selected.y);

    position(
      $("#isoWater"),
      selected.x + 4,
      selected.y + 4
    );

    position($("#isoRoute"), selected.x, selected.y);

    const label = $("#isoEventLabel");

    if (label) {
      label.textContent = selected.name;
    }

    $$(".zone-pin").forEach(pin => {
      const active = pin.dataset.zone === zone;

      pin.classList.toggle("is-active", active);
      pin.setAttribute("aria-pressed", String(active));
    });

    $$("[data-trigger]").forEach(button => {
      const active = button.dataset.trigger === zone;

      button.classList.toggle("is-selected", active);
      button.setAttribute("aria-pressed", String(active));
    });

    goToStep(0);
  }

  $$("[data-trigger]").forEach(button => {
    button.addEventListener("click", () => {
      initializeAudio();
      selectZone(button.dataset.trigger);
    });
  });

  /* =========================================
     COORDINATION VISUAL
  ========================================= */

  function updateCoordination(index) {
    const network = {
      district: index >= 3,
      village: index >= 2,
      hamlet: index >= 1
    };

    $$("[data-network]").forEach(element => {
      const type = element.dataset.network;

      element.classList.toggle(
        "coordination-active",
        Boolean(network[type])
      );
    });

    const truckOne = $("#isoTruckOne");
    const truckTwo = $("#isoTruckTwo");

    [truckOne, truckTwo].forEach(truck => {
      if (!truck) return;

      truck.classList.toggle(
        "damkar-en-route",
        index === 3
      );

      truck.classList.toggle(
        "damkar-arrived",
        index >= 4
      );
    });
  }

  /* =========================================
     UPDATE STATUS
  ========================================= */

  function updateStatus(index) {
    const step = steps[index];

    if (!step) return;

    if (statusBadge) {
      statusBadge.textContent = step.badge;
      statusBadge.className =
        "badge " + (index === 5 ? "done" : "alert");
    }

    if (statusRegion) {
      statusRegion.textContent = zones[activeZone].name;
    }

    if (statusDesc) {
      statusDesc.textContent = step.description;
    }

    if (stepLabel) {
      stepLabel.textContent = step.title;
    }

    if (stepCount) {
      stepCount.textContent = `${index + 1} / ${TOTAL_STEPS}`;
    }

    if (progressBar) {
      progressBar.style.width =
        `${((index + 1) / TOTAL_STEPS) * 100}%`;
    }

    if (previousButton) {
      previousButton.disabled = index === 0;
    }

    if (nextButton) {
      nextButton.disabled = index === TOTAL_STEPS - 1;
    }

    if (autoButton) {
      autoButton.disabled = false;
    }
  }

  /* =========================================
     SIMULATION STEP
  ========================================= */

  function goToStep(
    index,
    silent = false,
    onNarrationEnd = null
  ) {
    if (!activeZone) return;

    currentStep = clamp(index, 0, TOTAL_STEPS - 1);

    const step = steps[currentStep];

    stopAudio();
    cancelVehicleAnimation();

    updateStatus(currentStep);
    updateCoordination(currentStep);
    animateVehicles(currentStep);

    const fire = $("#isoFire");
    const water = $("#isoWater");

    fire?.classList.add("visible");

    if (fire) {
      fire.style.transformOrigin = "center bottom";

      const fireScale = [
        0.72,
        0.85,
        1,
        1,
        0.88,
        0.72
      ][currentStep];

      fire.style.transform = `scale(${fireScale})`;
    }

    water?.classList.toggle(
      "visible",
      currentStep >= 4
    );

    water?.classList.toggle(
      "active",
      currentStep >= 4
    );

    const route = $("#isoRoute");

    route?.classList.toggle(
      "route-active",
      currentStep >= 1
    );

    const eventLabel = $("#isoEventLabel");

    if (eventLabel) {
      eventLabel.textContent = step.title;
    }

    if (!silent) {
      playNarration(currentStep, onNarrationEnd);
      playSound(step.sound);
    } else if (typeof onNarrationEnd === "function") {
      onNarrationEnd();
    }
  }

  /* =========================================
     MANUAL NAVIGATION
  ========================================= */

  function nextStep() {
    if (
      !activeZone ||
      currentStep >= TOTAL_STEPS - 1
    ) {
      return;
    }

    goToStep(currentStep + 1);
  }

  function previousStep() {
    if (!activeZone || currentStep <= 0) {
      return;
    }

    stopAutoplay();
    goToStep(currentStep - 1);
  }

  previousButton?.addEventListener("click", previousStep);
  nextButton?.addEventListener("click", nextStep);

  /* =========================================
     AUTOPLAY
  ========================================= */

  function stopAutoplay() {
    if (autoplayTimer !== null) {
      clearTimeout(autoplayTimer);
    }

    autoplayTimer = null;

    if (autoButton) {
      autoButton.textContent = "Putar otomatis";
      autoButton.classList.remove("is-active");
      autoButton.setAttribute("aria-pressed", "false");
    }
  }

  function playNextAutomatically() {
    if (autoplayTimer === null) return;

    if (
      !activeZone ||
      currentStep >= TOTAL_STEPS - 1
    ) {
      stopAutoplay();
      return;
    }

    autoplayTimer = setTimeout(() => {
      if (autoplayTimer === null) return;

      autoplayTimer = -1;

      goToStep(
        currentStep + 1,
        false,
        playNextAutomatically
      );
    }, 900);
  }

  function toggleAutoplay() {
    if (!activeZone) return;

    initializeAudio();

    if (autoplayTimer !== null) {
      stopAutoplay();
      stopAudio();
      return;
    }

    if (currentStep >= TOTAL_STEPS - 1) {
      currentStep = 0;
    }

    autoButton.textContent = "Jeda";
    autoButton.classList.add("is-active");
    autoButton.setAttribute("aria-pressed", "true");

    autoplayTimer = -1;

    goToStep(
      currentStep < 0 ? 0 : currentStep,
      false,
      playNextAutomatically
    );
  }

  autoButton?.addEventListener("click", toggleAutoplay);

  /* =========================================
     RESET SIMULATION
  ========================================= */

  function resetSimulation() {
    stopAutoplay();
    stopAudio();
    cancelVehicleAnimation();

    activeZone = null;
    currentStep = -1;

    resetCamera();

    if (statusBadge) {
      statusBadge.textContent = "Siaga";
      statusBadge.className = "badge";
    }

    if (statusRegion) {
      statusRegion.textContent = "Seluruh Wilayah";
    }

    if (statusDesc) {
      statusDesc.textContent =
        "Pilih Zona A, B, atau C untuk memulai simulasi koordinasi SAGARA.";
    }

    if (stepLabel) {
      stepLabel.textContent = "Belum dimulai";
    }

    if (stepCount) {
      stepCount.textContent = "0 / 6";
    }

    if (progressBar) {
      progressBar.style.width = "0%";
    }

    if (previousButton) previousButton.disabled = true;
    if (nextButton) nextButton.disabled = true;
    if (autoButton) autoButton.disabled = true;

    $$(".zone-pin").forEach(pin => {
      pin.classList.remove("is-active");
      pin.setAttribute("aria-pressed", "false");
    });

    $$("[data-trigger]").forEach(button => {
      button.classList.remove("is-selected");
      button.setAttribute("aria-pressed", "false");
    });

    $$("[data-network]").forEach(element => {
      element.classList.remove("coordination-active");
    });

    $("#isoFire")?.classList.remove("visible");
    $("#isoWater")?.classList.remove("visible", "active");
    $("#isoRoute")?.classList.remove("route-active");

    const fire = $("#isoFire");

    if (fire) {
      fire.style.transform = "";
    }

    [
      "routeHamlet",
      "routeVillage",
      "routeDistrict",
      "vehicleRouteLine"
    ].forEach(id => {
      $("#" + id)?.setAttribute("points", "");
    });

    $$(".sagara-response-unit").forEach(unit => {
      unit.style.display = "none";
    });

    $$(".iso-truck").forEach(truck => {
      truck.classList.remove(
        "is-visible",
        "vehicle-moving",
        "damkar-en-route",
        "damkar-arrived"
      );
    });

    const label = $("#isoEventLabel");

    if (label) {
      label.textContent = "Pilih lokasi kejadian";
    }
  }

  resetButton?.addEventListener("click", resetSimulation);

  /* =========================================
     CAMERA DRAG — DESKTOP AND MOBILE
  ========================================= */

  if (map && mapStage) {
    let dragging = false;

    let startX = 0;
    let startY = 0;

    let originX = 0;
    let originY = 0;

    map.addEventListener("pointerdown", event => {
      if (
        event.target.closest("button") ||
        event.target.closest(".zone-pin")
      ) return;

      dragging = true;

      startX = event.clientX;
      startY = event.clientY;

      originX = cameraX;
      originY = cameraY;

      map.classList.add("is-dragging");

      map.setPointerCapture(event.pointerId);
    });

    map.addEventListener("pointermove", event => {
      if (!dragging) return;

      cameraX = originX + event.clientX - startX;
      cameraY = originY + event.clientY - startY;

      applyCamera();
    });

    function endDrag() {
      dragging = false;
      map.classList.remove("is-dragging");
    }

    map.addEventListener("pointerup", endDrag);
    map.addEventListener("pointercancel", endDrag);
    map.addEventListener("lostpointercapture", endDrag);
  }

  /* =========================================
     ARCHIVE / DOCUMENTATION GALLERY
  ========================================= */

  (() => {
    const archive = document.getElementById("sagaraArchive");
    const folder = document.getElementById("archiveFolderBtn");
    const gallery = document.getElementById("archiveGallery");
    const lightbox = document.getElementById("archiveLightbox");
    const imageView = document.getElementById("lightboxImage");
    const caption = document.getElementById("lightboxCaption");
    const closeFolderButton = document.getElementById("archiveCloseBtn");

    if (
      !archive ||
      !folder ||
      !gallery ||
      !lightbox ||
      !imageView
    ) {
      console.error(
        "SAGARA Archive: elemen dokumentasi tidak ditemukan."
      );

      return;
    }

    const photos = [
      ...gallery.querySelectorAll(".archive-photo")
    ];

    const closeButton = lightbox.querySelector(".lightbox-dismiss");
    const previousPhotoButton = lightbox.querySelector(".lightbox-prev");
    const nextPhotoButton = lightbox.querySelector(".lightbox-next");

    let currentIndex = 0;
    let previousFocus = null;

    photos.forEach((photo, index) => {
      const img = photo.querySelector("img");

      if (!img) return;

      img.addEventListener("error", () => {
        console.error(
          `Foto dokumentasi ${index + 1} gagal dimuat:`,
          img.getAttribute("src")
        );

        photo.classList.add("image-error");
      });

      img.addEventListener("load", () => {
        photo.classList.remove("image-error");
      });
    });

    function openFolder() {
      archive.classList.add("is-open");

      folder.setAttribute("aria-expanded", "true");
      gallery.setAttribute("aria-hidden", "false");

      photos.forEach(photo => {
        photo.tabIndex = 0;
      });

      if (closeFolderButton) {
        closeFolderButton.hidden = false;
      }
    }

    function closeLightbox() {
      lightbox.classList.remove("is-visible");
      lightbox.setAttribute("aria-hidden", "true");

      document.body.style.overflow = "";

      imageView.removeAttribute("src");

      if (
        previousFocus &&
        document.contains(previousFocus)
      ) {
        previousFocus.focus();
      }
    }

    function closeFolder() {
      closeLightbox();

      archive.classList.remove("is-open");

      folder.setAttribute("aria-expanded", "false");
      gallery.setAttribute("aria-hidden", "true");

      photos.forEach(photo => {
        photo.tabIndex = -1;
      });

      if (closeFolderButton) {
        closeFolderButton.hidden = true;
      }

      folder.focus();
    }

    function showPhoto(index) {
      if (!photos.length) return;

      currentIndex = (index + photos.length) % photos.length;

      const photo = photos[currentIndex];
      const thumbnail = photo.querySelector("img");

      if (!thumbnail) return;

      if (
        !thumbnail.complete ||
        thumbnail.naturalWidth === 0
      ) {
        console.error(
          "Foto tidak ditemukan:",
          thumbnail.getAttribute("src")
        );

        return;
      }

      previousFocus = photo;

      imageView.src =
        thumbnail.currentSrc || thumbnail.src;

      imageView.alt =
        thumbnail.alt || "Dokumentasi Kelompok 4";

      if (caption) {
        caption.textContent =
          photo.dataset.caption ||
          thumbnail.alt ||
          `Dokumentasi ${currentIndex + 1}`;
      }

      lightbox.classList.add("is-visible");
      lightbox.setAttribute("aria-hidden", "false");

      document.body.style.overflow = "hidden";

      closeButton?.focus();
    }

    folder.addEventListener("click", () => {
      if (archive.classList.contains("is-open")) {
        closeFolder();
      } else {
        openFolder();
      }
    });

    closeFolderButton?.addEventListener(
      "click",
      closeFolder
    );

    photos.forEach((photo, index) => {
      photo.addEventListener("click", () => {
        showPhoto(index);
      });
    });

    closeButton?.addEventListener(
      "click",
      closeLightbox
    );

    previousPhotoButton?.addEventListener("click", () => {
      showPhoto(currentIndex - 1);
    });

    nextPhotoButton?.addEventListener("click", () => {
      showPhoto(currentIndex + 1);
    });

    lightbox.addEventListener("click", event => {
      if (event.target === lightbox) {
        closeLightbox();
      }
    });

    document.addEventListener("keydown", event => {
      if (lightbox.classList.contains("is-visible")) {
        if (event.key === "Escape") closeLightbox();

        if (event.key === "ArrowLeft") {
          showPhoto(currentIndex - 1);
        }

        if (event.key === "ArrowRight") {
          showPhoto(currentIndex + 1);
        }
      } else if (
        event.key === "Escape" &&
        archive.classList.contains("is-open")
      ) {
        closeFolder();
      }
    });

    archive.classList.remove("is-open");

    gallery.setAttribute("aria-hidden", "true");
    folder.setAttribute("aria-expanded", "false");

    photos.forEach(photo => {
      photo.tabIndex = -1;
    });

    if (closeFolderButton) {
      closeFolderButton.hidden = true;
    }
  })();

  /* =========================================
     PAGE VISIBILITY
  ========================================= */

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopAutoplay();
      stopAudio();
      cancelVehicleAnimation();
    }
  });

  window.addEventListener("resize", applyCamera);

  /* =========================================
     INITIALIZATION
  ========================================= */

  setTheme("night");
  resetSimulation();

})();
