"use strict";

const partners = [
  {
    id: "toys",
    name: "Детский мир",
    category: "Игрушки",
    description: "Конструкторы, настолки и мягкие игрушки под ёлку.",
    art: "assets/teddy.webp",
    url: "https://www.detmir.ru/catalog/index/name/igry_i_igrushki/",
    action: "Смотреть игрушки",
    position: { x: 27, y: 58, angle: -22, layer: 2, blur: 1.4, sweep: 37 }
  },
  {
    id: "gifts",
    name: "Ural Souvenir",
    category: "Подарки",
    description: "Авторские подарки, украшения и сувениры с Урала.",
    art: "assets/gift.webp",
    url: "https://www.uralsouvenir.com/",
    action: "Посмотреть подарки",
    position: { x: 47, y: 48, angle: -8, layer: 4, blur: 1.05, sweep: 18 }
  },
  {
    id: "health",
    name: "УГМК-Здоровье",
    category: "Здоровье",
    description: "Многопрофильная клиника для взрослых и детей.",
    art: "assets/health.webp",
    url: "https://www.ugmk-clinic.ru/record/",
    action: "Записаться на приём",
    position: { x: 72, y: 59, angle: 18, layer: 3, blur: 1.5, sweep: -29 }
  },
  {
    id: "beauty",
    name: "Клиника Нудельмана",
    category: "Косметология",
    description: "Центр косметологии и пластической хирургии в Екатеринбурге.",
    art: "assets/beauty.webp",
    url: "https://plastic-surgery.ru/services/",
    action: "Смотреть услуги",
    position: { x: 65, y: 32, angle: 19, layer: 1, blur: 1.9, sweep: -43 }
  }
];

const game = document.querySelector(".hero");
const scene = document.getElementById("scene");
const globeCards = document.getElementById("globe-cards");
const globeReveal = document.getElementById("globe-reveal");
const shakeButton = document.getElementById("shake");
const shakeLabel = document.getElementById("shake-label");
const gameStatus = document.getElementById("game-status");
const partnerGrid = document.getElementById("partner-grid");
const dialog = document.getElementById("offer-dialog");
const offer = dialog.querySelector(".offer");
const closeButton = document.getElementById("close-offer");
const offerArt = document.getElementById("offer-art");
const offerCategory = document.getElementById("offer-category");
const offerTitle = document.getElementById("offer-title");
const offerDescription = document.getElementById("offer-description");
const offerLink = document.getElementById("offer-link");
const replayButton = document.getElementById("replay");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let telegram;
let shaking = false;
let shakeTimer;
let revealTimer;
let lastDraw;
let offerOpener;

function ornament(partner) {
  const img = document.createElement("img");
  img.src = partner.art;
  img.alt = "";
  img.decoding = "async";
  return img;
}

function makeOrbCard(partner) {
  const card = document.createElement("div");
  card.className = "orb-card";
  card.dataset.theme = partner.id;
  const name = document.createElement("span");
  name.textContent = partner.name;
  card.append(ornament(partner), name);
  return card;
}

partners.forEach((partner, index) => {
  const { x, y, angle, layer, blur, sweep } = partner.position;
  const card = makeOrbCard(partner);
  card.style.setProperty("--x", `${x}%`);
  card.style.setProperty("--y", `${y}%`);
  card.style.setProperty("--angle", `${angle}deg`);
  card.style.setProperty("--layer", layer);
  card.style.setProperty("--blur", `${blur}px`);
  card.style.setProperty("--drift-delay", `${index * -.8}s`);
  card.style.setProperty("--orbit-offset", `${sweep}px`);
  card.style.setProperty("--whirl-delay", `${index * 15}ms`);
  globeCards.append(card);

  const item = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "partner-tile";
  button.dataset.theme = partner.id;
  button.setAttribute("aria-haspopup", "dialog");
  button.innerHTML = '<span class="partner-plus" aria-hidden="true">+</span><span class="partner-category"></span><span class="partner-name"></span>';
  button.querySelector(".partner-category").textContent = partner.category;
  button.querySelector(".partner-name").textContent = partner.name;
  button.prepend(ornament(partner));
  button.addEventListener("click", () => {
    if (shaking) {
      finishShake();
      scene.classList.remove("has-reveal");
    }
    openOffer(partner, button, false);
  });
  item.append(button);
  partnerGrid.append(item);
});

function setTelegramBack(visible) {
  if (!telegram?.isVersionAtLeast?.("6.1")) return;
  if (visible) telegram.BackButton?.show();
  else telegram.BackButton?.hide();
}

function initializeTelegram() {
  const api = window.Telegram?.WebApp;
  if (!api || telegram || (!api.initData && api.platform === "unknown")) return;
  telegram = api;
  telegram.ready();
  telegram.expand();

  if (telegram.isVersionAtLeast("6.1")) {
    telegram.setHeaderColor(telegram.isVersionAtLeast("6.9") ? "#201015" : "bg_color");
    telegram.setBackgroundColor("#201015");
    telegram.BackButton.onClick(() => {
      if (dialog.open) dialog.close();
    });
  }
  if (telegram.isVersionAtLeast("7.10")) telegram.setBottomBarColor("#201015");
  if (dialog.open) setTelegramBack(true);
}

function haptic(effect) {
  if (!telegram?.isVersionAtLeast?.("6.1")) return;
  if (effect === "draw") telegram.HapticFeedback?.impactOccurred("medium");
  else telegram.HapticFeedback?.notificationOccurred("success");
}

function openOffer(partner, opener, fromDraw) {
  offerOpener = opener;
  offer.dataset.theme = partner.id;
  offerArt.src = partner.art;
  offerCategory.textContent = fromDraw ? `Выпала карточка · ${partner.category}` : partner.category;
  offerTitle.textContent = partner.name;
  offerDescription.textContent = partner.description;
  offerLink.href = partner.url;
  offerLink.textContent = partner.action;
  replayButton.hidden = !fromDraw;
  dialog.showModal();
  document.body.classList.add("dialog-open");
  closeButton.focus({ preventScroll: true });
  setTelegramBack(true);
}

function finishShake() {
  clearTimeout(shakeTimer);
  clearTimeout(revealTimer);
  scene.classList.remove("is-shaking");
  shakeButton.disabled = false;
  shakeLabel.textContent = "Встряхнуть шар";
  gameStatus.textContent = "";
  shaking = false;
}

function shakeGlobe() {
  if (shaking) return;
  const choices = partners.filter(partner => partner !== lastDraw);
  const partner = choices[Math.floor(Math.random() * choices.length)];

  shaking = true;
  scene.classList.remove("has-reveal");
  scene.classList.add("is-shaking");
  shakeButton.disabled = true;
  shakeLabel.textContent = "Шар трясётся…";
  gameStatus.textContent = "Выбираем карточку";
  haptic("draw");

  shakeTimer = window.setTimeout(() => {
    scene.classList.remove("is-shaking");
    globeReveal.replaceChildren(makeOrbCard(partner));
    scene.classList.add("has-reveal");
    gameStatus.textContent = `Выпала карточка «${partner.name}»`;
    haptic("reveal");

    revealTimer = window.setTimeout(() => {
      lastDraw = partner;
      finishShake();
      openOffer(partner, shakeButton, true);
    }, reducedMotion.matches ? 35 : 335);
  }, reducedMotion.matches ? 90 : 975);
}

shakeButton.addEventListener("click", shakeGlobe);
closeButton.addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener("close", () => {
  document.body.classList.remove("dialog-open");
  setTelegramBack(false);
  if (!shaking) offerOpener?.focus({ preventScroll: true });
});
replayButton.addEventListener("click", () => {
  dialog.close();
  if (game.getBoundingClientRect().bottom < window.innerHeight * .4) {
    game.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth" });
  }
  shakeGlobe();
});
offerLink.addEventListener("click", event => {
  if (!telegram?.openLink || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  try {
    telegram.openLink(offerLink.href);
    event.preventDefault();
  } catch {
    // The browser link remains available when the Telegram bridge is unavailable.
  }
});

document.getElementById("telegram-sdk").addEventListener("load", initializeTelegram, { once: true });
initializeTelegram();
shakeButton.disabled = false;

const insideSnow = document.getElementById("inside-snow");
for (let index = 0; index < 38; index += 1) {
  const flake = document.createElement("i");
  flake.style.setProperty("--left", `${7 + Math.random() * 86}%`);
  flake.style.setProperty("--top", `${2 + Math.random() * 87}%`);
  flake.style.setProperty("--size", `${1 + Math.random() * 2.6}px`);
  flake.style.setProperty("--duration", `${3 + Math.random() * 6}s`);
  flake.style.setProperty("--delay", `${Math.random() * -9}s`);
  flake.style.setProperty("--drift", `${Math.random() * 26 - 13}px`);
  flake.style.setProperty("--opacity", `${.25 + Math.random() * .57}`);
  insideSnow.append(flake);
}

const snow = document.getElementById("snowfall");
const context = snow.getContext("2d");
if (context) {
  let width;
  let height;
  let flakes = [];
  let previousFrame = 0;
  let frame;

  function resizeSnow() {
    width = snow.clientWidth;
    height = snow.clientHeight;
    const density = Math.min(window.devicePixelRatio || 1, 1.5);
    snow.width = Math.round(width * density);
    snow.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    flakes = Array.from({ length: width < 650 ? 43 : 75 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: .55 + Math.random() * 1.7,
      depth: .23 + Math.random() * .52,
      speed: 10 + Math.random() * 25,
      phase: Math.random() * Math.PI * 2
    }));
    paintSnow(0, 0);
  }

  function paintSnow(elapsed, time) {
    context.clearRect(0, 0, width, height);
    context.fillStyle = "#ffeedf";
    for (const flake of flakes) {
      flake.y += flake.speed * elapsed;
      flake.x += Math.sin(time / 1600 + flake.phase) * elapsed * 8;
      if (flake.y > height + 4) {
        flake.y = -4;
        flake.x = Math.random() * width;
      }
      context.globalAlpha = flake.depth;
      context.beginPath();
      context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      context.fill();
    }
  }

  function animateSnow(time) {
    frame = window.requestAnimationFrame(animateSnow);
    if (time - previousFrame < 30) return;
    paintSnow(Math.min((time - previousFrame) / 1000, .045), time);
    previousFrame = time;
  }

  function setSnowMotion() {
    window.cancelAnimationFrame(frame);
    previousFrame = 0;
    if (!reducedMotion.matches) frame = window.requestAnimationFrame(animateSnow);
    else paintSnow(0, 0);
  }

  resizeSnow();
  setSnowMotion();
  window.addEventListener("resize", resizeSnow, { passive: true });
  reducedMotion.addEventListener("change", setSnowMotion);
}
