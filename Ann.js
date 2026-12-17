document.body.classList.add("js");

const configuredImages = window.galleryImages;
const galleryImages = Array.isArray(configuredImages)
    ? configuredImages.filter((photo, index) => {
        const isLocalImage = photo
            && typeof photo.src === "string"
            && photo.src.startsWith("images/")
            && !photo.src.split("/").includes("..")
            && !photo.src.includes("\\");
        if (!isLocalImage) {
            console.error(`Gallery entry ${index + 1} must use a relative image path inside images/.`);
        }
        return isLocalImage;
    })
    : [];

if (!Array.isArray(configuredImages)) {
    console.error("gallery-images.js must define window.galleryImages as an array.");
}
const carousel = document.getElementById("carousel");
const carouselImage = document.getElementById("carousel-image");
const carouselEmpty = document.getElementById("carousel-empty");
const carouselCaption = document.getElementById("carousel-caption");
const carouselCount = document.getElementById("carousel-count");
const indicators = carousel.querySelector(".carousel-indicators");
const previousButton = carousel.querySelector(".carousel-button.previous");
const nextButton = carousel.querySelector(".carousel-button.next");
const heroImage = document.getElementById("hero-image");
const heroPlaceholder = document.getElementById("hero-placeholder");
const galleryGrid = document.getElementById("gallery-grid");
const galleryEmpty = document.getElementById("gallery-empty");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let activeIndex = 0;
let imageRequest = 0;
let autoplayTimer;
let touchStartX = null;

function preloadImage(source) {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error(`Unable to load image: ${source}`));
        image.src = source;
    });
}

function updateCarouselControls() {
    carouselCount.textContent = galleryImages.length
        ? `${activeIndex + 1} / ${galleryImages.length}`
        : "";
    indicators.querySelectorAll("button").forEach((indicator, index) => {
        const isCurrent = index === activeIndex;
        indicator.classList.toggle("active", isCurrent);
        indicator.setAttribute("aria-current", isCurrent ? "true" : "false");
    });
    previousButton.disabled = galleryImages.length < 2;
    nextButton.disabled = galleryImages.length < 2;
}

async function showImage(index) {
    if (!galleryImages.length) {
        return;
    }

    const nextIndex = (index + galleryImages.length) % galleryImages.length;
    const request = ++imageRequest;
    const photo = galleryImages[nextIndex];

    try {
        await preloadImage(photo.src);
        if (request !== imageRequest) {
            return;
        }

        activeIndex = nextIndex;
        carouselImage.src = photo.src;
        carouselImage.alt = photo.alt || `Anniversary photo ${nextIndex + 1}`;
        carouselImage.hidden = false;
        carouselImage.classList.remove("is-visible");
        requestAnimationFrame(() => carouselImage.classList.add("is-visible"));
        carouselEmpty.hidden = true;
        carouselCaption.textContent = photo.caption || "";
        carouselCaption.hidden = !photo.caption;
        carouselCount.hidden = galleryImages.length < 2;

        heroImage.src = photo.src;
        heroImage.alt = photo.alt || "A favourite anniversary moment";
        heroImage.hidden = false;
        heroPlaceholder.hidden = true;
        updateCarouselControls();
    } catch (error) {
        if (request === imageRequest) {
            console.error(error.message);
            carouselEmpty.textContent = "This photo could not be loaded. Check its filename in gallery-images.js.";
            carouselEmpty.hidden = false;
        }
    }
}

function startAutoplay() {
    window.clearInterval(autoplayTimer);
    if (galleryImages.length > 1 && !reducedMotion.matches) {
        autoplayTimer = window.setInterval(() => showImage(activeIndex + 1), 3000);
    }
}

galleryImages.forEach((photo, index) => {
    const card = document.createElement("button");
    const image = document.createElement("img");
    const caption = document.createElement("span");
    const number = document.createElement("span");

    card.type = "button";
    card.className = `gallery-card gallery-card-${(index % 5) + 1}`;
    card.setAttribute("aria-label", `View photo ${index + 1}: ${photo.alt || photo.caption || "Anniversary photograph"}`);
    image.src = photo.src;
    image.alt = photo.alt || "";
    image.loading = "lazy";
    caption.className = "gallery-card-caption";
    caption.textContent = photo.caption || `A favourite moment · ${String(index + 1).padStart(2, "0")}`;
    number.className = "gallery-card-number";
    number.textContent = String(index + 1).padStart(2, "0");

    image.addEventListener("error", () => {
        card.classList.add("is-unavailable");
        image.hidden = true;
        console.error(`Unable to load gallery image: ${photo.src}`);
    }, { once: true });
    card.addEventListener("click", () => {
        showImage(index);
        document.getElementById("slideshow").scrollIntoView({
            behavior: reducedMotion.matches ? "auto" : "smooth"
        });
    });

    card.append(image, caption, number);
    galleryGrid.appendChild(card);

    const indicator = document.createElement("button");
    indicator.type = "button";
    indicator.className = "carousel-indicator";
    indicator.setAttribute("aria-label", `Show photo ${index + 1}`);
    indicator.addEventListener("click", () => {
        showImage(index);
        startAutoplay();
    });
    indicators.appendChild(indicator);
});

galleryEmpty.hidden = galleryImages.length > 0;
updateCarouselControls();
if (galleryImages.length) {
    showImage(0);
    startAutoplay();
}

previousButton.addEventListener("click", () => {
    showImage(activeIndex - 1);
    startAutoplay();
});
nextButton.addEventListener("click", () => {
    showImage(activeIndex + 1);
    startAutoplay();
});
carousel.addEventListener("mouseenter", () => window.clearInterval(autoplayTimer));
carousel.addEventListener("mouseleave", startAutoplay);
carousel.addEventListener("focusin", () => window.clearInterval(autoplayTimer));
carousel.addEventListener("focusout", startAutoplay);
carousel.addEventListener("touchstart", (event) => {
    touchStartX = event.changedTouches[0].clientX;
}, { passive: true });
carousel.addEventListener("touchend", (event) => {
    if (touchStartX === null || galleryImages.length < 2) {
        return;
    }
    const distance = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(distance) > 45) {
        showImage(activeIndex + (distance < 0 ? 1 : -1));
        startAutoplay();
    }
    touchStartX = null;
}, { passive: true });

const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.getElementById("primary-navigation");

function closeNavigation() {
    menuToggle.setAttribute("aria-expanded", "false");
    navigation.classList.remove("is-open");
}

menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") !== "true";
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    navigation.classList.toggle("is-open", isOpen);
});
navigation.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeNavigation));
document.addEventListener("click", (event) => {
    if (!navigation.contains(event.target) && !menuToggle.contains(event.target)) {
        closeNavigation();
    }
});
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeNavigation();
    }
});

const revealObserver = "IntersectionObserver" in window
    ? new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-revealed");
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 })
    : null;

document.querySelectorAll(".reveal").forEach((element) => {
    if (revealObserver) {
        revealObserver.observe(element);
    } else {
        element.classList.add("is-revealed");
    }
});
