const toggle = document.querySelector(".menu");
const navigation = document.querySelector("#navigation");
const header = document.querySelector(".header");
const dropdowns = [...navigation.querySelectorAll(".nav-dropdown")];
const mobileNav = window.matchMedia("(max-width: 900px)");
let hoverOpenedDropdown;

function openDropdown(active) {
  for (const button of dropdowns) {
    button.setAttribute("aria-expanded", String(button === active));
  }
}

for (const button of dropdowns) {
  const group = button.closest(".nav-group");
  group.addEventListener("pointerenter", event => {
    if (!mobileNav.matches && event.pointerType === "mouse" && button.getAttribute("aria-expanded") === "false") {
      hoverOpenedDropdown = button;
      openDropdown(button);
    }
  });
  group.addEventListener("pointerleave", event => {
    if (!mobileNav.matches && event.pointerType === "mouse" && !group.contains(document.activeElement)) openDropdown(null);
  });
  group.addEventListener("focusout", event => {
    if (!group.contains(event.relatedTarget)) openDropdown(null);
  });
  button.addEventListener("click", () => {
    const expanded = button.getAttribute("aria-expanded") === "true";
    openDropdown(expanded && hoverOpenedDropdown !== button ? null : button);
    hoverOpenedDropdown = null;
  });
}

function setMenu(open) {
  toggle.setAttribute("aria-expanded", String(open));
  navigation.classList.toggle("is-open", open);
  if (!open) openDropdown(null);
}

toggle.addEventListener("click", () => {
  setMenu(toggle.getAttribute("aria-expanded") === "false");
});

navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  const expanded = dropdowns.find(button => button.getAttribute("aria-expanded") === "true");
  if (expanded) {
    openDropdown(null);
    expanded.focus();
  } else if (toggle.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    toggle.focus();
  }
});

document.addEventListener("pointerdown", event => {
  if (!header.contains(event.target)) setMenu(false);
});
mobileNav.addEventListener("change", () => setMenu(false));
new IntersectionObserver(([entry]) => {
  header.classList.toggle("is-sticky", !document.documentElement.dataset.stickyOff && !entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
}).observe(header);

const quoteForm = document.querySelector("#quote-form");
const newsletter = document.querySelector("#newsletter");

for (const form of [quoteForm, newsletter]) form.addEventListener("submit", event => event.preventDefault());

const cursorTrail = document.querySelector(".cursor-trail");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const processSteps = document.querySelector("#process .steps");
const processTrack = document.createElement("div");
processTrack.className = "process-track";
processTrack.setAttribute("aria-hidden", "true");
const processDots = [document.createElement("span"), document.createElement("span")];
processTrack.append(...processDots);
processSteps.after(processTrack);

function animateProcessTrack() {
  for (const dot of processDots) {
    for (const animation of dot.getAnimations()) animation.cancel();
  }
  processTrack.hidden = true;
  if (reducedMotion.matches || document.documentElement.dataset.processOff ||
      !processSteps.offsetWidth || getComputedStyle(processSteps, "::before").display === "none") return;

  const track = processSteps.getBoundingClientRect();
  const origin = processSteps.closest("#process").getBoundingClientRect();
  const start = track.left - origin.left + 5;
  const end = track.right - origin.left - 5;
  const circles = [...processSteps.querySelectorAll(".step-photo")].map(photo => {
    const box = photo.getBoundingClientRect();
    return { x: box.left - origin.left + box.width / 2, radius: box.width / 2 + 5 };
  });
  if (circles.length < 2) return;
  circles.forEach((circle, index) => {
    const previous = circles[index - 1];
    const next = circles[index + 1];
    const leftSpace = previous ? (circle.x - previous.x) / 2 : circle.x - start;
    const rightSpace = next ? (next.x - circle.x) / 2 : end - circle.x;
    circle.radius = Math.min(circle.radius, leftSpace - 1, rightSpace - 1);
  });

  const y = track.top - origin.top + parseFloat(getComputedStyle(processSteps, "::before").top);
  processTrack.hidden = false;
  const speed = 205;
  for (const [index, dot] of processDots.entries()) {
    let x = start;
    let distance = 0;
    const points = [];
    const add = (px, py, visible = true) => {
      points.push({ distance, transform: "translate(" + px + "px," + py + "px)", opacity: visible ? 1 : 0 });
    };
    add(start, y, index === 0);
    for (const circle of circles) {
      const left = circle.x - circle.radius;
      distance += left - x;
      add(left, y, index === 0);
      for (let segment = 1; segment <= 24; segment++) {
        const angle = Math.PI * segment / 24;
        distance += Math.PI * circle.radius / 24;
        const vertical = index === 0 ? -1 : 1;
        add(circle.x - Math.cos(angle) * circle.radius, y + vertical * Math.sin(angle) * circle.radius,
          index === 0 || segment < 24);
      }
      x = circle.x + circle.radius;
    }
    distance += end - x;
    add(end, y, index === 0);
    distance += speed * .28;
    add(end, y, index === 0);
    dot.animate(points.map(({ distance: point, ...frame }) => ({ ...frame, offset: point / distance })),
      { duration: distance / speed * 1000, iterations: Infinity });
  }
}

new ResizeObserver(animateProcessTrack).observe(processSteps);
reducedMotion.addEventListener("change", animateProcessTrack);

const stackedProcess = window.matchMedia("(max-width: 660px)");
const processSection = processSteps.closest("#process");
const mobileProcessRail = document.createElement("div");
mobileProcessRail.className = "mobile-process-rail";
mobileProcessRail.setAttribute("aria-hidden", "true");
mobileProcessRail.hidden = true;
const mobileProcessDot = document.createElement("span");
mobileProcessRail.append(mobileProcessDot);
processTrack.after(mobileProcessRail);
let processMarkers = [];
let activeProcessPhoto;
let processScrollFrame = 0;

function updateMobileProcess() {
  const first = processMarkers[0].y;
  const last = processMarkers.at(-1).y;
  const readingPoint = window.innerHeight * .48 - processSection.getBoundingClientRect().top;
  const current = Math.min(last, Math.max(first, readingPoint));
  mobileProcessDot.style.transform = "translateY(" + (current - first) + "px)";
  const nearest = processMarkers.reduce((closest, marker) =>
    Math.abs(marker.y - current) < Math.abs(closest.y - current) ? marker : closest).photo;
  if (activeProcessPhoto !== nearest) {
    activeProcessPhoto?.classList.remove("is-mobile-step-active");
    nearest.classList.add("is-mobile-step-active");
    activeProcessPhoto = nearest;
  }
}

function queueMobileProcess() {
  if (processScrollFrame || mobileProcessRail.hidden) return;
  processScrollFrame = requestAnimationFrame(() => {
    processScrollFrame = 0;
    if (!mobileProcessRail.hidden) updateMobileProcess();
  });
}

function layoutMobileProcess() {
  const photos = [...processSteps.querySelectorAll(".step-photo")];
  mobileProcessRail.hidden = !stackedProcess.matches || reducedMotion.matches ||
    Boolean(document.documentElement.dataset.processOff) || photos.length < 2 || !processSteps.offsetWidth;
  if (mobileProcessRail.hidden) {
    activeProcessPhoto?.classList.remove("is-mobile-step-active");
    activeProcessPhoto = undefined;
    return;
  }
  const origin = processSection.getBoundingClientRect();
  processMarkers = photos.map(photo => {
    const box = photo.getBoundingClientRect();
    return { photo, y: box.top - origin.top + box.height / 2 };
  });
  mobileProcessRail.style.top = processMarkers[0].y + "px";
  mobileProcessRail.style.height = processMarkers.at(-1).y - processMarkers[0].y + "px";
  queueMobileProcess();
}

new ResizeObserver(layoutMobileProcess).observe(processSteps);
stackedProcess.addEventListener("change", layoutMobileProcess);
reducedMotion.addEventListener("change", layoutMobileProcess);
window.addEventListener("scroll", queueMobileProcess, { passive: true });

const connection = navigator.connection;
const touchPrimary = window.matchMedia("(pointer: coarse)");
const backgroundClips = new Map();
let metricClipOffset = 0;
let metricClipTimer;
let servicesVisible = false;
const serviceVisibility = new IntersectionObserver(([entry]) => {
  servicesVisible = entry.isIntersecting;
  updateBackgroundClips();
});
serviceVisibility.observe(document.querySelector("#services"));
const clipVisibility = new IntersectionObserver(entries => {
  for (const entry of entries) backgroundClips.get(entry.target).visibility = entry.intersectionRatio;
  updateBackgroundClips();
}, { threshold: [.35, .65] });

function registerBackgroundClip(video, src, setting) {
  backgroundClips.set(video, { src, setting, visibility: 0 });
  if (setting !== "serviceClipsOff") clipVisibility.observe(video);
}

function updateBackgroundClips() {
  const limitedConnection = connection?.saveData || ["slow-2g", "2g", "3g"].includes(connection?.effectiveType);
  const motionAllowed = !document.hidden && !reducedMotion.matches;
  const playServices = motionAllowed && servicesVisible && !document.documentElement.dataset.serviceClipsOff;
  const allowPlayback = motionAllowed && !limitedConnection && !touchPrimary.matches;
  const eligible = allowPlayback ? [...backgroundClips]
    .filter(([, clip]) => clip.visibility >= .35 && !document.documentElement.dataset[clip.setting])
    .sort(([, a], [, b]) => b.visibility - a.visibility) : [];
  const visibleMetrics = eligible.filter(([, clip]) => clip.setting === "metricClipsOff");
  clearTimeout(metricClipTimer);
  if (visibleMetrics.length > 2) {
    metricClipTimer = setTimeout(() => {
      metricClipOffset = (metricClipOffset + 2) % visibleMetrics.length;
      updateBackgroundClips();
    }, 4400);
  } else {
    metricClipOffset = 0;
  }
  const metricsInOrder = [...visibleMetrics.slice(metricClipOffset), ...visibleMetrics.slice(0, metricClipOffset)];
  const visibleProcess = eligible.filter(([, clip]) => clip.setting === "processClipsOff");
  const selected = !visibleMetrics.length && visibleProcess.length === 3
    ? visibleProcess
    : [...metricsInOrder, ...visibleProcess].slice(0, 2);
  const playing = selected.map(([video]) => video);
  for (const [video, clip] of backgroundClips) {
    if (clip.setting === "serviceClipsOff" ? playServices : playing.includes(video)) {
      if (!video.hasAttribute("src")) video.src = clip.src;
      if (video.paused) video.play().catch(() => {});
    } else if (!video.paused) {
      video.pause();
    }
  }
}

for (const preference of [reducedMotion, touchPrimary, connection]) {
  preference?.addEventListener?.("change", updateBackgroundClips);
}
document.addEventListener("visibilitychange", updateBackgroundClips);

for (const name of ["meeting", "development", "finalizing"]) {
  const photo = document.querySelector("#step-" + name + " .step-photo img");
  if (!photo || photo.hidden || !["jpg", "webp"].some(
    extension => photo.getAttribute("src") === "assets/process-" + name + "." + extension
  )) continue;
  const video = document.createElement("video");
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = "none";
  video.setAttribute("aria-hidden", "true");
  video.addEventListener("playing", () => video.classList.add("is-playing"));
  photo.after(video);
  registerBackgroundClip(video, "assets/process-" + name + ".mp4", "processClipsOff");
}
const layers = [150, 106, 77, 33].map((lag, index) => ({
  element: cursorTrail.children[index], lag, x: 0, y: 0
}));
let cursorFrame = 0;
let lastCursorFrame = 0;
let mouseX = 0;
let mouseY = 0;

function hideCursor() {
  cursorTrail.classList.remove("is-visible");
  cancelAnimationFrame(cursorFrame);
  cursorFrame = 0;
}

function renderCursorLayer(layer) {
  layer.element.style.transform = "translate3d(" + layer.x + "px, " + layer.y + "px, 0)";
}

function followPointer(now) {
  const elapsed = Math.min(36, now - lastCursorFrame);
  lastCursorFrame = now;
  let moving = false;
  for (const layer of layers) {
    const distance = Math.hypot(mouseX - layer.x, mouseY - layer.y);
    const ease = distance < 0.25 ? 1 : 1 - Math.exp(-elapsed / layer.lag);
    layer.x += (mouseX - layer.x) * ease;
    layer.y += (mouseY - layer.y) * ease;
    renderCursorLayer(layer);
    moving ||= ease < 1;
  }
  cursorFrame = moving ? requestAnimationFrame(followPointer) : 0;
}

document.addEventListener("pointermove", event => {
  const editable = event.target.closest('input, textarea, select, [contenteditable="true"]');
  if (document.documentElement.dataset.cursorOff || !finePointer.matches || reducedMotion.matches || event.pointerType !== "mouse" || editable) {
    hideCursor();
    return;
  }
  mouseX = event.clientX;
  mouseY = event.clientY;
  if (!cursorTrail.classList.contains("is-visible")) {
    for (const layer of layers) {
      layer.x = mouseX;
      layer.y = mouseY;
      renderCursorLayer(layer);
    }
    cursorTrail.classList.add("is-visible");
  } else if (!cursorFrame) {
    lastCursorFrame = performance.now();
    cursorFrame = requestAnimationFrame(followPointer);
  }
}, { passive: true });
document.documentElement.addEventListener("pointerleave", hideCursor);
window.addEventListener("blur", hideCursor);
finePointer.addEventListener("change", hideCursor);
reducedMotion.addEventListener("change", hideCursor);

const metrics = document.querySelector(".metrics");
const metricFootage = ["stat-completed", "stat-happy", "stat-repeat", "stat-team"];
for (const [index, card] of [...metrics.querySelectorAll(".metric-item")].entries()) {
  if (card.style.getPropertyValue("--stat-photo") || !metricFootage[index]) continue;
  const video = document.createElement("video");
  video.className = "metric-video";
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = "none";
  video.setAttribute("aria-hidden", "true");
  video.addEventListener("playing", () => video.classList.add("is-playing"));
  video.addEventListener("pause", () => video.classList.remove("is-playing"));
  card.prepend(video);
  registerBackgroundClip(video, "assets/" + metricFootage[index] + ".mp4", "metricClipsOff");
}
const counters = [...metrics.querySelectorAll("strong")].map(element => {
  const target = Number(element.textContent);
  const value = document.createElement("span");
  value.textContent = target;
  value.setAttribute("aria-hidden", "true");
  element.setAttribute("aria-label", String(target));
  element.replaceChildren(value);
  return { value, target };
});
let countFrame = 0;

function showCount(progress) {
  for (const { value, target } of counters) {
    value.textContent = 1 + Math.round((target - 1) * progress);
  }
}

function startCount() {
  cancelAnimationFrame(countFrame);
  if (reducedMotion.matches || document.documentElement.dataset.countersOff) {
    showCount(1);
    return;
  }
  showCount(0);
  const start = performance.now();
  function tick(now) {
    const progress = Math.max(0, Math.min((now - start) / 900, 1));
    showCount(1 - (1 - progress) ** 2);
    if (progress < 1) countFrame = requestAnimationFrame(tick);
  }
  countFrame = requestAnimationFrame(tick);
}

new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) startCount();
    else cancelAnimationFrame(countFrame);
  }
}).observe(metrics);

const reviewTrack = document.querySelector("#testimonial-track");
const reviewCards = [...reviewTrack.querySelectorAll(".review-card")];
const reviewControls = document.querySelector(".testimonial-controls");
const rotationEnabled = !document.documentElement.dataset.reviewsOff;
let reviewsVisible = false;
let reviewTimer;
const reviewDelay = Number(reviewTrack.dataset.intervalSeconds || 3) * 1000;

function cloneReview(card) {
  const clone = card.cloneNode(true);
  clone.removeAttribute("id");
  clone.setAttribute("aria-hidden", "true");
  clone.inert = true;
  return clone;
}

const reviewPadding = reviewCards.length > 1 ? Math.min(2, reviewCards.length) : 0;
if (reviewPadding) {
  reviewTrack.prepend(...reviewCards.slice(-reviewPadding).map(cloneReview));
  reviewTrack.append(...reviewCards.slice(0, reviewPadding).map(cloneReview));
}
const reviewSlides = [...reviewTrack.children];
const slideOffset = slide => slide.offsetLeft - reviewSlides[0].offsetLeft;

function nearestReview() {
  return reviewSlides.reduce((nearest, slide, index) =>
    Math.abs(slideOffset(slide) - reviewTrack.scrollLeft) <
      Math.abs(slideOffset(reviewSlides[nearest]) - reviewTrack.scrollLeft) ? index : nearest, 0);
}

function normalizeReviewPosition() {
  const current = nearestReview();
  const lastOriginal = reviewPadding + reviewCards.length - 1;
  const real = current < reviewPadding ? current + reviewCards.length
    : current > lastOriginal ? current - reviewCards.length : current;
  if (real !== current) reviewTrack.scrollTo({ left: slideOffset(reviewSlides[real]), behavior: "instant" });
  return real;
}

if (reviewPadding) {
  reviewTrack.scrollTo({ left: slideOffset(reviewCards[0]), behavior: "instant" });
  if ("onscrollend" in reviewTrack) reviewTrack.addEventListener("scrollend", normalizeReviewPosition);
  else {
    let settle;
    reviewTrack.addEventListener("scroll", () => {
      clearTimeout(settle);
      settle = setTimeout(normalizeReviewPosition, 130);
    }, { passive: true });
  }
}

function moveReview(direction) {
  if (reviewCards.length < 2) return;
  const next = normalizeReviewPosition() + direction;
  reviewTrack.scrollTo({
    left: slideOffset(reviewSlides[next]),
    behavior: reducedMotion.matches ? "instant" : "smooth"
  });
}

reviewControls.hidden = reviewCards.length < 2;
reducedMotion.addEventListener("change", scheduleReview);
for (const button of reviewControls.querySelectorAll("[data-review-step]")) {
  button.addEventListener("click", () => {
    moveReview(Number(button.dataset.reviewStep));
    scheduleReview();
  });
}

new IntersectionObserver(([entry]) => {
  reviewsVisible = entry.isIntersecting;
  scheduleReview();
}).observe(reviewTrack);

function scheduleReview() {
  clearTimeout(reviewTimer);
  if (!rotationEnabled || !reviewsVisible || reducedMotion.matches ||
      document.hidden || reviewTrack.contains(document.activeElement) ||
      reviewControls.querySelector(":focus-visible") || reviewCards.length < 2) return;
  reviewTimer = setTimeout(() => {
    moveReview(1);
    scheduleReview();
  }, reviewDelay);
}

const testimonialSection = reviewTrack.closest(".testimonials");
testimonialSection.addEventListener("focusin", scheduleReview);
testimonialSection.addEventListener("focusout", () => queueMicrotask(scheduleReview));
document.addEventListener("visibilitychange", scheduleReview);

const teamShareStatus = document.querySelector("#team-share-status");
for (const button of document.querySelectorAll(".team-share")) {
  button.hidden = false;
  button.addEventListener("click", async () => {
    const profile = button.closest("article");
    const url = new URL(window.location.href);
    url.hash = profile.id;
    try {
      if (navigator.share) {
        await navigator.share({ title: profile.querySelector("h3").textContent, url: url.href });
      } else {
        await navigator.clipboard.writeText(url.href);
        teamShareStatus.classList.remove("sr-only");
        teamShareStatus.textContent = "Profile link copied.";
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        teamShareStatus.classList.remove("sr-only");
        teamShareStatus.textContent = "Profile link: " + url.href;
      }
    }
  });
}





const whatsappButton = document.querySelector(".whatsapp-button");
const contactPhone = document.querySelector('.footer-contact a[href^="tel:"]');
const savedWhatsApp = JSON.parse(document.querySelector("#site-settings-data").textContent).fields?.["public.whatsapp"];
const whatsappNumber = savedWhatsApp?.trim().replace(/^\+/, "") ||
  (contactPhone && !contactPhone.hidden ? contactPhone.getAttribute("href").slice(4).replace(/[^0-9]/g, "") : "");
whatsappButton.hidden = !/^[1-9]\d{6,14}$/.test(whatsappNumber);
if (!whatsappButton.hidden) whatsappButton.href = "https://wa.me/" + whatsappNumber;

const serviceDetails = [...document.querySelectorAll("#services .card details")];
const detailTimers = new Map();

function closeServiceDetails(details) {
  clearTimeout(detailTimers.get(details));
  detailTimers.delete(details);
  if (details.open && details.contains(document.activeElement) &&
      !document.activeElement.closest("summary")) details.querySelector("summary").focus({ preventScroll: true });
  details.open = false;
}

for (const details of serviceDetails) {
  closeServiceDetails(details);
  details.name = "service-details";
  details.addEventListener("toggle", () => {
    clearTimeout(detailTimers.get(details));
    detailTimers.delete(details);
    if (details.open) detailTimers.set(details, setTimeout(() => closeServiceDetails(details), 5 * 60 * 1000));
  });
}
window.addEventListener("pageshow", event => {
  if (event.persisted) serviceDetails.forEach(closeServiceDetails);
});

for (const card of document.querySelectorAll("#services .card")) {
  const file = siteEditor.serviceMedia[card.id] || card.dataset.media;
  if (!file && !card.dataset.clip) continue;
  const clipVersion = file === "forex" ? "?v=strategy-monitor" : "";
  const scene = document.createElement("div");
  scene.className = "service-scene";
  scene.setAttribute("aria-hidden", "true");
  card.append(scene);
  if (file) {
    const poster = document.createElement("img");
    poster.alt = "";
    poster.loading = "lazy";
    poster.decoding = "async";
    poster.src = "assets/service-" + file + ".webp" + clipVersion;
    scene.append(poster);
  }
  const video = document.createElement("video");
  video.defaultMuted = true;
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = "none";
  video.addEventListener("playing", () => video.classList.add("is-playing"));
  scene.append(video);
  registerBackgroundClip(video, card.dataset.clip || "assets/service-" + file + ".mp4" + clipVersion, "serviceClipsOff");
}
