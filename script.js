"use strict";

// Wunschzeiten, keine bestätigten freien Termine. Zeiten können hier angepasst werden.
const CONFIG = {
  launch: "2027-02-01",
  monthsAhead: 12,
  times: ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"]
};

const toggle = document.querySelector(".menu-toggle");
const menu = document.querySelector(".menu");
if (toggle && menu) {
  function setMenu(open) {
    menu.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Menü schließen" : "Menü öffnen");
  }
  toggle.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
  menu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && menu.classList.contains("open")) { setMenu(false); toggle.focus(); }
  });
}
const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

const form = document.getElementById("request-form");
if (form) initCalendar();

function initCalendar() {
  const days = document.getElementById("calendar-days");
  const prev = document.getElementById("prev-month");
  const next = document.getElementById("next-month");
  const monthLabel = document.getElementById("month-label");
  const timeSlots = document.getElementById("time-slots");
  const dateLabel = document.getElementById("selected-date-label");
  const summary = document.getElementById("selection-summary");
  const status = document.getElementById("form-message");
  const appointment = document.getElementById("requested-appointment");
  const submitButton = document.getElementById("request-submit");
  const buttonContent = submitButton.innerHTML;
  const responsePanel = document.getElementById("request-response");
  const responseFrame = document.getElementById("response-frame");
  const responseHint = document.getElementById("response-hint");
  const againButton = document.getElementById("request-again");
  let sending = false;
  let responseTimer;
  const dateFormat = new Intl.DateTimeFormat("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const monthFormat = new Intl.DateTimeFormat("de-DE", { month: "long", year: "numeric", timeZone: "UTC" });
  const berlinFormat = new Intl.DateTimeFormat("de-DE", {timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  const monthDate = (y, m, d = 1) => new Date(Date.UTC(y, m, d));
  const iso = date => date.toISOString().slice(0, 10);
  const parseDate = value => new Date(value + "T00:00:00Z");
  function berlinNow() {
    const p = Object.fromEntries(berlinFormat.formatToParts(new Date()).map(x => [x.type, x.value]));
    return { day: p.year + "-" + p.month + "-" + p.day, time: p.hour + ":" + p.minute };
  }
  function earliest() { const today = berlinNow().day; return today > CONFIG.launch ? today : CONFIG.launch; }
  const firstDay = parseDate(earliest());
  const firstMonth = monthDate(firstDay.getUTCFullYear(), firstDay.getUTCMonth());
  const finalMonth = monthDate(firstMonth.getUTCFullYear(), firstMonth.getUTCMonth() + CONFIG.monthsAhead - 1);
  let current = firstMonth, chosenDate = "", chosenTime = "";
  const monthNumber = date => date.getUTCFullYear() * 12 + date.getUTCMonth();
  function validTime(date, time) {
    const now = berlinNow();
    return date >= earliest() && (date !== now.day || time > now.time) && CONFIG.times.includes(time);
  }
  function validDay(date) { return date >= earliest() && CONFIG.times.some(time => validTime(date,time)); }
  function renderCalendar() {
    const y = current.getUTCFullYear(), m = current.getUTCMonth();
    const offset = (current.getUTCDay() + 6) % 7;
    const count = monthDate(y, m + 1, 0).getUTCDate();
    const rowCount = Math.ceil((offset + count) / 7);
    monthLabel.textContent = monthFormat.format(current);
    days.replaceChildren();
    for (let week = 0; week < rowCount; week++) {
      const row = document.createElement("tr");
      for (let i = 0; i < 7; i++) {
        const cell = document.createElement("td");
        const n = week * 7 + i - offset + 1;
        if (n > 0 && n <= count) {
          const value = iso(monthDate(y, m, n));
          const button = document.createElement("button");
          button.className = "day";
          button.type = "button";
          button.textContent = n;
          button.dataset.date = value;
          button.setAttribute("aria-label", dateFormat.format(parseDate(value)));
          button.setAttribute("aria-pressed", String(chosenDate === value));
          button.disabled = !validDay(value);
          button.addEventListener("click", () => {
            if (chosenDate !== value) chosenTime = "";
            chosenDate = value;
            days.querySelectorAll(".day").forEach(day => day.setAttribute("aria-pressed", String(day.dataset.date === chosenDate)));
            renderTimes(); updateSummary();
          });
          cell.append(button);
        }
        row.append(cell);
      }
      days.append(row);
    }
    prev.disabled = monthNumber(current) <= monthNumber(firstMonth);
    next.disabled = monthNumber(current) >= monthNumber(finalMonth);
  }
  function renderTimes() {
    dateLabel.textContent = chosenDate ? dateFormat.format(parseDate(chosenDate)) : "Wunschdatum auswählen";
    timeSlots.replaceChildren();
    CONFIG.times.forEach(time => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "time";
      button.textContent = time + " Uhr";
      button.dataset.time = time;
      button.disabled = !chosenDate || !validTime(chosenDate,time);
      button.setAttribute("aria-pressed", String(chosenTime === time));
      button.addEventListener("click", () => {
        chosenTime = time;
        timeSlots.querySelectorAll(".time").forEach(el => el.setAttribute("aria-pressed", String(el.dataset.time === chosenTime)));
        updateSummary();
      });
      timeSlots.append(button);
    });
  }
  function updateSummary() {
    if (!sending) status.textContent = "";
    appointment.value = chosenDate && chosenTime && validTime(chosenDate, chosenTime)
      ? dateFormat.format(parseDate(chosenDate)) + ", " + chosenTime + " Uhr" : "";
    summary.textContent = chosenDate
      ? dateFormat.format(parseDate(chosenDate)) + (chosenTime ? " · " + chosenTime + " Uhr · Wunschtermin" : " · Bitte Uhrzeit wählen")
      : "Noch kein Wunschdatum und keine Uhrzeit gewählt.";
  }
  prev.addEventListener("click", () => {
    if (prev.disabled) return;
    current = monthDate(current.getUTCFullYear(), current.getUTCMonth() - 1);
    renderCalendar();
  });
  next.addEventListener("click", () => {
    if (next.disabled) return;
    current = monthDate(current.getUTCFullYear(), current.getUTCMonth() + 1);
    renderCalendar();
  });

  form.addEventListener("submit", event => {
    if (sending || !form.reportValidity()) {
      event.preventDefault();
      return;
    }
    if (!chosenDate || !chosenTime || !validTime(chosenDate, chosenTime)) {
      event.preventDefault();
      if (chosenDate && !validDay(chosenDate)) {
        chosenDate = ""; chosenTime = ""; renderCalendar(); renderTimes(); updateSummary();
      } else if (chosenDate && chosenTime && !validTime(chosenDate, chosenTime)) {
        chosenTime = ""; renderTimes(); updateSummary();
      }
      appointment.value = "";
      status.textContent = "Bitte wähle zuerst ein gültiges Datum und eine Wunschuhrzeit aus.";
      return;
    }
    for (const id of ["customer-name", "customer-town", "customer-email", "customer-phone", "notes"]) {
      const field = document.getElementById(id);
      field.value = field.value.trim();
    }
    if (!form.reportValidity()) {
      event.preventDefault();
      status.textContent = "Bitte prüfe deine Pflichtangaben.";
      return;
    }
    appointment.value = dateFormat.format(parseDate(chosenDate)) + ", " + chosenTime + " Uhr";
    sending = true;
    submitButton.disabled = true;
    submitButton.textContent = "Anfrage wird gesendet …";
    status.textContent = "";
    responsePanel.hidden = false;
    againButton.hidden = true;
    responseHint.textContent = "Deine Anfrage wird übermittelt. Bitte warte auf die Rückmeldung.";
    // Submit natively into the visible frame, keeping the KARAT page open.
    // The frame shows Zoho's actual response, including possible errors.
    // No success message is generated from a frame load event.
    form.target = responseFrame.name;
    responseTimer = window.setTimeout(() => {
      if (!sending) return;
      responseHint.textContent = "Noch keine sichtbare Bestätigung? Bitte prüfe dein E-Mail-Postfach.";
      submitButton.textContent = "Rückmeldung ausstehend";
      againButton.hidden = false;
    }, 15000);
    window.requestAnimationFrame(() => responsePanel.scrollIntoView({block: "nearest", behavior: "smooth"}));
  });

  responseFrame.addEventListener("load", () => {
    if (!sending) return;
    try {
      // Ignore the initial empty document, if its load races with submission.
      if (responseFrame.contentWindow.location.href === "about:blank") return;
    } catch (error) {
      // A cross-origin document cannot be inspected by the parent.
      // This only means that there may be a response, not that it succeeded.
    }
    window.clearTimeout(responseTimer);
    responseHint.textContent = "Bitte beachte die Rückmeldung im Feld.";
    submitButton.textContent = "Rückmeldung unten";
    againButton.hidden = false;
  });

  againButton.addEventListener("click", () => {
    window.clearTimeout(responseTimer);
    sending = false;
    responsePanel.hidden = true;
    againButton.hidden = true;
    responseFrame.src = "about:blank";
    form.removeAttribute("target");
    form.reset();
    chosenDate = ""; chosenTime = "";
    submitButton.disabled = false;
    submitButton.innerHTML = buttonContent;
    renderCalendar(); renderTimes(); updateSummary();
    document.getElementById("customer-name").focus();
  });

  window.addEventListener("pageshow", event => {
    // Restore the button only when no request is pending.
    if (event.persisted && !sending) {
      submitButton.disabled = false;
      submitButton.innerHTML = buttonContent;
      updateSummary();
    }
  });
  submitButton.disabled = false;

  renderCalendar();
  renderTimes();
  updateSummary();
}




// Package prices: introductory offer on package prices only.
const pricing = document.querySelector(".packages");
if (pricing) {
  const packagePrices = {
    "Kleinwagen": {basis:129, intensiv:189, premium:239},
    "Standardwagen": {basis:149, intensiv:219, premium:269},
    "SUV": {basis:169, intensiv:249, premium:309},
    "Transporter / Van / Pickup": {basis:199, intensiv:279, premium:349}
  };
  const labels = {basis:"Basis-Paket", intensiv:"Intensiv-Paket", premium:"Premium-Paket"};
  const euros = new Intl.NumberFormat("de-DE", {style:"currency", currency:"EUR"});
  const radios = Array.from(pricing.querySelectorAll('input[name="price-vehicle"]'));
  const cards = Array.from(pricing.querySelectorAll("[data-package]"));
  const carField = document.getElementById("car-type");
  const serviceField = document.getElementById("service");
  const bookingPrice = document.getElementById("booking-price");
  const selectedSize = () => radios.find(r => r.checked)?.value || "Kleinwagen";
  const discount = regular => Math.round(regular * 90) / 100;
  const format = value => euros.format(value);
  function updatePackageCards() {
    const size = selectedSize();
    cards.forEach(card => {
      const regular = packagePrices[size][card.dataset.package];
      card.querySelector("[data-original]").textContent = format(regular);
      card.querySelector("[data-sale]").textContent = format(discount(regular));
      card.querySelector("[data-price-vehicle]").textContent = size;
    });
  }
  function updateBookingPrice() {
    const size = carField.value;
    const key = Object.keys(labels).find(key => labels[key] === serviceField.value);
    const regular = packagePrices[size]?.[key];
    bookingPrice.hidden = !regular;
    bookingPrice.replaceChildren();
    if (!regular) return;
    bookingPrice.append(document.createTextNode("Eröffnungsangebot · " + labels[key] + ": "));
    const sale = document.createElement("strong");
    sale.textContent = format(discount(regular));
    const old = document.createElement("s");
    old.textContent = format(regular);
    const note = document.createElement("small");
    note.textContent = "Paketpreis bei normaler Verschmutzung. Eventuelle Zusatzkosten stimmen wir vorab mit dir ab.";
    bookingPrice.append(sale, old, note);
  }
  radios.forEach(radio => radio.addEventListener("change", updatePackageCards));
  pricing.querySelectorAll("[data-select-package]").forEach(link => link.addEventListener("click", () => {
    // The existing Zoho fields receive both selections without any integration changes.
    carField.value = selectedSize();
    serviceField.value = labels[link.dataset.selectPackage];
    updateBookingPrice();
  }));
  [carField, serviceField].forEach(field => field.addEventListener("change", updateBookingPrice));
  form.addEventListener("reset", () => window.requestAnimationFrame(updateBookingPrice));
  updatePackageCards();
  updateBookingPrice();
}
