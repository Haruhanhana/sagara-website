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
     DATA WILAYAH
  ========================================= */

  const zones = {
    A: {
      name: "Permukiman Dusun A",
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
      ]
    },

    B: {
      name: "Permukiman Dusun B",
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
      ]
    },

    C: {
      name: "Permukiman Dusun C",
      x: 50,
      y: 72,
      route: [
        [88, 78],
        [78, 77],
        [68, 76],
        [60, 74],
        [50, 72]
      ]
    }
  };

  /* =========================================
     TAHAPAN SIMULASI
  ========================================= */

  const steps = [
    {
      title: "Laporan Kejadian",
      badge: "Laporan diterima",
      description:
        "Informasi awal mengenai dugaan kebakaran diterima. Warga yang mengetahui kejadian menyampaikan laporan kepada pihak terkait. Lokasi dan kondisi awal dicatat sebagai dasar koordinasi.",

      narration:
        "Tahap pertama, laporan kejadian. Informasi mengenai dugaan kebakaran diterima. Warga menyampaikan informasi lokasi dan kondisi awal kepada pihak terkait agar respons dapat segera dikoordinasikan.",

      duration: 15000,
      sound: "alert"
    },

    {
      title: "Verifikasi Informasi",
      badge: "Verifikasi",
      description:
        "Koordinator kecamatan menerima informasi awal, memeriksa kejelasan laporan, mengidentifikasi kebutuhan respons, dan memastikan informasi diteruskan kepada pihak yang berwenang.",

      narration:
        "Tahap kedua, verifikasi informasi. Koordinator kecamatan menerima informasi awal, memeriksa kejelasan laporan, dan mengidentifikasi kebutuhan penanganan. Informasi yang telah diperoleh diteruskan kepada pihak terkait.",

      duration: 16000,
      sound: "radio"
    },

    {
      title: "Koordinasi Wilayah",
      badge: "Koordinasi aktif",
      description:
        "Koordinator kecamatan menghubungkan koordinasi dengan gugus relawan desa atau kelurahan. Kelompok relawan desa meneruskan informasi kepada relawan tingkat dusun untuk membantu kesiapsiagaan lingkungan.",

      narration:
        "Tahap ketiga, koordinasi wilayah. Koordinator kecamatan menghubungkan komunikasi dengan gugus relawan desa atau kelurahan. Kelompok relawan desa meneruskan informasi kepada relawan dusun. Relawan membantu menginformasikan kondisi lingkungan, mengarahkan warga menjauhi area berbahaya, dan menjaga akses petugas tetap terbuka.",

      duration: 19000,
      sound: "radio"
    },

    {
      title: "Mobilisasi Petugas",
      badge: "Unit bergerak",
      description:
        "Petugas pemadam kebakaran menerima informasi dan bergerak menuju lokasi. Relawan memberikan informasi akses jalan serta membantu menjaga masyarakat berada pada jarak aman.",

      narration:
        "Tahap keempat, mobilisasi petugas. Petugas pemadam kebakaran bergerak menuju lokasi melalui jalur yang tersedia. Sirene kendaraan menjadi tanda peringatan bagi pengguna jalan. Relawan dusun membantu memberikan informasi akses lingkungan dan mengingatkan warga agar tidak menghalangi perjalanan kendaraan darurat.",

      duration: 19000,
      sound: "siren"
    },

    {
      title: "Penanganan Kebakaran",
      badge: "Penanganan",
      description:
        "Petugas berwenang melakukan penilaian situasi dan tindakan pemadaman sesuai prosedur. Relawan tetap mendukung komunikasi, membantu menjaga area aman, dan tidak mengambil alih tugas petugas.",

      narration:
        "Tahap kelima, penanganan kebakaran. Petugas pemadam melakukan penilaian kondisi dan proses pemadaman sesuai prosedur keselamatan. Aliran air diarahkan untuk membantu mengendalikan api. Relawan membantu menjaga jarak aman, menyampaikan informasi, dan memastikan warga tidak mendekati lokasi kejadian.",

      duration: 20000,
      sound: "water"
    },

    {
      title: "Situasi Terkendali dan Evaluasi",
      badge: "Situasi terkendali",
      description:
        "Dalam ilustrasi simulasi, api berhasil dikendalikan. Petugas melakukan pemeriksaan lanjutan. Koordinator kecamatan, gugus desa, dan relawan mengevaluasi proses komunikasi, mobilisasi, serta kesiapsiagaan lingkungan.",

      narration:
        "Tahap keenam, situasi terkendali dan evaluasi. Setelah api dikendalikan, petugas melakukan pemeriksaan lanjutan. Koordinator kecamatan, gugus desa, dan relawan dapat mengevaluasi proses koordinasi serta kesiapsiagaan masyarakat. Inilah pentingnya kerja sama seluruh pihak dalam program SAGARA.",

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

  function createNoise(volume = 0.025, filterFrequency = 1200) {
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

    if (playPromise && typeof playPromise.catch === "function") {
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

        <div class="iso-coordination coord-district" data-network="district">
          <span>KOORDINATOR KECAMATAN</span>
        </div>

        <div class="iso-coordination coord-village" data-network="village">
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
        >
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

        <div class="iso-truck truck-one" id="isoTruckOne" aria-label="Mobil pemadam kebakaran utama">
          <span class="truck-tank"></span>
          <span class="truck-cabin"></span>
          <span class="truck-wheel wheel-one"></span>
          <span class="truck-wheel wheel-two"></span>
        </div>

        <div class="iso-truck truck-two" id="isoTruckTwo" aria-label="Mobil pendukung pemadam kebakaran">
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

  function renderRoute(route) {
    const line = $("#vehicleRouteLine");

    if (!line || !route) return;

    line.setAttribute(
      "points",
      route.map(point => point.join(",")).join(" ")
    );
  }

  function interpolateRoute(route, progress) {
    if (progress <= 0) return route[0];
    if (progress >= 1) return route[route.length - 1];

    const segments = route.length - 1;
    const scaled = progress * segments;
    const index = Math.min(Math.floor(scaled), segments - 1);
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

    function moveTruck(truck, point, angle, offset = 0) {
    if (!truck) return;

    const x = point[0] + offset;
    const y = point[1] + offset * 0.45;

    truck.style.left = x + "%";
    truck.style.top = y + "%";

    truck.style.transform =
      `translate(-50%, -50%) rotate(${angle}deg)`;
  }

  function cancelVehicleAnimation() {
    if (vehicleAnimation) {
      cancelAnimationFrame(vehicleAnimation);
      vehicleAnimation = null;
    }
  }

  function animateVehicles(stepIndex) {
    cancelVehicleAnimation();

    const selected = zones[activeZone];

    if (!selected) return;

    const truckOne = $("#isoTruckOne");
    const truckTwo = $("#isoTruckTwo");

    if (!truckOne || !truckTwo) return;

    const route = selected.route;

    const start = route[0];
    const end = route[route.length - 1];

    if (stepIndex < 3) {
      moveTruck(truckOne, start, 0);
      moveTruck(truckTwo, start, 0, -4);

      truckOne.classList.remove("is-visible", "vehicle-moving");
      truckTwo.classList.remove("is-visible", "vehicle-moving");

      return;
    }

    truckOne.classList.add("is-visible", "vehicle-moving");
    truckTwo.classList.add("is-visible", "vehicle-moving");

    if (stepIndex >= 4) {
      moveTruck(truckOne, end, routeAngle(route, 1));
      moveTruck(truckTwo, end, routeAngle(route, 1), -4);

      truckOne.classList.remove("vehicle-moving");
      truckTwo.classList.remove("vehicle-moving");

      return;
    }

    const duration = reducedMotion ? 0 : 6500;
    const startTime = performance.now();

    function animate(now) {
      if (!activeZone || !zones[activeZone]) return;

      const elapsed = now - startTime;
      const progress = duration === 0
        ? 1
        : clamp(elapsed / duration, 0, 1);

      const eased = 1 - Math.pow(1 - progress, 2);

      const point = interpolateRoute(route, eased);
      const angle = routeAngle(route, eased);

      moveTruck(truckOne, point, angle);

      moveTruck(
        truckTwo,
        interpolateRoute(route, Math.max(0, eased - 0.07)),
        angle,
        -4
      );

      if (progress < 1) {
        vehicleAnimation = requestAnimationFrame(animate);
      } else {
        vehicleAnimation = null;

        truckOne.classList.remove("vehicle-moving");
        truckTwo.classList.remove("vehicle-moving");
      }
    }

    vehicleAnimation = requestAnimationFrame(animate);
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
    position($("#isoWater"), selected.x + 4, selected.y + 4);

    renderRoute(selected.route);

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
      district: index >= 1 && index <= 5,
      village: index >= 2 && index <= 5,
      hamlet: index >= 2 && index <= 5,
      damkar: index >= 3 && index <= 4
    };

    $$("[data-network]").forEach(element => {
      const type = element.dataset.network;

      element.classList.toggle(
        "coordination-active",
        Boolean(network[type])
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

  function goToStep(index, silent = false, onNarrationEnd = null) {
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

    fire?.classList.toggle(
      "visible",
      currentStep >= 0 && currentStep <= 4
    );

    water?.classList.toggle(
      "visible",
      currentStep === 4
    );

    water?.classList.toggle(
      "active",
      currentStep === 4
    );

    const route = $("#isoRoute");

    route?.classList.toggle(
      "route-active",
      currentStep >= 3
    );

    const eventLabel = $("#isoEventLabel");

    if (eventLabel) {
      eventLabel.textContent = step.title;
    }

    if (currentStep === 5) {
      fire?.classList.remove("visible");
      water?.classList.remove("visible", "active");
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
    if (!activeZone || currentStep >= TOTAL_STEPS - 1) {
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
    if (autoplayTimer) {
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

    if (!activeZone || currentStep >= TOTAL_STEPS - 1) {
      stopAutoplay();
      return;
    }

    // Tunggu 900 ms setelah narasi benar-benar selesai.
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

    $("#vehicleRouteLine")?.setAttribute("points", "");

    $$(".iso-truck").forEach(truck => {
      truck.classList.remove("is-visible", "vehicle-moving");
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

  /* =========================================
     SAGARA — DOKUMENTASI KELOMPOK 4
  ========================================= */

  (() => {
    const archive = document.getElementById("sagaraArchive");
    const folder = document.getElementById("archiveFolderBtn");
    const gallery = document.getElementById("archiveGallery");
    const lightbox = document.getElementById("archiveLightbox");
    const imageView = document.getElementById("lightboxImage");
    const caption = document.getElementById("lightboxCaption");
    const closeFolderButton = document.getElementById("archiveCloseBtn");

    if (!archive || !folder || !gallery || !lightbox || !imageView) {
      console.error("SAGARA Archive: elemen dokumentasi tidak ditemukan.");
      return;
    }

    const photos = [...gallery.querySelectorAll(".archive-photo")];
    const closeButton = lightbox.querySelector(".lightbox-dismiss");
    const previousButton = lightbox.querySelector(".lightbox-prev");
    const nextButton = lightbox.querySelector(".lightbox-next");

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

      if (previousFocus && document.contains(previousFocus)) {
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

      if (!thumbnail.complete || thumbnail.naturalWidth === 0) {
        console.error(
          "Foto tidak ditemukan:",
          thumbnail.getAttribute("src")
        );

        return;
      }

      previousFocus = photo;

      imageView.src = thumbnail.currentSrc || thumbnail.src;
      imageView.alt = thumbnail.alt || "Dokumentasi Kelompok 4";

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

    closeFolderButton?.addEventListener("click", closeFolder);

    photos.forEach((photo, index) => {
      photo.addEventListener("click", () => {
        showPhoto(index);
      });
    });

    closeButton?.addEventListener("click", closeLightbox);

    previousButton?.addEventListener("click", () => {
      showPhoto(currentIndex - 1);
    });

    nextButton?.addEventListener("click", () => {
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
        if (event.key === "ArrowLeft") showPhoto(currentIndex - 1);
        if (event.key === "ArrowRight") showPhoto(currentIndex + 1);
      } else if (
        event.key === "Escape" &&
        archive.classList.contains("is-open")
      ) {
        closeFolder();
      }
    });

    // Kondisi awal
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

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopAutoplay();
      stopAudio();
      cancelVehicleAnimation();
    }
  });

  window.addEventListener("resize", applyCamera);

  setTheme("night");
  resetSimulation();

})();