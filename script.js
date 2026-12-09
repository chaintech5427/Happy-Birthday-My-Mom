/**
 * ============================================================================
 * ระบบเสียงสังเคราะห์ผ่าน Web Audio API (ไม่ต้องพึ่งไฟล์เสียงภายนอก 100%)
 * ============================================================================
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
    this.windNode = null;
    this.windGain = null;
    this.melodyTimer = null;
    this.isPlayingMelody = false;
  }

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      this.stopWind();
      this.stopMelody();
    }
    return this.isMuted;
  }

  // เสียงนุ่มๆ ตอนนับถอยหลัง 5..1
  playCountdownTick(isFinal = false) {
    if (this.isMuted) return;
    this.init();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(isFinal ? 880 : 587.33, now);
    gain.gain.setValueAtTime(isFinal ? 0.14 : 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isFinal ? 0.45 : 0.18));
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (isFinal ? 0.48 : 0.2));
  }

  // เริ่มเสียงลมเป่าเบาๆ
  startWind() {
    if (this.isMuted) return;
    this.init();
    if (this.windNode) return;

    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.16, this.ctx.currentTime + 0.25);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noise.start();
    this.windNode = noise;
    this.windGain = gain;
  }

  stopWind() {
    if (this.windNode) {
      try {
        this.windNode.stop();
        this.windNode.disconnect();
      } catch (e) {}
      this.windNode = null;
      this.windGain = null;
    }
  }

  // เสียงฟู่ + ระฆังวิ้งๆ ตอนเทียนดับ
  playExtinguishChime() {
    if (this.isMuted) return;
    this.init();
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.14, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.7);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.75);
    });
  }

  // เล่นทำนองเพลง Happy Birthday แบบกล่องดนตรี (Music Box) วนซ้ำ
  startHappyBirthdayMelody() {
    if (this.isMuted || this.isPlayingMelody) return;
    this.init();
    this.isPlayingMelody = true;

    // โน้ตเพลง Happy Birthday (ความถี่ Hz, ระยะเวลาวินาที)
    const song = [
      { f: 261.63, d: 0.35 },
      { f: 261.63, d: 0.2 },
      { f: 293.66, d: 0.55 },
      { f: 261.63, d: 0.55 },
      { f: 349.23, d: 0.55 },
      { f: 329.63, d: 1.0 },
      { f: 261.63, d: 0.35 },
      { f: 261.63, d: 0.2 },
      { f: 293.66, d: 0.55 },
      { f: 261.63, d: 0.55 },
      { f: 392.0, d: 0.55 },
      { f: 349.23, d: 1.0 },
      { f: 261.63, d: 0.35 },
      { f: 261.63, d: 0.2 },
      { f: 523.25, d: 0.55 },
      { f: 440.0, d: 0.55 },
      { f: 349.23, d: 0.55 },
      { f: 329.63, d: 0.55 },
      { f: 293.66, d: 0.9 },
      { f: 466.16, d: 0.35 },
      { f: 466.16, d: 0.2 },
      { f: 440.0, d: 0.55 },
      { f: 349.23, d: 0.55 },
      { f: 392.0, d: 0.55 },
      { f: 349.23, d: 1.1 },
    ];

    let step = 0;
    const playNextNote = () => {
      if (!this.isPlayingMelody || this.isMuted) return;
      const note = song[step % song.length];
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(note.f, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + note.d * 1.3);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + note.d * 1.35);

      step++;
      this.melodyTimer = setTimeout(playNextNote, note.d * 1000);
    };

    playNextNote();
  }

  stopMelody() {
    this.isPlayingMelody = false;
    if (this.melodyTimer) {
      clearTimeout(this.melodyTimer);
      this.melodyTimer = null;
    }
  }
}

const sound = new SoundEngine();

/**
 * ============================================================================
 * สร้างภาพประกอบเริ่มต้นความละเอียดสูงสำหรับวิดีโอ (ไม่มีลิงก์ภาพเสีย 100%)
 * ============================================================================
 */
function createIllustratedMemoryDataUrl(theme) {
  const configs = {
    love: {
      Image: "mom1.jpg",
      bg1: "#FF9A9E",
      bg2: "#FECFEF",
      title: "ขอบคุณที่รักและดูแลหนูเสมอ",
      emoji: "👩‍👧💖",
      decor: "🌸✨🌷",
    },
    smile: {
      Image: "mom2.jpg",
      bg1: "#F6D365",
      bg2: "#FDA085",
      title: "รอยยิ้มของคุณแม่คือความสุขของบ้าน",
      emoji: "😊☀️🌼",
      decor: "✨💛🌻",
    },
    supermom: {
      Image: "mom3.jpg",
      bg1: "#A18CD1",
      bg2: "#FBC2EB",
      title: "คุณแม่คนเก่งของหนู",
      emoji: "👑🦸‍♀️💐",
      decor: "⭐🎀💫",
    },
    health: {
      Image: "mom4.jpg",
      bg1: "#84FAB0",
      bg2: "#8FD3F4",
      title: "ขอให้สุขภาพแข็งแรง สดใสทุกวัน",
      emoji: "🍀🌈✨",
      decor: "🌿💐🦋",
    },
    together: {
      Image: "mom5.jpg",
      bg1: "#e7788c",
      bg2: "#e5a7b3",
      title: "มีเงินเข้ามาตลอด",
      emoji: "🎂💝🎉",
      decor: "❤️✨🎈",
    },
    forever: {
      Image: "mom6.jpg",
      bg1: "#FF758F",
      bg2: "#FFB3C1",
      title: "รักคุณแม่ที่สุดในโลกเลย!",
      emoji: "🎂💝🎉",
      decor: "❤️✨🎈",
    },
  };

  const c = configs[theme] || configs.love;
  const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000">
          <defs>
            <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="${c.bg1}"/>
              <stop offset="100%" stop-color="${c.bg2}"/>
            </linearGradient>
          </defs>
          <rect width="800" height="1000" fill="url(#g)"/>
          <circle cx="150" cy="200" r="140" fill="#FFFFFF" opacity="0.18"/>
          <circle cx="670" cy="760" r="180" fill="#FFFFFF" opacity="0.18"/>
          <rect x="80" y="150" width="640" height="580" rx="48" fill="#FFFFFF" opacity="0.28"/>
          <text x="400" y="330" font-size="72" text-anchor="middle">${c.decor}</text>
          <text x="400" y="485" font-size="135" text-anchor="middle">${c.emoji}</text>
          <text x="400" y="610" font-family="sans-serif" font-weight="bold" font-size="34" fill="#FFFFFF" text-anchor="middle">${c.title}</text>
        </svg>
      `;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

// ข้อมูลสไลด์เริ่มต้น (สามารถเพิ่มรูปของคุณแม่เข้าไปแทนที่หรือต่อท้ายได้ทันที)
let memorySlides = [
  {
    src: "mom1.jpg",
    badge: "Chapter 1 • ความรักของแม่",
    subtitle: "ขอบคุณที่คอยดูแล ห่วงใย และเป็นกำลังใจให้หนูเสมอมาครับ ❤️",
  },
  {
    src: "mom2.jpg",
    badge: "Chapter 2 • รอยยิ้มแสนอบอุ่น",
    subtitle: "เวลาเห็นคุณแม่ยิ้ม โลกทั้งใบก็สดใสขึ้นทันทีเลย 😊🌼",
  },
  {
    src: "mom3.jpg",
    badge: "Chapter 3 • ซูเปอร์มัมคนเก่ง",
    subtitle:
      "ไม่ว่าจะเรื่องไหน คุณแม่ก็เก่งและน่ารักที่สุดในสายตาหนูเสมอ 👑✨",
  },
  {
    src: "mom4.jpg",
    badge: "Chapter 4 • คำอวยพรวันเกิด",
    subtitle: "ขอให้คุณแม่สุขภาพแข็งแรง ไม่เจ็บไม่ป่วย สวยวันสวยคืนนะครับ 💐🍀",
  },
  {
    src: "mom5.jpg",
    badge: "Chapter 5 • งาน เงิน ไหลมาเทมา",
    subtitle: "ขอให้มีเงินทองเข้ามาไม่ขาดสาย 💸💰",
  },
  {
    src: "mom6.jpg",
    badge: "Forever Love • รักแม่ที่สุด",
    subtitle: "สุขสันต์วันเกิดนะครับคุณแม่ หนูรักคุณแม่นะครับ! 🎂💖",
  },
];

/**
 * ============================================================================
 * การควบคุม State และ Interaction ของแต่ละขั้นตอน
 * ============================================================================
 */
const cakeTouchZone = document.getElementById("cakeTouchZone");
const blowProgressBar = document.getElementById("blowProgressBar");
const blowStatusLabel = document.getElementById("blowStatusLabel");
const windAura = document.getElementById("windAura");
const windLines = document.getElementById("windLines");
const flames = document.querySelectorAll(".candle-flame");
const flameWrappers = [
  document.getElementById("flameWrap1"),
  document.getElementById("flameWrap2"),
  document.getElementById("flameWrap3"),
];
const wicks = [
  document.getElementById("wick1"),
  document.getElementById("wick2"),
  document.getElementById("wick3"),
];
const embers = [
  document.getElementById("ember1"),
  document.getElementById("ember2"),
  document.getElementById("ember3"),
];
const smokeContainer = document.getElementById("smokeContainer");
const instructionText = document.getElementById("instructionText");

const cakeStage = document.getElementById("cakeStage");
const transitionModal = document.getElementById("transitionModal");
const startVideoBtn = document.getElementById("startVideoBtn");
const videoStage = document.getElementById("videoStage");

let isBlowing = false;
let blowProgress = 0; // 0 ถึง 100
let candlesExtinguished = false;
let blowInterval = null;

/**
 * ============================================================================
 * STAGE 0: ระบบนับถอยหลัง 5 -> 1 และแสงสว่างเปิดสู่หน้าเป่าเค้ก
 * ============================================================================
 */
const countdownStage = document.getElementById("countdownStage");
const countdownNumber = document.getElementById("countdownNumber");
const countdownCaption = document.getElementById("countdownCaption");
const lightBurstOverlay = document.getElementById("lightBurstOverlay");

function runIntroCountdown() {
  let count = 5;

  const triggerNumberAnim = (numText, subText) => {
    countdownNumber.textContent = numText;
    if (subText) countdownCaption.textContent = subText;
    countdownNumber.classList.remove("countdown-pop");
    void countdownNumber.offsetWidth;
    countdownNumber.classList.add("countdown-pop");
  };

  triggerNumberAnim("5", "เตรียมตัวพบกับความสุขเลยนะครับ/คะ 🎁");
  sound.playCountdownTick(false);

  const timer = setInterval(() => {
    count -= 1;

    if (count >= 1) {
      const messages = {
        4: "อีก 4 วินาที... ✨",
        3: "อีก 3 วินาที... 🎈",
        2: "อีก 2 วินาที... 💖",
        1: "แสงสว่างกำลังมาแล้ว! 🌟",
      };
      triggerNumberAnim(String(count), messages[count]);
      sound.playCountdownTick(count === 1);
    } else {
      clearInterval(timer);

      // พุ่งแสงสว่างจ้าออกมาจากจุดกึ่งกลาง
      lightBurstOverlay.classList.add("light-burst-active");
      sound.playExtinguishChime();

      // เผยหน้าเป่าเค้กด้านหลังแสงสว่าง
      setTimeout(() => {
        cakeStage.classList.remove("hidden");
        countdownStage.style.opacity = "0";
      }, 350);

      // ซ่อนหน้า Countdown หลังแสงสว่างจางหายสนิท
      setTimeout(() => {
        countdownStage.classList.add("hidden");
        countdownStage.remove();
      }, 950);
    }
  }, 1000);
}

// เริ่มนับถอยหลังทันทีเมื่อเปิดหน้าเว็บ
runIntroCountdown();

// ปุ่มเปิด/ปิดเสียง
const soundToggleBtn = document.getElementById("soundToggleBtn");
const soundIcon = document.getElementById("soundIcon");
const soundLabel = document.getElementById("soundLabel");

soundToggleBtn.addEventListener("click", () => {
  const muted = sound.toggleMute();
  soundIcon.textContent = muted ? "🔇" : "🔊";
  soundLabel.textContent = muted ? "ปิดเสียงอยู่" : "เสียงเปิดอยู่";
  if (!muted && !videoStage.classList.contains("hidden")) {
    sound.startHappyBirthdayMelody();
  }
});

// เริ่มกดค้างเพื่อเป่าเทียน
function startBlowing(e) {
  if (candlesExtinguished) return;
  if (e.cancelable) e.preventDefault();

  isBlowing = true;
  sound.startWind();

  windAura.style.opacity = "1";
  windAura.style.transform = "scale(1.05)";
  windLines.style.opacity = "1";
  flames.forEach((f) => f.classList.add("blowing"));

  if (!blowInterval) {
    blowInterval = setInterval(() => {
      if (isBlowing && !candlesExtinguished) {
        // ใช้เวลาประมาณ 1.7 วินาทีในการเป่าจนเต็ม 100%
        blowProgress = Math.min(100, blowProgress + 2.4);
        updateBlowUI();

        if (blowProgress >= 100) {
          extinguishCandles();
        }
      } else if (!isBlowing && !candlesExtinguished && blowProgress > 0) {
        // ถ้าปล่อยมือก่อน เทียนจะค่อยๆ กลับมาลุกปกติ
        blowProgress = Math.max(0, blowProgress - 3.5);
        updateBlowUI();
      }
    }, 40);
  }
}

// ปล่อยนิ้ว/เมาส์
function stopBlowing() {
  if (candlesExtinguished) return;
  isBlowing = false;
  sound.stopWind();

  windAura.style.opacity = "0";
  windAura.style.transform = "scale(0.9)";
  windLines.style.opacity = "0";
  flames.forEach((f) => f.classList.remove("blowing"));
}

function updateBlowUI() {
  const pct = Math.round(blowProgress);
  blowProgressBar.style.width = `${pct}%`;

  // ทำให้เปลวไฟค่อยๆ หดเล็กลงและเอนลู่ตามเปอร์เซ็นต์การเป่าอย่างสมจริง
  if (!candlesExtinguished) {
    const shrinkScale = Math.max(0.22, 1 - (blowProgress / 100) * 0.78);
    const tiltDeg = (blowProgress / 100) * 26;
    flameWrappers.forEach((wrap, idx) => {
      if (wrap) {
        const offset = idx === 1 ? 1.05 : 0.95;
        wrap.style.transform = `scale(${shrinkScale * offset}) rotate(${tiltDeg}deg)`;
      }
    });
  }

  if (pct === 0) {
    blowStatusLabel.textContent = "👆 แตะค้างที่เค้กเพื่อเป่าเทียน (0%)";
  } else if (pct < 100) {
    blowStatusLabel.textContent = `🌬️ เป่าอีกนิดเดียวครับคุณแม่... (${pct}%)`;
  } else {
    blowStatusLabel.textContent = "✨ เย้! เป่าดับสำเร็จแล้ว! (100%)";
  }
}

// ฟังก์ชันเมื่อเป่าเทียนดับสำเร็จ!
function extinguishCandles() {
  candlesExtinguished = true;
  isBlowing = false;
  clearInterval(blowInterval);
  blowInterval = null;

  sound.stopWind();
  sound.playExtinguishChime();

  // ซ่อนเอฟเฟกต์ลม และดับเปลวไฟทุกเล่มทันที 100% (ไม่เหลือแสงสีส้มค้าง)
  windAura.style.opacity = "0";
  windLines.style.opacity = "0";
  flames.forEach((f) => {
    f.classList.remove("blowing");
    f.style.display = "none";
  });
  flameWrappers.forEach((wrap) => {
    if (wrap) {
      wrap.style.opacity = "0";
      wrap.style.transform = "scale(0)";
      wrap.style.display = "none";
    }
  });

  // เปลี่ยนปลายไส้เทียนเป็นสีดำไหม้ และจุดถ่านไฟแดงเรื่อๆ ที่ค่อยๆ มอดดับลง
  wicks.forEach((wick) => {
    if (wick) wick.setAttribute("stroke", "#1F2024");
  });
  embers.forEach((ember, idx) => {
    if (ember) {
      ember.classList.remove("wick-ember-active");
      void ember.offsetWidth;
      ember.style.animationDelay = `${idx * 0.08}s`;
      ember.classList.add("wick-ember-active");
    }
  });

  instructionText.innerHTML = "ว้าว! อธิษฐานสำเร็จแล้วค่ะคุณแม่ 🕯️💨✨";

  // สร้างควันสีขาวนุ่มๆ ลอยขึ้นจากไส้เทียนทั้ง 3 เล่ม
  spawnCandleSmoke();

  // ยิงพลุกระดาษฉลองเบาๆ
  if (typeof confetti === "function") {
    confetti({
      particleCount: 65,
      spread: 70,
      origin: { y: 0.6 },
      colors: ["#FF758F", "#FFD166", "#FFB5C5", "#A0E7E5"],
    });
  }

  // รอให้ชมควันลอยสวยๆ ประมาณ 1.8 วินาที แล้วเด้งปุ่มเกริ่นนำสุดน่ารักตรงกลาง
  setTimeout(() => {
    transitionModal.classList.remove("hidden");
    transitionModal.classList.add("flex");
  }, 1800);
}

// สร้างกลุ่มควันสีขาวลอยขึ้นจากไส้เทียน 3 ตำแหน่ง
function spawnCandleSmoke() {
  smokeContainer.innerHTML = "";
  const wickPositions = ["22%", "50%", "78%"]; // ตำแหน่งซ้าย กลาง ขวา

  wickPositions.forEach((leftPos, wickIdx) => {
    for (let i = 0; i < 6; i++) {
      setTimeout(
        () => {
          const puff = document.createElement("div");
          puff.className = "smoke-puff";
          puff.style.left = `calc(${leftPos} - 7px + ${(Math.random() - 0.5) * 10}px)`;
          puff.style.bottom = "12px";
          puff.style.animationDuration = `${2.0 + Math.random() * 0.9}s`;
          smokeContainer.appendChild(puff);

          setTimeout(() => puff.remove(), 3000);
        },
        i * 180 + wickIdx * 60,
      );
    }
  });
}

// ผูก Event ทั้ง Mouse และ Touch บนเค้ก
cakeTouchZone.addEventListener("mousedown", startBlowing);
window.addEventListener("mouseup", stopBlowing);
cakeTouchZone.addEventListener("touchstart", startBlowing, { passive: false });
window.addEventListener("touchend", stopBlowing);
window.addEventListener("touchcancel", stopBlowing);

/**
 * ============================================================================
 * STAGE 3: ระบบวิดีโอสไลด์โชว์ความทรงจำ (Video Photo Montage Engine)
 * ============================================================================
 */
const storyBarsContainer = document.getElementById("storyBarsContainer");
const slideImageLayer = document.getElementById("slideImageLayer");
const videoEffectsLayer = document.getElementById("videoEffectsLayer");
const slideBadgeText = document.getElementById("slideBadgeText");
const subtitleBox = document.getElementById("subtitleBox");
const subtitleText = document.getElementById("subtitleText");
const videoFinaleOverlay = document.getElementById("videoFinaleOverlay");

const playPauseBtn = document.getElementById("playPauseBtn");
const playPauseIcon = document.getElementById("playPauseIcon");
const playPauseLabel = document.getElementById("playPauseLabel");
const nextSlideBtn = document.getElementById("nextSlideBtn");
const currentSlideNum = document.getElementById("currentSlideNum");
const totalSlideNum = document.getElementById("totalSlideNum");
const replayVideoBtn = document.getElementById("replayVideoBtn");
const backToCakeBtn = document.getElementById("backToCakeBtn");

let currentSlideIndex = 0;
let isVideoPaused = false;
let slideDurationMs = 5200; // 5.2 วินาทีต่อรูป
let slideElapsedMs = 0;
let videoTicker = null;
const kbClasses = ["kb-zoom-in", "kb-zoom-out", "kb-pan-right"];

// กดปุ่มเกริ่นนำตรงกลางเพื่อเข้าสู่วิดีโอ
startVideoBtn.addEventListener("click", () => {
  transitionModal.classList.add("hidden");
  transitionModal.classList.remove("flex");
  cakeStage.classList.add("hidden");

  videoStage.classList.remove("hidden");
  videoStage.classList.add("flex");

  sound.startHappyBirthdayMelody();
  initBokehParticles();
  startSlideshow(0);
});

// สร้างละอองแสง Bokeh และหัวใจลอยในกรอบวิดีโอ
function initBokehParticles() {
  videoEffectsLayer.innerHTML = "";
  for (let i = 0; i < 14; i++) {
    const dot = document.createElement("div");
    dot.className = "bokeh-dot";
    const size = 8 + Math.random() * 18;
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.left = `${Math.random() * 100}%`;
    dot.style.animationDuration = `${5 + Math.random() * 6}s`;
    dot.style.animationDelay = `${Math.random() * 5}s`;
    videoEffectsLayer.appendChild(dot);
  }
}

// สร้างแถบ Progress ด้านบนตามจำนวนสไลด์
function renderStoryBars() {
  storyBarsContainer.innerHTML = "";
  totalSlideNum.textContent = memorySlides.length;
  memorySlides.forEach((_, idx) => {
    const barBg = document.createElement("div");
    barBg.className = "flex-1 h-1.5 bg-white/35 rounded-full overflow-hidden";
    const barFill = document.createElement("div");
    barFill.id = `storyFill_${idx}`;
    barFill.className =
      "h-full bg-white rounded-full transition-all duration-75";
    barFill.style.width = idx < currentSlideIndex ? "100%" : "0%";
    barBg.appendChild(barFill);
    storyBarsContainer.appendChild(barBg);
  });
}

// แสดงสไลด์ที่ index พร้อมเอฟเฟกต์เลื่อนภาพและซับไตเติ้ล
function showSlide(index) {
  if (index >= memorySlides.length) {
    finishVideoShow();
    return;
  }

  currentSlideIndex = index;
  slideElapsedMs = 0;
  currentSlideNum.textContent = index + 1;
  videoFinaleOverlay.classList.add("hidden");
  videoFinaleOverlay.classList.remove("flex");

  renderStoryBars();

  const slide = memorySlides[index];
  const kbAnim = kbClasses[index % kbClasses.length];

  // สร้างรูปใหม่แบบ Crossfade + Ken Burns
  const imgWrapper = document.createElement("div");
  imgWrapper.className =
    "absolute inset-0 w-full h-full opacity-0 transition-opacity duration-700";

  const img = document.createElement("img");
  img.src = slide.src;
  img.alt = slide.badge;
  img.className = `w-full h-full object-cover ${kbAnim}`;

  imgWrapper.appendChild(img);
  slideImageLayer.appendChild(imgWrapper);

  // Trigger Fade-in
  requestAnimationFrame(() => {
    imgWrapper.style.opacity = "1";
  });

  // ลบรูปเก่าออกหลังจาก Fade เสร็จ
  const oldLayers = slideImageLayer.querySelectorAll("div");
  if (oldLayers.length > 2) {
    oldLayers[0].remove();
  }

  // อัปเดตป้ายและซับไตเติ้ล
  slideBadgeText.textContent = slide.badge;
  subtitleText.textContent = slide.subtitle;

  // รีเซ็ตแอนิเมชันซับไตเติ้ล
  subtitleBox.classList.remove("subtitle-animate");
  void subtitleBox.offsetWidth;
  subtitleBox.classList.add("subtitle-animate");
}

function startSlideshow(startIndex = 0) {
  isVideoPaused = false;
  updatePlayPauseUI();
  showSlide(startIndex);

  if (videoTicker) clearInterval(videoTicker);
  videoTicker = setInterval(() => {
    if (isVideoPaused) return;

    slideElapsedMs += 50;
    const pct = Math.min(100, (slideElapsedMs / slideDurationMs) * 100);
    const currentFill = document.getElementById(
      `storyFill_${currentSlideIndex}`,
    );
    if (currentFill) {
      currentFill.style.width = `${pct}%`;
    }

    if (slideElapsedMs >= slideDurationMs) {
      showSlide(currentSlideIndex + 1);
    }
  }, 50);
}

function finishVideoShow() {
  clearInterval(videoTicker);
  videoTicker = null;
  videoFinaleOverlay.classList.remove("hidden");
  videoFinaleOverlay.classList.add("flex");

  if (typeof confetti === "function") {
    confetti({
      particleCount: 90,
      spread: 80,
      origin: { y: 0.55 },
      colors: ["#FF758F", "#FFD166", "#FF8FA3", "#FFFFFF"],
    });
  }
}

function updatePlayPauseUI() {
  playPauseIcon.textContent = isVideoPaused ? "▶️" : "⏸️";
  playPauseLabel.textContent = isVideoPaused ? "เล่นต่อ" : "หยุดชั่วคราว";
}

playPauseBtn.addEventListener("click", () => {
  if (!videoFinaleOverlay.classList.contains("hidden")) {
    startSlideshow(0);
    return;
  }
  isVideoPaused = !isVideoPaused;
  updatePlayPauseUI();
});

nextSlideBtn.addEventListener("click", () => {
  if (!videoFinaleOverlay.classList.contains("hidden")) {
    startSlideshow(0);
    return;
  }
  const currentFill = document.getElementById(`storyFill_${currentSlideIndex}`);
  if (currentFill) currentFill.style.width = "100%";
  showSlide(currentSlideIndex + 1);
});

replayVideoBtn.addEventListener("click", () => {
  sound.startHappyBirthdayMelody();
  startSlideshow(0);
});

// กลับไปหน้าเป่าเค้กอีกครั้ง
backToCakeBtn.addEventListener("click", () => {
  clearInterval(videoTicker);
  sound.stopMelody();

  videoStage.classList.add("hidden");
  videoStage.classList.remove("flex");
  cakeStage.classList.remove("hidden");

  // รีเซ็ตสถานะเทียน ไส้เทียน และเปลวไฟให้กลับมาติดไฟอีกครั้ง
  candlesExtinguished = false;
  blowProgress = 0;
  updateBlowUI();
  instructionText.innerHTML =
    'อธิษฐานในใจแล้ว <span class="font-bold text-[#D65A76] underline decoration-pink-300 decoration-2 underline-offset-4">กดค้างที่เค้ก</span> เพื่อเป่าเทียนให้ดับเลยค่ะ 🌬️🕯️';

  wicks.forEach((wick) => {
    if (wick) wick.setAttribute("stroke", "#5C3D46");
  });
  embers.forEach((ember) => {
    if (ember) {
      ember.classList.remove("wick-ember-active");
      ember.style.opacity = "0";
    }
  });
  flameWrappers.forEach((wrap) => {
    if (wrap) {
      wrap.style.display = "inline";
      wrap.style.opacity = "1";
      wrap.style.transform = "scale(1) rotate(0deg)";
    }
  });
  flames.forEach((f) => {
    f.style.display = "inline";
    f.style.opacity = "1";
    f.style.transform = "scale(1)";
  });
});
