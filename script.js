"use strict";

// Wunschzeiten, keine bestätigten freien Termine. Zeiten können hier angepasst werden.
const CONFIG = {
  launch: "2027-02-01",
  monthsAhead: 12,
  times: ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"],
  email: "info@karat-fahrzeugreinigung.de",
  whatsapp: "4917643686851"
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
    status.textContent = "";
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
    event.preventDefault();
    if (!form.reportValidity()) return;
    if (!chosenDate || !chosenTime || !validTime(chosenDate, chosenTime)) {
      status.textContent = "Bitte wähle zuerst ein gültiges Datum und eine Wunschuhrzeit aus.";
      if (chosenDate && !validDay(chosenDate)) { chosenDate = ""; chosenTime = ""; renderCalendar(); renderTimes(); }
      return;
    }
    const name = document.getElementById("customer-name").value.trim();
    const town = document.getElementById("customer-town").value.trim();
    const vehicle = document.getElementById("car-type").value;
    const service = document.getElementById("service").value;
    const notes = document.getElementById("notes").value.trim();
    if (!name || !town) { status.textContent = "Bitte gib deinen Namen und den Ort an."; return; }
    const text = [
      "Hallo KARAT,", "", "ich möchte gerne einen Termin für eine mobile Fahrzeugreinigung anfragen.", "",
      "Wunschtermin: " + dateFormat.format(parseDate(chosenDate)) + ", " + chosenTime + " Uhr",
      "Name: " + name,
      "Fahrzeugtyp: " + vehicle,
      "Ort / PLZ: " + town,
      "Reinigung: " + service,
      "Weitere Angaben: " + (notes || "Keine"), "",
      "Bitte gebt mir eine Rückmeldung, ob der Termin möglich ist.", "", "Vielen Dank!"
    ].join("\n");
    if (event.submitter && event.submitter.value === "whatsapp") {
      const url = "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(text);
      status.textContent = "WhatsApp wird geöffnet. Bitte sende die vorbereitete Nachricht dort selbst ab.";
      const link = document.createElement("a");
      link.href = url; link.target = "_blank"; link.rel = "noopener noreferrer";
      document.body.append(link); link.click(); link.remove();
    } else {
      status.textContent = "Dein E-Mail-Programm wird geöffnet. Bitte sende die vorbereitete Nachricht dort selbst ab.";
      location.href = "mailto:" + CONFIG.email + "?subject=" + encodeURIComponent("KARAT Terminanfrage – " + chosenDate + " " + chosenTime) + "&body=" + encodeURIComponent(text);
    }
  });

  renderCalendar();
  renderTimes();
  updateSummary();
}

