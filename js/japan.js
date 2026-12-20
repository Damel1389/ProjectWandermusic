window.addEventListener("DOMContentLoaded", () => {
  requestAnimationFrame(() => {
    document.body.classList.add("page-ready");
  });
});

const backLink = document.querySelector(".back-link");
if (backLink) {
  backLink.addEventListener("click", (e) => {
    e.preventDefault();
    const target = backLink.getAttribute("href");
    document.body.classList.remove("page-ready");
    document.body.classList.add("page-leaving");
    setTimeout(() => {
      window.location.href = target;
    }, 350);
  });
}

function observeReveal(selector, threshold = 0.05) {
  const elements = document.querySelectorAll(selector);
  if (!elements.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
        } else {
          entry.target.classList.remove("is-visible");
        }
      });
    },
    { threshold }
  );

  elements.forEach((el) => observer.observe(el));
}

observeReveal("#japanText", 0.15);
observeReveal(".culture-divider, .culture-header, .culture-block", 0.05);

document.querySelectorAll(".culture-filters .filter-pill").forEach((pill, idx) => {
  pill.style.setProperty("--pop-delay", `${idx * 55}ms`);
});

const popTargets = document.querySelectorAll(
  ".culture-header, .culture-filters .filter-pill, .culture-block"
);

if (popTargets.length) {
  const popObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("pop-in");
        } else {
          entry.target.classList.remove("pop-in");
        }
      });
    },
    { threshold: 0.05 }
  );

  popTargets.forEach((el) => popObserver.observe(el));
}

document.querySelectorAll(".culture-block").forEach((block) => {
  block.querySelectorAll(".photo-card").forEach((card, idx) => {
    card.style.setProperty("--card-delay", `${idx * 110}ms`);
  });
});

// Top-Right Audio Player Logic (Seek Bar + Prev/Next + Auto-Next)
const hudToggle = document.getElementById("hudToggle");
const hudPanel = document.getElementById("hudPanel");
const hudCurrentName = document.getElementById("hudCurrentName");
const eqDot = document.getElementById("eqDot");
const trackSelect = document.getElementById("trackSelect");
const playPauseBtn = document.getElementById("playPauseBtn");
const prevTrackBtn = document.getElementById("prevTrackBtn");
const nextTrackBtn = document.getElementById("nextTrackBtn");
const muteBtn = document.getElementById("muteBtn");
const volDownBtn = document.getElementById("volDownBtn");
const volUpBtn = document.getElementById("volUpBtn");
const volumeSlider = document.getElementById("volumeSlider");
const seekBar = document.getElementById("seekBar");
const currentTimeEl = document.getElementById("currentTime");
const durationTimeEl = document.getElementById("durationTime");

function formatTime(sec) {
  if (!Number.isFinite(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function getAudioSrc(filename) {
  return `../Audio/${filename}`;
}

if (hudToggle && hudPanel && trackSelect) {
  const bgMusic = new Audio(getAudioSrc(trackSelect.value));
  bgMusic.loop = false;
  bgMusic.volume = volumeSlider ? parseFloat(volumeSlider.value) : 0.7;

  function syncUI() {
    const isPlaying = !bgMusic.paused;
    if (playPauseBtn) playPauseBtn.innerHTML = isPlaying ? "&#10074;&#10074;" : "&#9654;";
    if (eqDot) eqDot.classList.toggle("playing", isPlaying);
    if (muteBtn) muteBtn.innerHTML = (bgMusic.muted || bgMusic.volume === 0) ? "&#128263;" : "&#128266;";
    if (hudCurrentName) {
      const label = trackSelect.options[trackSelect.selectedIndex].text;
      hudCurrentName.textContent = label.split("·")[1]?.trim() || label;
    }
  }

  function loadAndPlay(index) {
    trackSelect.selectedIndex = (index + trackSelect.options.length) % trackSelect.options.length;
    bgMusic.src = getAudioSrc(trackSelect.value);
    if (seekBar) seekBar.value = 0;
    if (currentTimeEl) currentTimeEl.textContent = "0:00";
    if (durationTimeEl) durationTimeEl.textContent = "0:00";
    bgMusic.play().then(syncUI).catch(syncUI);
  }

  function tryAutoplay() {
    bgMusic.play().then(syncUI).catch(() => {
      syncUI();
      const unlock = () => {
        bgMusic.play().then(syncUI).catch(() => {});
        document.removeEventListener("click", unlock);
        document.removeEventListener("keydown", unlock);
      };
      document.addEventListener("click", unlock);
      document.addEventListener("keydown", unlock);
    });
  }

  bgMusic.addEventListener("ended", () => {
    loadAndPlay(trackSelect.selectedIndex + 1);
  });

  bgMusic.addEventListener("loadedmetadata", () => {
    if (durationTimeEl) durationTimeEl.textContent = formatTime(bgMusic.duration);
  });

  bgMusic.addEventListener("timeupdate", () => {
    if (!bgMusic.duration) return;
    if (seekBar) seekBar.value = (bgMusic.currentTime / bgMusic.duration) * 100;
    if (currentTimeEl) currentTimeEl.textContent = formatTime(bgMusic.currentTime);
  });

  if (seekBar) {
    seekBar.addEventListener("input", () => {
      if (!bgMusic.duration) return;
      bgMusic.currentTime = (parseFloat(seekBar.value) / 100) * bgMusic.duration;
    });
  }

  hudToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = hudPanel.classList.toggle("open");
    hudToggle.setAttribute("aria-expanded", String(open));
  });

  document.addEventListener("click", (e) => {
    if (!hudPanel.contains(e.target) && !hudToggle.contains(e.target)) {
      hudPanel.classList.remove("open");
      hudToggle.setAttribute("aria-expanded", "false");
    }
  });

  trackSelect.addEventListener("change", () => loadAndPlay(trackSelect.selectedIndex));
  if (prevTrackBtn) prevTrackBtn.addEventListener("click", () => loadAndPlay(trackSelect.selectedIndex - 1));
  if (nextTrackBtn) nextTrackBtn.addEventListener("click", () => loadAndPlay(trackSelect.selectedIndex + 1));

  if (playPauseBtn) {
    playPauseBtn.addEventListener("click", () => {
      if (bgMusic.paused) {
        bgMusic.play().then(syncUI).catch(syncUI);
      } else {
        bgMusic.pause();
        syncUI();
      }
    });
  }

  if (muteBtn) {
    muteBtn.addEventListener("click", () => {
      bgMusic.muted = !bgMusic.muted;
      syncUI();
    });
  }

  if (volDownBtn) {
    volDownBtn.addEventListener("click", () => {
      bgMusic.muted = false;
      bgMusic.volume = Math.max(0, +(bgMusic.volume - 0.1).toFixed(2));
      if (volumeSlider) volumeSlider.value = bgMusic.volume;
      syncUI();
    });
  }

  if (volUpBtn) {
    volUpBtn.addEventListener("click", () => {
      bgMusic.muted = false;
      bgMusic.volume = Math.min(1, +(bgMusic.volume + 0.1).toFixed(2));
      if (volumeSlider) volumeSlider.value = bgMusic.volume;
      syncUI();
    });
  }

  if (volumeSlider) {
    volumeSlider.addEventListener("input", () => {
      bgMusic.muted = false;
      bgMusic.volume = parseFloat(volumeSlider.value);
      syncUI();
    });
  }

  bgMusic.addEventListener("error", syncUI);
  tryAutoplay();
}

// Cultural Photo Captions & Pop-Up Gallery Logic
const cultureCaptions = {
  "01 · Customs & Lifestyle": [
    {
      title: "Wholehearted Hospitality (Omotenashi)",
      img: "../image/heart.jpg",
      caption: "Rooted in tea ceremony traditions, omotenashi anticipates a guest's comfort before it is even asked for—expressed through gentle bowing, seasonal greetings, and thoughtful detail."
    },
    {
      title: "Threshold Between Outside & Home (Genkan)",
      img: "../image/Gen.jpg",
      caption: "Stepping out of outdoor shoes at the sunken genkan entryway marks a quiet boundary between the busy public world and the calm cleanliness of indoor life."
    },
    {
      title: "Hot Spring Restoration (Onsen)",
      img: "../image/spring.jpg",
      caption: "Geothermal mineral baths nestled in mountain valleys offer a communal ritual of cleansing, stillness, and reconnection with nature."
    }
  ],
  "02 · Festivals": [
    {
      title: "Grand Procession of Lanterns & Taiko",
      img: "../image/fire.jpg",
      caption: "During summer matsuri, towering wooden floats, glowing paper lanterns, and thunderous taiko drum rhythms fill the streets in celebration of community and heritage."
    },
    {
      title: "Hanami Under the Blossoms",
      img: "../image/blossom.jpg",
      caption: "Each spring, families and friends gather beneath fleeting cherry blossoms to share food, music, and appreciation for the beauty of impermanence."
    },
    {
      title: "Paper Wishes in the Breeze (Tanabata)",
      img: "../image/wish.jpg",
      caption: "Colorful strips of tanzaku paper inscribed with hopes and poetry are hung from bamboo branches during midsummer star festivals."
    }
  ],
  "03 · Traditional Arts": [
    {
      title: "The Way of Tea (Chado)",
      img: "../image/Chadoo.jpg",
      caption: "Every whisk of matcha and turn of a handcrafted ceramic bowl embodies harmony, respect, purity, and tranquility."
    },
    {
      title: "Ink & Brush Calligraphy (Shodo)",
      img: "../image/calorie.jpg",
      caption: "Using sumi ink and handmade washi paper, calligraphers capture emotion and rhythm in a single unrepeatable flow of the brush."
    },
    {
      title: "Classical Strings & Theater",
      img: "../image/cal22.jpg",
      caption: "From the resonant pluck of the 13-string koto to the stylized drama of Noh and Kabuki, traditional performance preserves centuries of storytelling."
    }
  ],
  "04 · Cuisine": [
    {
      title: "Multi-Course Seasonal Harmony (Kaiseki)",
      img: "../image/Ulti.jpg",
      caption: "Kaiseki dining celebrates peak micro-seasons through delicate broths, grilled river fish, and ceramics chosen to mirror the landscape outside."
    },
    {
      title: "Late-Night Broth & Street Warmth",
      img: "../image/late.jpg",
      caption: "Steaming bowls of regional ramen and glowing lantern-lit yakitori alleys turn everyday meals into comforting neighborhood rituals."
    },
    {
      title: "Hand-Sculpted Sweets & Matcha (Wagashi)",
      img: "../image/Sculp.jpg",
      caption: "Crafted from sweet bean paste and rice flour into maple leaves or blossoms, wagashi balance the earthy bitterness of whisked green tea."
    }
  ],
  "05 · Modern Culture": [
    {
      title: "Electric Crossings & City Pop",
      img: "../image/citypop.jpg",
      caption: "Neon reflections, midnight train chimes, and synth-laced city pop soundtracks define the kinetic energy of Tokyo after dark."
    },
    {
      title: "Visual Storytelling Worlds",
      img: "../image/Ani.jpg",
      caption: "Japanese animation and manga blend hand-drawn artistry with deeply atmospheric musical scores that resonate across generations."
    },
    {
      title: "Avant-Garde Street Style",
      img: "../image/style.png",
      caption: "From minimalist architectural tailoring to fearless Harajuku subcultures, contemporary fashion treats clothing as personal expression."
    }
  ],
  "06 · Architecture & Spirituality": [
    {
      title: "Vermilion Torii Pathways",
      img: "../image/ver3.jpg",
      caption: "Thousands of bright vermilion gates wind up forested hillsides, marking the sacred passage between the everyday world and Shinto shrine grounds."
    },
    {
      title: "Raked Gravel & Stillness",
      img: "../image/Zed1.jpg",
      caption: "In Kyoto's Zen temple gardens, carefully raked white gravel ripples like ocean waves around moss-covered stones, inviting quiet contemplation."
    },
    {
      title: "Nail-Free Wooden Joinery",
      img: "../image/1231.jpg",
      caption: "Traditional pagodas and machiya townhouses rely on interlocking cedar joints engineered to flex naturally with earthquakes and seasons."
    }
  ]
};

const filterPills = document.querySelectorAll(".filter-pill");
const cultureBlocks = document.querySelectorAll(".culture-block");

filterPills.forEach((pill) => {
  pill.addEventListener("click", () => {
    filterPills.forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    const filter = pill.dataset.filter;

    cultureBlocks.forEach((block) => {
      const match = filter === "all" || block.dataset.category === filter;
      block.classList.toggle("hidden", !match);
      if (match) {
        block.classList.add("is-visible");
        block.classList.add("pop-in");
      }
    });
  });
});

const cultureModal = document.getElementById("cultureModal");
const modalClose = document.getElementById("modalClose");
const modalTag = document.getElementById("modalTag");
const modalTitle = document.getElementById("modalTitle");
const modalMainImg = document.getElementById("modalMainImg");
const modalThumbs = document.getElementById("modalThumbs");
const modalCaption = document.getElementById("modalCaption");

function openCultureModal(sectionKey, activeIdx) {
  const items = cultureCaptions[sectionKey];
  if (!items || !items.length || !cultureModal) return;

  const safeIdx = items[activeIdx] ? activeIdx : 0;
  modalTag.textContent = sectionKey;
  modalThumbs.innerHTML = "";

  function renderSlide(idx) {
    const item = items[idx];
    if (!item) return;
    modalTitle.textContent = item.title;
    modalMainImg.src = item.img;
    modalMainImg.alt = item.title;
    modalCaption.textContent = item.caption;

    Array.from(modalThumbs.children).forEach((thumb, i) => {
      thumb.classList.toggle("active", i === idx);
    });
  }

  items.forEach((item, idx) => {
    const thumb = document.createElement("div");
    thumb.className = "modal-thumb" + (idx === safeIdx ? " active" : "");
    thumb.innerHTML = `<img src="${item.img}" alt="${item.title}">`;
    thumb.addEventListener("click", () => renderSlide(idx));
    modalThumbs.appendChild(thumb);
  });

  renderSlide(safeIdx);
  cultureModal.classList.add("open");
  cultureModal.setAttribute("aria-hidden", "false");
}

document.querySelectorAll(".photo-card").forEach((card) => {
  card.addEventListener("click", () => {
    const sectionKey = card.dataset.section;
    const idx = parseInt(card.dataset.index, 10) || 0;
    openCultureModal(sectionKey, idx);
  });
});

if (modalClose && cultureModal) {
  modalClose.addEventListener("click", () => {
    cultureModal.classList.remove("open");
    cultureModal.setAttribute("aria-hidden", "true");
  });

  cultureModal.addEventListener("click", (e) => {
    if (e.target === cultureModal) {
      cultureModal.classList.remove("open");
      cultureModal.setAttribute("aria-hidden", "true");
    }
  });
}

// 5-Place Horizontal Scroll-Slide + Modal Details
const mustVisitDetails = {
  "kyoto-shrine": {
    tag: "03 · Must-Visit · 01 Kyoto",
    title: "Fushimi Inari & Gion",
    img: "../image/ver2.jpg",
    caption: "Walk the vermilion torii gates early in the morning for quiet mountain air, then explore Gion's wooden machiya streets at dusk."
  },
  "tokyo-neon": {
    tag: "03 · Must-Visit · 02 Tokyo",
    title: "Shibuya & Shinjuku",
    img: "../image/shibuya2.jpg",
    caption: "Experience Tokyo's layered rhythm—from bustling crossings and neon alleys to intimate listening bars and late-night train chimes."
  },
  "arashiyama-grove": {
    tag: "03 · Must-Visit · 03 Arashiyama",
    title: "Bamboo Grove",
    img: "../image/bamboo2.jpg",
    caption: "Towering bamboo stalks filter soft sunlight beside the river, creating a calm acoustic pause away from busy streets."
  },
  "hakone-fuji": {
    tag: "03 · Must-Visit · 04 Hakone",
    title: "Lake Ashi & Onsen",
    img: "../image/lake.jpg",
    caption: "Pair volcanic ridge views and lakeside walks with an evening hot-spring soak to unwind."
  },
  "nara-park": {
    tag: "03 · Must-Visit · 05 Nara",
    title: "Nara Park & Great Buddha",
    img: "../image/budd.jpg",
    caption: "Follow shaded parkland paths past historic temple halls and serene woodland scenery."
  }
};

document.querySelectorAll(".vid-slide-card, .slide-card").forEach((card) => {
  card.addEventListener("click", () => {
    const spot = mustVisitDetails[card.dataset.spot];
    if (!spot || !cultureModal) return;

    modalTag.textContent = spot.tag;
    modalTitle.textContent = spot.title;
    modalMainImg.src = spot.img;
    modalMainImg.alt = spot.title;
    modalCaption.textContent = spot.caption;
    if (modalThumbs) modalThumbs.innerHTML = "";

    cultureModal.classList.add("open");
    cultureModal.setAttribute("aria-hidden", "false");
  });
});

const hscrollSection = document.querySelector(".hscroll-section");
const hscrollTrack = document.getElementById("hscrollTrack");
const hscrollProgress = document.getElementById("hscrollProgress");
const hscrollCards = document.querySelectorAll(".vid-slide-card, .slide-card");

document.querySelectorAll(".hscroll-header h2, .hscroll-header p").forEach((el, idx) => {
  el.style.setProperty("--text-delay", `${idx * 90}ms`);
});

hscrollCards.forEach((card) => {
  card.querySelectorAll(
    ".vid-card-num, .vid-card-info h3, .vid-card-info p, .vid-card-meter, .slide-card-body span, .slide-card-body h3, .slide-card-body p"
  ).forEach((el, idx) => {
    el.style.setProperty("--text-delay", `${idx * 75}ms`);
  });
});

let scrollRafId = null;

function renderHorizontalSlide() {
  scrollRafId = null;
  if (!hscrollSection || !hscrollTrack) return;

  const rect = hscrollSection.getBoundingClientRect();
  const scrollable = hscrollSection.offsetHeight - window.innerHeight;
  if (scrollable <= 0) return;

  const rawProgress = -rect.top / scrollable;
  const progress = Math.max(0, Math.min(1, rawProgress));

  const containerWidth = hscrollTrack.parentElement
    ? hscrollTrack.parentElement.clientWidth
    : hscrollSection.clientWidth;
  const maxShift = Math.max(0, hscrollTrack.scrollWidth - containerWidth + 28);

  hscrollTrack.style.transform = `translate3d(${(-progress * maxShift).toFixed(2)}px, 0, 0)`;
  if (hscrollProgress) {
    hscrollProgress.style.width = `${(progress * 100).toFixed(2)}%`;
  }

  const inSection = rect.top < window.innerHeight * 0.85 && rect.bottom > window.innerHeight * 0.15;
  hscrollSection.classList.toggle("is-active", inSection);

  hscrollCards.forEach((card) => {
    const cardRect = card.getBoundingClientRect();
    const visible = cardRect.left < window.innerWidth * 0.95 && cardRect.right > window.innerWidth * 0.05;
    card.classList.toggle("is-in-view", visible);
  });
}

function updateHorizontalSlide() {
  if (scrollRafId === null) {
    scrollRafId = requestAnimationFrame(renderHorizontalSlide);
  }
}

window.removeEventListener("scroll", updateHorizontalSlide);
window.addEventListener("scroll", updateHorizontalSlide, { passive: true });
window.addEventListener("resize", updateHorizontalSlide);
renderHorizontalSlide();

// Cuisine Right-Swipe Showcase (5 Dishes)
const cuisineEntries = [
  {
    tag: "01 · Precision & Freshness",
    title: "Sushi",
    img: "../image/Sushi.jpg",
    desc: "Vinegared rice paired with clean, carefully cut seafood and subtle umami balance—from counter nigiri to everyday rolls."
  },
  {
    tag: "02 · Rich Broth & Noodles",
    title: "Ramen",
    img: "../image/Ram3.jpg",
    desc: "Springy noodles swimming in slow-simmered broth—shoyu, miso, shio, or tonkotsu—topped with chashu, scallions, and soft egg."
  },
  {
    tag: "03 · Silky Comfort Dish",
    title: "Omelet",
    img: "../image/ome4.jpg",
    desc: "Tender, softly set egg folded over seasoned fried rice or savory fillings—often finished with rich sauce or a clean slice across the center."
  },
  {
    tag: "04 · Street Snack Crisp",
    title: "Takoyaki",
    img: "../image/takoyaki.jpg",
    desc: "Golden savory batter spheres with tender octopus inside, drizzled with tangy sauce, mayo, bonito flakes, and seaweed."
  },
  {
    tag: "05 · Marbled Richness",
    title: "Wagyu",
    img: "../image/wagyu.jpg",
    desc: "Finely marbled Japanese beef prized for melt-in-the-mouth tenderness and deep savory flavor when seared hot and fast."
  }
];

const cuisineItems = document.querySelectorAll(".cuisine-item");
const cuisineDetailCard = document.getElementById("cuisineDetailCard");
const cuisineDetailImg = document.getElementById("cuisineDetailImg");
const cuisineDetailTag = document.getElementById("cuisineDetailTag");
const cuisineDetailTitle = document.getElementById("cuisineDetailTitle");
const cuisineDetailDesc = document.getElementById("cuisineDetailDesc");

let activeCuisineIdx = 0;
let swipeTimeout = null;
let zoomRafId = null;

function triggerImageZoom() {
  if (!cuisineDetailCard) return;
  cuisineDetailCard.classList.remove("is-zoomed");
  if (zoomRafId !== null) cancelAnimationFrame(zoomRafId);
  zoomRafId = requestAnimationFrame(() => {
    zoomRafId = requestAnimationFrame(() => {
      cuisineDetailCard.classList.add("is-zoomed");
      zoomRafId = null;
    });
  });
}

function selectCuisine(idx) {
  const entry = cuisineEntries[idx];
  if (!entry || !cuisineDetailCard || idx === activeCuisineIdx) return;

  activeCuisineIdx = idx;
  cuisineItems.forEach((btn, i) => {
    btn.classList.toggle("is-active", i === idx);
  });

  clearTimeout(swipeTimeout);
  cuisineDetailCard.classList.add("is-swiping-right");

  swipeTimeout = setTimeout(() => {
    if (cuisineDetailImg) {
      cuisineDetailImg.src = entry.img;
      cuisineDetailImg.alt = entry.title;
    }
    if (cuisineDetailTag) cuisineDetailTag.textContent = entry.tag;
    if (cuisineDetailTitle) cuisineDetailTitle.textContent = entry.title;
    if (cuisineDetailDesc) cuisineDetailDesc.textContent = entry.desc;

    cuisineDetailCard.classList.remove("is-swiping-right");
    triggerImageZoom();
  }, 190);
}

if (cuisineDetailImg) {
  cuisineDetailImg.addEventListener("error", () => {
    if (cuisineDetailImg.getAttribute("src") !== "../image/japan.avif") {
      cuisineDetailImg.src = "../image/japan.avif";
    }
    cuisineDetailCard?.classList.remove("is-swiping-right");
  });
}

cuisineItems.forEach((btn) => {
  btn.addEventListener("click", () => {
    const idx = parseInt(btn.dataset.cuisineIdx, 10) || 0;
    selectCuisine(idx);
  });
});

triggerImageZoom();

if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const trailCount = 12; // Number of trailing dots
  const dots = [];
  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;

  // Main lead dot
  const leadDot = document.createElement("div");
  leadDot.className = "cursor-dot";
  document.body.appendChild(leadDot);

  // Trailing dots
  for (let i = 0; i < trailCount; i++) {
    const dot = document.createElement("div");
    dot.className = "cursor-trail-dot";
    const size = Math.max(3, 10 - i * 0.6);
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.opacity = `${1 - i / trailCount}`;
    document.body.appendChild(dot);
    dots.push({ el: dot, x: mouseX, y: mouseY });
  }

  window.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    leadDot.style.left = `${mouseX}px`;
    leadDot.style.top = `${mouseY}px`;
  });

  function animateTrail() {
    let x = mouseX;
    let y = mouseY;

    dots.forEach((dot, index) => {
      dot.x += (x - dot.x) * 0.32;
      dot.y += (y - dot.y) * 0.32;
      dot.el.style.left = `${dot.x}px`;
      dot.el.style.top = `${dot.y}px`;
      x = dot.x;
      y = dot.y;
    });

    requestAnimationFrame(animateTrail);
  }

  animateTrail();
};