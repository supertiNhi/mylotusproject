const revealItems = Array.from(document.querySelectorAll("[data-reveal]"));
const readingSections = Array.from(document.querySelectorAll(".lotus-stage, main section"));
const pageBody = document.body;
const bloomLoader = document.querySelector(".bloom-loader");
const lotusModel = document.querySelector("#lotusModel");
const modelTintPicker = document.querySelector("#modelTint");

const finishBloomLoader = () => {
  if (!bloomLoader || !pageBody.classList.contains("is-loading")) {
    return;
  }

  pageBody.classList.add("is-ready");
  bloomLoader.classList.add("is-hidden");

  window.setTimeout(() => {
    pageBody.classList.remove("is-loading");
    bloomLoader.remove();
  }, 520);
};

if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  pageBody.classList.remove("is-loading");
  pageBody.classList.add("is-ready");
  bloomLoader?.remove();
} else {
  const startBloomExit = () => {
    window.setTimeout(finishBloomLoader, 1650);
  };

  if (document.readyState === "complete") {
    startBloomExit();
  } else {
    window.addEventListener("load", startBloomExit, { once: true });
  }
}

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) {
        return;
      }

      entry.target.classList.add("is-visible");
      revealObserver.unobserve(entry.target);
    });
  },
  {
    threshold: 0.2,
    rootMargin: "0px 0px -10% 0px"
  }
);

revealItems.forEach((item, index) => {
  item.style.transitionDelay = `${index * 120}ms`;
  revealObserver.observe(item);
});

let activeReadingIndex = 0;

const updateBackdropFromSection = (index) => {
  const clampedIndex = Math.max(0, index);
  activeReadingIndex = clampedIndex;

  const shiftY = Math.min(clampedIndex * 10, 70);
  const opacity = Math.min(0.3 + clampedIndex * 0.014, 0.42);

  document.documentElement.style.setProperty("--lotus-bg-y", `${shiftY}px`);
  document.documentElement.style.setProperty("--lotus-bg-opacity", `${opacity}`);
};

const scrollSpyObserver = new IntersectionObserver(
  (entries) => {
    const visibleEntries = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

    if (visibleEntries.length === 0) {
      return;
    }

    const topVisible = visibleEntries[0];
    const sectionIndex = readingSections.indexOf(topVisible.target);
    if (sectionIndex >= 0) {
      updateBackdropFromSection(sectionIndex);
    }
  },
  {
    threshold: [0.2, 0.45, 0.7],
    rootMargin: "-18% 0px -30% 0px"
  }
);

readingSections.forEach((section) => {
  scrollSpyObserver.observe(section);

  section.addEventListener("pointerenter", () => {
    pageBody.classList.add("is-reading-focus");
  });

  section.addEventListener("pointerleave", () => {
    pageBody.classList.remove("is-reading-focus");
  });
});

updateBackdropFromSection(activeReadingIndex);

const hexToRgb01 = (hexColor) => {
  const normalized = hexColor.replace("#", "");
  const safeHex = normalized.length === 3
    ? normalized.split("").map((ch) => ch + ch).join("")
    : normalized;

  const intValue = Number.parseInt(safeHex, 16);
  if (Number.isNaN(intValue)) {
    return [1, 1, 1];
  }

  return [
    ((intValue >> 16) & 255) / 255,
    ((intValue >> 8) & 255) / 255,
    (intValue & 255) / 255
  ];
};

const tintLotusModel = (hexColor) => {
  if (!lotusModel?.model) {
    return;
  }

  const [r, g, b] = hexToRgb01(hexColor);
  lotusModel.model.materials.forEach((material) => {
    material.pbrMetallicRoughness?.setBaseColorFactor([r, g, b, 1]);
  });
};

if (lotusModel) {
  lotusModel.addEventListener("finished", () => {
    lotusModel.pause();
    if (Number.isFinite(lotusModel.duration)) {
      lotusModel.currentTime = lotusModel.duration;
    }

    lotusModel.setAttribute("auto-rotate", "");
    lotusModel.setAttribute("auto-rotate-delay", "0");
  });

  lotusModel.addEventListener("load", () => {
    if (modelTintPicker) {
      tintLotusModel(modelTintPicker.value);
    }
  });
}

if (modelTintPicker) {
  modelTintPicker.addEventListener("input", (event) => {
    tintLotusModel(event.target.value);
  });
}

const carousels = Array.from(document.querySelectorAll("[data-carousel]"));

carousels.forEach((carousel) => {
  const track = carousel.querySelector(".carousel-track");
  const prevBtn = carousel.querySelector(".carousel-btn.prev");
  const nextBtn = carousel.querySelector(".carousel-btn.next");
  const dots = Array.from(carousel.querySelectorAll(".carousel-dot"));

  if (!track || dots.length === 0) {
    return;
  }

  const updateActiveDot = () => {
    const slideWidth = track.clientWidth;
    if (slideWidth <= 0) {
      return;
    }

    const rawIndex = track.scrollLeft / slideWidth;
    const index = Math.min(dots.length - 1, Math.max(0, Math.round(rawIndex)));

    dots.forEach((dot, dotIndex) => {
      const isActive = dotIndex === index;
      dot.classList.toggle("is-active", isActive);
      if (isActive) {
        dot.setAttribute("aria-current", "true");
      } else {
        dot.removeAttribute("aria-current");
      }
    });
  };

  const scrollBySlide = (direction) => {
    const step = Math.max(track.clientWidth * 0.92, 1);
    track.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  prevBtn?.addEventListener("click", () => {
    scrollBySlide(-1);
  });

  nextBtn?.addEventListener("click", () => {
    scrollBySlide(1);
  });

  dots.forEach((dot, index) => {
    dot.addEventListener("click", () => {
      const slideWidth = track.clientWidth;
      track.scrollTo({ left: slideWidth * index, behavior: "smooth" });
    });
  });

  track.addEventListener("scroll", updateActiveDot, { passive: true });
  window.addEventListener("resize", updateActiveDot);
  updateActiveDot();
});
