// =====================================================
// BookMyShowcase - Multi-Page Booking, Animation Control & Passes
// =====================================================

const STORAGE_KEY = "bookMyShowcase_booking";
const HISTORY_KEY = "bookMyShowcase_history";
const MOTION_KEY = "bookMyShowcase_motion";

// Ticket prices (in ₹) mapped by event name
const EVENT_PRICES = {
  Concert: 1200,
  Movie: 350,
  "Comedy Show": 600,
  Sports: 950,
  "Tech Conference": 1500,
};

/**
 * Formats a number as Indian Rupees (e.g., 1200 -> "₹1,200")
 */
function formatRupees(amount) {
  return "₹" + amount.toLocaleString("en-IN");
}

/**
 * Generates a random booking ID like "BMS-482910"
 */
function generateBookingId() {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  return "BMS-" + randomDigits;
}

document.addEventListener("DOMContentLoaded", () => {
  initMotionControl();
  initScrollReveals();
  initSmoothPageLinks();

  const bookingForm = document.getElementById("booking-form");
  const confirmationSection = document.getElementById("confirmation-details");
  const eventsCatalog = document.getElementById("events-catalog");
  const passesGrid = document.getElementById("passes-grid");

  if (bookingForm) initBookingPage(bookingForm);
  if (confirmationSection) initConfirmationPage();
  if (eventsCatalog) initEventsPage();
  if (passesGrid) initPassesPage();
});

/**
 * Animation Control: Full / Subtle / Off persisted in localStorage
 */
function initMotionControl() {
  const savedMotion = localStorage.getItem(MOTION_KEY) || "full";
  applyMotionMode(savedMotion);

  const buttons = document.querySelectorAll(".motion-btn");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.motionValue;
      localStorage.setItem(MOTION_KEY, mode);
      applyMotionMode(mode);
    });
  });
}

function applyMotionMode(mode) {
  document.documentElement.setAttribute("data-motion", mode);
  document.querySelectorAll(".motion-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.motionValue === mode);
  });
}

/**
 * IntersectionObserver for staggered scroll-reveal animations
 */
function initScrollReveals() {
  const targets = document.querySelectorAll(".reveal");
  if (!targets.length) return;

  if (!("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );

  targets.forEach((el) => observer.observe(el));
}

/**
 * Smooth page transition when clicking internal .html links
 */
function initSmoothPageLinks() {
  document.querySelectorAll('a[href$=".html"], a[href*=".html?"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const mode = document.documentElement.getAttribute("data-motion");
      if (mode === "off" || e.metaKey || e.ctrlKey) return;

      const href = link.getAttribute("href");
      if (!href || href.startsWith("#")) return;

      e.preventDefault();
      document.body.classList.add("is-leaving");
      setTimeout(() => {
        window.location.href = href;
      }, 150);
    });
  });
}

/**
 * Booking Page (index.html)
 */
function initBookingPage(form) {
  const nameInput = document.getElementById("customer-name");
  const eventSelect = document.getElementById("event-type");
  const ticketInput = document.getElementById("ticket-count");
  const eventPills = document.querySelectorAll(".event-pill");
  const decreaseBtn = document.getElementById("decrease-tickets");
  const increaseBtn = document.getElementById("increase-tickets");

  const nameError = document.getElementById("name-error");
  const eventError = document.getElementById("event-error");
  const ticketsError = document.getElementById("tickets-error");

  const unitPriceEl = document.getElementById("unit-price");
  const ticketQtyEl = document.getElementById("ticket-qty");
  const totalCostEl = document.getElementById("total-cost");
  const previewEventEl = document.getElementById("preview-event");
  const previewNameEl = document.getElementById("preview-name");

  // Pre-select event if navigated from events.html (?event=...)
  const params = new URLSearchParams(window.location.search);
  const preselected = params.get("event");
  if (preselected && EVENT_PRICES[preselected]) {
    eventSelect.value = preselected;
  }

  function syncEventPills() {
    const selected = eventSelect.value;
    eventPills.forEach((pill) => {
      pill.classList.toggle("active", pill.dataset.event === selected);
    });
  }

  function updateTotalCost() {
    const selectedEvent = eventSelect.value;
    const unitPrice = EVENT_PRICES[selectedEvent] || 0;
    const rawCount = parseInt(ticketInput.value, 10);
    const validCount =
      !isNaN(rawCount) && rawCount >= 1 && rawCount <= 10 ? rawCount : 0;

    unitPriceEl.textContent = formatRupees(unitPrice);
    ticketQtyEl.textContent = validCount;
    totalCostEl.textContent = formatRupees(unitPrice * validCount);

    if (previewEventEl) {
      previewEventEl.textContent = selectedEvent || "Select an Event";
    }
  }

  function setFieldError(inputEl, errorEl, message) {
    errorEl.textContent = message;
    inputEl.classList.toggle("input-error", Boolean(message));
  }

  function validateForm() {
    let isValid = true;

    if (nameInput.value.trim() === "") {
      setFieldError(nameInput, nameError, "Please enter your full name.");
      isValid = false;
    } else {
      setFieldError(nameInput, nameError, "");
    }

    if (eventSelect.value === "") {
      setFieldError(eventSelect, eventError, "Please select an event.");
      isValid = false;
    } else {
      setFieldError(eventSelect, eventError, "");
    }

    const ticketValue = Number(ticketInput.value);
    if (
      ticketInput.value.trim() === "" ||
      !Number.isInteger(ticketValue) ||
      ticketValue < 1 ||
      ticketValue > 10
    ) {
      setFieldError(
        ticketInput,
        ticketsError,
        "Please enter a whole number between 1 and 10."
      );
      isValid = false;
    } else {
      setFieldError(ticketInput, ticketsError, "");
    }

    return isValid;
  }

  eventPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      eventSelect.value = pill.dataset.event;
      syncEventPills();
      updateTotalCost();
      setFieldError(eventSelect, eventError, "");
    });
  });

  if (decreaseBtn && increaseBtn) {
    decreaseBtn.addEventListener("click", () => {
      const current = parseInt(ticketInput.value, 10) || 1;
      if (current > 1) {
        ticketInput.value = current - 1;
        updateTotalCost();
        setFieldError(ticketInput, ticketsError, "");
      }
    });

    increaseBtn.addEventListener("click", () => {
      const current = parseInt(ticketInput.value, 10) || 0;
      if (current < 10) {
        ticketInput.value = current + 1;
        updateTotalCost();
        setFieldError(ticketInput, ticketsError, "");
      }
    });
  }

  eventSelect.addEventListener("change", () => {
    syncEventPills();
    updateTotalCost();
    if (eventSelect.value !== "") setFieldError(eventSelect, eventError, "");
  });

  ticketInput.addEventListener("input", () => {
    updateTotalCost();
    const count = Number(ticketInput.value);
    if (Number.isInteger(count) && count >= 1 && count <= 10) {
      setFieldError(ticketInput, ticketsError, "");
    }
  });

  nameInput.addEventListener("input", () => {
    const trimmed = nameInput.value.trim();
    if (previewNameEl) previewNameEl.textContent = trimmed || "Guest";
    if (trimmed !== "") setFieldError(nameInput, nameError, "");
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!validateForm()) return;

    const selectedEvent = eventSelect.value;
    const tickets = parseInt(ticketInput.value, 10);
    const bookingData = {
      bookingId: generateBookingId(),
      name: nameInput.value.trim(),
      event: selectedEvent,
      tickets: tickets,
      total: EVENT_PRICES[selectedEvent] * tickets,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookingData));

    // Also append to booking history for My Passes page
    const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    history.unshift(bookingData);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));

    document.body.classList.add("is-leaving");
    setTimeout(() => {
      window.location.href = "confirm.html";
    }, 150);
  });

  syncEventPills();
  updateTotalCost();
}

/**
 * Confirmation Page (confirm.html)
 */
function initConfirmationPage() {
  const confirmationDetails = document.getElementById("confirmation-details");
  const noBookingMessage = document.getElementById("no-booking-message");
  const printBtn = document.getElementById("print-ticket-btn");

  if (printBtn) {
    printBtn.addEventListener("click", () => window.print());
  }

  const savedData = localStorage.getItem(STORAGE_KEY);
  if (!savedData) {
    confirmationDetails.classList.add("hidden");
    noBookingMessage.classList.remove("hidden");
    return;
  }

  const booking = JSON.parse(savedData);
  document.getElementById("confirm-id").textContent =
    booking.bookingId || generateBookingId();
  document.getElementById("confirm-name").textContent = booking.name;
  document.getElementById("confirm-event").textContent = booking.event;
  document.getElementById("confirm-tickets").textContent = booking.tickets;
  document.getElementById("confirm-total").textContent = formatRupees(
    booking.total
  );
}

/**
 * Explore Events Page (events.html)
 */
function initEventsPage() {
  const chips = document.querySelectorAll(".filter-chip");
  const cards = document.querySelectorAll(".event-card");

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const filter = chip.dataset.filter;
      chips.forEach((c) => c.classList.toggle("active", c === chip));

      cards.forEach((card) => {
        const match = filter === "all" || card.dataset.category === filter;
        card.classList.toggle("hidden", !match);
      });
    });
  });
}

/**
 * My Passes Page (tickets.html)
 */
function initPassesPage() {
  const grid = document.getElementById("passes-grid");
  const emptyState = document.getElementById("passes-empty");
  const clearBtn = document.getElementById("clear-history-btn");

  function renderPasses() {
    const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    grid.innerHTML = "";

    if (!history.length) {
      emptyState.classList.remove("hidden");
      if (clearBtn) clearBtn.classList.add("hidden");
      return;
    }

    emptyState.classList.add("hidden");
    if (clearBtn) clearBtn.classList.remove("hidden");

    history.forEach((item) => {
      const card = document.createElement("article");
      card.className = "card pass-item";
      card.innerHTML = `
        <div class="pass-item-head">
          <strong>${item.event}</strong>
          <span class="booking-id">${item.bookingId}</span>
        </div>
        <div class="pass-item-body">
          <div class="receipt-row"><span class="receipt-label">Attendee</span><span class="receipt-value">${item.name}</span></div>
          <div class="receipt-row"><span class="receipt-label">Tickets</span><span class="receipt-value tabular-num">${item.tickets}</span></div>
          <div class="receipt-row"><span class="receipt-label">Total Paid</span><span class="receipt-value tabular-num">${formatRupees(item.total)}</span></div>
          <button type="button" class="btn btn-primary btn-full" style="margin-top: 1rem;">Open E-Ticket</button>
        </div>
      `;

      card.querySelector("button").addEventListener("click", () => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(item));
        window.location.href = "confirm.html";
      });

      grid.appendChild(card);
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      localStorage.removeItem(HISTORY_KEY);
      localStorage.removeItem(STORAGE_KEY);
      renderPasses();
    });
  }

  renderPasses();
}
