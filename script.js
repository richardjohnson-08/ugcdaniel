"use strict";

document.documentElement.classList.add("js");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const revealItems = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window && !reduceMotion) {
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealItems.forEach((item, index) => {
    item.style.transitionDelay = `${Math.min(index % 4, 3) * 65}ms`;
    observer.observe(item);
  });
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

const typewriterParagraphs = [...document.querySelectorAll(".hero-about [data-typewriter]")];
let typewriterStarted = false;

function startTypewriter() {
  if (typewriterStarted || reduceMotion) return;
  typewriterStarted = true;

  const paragraphs = typewriterParagraphs.map((paragraph) => {
    const text = paragraph.textContent;
    const visibleText = document.createElement("span");
    const accessibleText = document.createElement("span");
    visibleText.setAttribute("aria-hidden", "true");
    accessibleText.className = "visually-hidden";
    accessibleText.textContent = text;
    paragraph.replaceChildren(visibleText, accessibleText);
    return { paragraph, text, visibleText };
  });

  function typeParagraph(index) {
    if (index >= paragraphs.length) return;
    const { paragraph, text, visibleText } = paragraphs[index];
    let position = 0;
    paragraph.classList.add("is-typing");

    function typeCharacter() {
      position += 1;
      visibleText.textContent = text.slice(0, position);
      if (position < text.length) {
        const lastCharacter = text[position - 1];
        const pause = /[.!?]/.test(lastCharacter) ? 170 : /[,;:]/.test(lastCharacter) ? 85 : 36;
        window.setTimeout(typeCharacter, pause);
      } else {
        paragraph.classList.remove("is-typing");
        window.setTimeout(() => typeParagraph(index + 1), 220);
      }
    }

    typeCharacter();
  }

  typeParagraph(0);
}

if (typewriterParagraphs.length && !reduceMotion) {
  const aboutSection = document.querySelector(".hero-about");
  if ("IntersectionObserver" in window && aboutSection) {
    const typewriterObserver = new IntersectionObserver((entries, observer) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        startTypewriter();
      }
    }, { threshold: 0.1 });
    typewriterObserver.observe(aboutSection);
  } else {
    startTypewriter();
  }
}

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const target = document.querySelector(link.getAttribute("href"));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", link.getAttribute("href"));
    closeMenu();
  });
});

function closeMenu() {
  document.body.classList.remove("menu-open");
}

const toast = document.querySelector(".toast");
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
}

async function copyEmail(button) {
  const email = button.dataset.email;
  try {
    await navigator.clipboard.writeText(email);
    showToast("Copied to clipboard ✓");
  } catch {
    window.location.href = `mailto:${email}`;
    showToast("Your email app is ready.");
  }
}

document.querySelectorAll(".copy-email").forEach((button) => {
  button.addEventListener("click", () => copyEmail(button));
});

const theater = document.querySelector(".theater");
const theaterVideo = theater.querySelector(".theater-video");
const theaterTitle = theater.querySelector(".theater-title");
const theaterMessage = theater.querySelector(".theater-message");
const theaterClose = theater.querySelector(".theater-close");
let activeCardVideo = null;

function setVideoSource(video, source) {
  if (video.dataset.loadedSource === source) return;
  video.src = source;
  video.dataset.loadedSource = source;
  video.load();
}

function showVideoError(video, message) {
  const note = video.closest(".theater-screen")?.querySelector(".theater-message")
    || video.closest(".hero-showcase")?.querySelector(".reel-note");
  if (!note) return;
  note.textContent = message;
  note.hidden = false;
}

document.querySelectorAll(".work-video").forEach((video) => {
  const frame = video.closest(".video-frame");
  const source = video.dataset.src;
  const playButton = frame.querySelector(".video-play");
  const muteButton = frame.querySelector(".card-mute");

  video.addEventListener("timeupdate", () => {
    if (video.duration) frame.style.setProperty("--progress", `${(video.currentTime / video.duration) * 100}%`);
  });
  video.addEventListener("play", () => frame.classList.add("is-playing"));
  video.addEventListener("pause", () => frame.classList.remove("is-playing"));
  video.addEventListener("ended", () => frame.classList.remove("is-playing"));
  video.addEventListener("error", () => {
    frame.classList.remove("is-playing");
    playButton.setAttribute("aria-label", `${playButton.getAttribute("aria-label").replace(/^Play /, "Video not added for ")}`);
  });

  frame.addEventListener("pointerenter", () => {
    if (window.matchMedia("(hover: hover)").matches && !video.dataset.loadedSource) {
      setVideoSource(video, source);
      video.play().catch(() => {});
    }
  });
  frame.addEventListener("pointerleave", () => {
    if (document.activeElement !== playButton) {
      video.pause();
      video.currentTime = 0;
    }
  });
  playButton.addEventListener("click", () => {
    activeCardVideo = video;
    theaterTitle.textContent = `${frame.querySelector(".video-top-tag").textContent} / ${video.getAttribute("aria-label")}`;
    theaterMessage.hidden = true;
    theaterVideo.dataset.loadedSource = "";
    setVideoSource(theaterVideo, source);
    theater.showModal();
    theaterVideo.play().catch(() => {});
  });
  muteButton.addEventListener("click", () => {
    video.muted = !video.muted;
    muteButton.setAttribute("aria-pressed", String(!video.muted));
    muteButton.setAttribute("aria-label", video.muted ? "Unmute preview" : "Mute preview");
    if (!video.dataset.loadedSource) setVideoSource(video, source);
    video.play().catch(() => {});
  });
});

theaterVideo.addEventListener("error", () => {
  showVideoError(theaterVideo, "This is a sample frame. Add the approved video file to the path in the README to enable playback.");
});
theaterVideo.addEventListener("canplay", () => { theaterMessage.hidden = true; });
theaterClose.addEventListener("click", () => theater.close());
theater.addEventListener("click", (event) => {
  if (event.target === theater) theater.close();
});
theater.addEventListener("close", () => {
  theaterVideo.pause();
  theaterVideo.removeAttribute("src");
  theaterVideo.dataset.loadedSource = "";
  theaterVideo.load();
  theaterMessage.hidden = true;
  if (activeCardVideo) {
    activeCardVideo.pause();
    activeCardVideo.currentTime = 0;
    activeCardVideo = null;
  }
});

document.querySelectorAll(".service-pill").forEach((button) => {
  button.addEventListener("click", () => {
    const pressed = button.getAttribute("aria-pressed") === "true";
    button.setAttribute("aria-pressed", String(!pressed));
  });
});

const inquiryForm = document.querySelector(".inquiry-form");
const formStatus = inquiryForm.querySelector(".form-status");

inquiryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!inquiryForm.reportValidity()) return;

  const data = new FormData(inquiryForm);
  const services = [...inquiryForm.querySelectorAll(".service-pill[aria-pressed='true']")]
    .map((button) => button.textContent.trim());
  const subject = `Campaign inquiry from ${data.get("name")}`;
  const body = [
    `Name: ${data.get("name")}`,
    `Brand or website: ${data.get("brand")}`,
    `Services: ${services.length ? services.join(", ") : "Not selected"}`,
    `Timeline: ${data.get("timeline")}`,
    "",
    "Campaign notes:",
    data.get("notes") || "None"
  ].join("\n");

  formStatus.textContent = "Your email draft is ready. If it did not open, send these details to bstories001@gmail.com.";
  formStatus.hidden = false;
  window.location.href = `mailto:bstories001@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});

const portraitImages = document.querySelectorAll(".portrait-image, .about-portrait img");
portraitImages.forEach((image) => {
  image.addEventListener("error", () => {
    image.hidden = true;
  });
});
