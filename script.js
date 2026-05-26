const header = document.querySelector("[data-header]");
const leadForm = document.querySelector(".lead-form");
const formStatus = document.querySelector("[data-form-status]");
const previewHosts = new Set(["", "localhost", "127.0.0.1", "::1", "zalmannn.github.io"]);
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const setHeaderState = () => {
  if (!header) return;
  header.classList.toggle("is-scrolled", window.scrollY > 24);
};

setHeaderState();
window.addEventListener("scroll", setHeaderState, { passive: true });

const revealTargets = document.querySelectorAll(
  [
    ".intro-strip__inner > *",
    ".section__heading",
    ".section__body",
    ".feature-card",
    ".state-list li",
    ".truth-panel",
    ".change-table",
    ".timeline__item",
    ".included-grid span",
    ".conditions article",
    ".offer-link",
    ".exclusive__copy",
    ".pill-list li",
    ".gallery__item",
    ".application__copy",
    ".lead-form",
  ].join(",")
);

revealTargets.forEach((element, index) => {
  element.classList.add("reveal");
  element.style.setProperty("--reveal-delay", `${(index % 6) * 70}ms`);

  if (element.matches(".section__heading, .application__copy, .truth-panel, .change-table, .lead-form")) {
    element.classList.add("reveal--soft");
  }
});

if (prefersReducedMotion || !("IntersectionObserver" in window)) {
  revealTargets.forEach((element) => element.classList.add("is-visible"));
} else {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    {
      root: null,
      rootMargin: "0px 0px -12% 0px",
      threshold: 0.14,
    }
  );

  revealTargets.forEach((element) => revealObserver.observe(element));
}

const heroMedia = document.querySelector(".hero__media");
const applicationSection = document.querySelector(".section--application");
let parallaxQueued = false;

const updateParallax = () => {
  parallaxQueued = false;

  if (prefersReducedMotion) return;

  if (heroMedia) {
    const heroShift = Math.min(window.scrollY * 0.08, 46);
    heroMedia.style.setProperty("--hero-shift", `${heroShift}px`);
  }

  if (applicationSection) {
    const rect = applicationSection.getBoundingClientRect();
    const rawShift = (window.innerHeight * 0.5 - rect.top) * 0.025;
    const applicationShift = Math.max(-18, Math.min(18, rawShift));
    applicationSection.style.setProperty("--application-shift", `${applicationShift}px`);
  }
};

const requestParallaxUpdate = () => {
  if (parallaxQueued || prefersReducedMotion) return;
  parallaxQueued = true;
  window.requestAnimationFrame(updateParallax);
};

updateParallax();
window.addEventListener("scroll", requestParallaxUpdate, { passive: true });
window.addEventListener("resize", requestParallaxUpdate);

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const targetId = link.getAttribute("href");
    if (!targetId || targetId === "#") return;

    const target = document.querySelector(targetId);
    if (!target) return;

    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

const normalizeTelegram = (value) => {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
};

const setStatus = (message, isError = false) => {
  if (!formStatus) return;
  formStatus.textContent = message;
  formStatus.classList.toggle("is-error", isError);
};

const validateLeadForm = (form) => {
  const requiredFields = Array.from(form.querySelectorAll("[required]"));
  const invalidField = requiredFields.find((field) => {
    if (field.type === "checkbox") return !field.checked;
    return !field.value.trim();
  });

  if (invalidField) {
    invalidField.focus();
    return false;
  }

  return true;
};

leadForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!validateLeadForm(leadForm)) {
    setStatus("Заполните обязательные поля, чтобы получить программу.", true);
    return;
  }

  const formData = new FormData(leadForm);
  const telegram = normalizeTelegram(String(formData.get("telegram") || ""));
  formData.set("telegram", telegram);

  const lead = Object.fromEntries(formData.entries());
  lead.createdAt = new Date().toISOString();
  localStorage.setItem("volgaExpeditionLead", JSON.stringify(lead));

  if (previewHosts.has(window.location.hostname)) {
    leadForm.reset();
    setStatus("Заявка сохранена в демо-режиме. Перед публикацией подключите endpoint формы.");
    return;
  }

  const payload = new URLSearchParams(formData);

  try {
    const response = await fetch(leadForm.action || "/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: payload.toString(),
    });

    if (!response.ok) {
      throw new Error(`Form endpoint returned ${response.status}`);
    }

    leadForm.reset();
    setStatus("Заявка отправлена. Программа и условия участия придут после связи организатора.");
  } catch (error) {
    setStatus("Не удалось отправить заявку. Проверьте подключение формы и попробуйте снова.", true);
  }
});
