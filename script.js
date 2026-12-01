const nav = document.querySelector(".site-nav");
const menuToggle = document.querySelector(".menu-toggle");
const navLinks = [...document.querySelectorAll("[data-nav-link]")];
const revealItems = [...document.querySelectorAll("[data-reveal]")];
const words = [...document.querySelectorAll(".word")];
const video = document.querySelector(".hero__video");
const videoControl = document.querySelector(".video-control:not(.video-control--sound)");
const videoLabel = videoControl?.querySelector(".video-control__label");
const soundControl = document.querySelector(".video-control--sound");
const rankChart = document.querySelector(".ranking__chart");
const rankReplay = document.querySelector(".ranking__replay");
const playerCarousel = document.querySelector("[data-player-carousel]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const cjkPunctuation = /([，。！？；：、])/g;
let rankingAnimationFrame;

function alignCjkPunctuation(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];

  while (walker.nextNode()) {
    const node = walker.currentNode;
    const parent = node.parentElement;
    const shouldSkip =
      !cjkPunctuation.test(node.nodeValue) ||
      !parent ||
      parent.closest("script, style, code, pre, textarea, .cjk-punctuation");

    cjkPunctuation.lastIndex = 0;
    if (!shouldSkip) nodes.push(node);
  }

  nodes.forEach((node) => {
    const fragment = document.createDocumentFragment();

    node.nodeValue.split(cjkPunctuation).forEach((part) => {
      if (!part) return;

      if (/^[，。！？；：、]$/.test(part)) {
        const punctuation = document.createElement("span");
        punctuation.className = "cjk-punctuation";
        if (/^[，。、]$/.test(part)) {
          punctuation.classList.add("cjk-punctuation--low");
        } else if (/^[！？]$/.test(part)) {
          punctuation.classList.add("cjk-punctuation--mark");
        }
        punctuation.textContent = part;
        fragment.append(punctuation);
      } else {
        fragment.append(part);
      }
    });

    node.parentNode.replaceChild(fragment, node);
  });
}

alignCjkPunctuation(document.body);

function playRankingAnimation(chart) {
  if (!chart) return;

  const path = chart.querySelector(".rank-line");
  const dot = chart.querySelector(".rank-travel-dot");

  if (rankingAnimationFrame) {
    cancelAnimationFrame(rankingAnimationFrame);
    rankingAnimationFrame = undefined;
  }

  if (!path || !dot || reducedMotion || typeof path.getPointAtLength !== "function") {
    chart.classList.add("is-chart-ready");
    return;
  }

  chart.classList.remove("is-chart-ready");
  void chart.offsetWidth;
  dot.style.opacity = "1";
  chart.classList.add("is-chart-ready");

  const pathLength = path.getTotalLength();
  const duration = 2400;
  const start = performance.now();

  function moveDot(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const point = path.getPointAtLength(pathLength * eased);
    dot.setAttribute("cx", String(point.x));
    dot.setAttribute("cy", String(point.y));

    if (progress < 1) {
      rankingAnimationFrame = requestAnimationFrame(moveDot);
    } else {
      rankingAnimationFrame = undefined;
      dot.style.opacity = "0";
    }
  }

  rankingAnimationFrame = requestAnimationFrame(moveDot);
}

function closeMenu() {
  if (!nav || !menuToggle) return;
  nav.classList.remove("is-open");
  document.body.classList.remove("menu-open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "打開目錄");
}

if (nav && menuToggle) {
  menuToggle.addEventListener("click", () => {
    const willOpen = !nav.classList.contains("is-open");
    nav.classList.toggle("is-open", willOpen);
    document.body.classList.toggle("menu-open", willOpen);
    menuToggle.setAttribute("aria-expanded", String(willOpen));
    menuToggle.setAttribute("aria-label", willOpen ? "關閉目錄" : "打開目錄");
  });
}

navLinks.forEach((link) => link.addEventListener("click", closeMenu));

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});

if ("IntersectionObserver" in window && !reducedMotion) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        if (entry.target.matches(".ranking__chart")) {
          playRankingAnimation(entry.target);
        }
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
  );

  revealItems.forEach((item) => revealObserver.observe(item));

  const wordObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.8, rootMargin: "0px 0px -25% 0px" }
  );

  words.forEach((word) => wordObserver.observe(word));

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          const isCurrent = link.getAttribute("href") === `#${entry.target.id}`;
          link.classList.toggle("is-active", isCurrent);
          if (isCurrent) {
            link.setAttribute("aria-current", "page");
          } else {
            link.removeAttribute("aria-current");
          }
        });
      });
    },
    { rootMargin: "-40% 0px -50% 0px", threshold: 0 }
  );

  ["opening", "ranking", "interview"].forEach((id) => {
    const section = document.getElementById(id);
    if (section) sectionObserver.observe(section);
  });
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
  words.forEach((word) => word.classList.add("is-visible"));
}

rankReplay?.addEventListener("click", () => playRankingAnimation(rankChart));

if (playerCarousel) {
  const playerCards = [...playerCarousel.querySelectorAll(".player-card")];
  const previousButton = playerCarousel.querySelector("[data-player-prev]");
  const nextButton = playerCarousel.querySelector("[data-player-next]");
  const counter = playerCarousel.querySelector("[data-player-index]");
  const currentName = playerCarousel.querySelector("[data-player-current-name]");
  const currentContext = playerCarousel.querySelector("[data-player-current-context]");
  const currentRank = playerCarousel.querySelector("[data-player-current-rank]");
  const currentEra = playerCarousel.querySelector("[data-player-current-era]");
  let activePlayer = 0;
  let playerRotationTimer;
  let carouselAudioContext;

  function playCarouselTap() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    carouselAudioContext ||= new AudioContext();

    if (carouselAudioContext.state === "suspended") {
      carouselAudioContext.resume();
    }

    const start = carouselAudioContext.currentTime;

    [0, 0.07].forEach((offset, index) => {
      const oscillator = carouselAudioContext.createOscillator();
      const gain = carouselAudioContext.createGain();
      const noteStart = start + offset;

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(index === 0 ? 720 : 560, noteStart);
      gain.gain.setValueAtTime(0.0001, noteStart);
      gain.gain.exponentialRampToValueAtTime(0.035, noteStart + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.055);

      oscillator.connect(gain);
      gain.connect(carouselAudioContext.destination);
      oscillator.start(noteStart);
      oscillator.stop(noteStart + 0.06);
    });
  }

  function showPlayer(index) {
    activePlayer = (index + playerCards.length) % playerCards.length;
    const positions = ["active", "next", "prev"];

    playerCards.forEach((card, cardIndex) => {
      const positionIndex = (cardIndex - activePlayer + playerCards.length) % playerCards.length;
      const position = positions[positionIndex];
      const isActive = positionIndex === 0;

      card.dataset.position = position;
      card.classList.toggle("is-active", isActive);
      card.setAttribute("aria-pressed", String(isActive));
    });

    const activeCard = playerCards[activePlayer];
    counter.textContent = String(activePlayer + 1).padStart(2, "0");
    currentName.textContent = activeCard.dataset.playerName;
    currentContext.textContent = activeCard.dataset.playerContext;
    currentRank.textContent = activeCard.dataset.playerRank;
    currentEra.textContent = activeCard.dataset.playerEra;
  }

  function stopPlayerRotation() {
    window.clearInterval(playerRotationTimer);
    playerRotationTimer = undefined;
  }

  function startPlayerRotation() {
    stopPlayerRotation();
    if (reducedMotion) return;

    playerRotationTimer = window.setInterval(() => {
      showPlayer(activePlayer + 1);
    }, 4500);
  }

  previousButton?.addEventListener("click", () => {
    playCarouselTap();
    showPlayer(activePlayer - 1);
    startPlayerRotation();
  });

  nextButton?.addEventListener("click", () => {
    playCarouselTap();
    showPlayer(activePlayer + 1);
    startPlayerRotation();
  });

  playerCards.forEach((card, index) => {
    card.addEventListener("click", () => {
      playCarouselTap();
      showPlayer(index);
      startPlayerRotation();
    });
  });

  playerCarousel.addEventListener("pointerenter", stopPlayerRotation);
  playerCarousel.addEventListener("pointerleave", startPlayerRotation);
  playerCarousel.addEventListener("focusin", stopPlayerRotation);
  playerCarousel.addEventListener("focusout", (event) => {
    if (!playerCarousel.contains(event.relatedTarget)) startPlayerRotation();
  });

  if ("IntersectionObserver" in window) {
    const playerObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            startPlayerRotation();
          } else {
            stopPlayerRotation();
          }
        });
      },
      { threshold: 0.35 }
    );

    playerObserver.observe(playerCarousel);
  } else {
    startPlayerRotation();
  }
}

function updateVideoControl(isPaused) {
  videoControl.setAttribute("aria-pressed", String(isPaused));
  videoControl.setAttribute("aria-label", isPaused ? "播放背景影像" : "暫停背景影像");
  if (videoLabel) videoLabel.textContent = isPaused ? "PLAY FILM" : "PAUSE FILM";
}

if (video && videoControl) {
  if (reducedMotion) {
    video.pause();
    updateVideoControl(true);
  }

  videoControl.addEventListener("click", async () => {
    if (video.paused) {
      try {
        await video.play();
        updateVideoControl(false);
      } catch {
        updateVideoControl(true);
      }
    } else {
      video.pause();
      updateVideoControl(true);
    }
  });

  video.addEventListener("play", () => updateVideoControl(false));
  video.addEventListener("pause", () => updateVideoControl(true));
}

if (video && soundControl) {
  soundControl.addEventListener("click", () => {
    const willUnmute = video.muted;
    video.muted = !willUnmute;

    if (willUnmute && video.volume === 0) {
      video.volume = 0.8;
    }

    soundControl.setAttribute("aria-pressed", String(willUnmute));
    soundControl.setAttribute("aria-label", willUnmute ? "關閉聲音" : "開啟聲音");
    const label = soundControl.querySelector(".video-control__label");
    if (label) label.textContent = willUnmute ? "關閉聲音" : "開啟聲音";
  });
}
