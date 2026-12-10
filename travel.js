const offers = [...document.querySelectorAll('.offer-card')];
const resultCount = document.querySelector('#resultCount');
const offerPlans = document.querySelector('#offerPlans');
const offerPinLayer = document.querySelector('#offerGlobePins');
const carouselControllers = new WeakMap();

function showDestinationPlan(destination) {
  const selectedOffer = document.getElementById(`offer-${destination}`);
  if (!selectedOffer) return;

  const carousel = carouselControllers.get(offerPlans);
  if (carousel?.isActive()) {
    carousel.goTo(offers.indexOf(selectedOffer));
  } else {
    for (const offer of offers) offer.hidden = offer !== selectedOffer;
  }
  offerPlans.dataset.activeOffer = destination;
  if (resultCount) {
    resultCount.textContent = `Showing the ${selectedOffer.querySelector('h3').textContent} travel plan`;
  }

  selectedOffer.querySelector('details').open = true;
  const resultTop = (resultCount || selectedOffer).getBoundingClientRect().top;
  if (resultTop < 84 || resultTop > window.innerHeight - 120) {
    document.querySelector('#offers').scrollIntoView({ block: 'start' });
  }
}

offerPinLayer.addEventListener('click', event => {
  const pin = event.target.closest('[data-offer]');
  if (!pin) return;
  showDestinationPlan(pin.dataset.offer);
});

document.querySelectorAll('.exp-card a[href^="#offer-"]').forEach(link => {
  link.addEventListener('click', () => {
    showDestinationPlan(link.hash.slice('#offer-'.length));
  });
});

const bookingForm = document.querySelector('#bookingForm');
document.querySelectorAll('[data-book]').forEach(button => {
  button.addEventListener('click', () => {
    const trip = `I’m interested in the ${button.dataset.book} tour.`;
    const details = bookingForm.elements.details;
    details.value = [trip, details.value.replace(/^I’m interested in the .+ tour\.\s*/, '')].filter(Boolean).join('\n\n');
    bookingForm.elements.fullName.focus();
  });
});
bookingForm.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(bookingForm);
  const body = `Name: ${fields.get('fullName')}\nPhone: ${fields.get('phone')}\nEmail: ${fields.get('email')}\n\n${fields.get('details')}`;
  window.location.href = `mailto:info@yaatrix.com?subject=YaatriX%20tour%20inquiry&body=${encodeURIComponent(body)}`;
});

const menuButton = document.querySelector('#menuBtn');
const mobileMenu = document.querySelector('#mobileMenu');
function toggleMenu(open) {
  document.body.classList.toggle('menu-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menuButton.addEventListener('click', () => toggleMenu(!document.body.classList.contains('menu-open')));
mobileMenu.addEventListener('click', event => {
  if (event.target.closest('a')) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('menu-open')) {
    toggleMenu(false);
    menuButton.focus();
  }
});

function setupCarousel(carousel) {
  const track = carousel.querySelector('.carousel-track') || carousel;
  const slides = [...track.children].filter(slide => slide.matches('article'));
  const visibleSlides = Number(carousel.dataset.visibleSlides) || 1;
  const controls = carousel.querySelector('.carousel-controls');
  const position = controls.querySelector('.carousel-position');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileOnly = carousel.classList.contains('mobile-autoplay-carousel');
  const mobileBreakpoint = window.matchMedia('(max-width: 720px)');
  const initialHidden = slides.map(slide => slide.hidden);
  let activeIndex = 0;
  let playing = !motionPreference.matches;
  let inView = false;
  let hovered = false;
  let active = false;
  let swipeStart = null;
  let suppressClick = false;
  let timer;
  let transition;

  if (carousel === offerPlans) {
    activeIndex = Math.max(0, slides.findIndex(slide => slide.id === `offer-${offerPlans.dataset.activeOffer}`));
  }

  function scheduleSlide() {
    clearTimeout(timer);
    if (active && playing && inView && !hovered && !swipeStart && !document.hidden && !carousel.contains(document.activeElement)) {
      timer = setTimeout(() => changeSlide(1), 4000);
    }
  }

  function renderSlide() {
    const visibleNumbers = [];
    slides.forEach((slide, index) => {
      const slot = (index - activeIndex + slides.length) % slides.length;
      slide.dataset.slideSlot = String(slot);
      slide.setAttribute('aria-hidden', String(slot >= visibleSlides));
    });
    if (carousel === offerPlans) {
      const selectedOffer = slides[activeIndex];
      offerPlans.dataset.activeOffer = selectedOffer.id.replace(/^offer-/, '');
      if (resultCount) {
        resultCount.textContent = `Showing the ${selectedOffer.querySelector('h3').textContent} travel plan`;
      }
    }
    for (let slot = 0; slot < visibleSlides; slot++) {
      visibleNumbers.push((activeIndex + slot) % slides.length + 1);
    }
    position.textContent = `${visibleNumbers.join(', ')} / ${slides.length}`;
  }

  function changeSlide(step) {
    if (!active) return;
    activeIndex = (activeIndex + step + slides.length) % slides.length;
    renderSlide();
    transition?.cancel();
    if (!motionPreference.matches) {
      const incomingIndex = (activeIndex + (step > 0 ? visibleSlides - 1 : 0)) % slides.length;
      const distance = visibleSlides > 1 ? 24 : 100;
      transition = slides[incomingIndex].animate(
        [{ transform: `translateX(${step * distance}%)`, opacity: 0.4 }, { transform: 'translateX(0)', opacity: 1 }],
        { duration: 420, easing: 'ease-out' }
      );
    }
    scheduleSlide();
  }

  function setActive(enabled) {
    if (active === enabled) return;
    active = enabled;
    carousel.classList.toggle('is-ready', active);
    controls.hidden = !active;
    if (mobileOnly) {
      slides.forEach((slide, index) => {
        slide.hidden = active
          ? false
          : carousel === offerPlans
            ? slide.id !== `offer-${offerPlans.dataset.activeOffer}`
            : initialHidden[index];
        if (!active) {
          slide.removeAttribute('aria-hidden');
          delete slide.dataset.slideSlot;
        }
      });
    }
    if (active) {
      if (carousel === offerPlans) {
        const selectedIndex = slides.findIndex(slide => slide.id === `offer-${offerPlans.dataset.activeOffer}`);
        if (selectedIndex >= 0) activeIndex = selectedIndex;
      }
      renderSlide();
      scheduleSlide();
    } else {
      clearTimeout(timer);
      transition?.cancel();
    }
  }

  controls.querySelector('[data-carousel-previous]').addEventListener('click', () => changeSlide(-1));
  controls.querySelector('[data-carousel-next]').addEventListener('click', () => changeSlide(1));
  carousel.addEventListener('pointerenter', event => {
    hovered = event.pointerType === 'mouse';
    scheduleSlide();
  });
  carousel.addEventListener('pointerleave', () => {
    hovered = false;
    scheduleSlide();
  });
  carousel.addEventListener('pointerdown', event => {
    if (!mobileOnly || !mobileBreakpoint.matches || event.pointerType !== 'touch' || !event.isPrimary || !event.target.closest('article')) return;
    swipeStart = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    scheduleSlide();
  });
  carousel.addEventListener('pointerup', event => {
    if (!swipeStart || event.pointerId !== swipeStart.pointerId) return;
    const deltaX = event.clientX - swipeStart.x;
    const deltaY = event.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(deltaX) < 45 || Math.abs(deltaX) <= Math.abs(deltaY)) {
      scheduleSlide();
      return;
    }
    suppressClick = true;
    setTimeout(() => {
      suppressClick = false;
    }, 500);
    changeSlide(deltaX < 0 ? 1 : -1);
  });
  carousel.addEventListener('pointercancel', event => {
    if (!swipeStart || event.pointerId !== swipeStart.pointerId) return;
    swipeStart = null;
    scheduleSlide();
  });
  carousel.addEventListener('click', event => {
    if (!suppressClick) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  carousel.addEventListener('focusin', scheduleSlide);
  carousel.addEventListener('focusout', () => queueMicrotask(scheduleSlide));
  document.addEventListener('visibilitychange', scheduleSlide);
  motionPreference.addEventListener('change', event => {
    playing = !event.matches;
    if (event.matches) transition?.cancel();
    scheduleSlide();
  });
  if (mobileOnly) mobileBreakpoint.addEventListener('change', event => setActive(event.matches));
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    scheduleSlide();
  }).observe(carousel);

  setActive(!mobileOnly || mobileBreakpoint.matches);
  carouselControllers.set(carousel, {
    isActive: () => active,
    goTo: index => {
      if (!active) return;
      activeIndex = (index + slides.length) % slides.length;
      renderSlide();
      scheduleSlide();
    },
  });
}

document.querySelectorAll('.card-carousel').forEach(setupCarousel);
