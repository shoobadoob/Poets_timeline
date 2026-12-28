"use strict";

const $ = id => document.getElementById(id);
const make = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
const poets = [...window.POETS].sort((a, b) =>
  b.birth.year - a.birth.year || a.name.localeCompare(b.name));
const lastYear = Math.max(2036, Math.ceil(Math.max(...poets.flatMap(p => [
  p.death?.year ?? p.birth.year, ...p.works.map(w => w.date?.year ?? 0)
])) + 6));
const eras = [
  [-799, -699, 140, "#efeeeb", "800 BCE", "Ancient Greek",
    ["Oral storytelling", "Epic poetry", "Gods and heroes", "Repeated phrases", "Heroic journeys"]],
  [-699, 450, 56],
  [450, 1066, 132, "#ece6da", "c. 450", "Old English",
    ["Alliterative verse", "Strong stresses", "Kennings", "Heroic elegies", "Christian themes"]],
  [1066, 1500, 145, "#dce9f0", "1066", "Middle English",
    ["Vernacular English", "Courtly love", "Chivalric romance", "Frame tales", "Allegory"]],
  [1500, 1660, 180, "#e1efd5", "1500", "Renaissance",
    ["Classical revival", "Humanism", "Sonnets", "Blank verse", "Public theatre"]],
  [1660, 1700, 118, "#d8f1e7", "1660", "Restoration",
    ["Comedy of manners", "Political satire", "Heroic couplets", "Witty dialogue", "Theatres reopen"]],
  [1700, 1798, 136, "#f8e1e7", "1700", "Age of Reason",
    ["Reason and order", "Social satire", "Poetic couplets", "Periodical essays", "Rise of the novel"]],
  [1798, 1837, 115, "#f2e7fb", "1798", "Romantic",
    ["Imagination", "Nature", "Strong emotion", "Individual voice", "Folklore"]],
  [1837, 1901, null, "#e5ddf6", "1837", "Victorian",
    ["Industrial life", "Social reform", "Serial fiction", "Dramatic monologues", "Faith and doubt"]],
  [1901, 1940, null, "#dce9f0", "1901", "Modernist",
    ["Fragmentation", "Free verse", "Interior monologue", "Shifting viewpoints", "Formal experimentation"]],
  [1940, lastYear, null, "#d8f1e7", "c. 1940", "Postmodern & postcolonial",
    ["Metafiction", "Mixed genres", "Rewriting the canon", "Colonial legacies", "Hybrid identities"]]
];
let selected = poets.find(poet => poet.name === "Hazel Hall") ?? poets.at(-1);
let appliedFilter = null;
let draftFilter = null;
let modernWidth;

function x(year) {
  let offset = 12;
  for (const [from, to, span] of eras) {
    const width = span ?? (to - from) * modernWidth / (lastYear - 1880);
    if (year <= to) return offset + Math.max(0, year - from) / (to - from) * width;
    offset += width;
  }
  return offset;
}

function place(node, left, width) {
  node.style.left = `${left}px`;
  if (width !== undefined) node.style.width = `${width}px`;
  return node;
}

function dateLabel(date) {
  if (!date) return "Not recorded";
  const label = /^\d{4}-\d\d-\d\d$/.test(date.label) ? new Intl.DateTimeFormat("en", {
    dateStyle: "medium", timeZone: "UTC"
  }).format(new Date(date.label)) : date.label;
  return date.placeholder ? `${label} (placeholder)` : label;
}

function positionPeriodDropdown(panel) {
  const trigger = panel.parentElement.querySelector(".era-trigger");
  const anchor = trigger.getBoundingClientRect();
  const viewport = $("viewport").getBoundingClientRect();
  if (anchor.right <= viewport.left || anchor.left >= viewport.right ||
      anchor.bottom <= viewport.top || anchor.top >= viewport.bottom) {
    panel.hidePopover();
    return;
  }
  const gap = 6;
  const left = Math.max(gap, Math.min(anchor.left, document.documentElement.clientWidth - panel.offsetWidth - gap));
  const below = anchor.bottom + gap;
  const above = anchor.top - panel.offsetHeight - gap;
  const top = below + panel.offsetHeight <= window.innerHeight - gap ? below : Math.max(gap, above);
  panel.style.left = `${left}px`;
  panel.style.top = `${top}px`;
  panel.classList.add("positioned");
}

function band(era, showLabel) {
  const [from, to, , tone, year, description, traits] = era;
  const node = place(make("div", "", `band${tone ? "" : " break"}`), x(from), x(to) - x(from));
  if (!showLabel) node.setAttribute("aria-hidden", "true");
  if (tone) node.style.setProperty("--tone", tone);
  if (showLabel) {
    const label = make("div", "", "era-label");
    label.append(make("strong", year ?? "//"));
    if (traits) {
      const heading = make("h2");
      const trigger = make("button", "", "era-trigger");
      const panel = make("ul", "", "period-traits");
      panel.id = `traits-${from}`;
      panel.setAttribute("popover", "auto");
      trigger.type = "button";
      trigger.setAttribute("popovertarget", panel.id);
      trigger.append(make("span", description));
      heading.append(trigger);
      panel.append(...traits.map(trait => make("li", trait)));
      panel.addEventListener("beforetoggle", event => {
        if (event.newState === "open") panel.classList.remove("positioned");
      });
      panel.addEventListener("toggle", event => {
        if (event.newState === "open") positionPeriodDropdown(panel);
      });
      label.append(heading, panel);
    } else label.setAttribute("aria-label", "Compressed gap");
    node.append(label);
  }
  return node;
}

function layoutEras() {
  const erasHeader = $("eras");
  const height = Math.max(...[...erasHeader.querySelectorAll(".era-label")].map(label => label.offsetHeight));
  erasHeader.style.setProperty("--era-height", `${height}px`);
}

function layoutLifeNames() {
  const names = [...$("lanes").querySelectorAll(".lifeline > .life-name")];
  const widths = names.map(name => name.getBoundingClientRect().width);
  names.forEach((name, i) => name.parentElement.style.setProperty("--name-width", `${widths[i]}px`));
}

function renderLanes() {
  const lanes = $("lanes");
  lanes.classList.toggle("selecting", Boolean(draftFilter));
  lanes.replaceChildren(...eras.map(era => band(era, false)));
  for (const poet of poets) {
    if (appliedFilter && !appliedFilter.has(poet)) continue;
    const lane = make("div", "", `lane${poet === selected ? " selected" : ""}`);
    const start = x(poet.birth.year);
    const end = x(poet.death?.year ?? lastYear);
    if (poet.birth.range) {
      const [from, to] = poet.birth.range.map(x);
      lane.append(place(make("div", "", "birth-range"), from, to - from));
    }
    const line = place(make("div", "", `lifeline${poet.death ? "" : " open"}${poet.birth.placeholder ? " assumed" : ""}`),
      start, Math.max(2, end - start));
    const documentedEnd = Math.max(poet.birth.year, ...poet.works.filter(w => w.date)
      .map(w => w.date.range?.[0] ?? w.date.year));
    line.style.setProperty("--documented-width", `${x(documentedEnd) - start}px`);
    const name = draftFilter ? make("label", "", "life-name life-choice") : make("button", poet.name, "life-name");
    name.title = `${dateLabel(poet.birth)} — ${dateLabel(poet.death)}`;
    lane.append(line);
    if (draftFilter) {
      const checkbox = make("input");
      checkbox.type = "checkbox";
      checkbox.checked = draftFilter.has(poet);
      checkbox.onchange = () => {
        if (checkbox.checked) draftFilter.add(poet);
        else draftFilter.delete(poet);
        updateFilterControls();
      };
      name.append(checkbox, make("span", poet.name));
      lane.append(name);
    } else {
      name.type = "button";
      name.setAttribute("aria-pressed", String(poet === selected));
      name.onclick = () => select(poet, lane, name);
      line.onclick = event => { if (event.target === line) select(poet, lane, name); };
      line.append(name);
    }
    lanes.append(lane);
  }
  layoutLifeNames();
}

function renderChart() {
  modernWidth = Math.max(880, $("viewport").clientWidth - 38);
  const width = `${Math.ceil(x(lastYear) + 20)}px`;
  $("chart").style.width = width;
  $("details-chart").style.width = width;
  $("year-scroll-track").style.width = width;
  $("eras").replaceChildren(...eras.map(era => band(era, true)));
  layoutEras();
  renderLanes();
  const ticks = [];
  for (const [from, to, , tone] of eras) {
    if (!tone) {
      ticks.push(place(make("span", "//", "tick split"), (x(from) + x(to)) / 2 - 5));
      continue;
    }
    const step = from < 0 ? 50 : from < 1500 ? 200 : from < 1837 ? 50 : 20;
    const years = [from];
    for (let year = Math.ceil(from / step) * step; year < to; year += step) {
      if (x(year) - x(years.at(-1)) >= 38 && x(to) - x(year) >= 38) years.push(year);
    }
    for (const year of years) {
      ticks.push(place(make("span", year < 1 ? `${1 - year} BCE` : String(year), "tick"), x(year)));
    }
  }
  $("axis").replaceChildren(...ticks);
  renderSelection();
}

function external(label, url) {
  const anchor = make("a", label);
  anchor.href = url;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  return anchor;
}

const hallCovers = new Map([
  ["Curtains", "hall-curtains.jpg"],
  ["Walkers", "hall-walkers.jpg"],
  ["Cry of Time", "hall-cry-of-time.jpg"]
]);

function bookCover(work) {
  const cover = make("span", "", "book-cover");
  cover.setAttribute("role", "img");
  cover.setAttribute("aria-label", `Cover unavailable for ${work.title}`);
  const local = selected.name === "Hazel Hall" && hallCovers.get(work.title);
  if (!local && !work.link) return cover;

  const image = make("img");
  image.alt = `Cover of ${work.title}`;
  image.decoding = "async";
  image.referrerPolicy = "no-referrer";
  image.onload = () => {
    cover.removeAttribute("role");
    cover.removeAttribute("aria-label");
  };
  image.onerror = () => {
    if (local && work.link && image.getAttribute("src") === local) image.src = work.link;
    else image.remove();
  };
  image.src = local || work.link;
  cover.append(image);
  return cover;
}

function profile(poet) {
  const figure = place(make("figure", "", "profile"), x(poet.birth.year));
  figure.title = `${dateLabel(poet.birth)} — ${dateLabel(poet.death)}`;
  const initials = poet.name.split(/\s+/).slice(0, 2).map(s => s[0]).join("");
  const portrait = make("span", initials, "portrait");
  portrait.setAttribute("aria-hidden", "true");
  if (poet.portrait) {
    const url = new URL(poet.portrait);
    const image = make("img");
    image.alt = "";
    image.referrerPolicy = "no-referrer";
    image.addEventListener("error", () => image.remove(), { once: true });
    const file = "/wiki/File:";
    if (poet.name === "Hazel Hall") image.src = "hazel-hall.jpg";
    else if (url.hostname === "commons.wikimedia.org" && url.pathname.startsWith(file)) {
      image.src = `https://commons.wikimedia.org/wiki/Special:FilePath/${url.pathname.slice(file.length)}`;
    } else if (!/(^|\.)wikipedia\.org$/.test(url.hostname)) image.src = url.href;
    if (image.hasAttribute("src")) portrait.append(image);
  }
  const caption = make("figcaption");
  const name = make("strong");
  name.append(poet.source ? external(poet.name, poet.source) : poet.name);
  const birthday = make("span", dateLabel(poet.birth), "birthday");
  birthday.setAttribute("aria-label", `Born: ${birthday.textContent}`);
  caption.append(name, birthday);
  figure.append(portrait, caption);
  return figure;
}

function renderSelection() {
  const details = $("details-viewport");
  const scrollTop = details.scrollTop;
  const lanes = $("lanes");
  lanes.querySelectorAll(".guide").forEach(node => node.remove());
  const chosenLane = lanes.querySelector(".selected");
  const guideTop = chosenLane.offsetTop + chosenLane.offsetHeight / 2;
  const works = selected.works.filter(work => work.date).sort((a, b) => a.date.year - b.date.year);
  const incidents = $("incidents");
  const selectedProfile = profile(selected);
  incidents.replaceChildren(...eras.map(era => band(era, false)), selectedProfile);
  incidents.style.removeProperty("--event-floor");
  const profileX = x(selected.birth.year);
  const detailTop = selectedProfile.offsetTop;
  const profileBottom = detailTop + selectedProfile.offsetHeight;
  const reserved = [{ left: profileX, right: profileX + selectedProfile.offsetWidth,
    top: detailTop, bottom: profileBottom }];
  const events = [
    { date: selected.birth, depth: detailTop },
    ...(selected.death ? [{ date: selected.death }] : []),
    ...works.map(work => ({ ...work, depth: detailTop, publication: true }))
  ];
  for (const event of events) {
    const left = x(event.date.year);
    const guide = place(make("span", "", "guide"), left);
    guide.style.top = `${guideTop}px`;
    lanes.append(guide);
    const stem = place(make("span", "", "guide incident-stem"), left);
    incidents.append(stem);
    if (event.date === selected.birth) {
      stem.style.setProperty("--depth", `${event.depth}px`);
      continue;
    }

    const caption = place(make("div", "", "caption"), left);
    caption.style.setProperty("--caption-width", `${Math.min(188, Math.max(110, x(lastYear) + 16 - left))}px`);
    const alignLeft = x(lastYear) + 16 - left < 110;
    if (alignLeft) caption.classList.add("caption-left");
    caption.title = `${event.publication ? `${event.title} — ` : ""}${dateLabel(event.date)}`;
    if (event.publication) {
      const title = make("strong");
      title.append(event.link ? external(event.title, event.link) : event.title);
      caption.append(bookCover(event), title, make("span", dateLabel(event.date)));
    } else {
      caption.append(make("span", String(Math.floor(event.date.year))));
    }
    incidents.append(caption);
    const labelLeft = alignLeft ? left - caption.offsetWidth : left;
    const labelRight = labelLeft + caption.offsetWidth;
    const height = caption.offsetHeight;
    let depth = event.depth ?? Math.max(3, detailTop - height - 10);
    for (const box of [...reserved].sort((a, b) => a.top - b.top)) {
      if (labelLeft < box.right + 8 && labelRight > box.left - 8 &&
          depth < box.bottom + 9 && depth + height > box.top - 9) depth = box.bottom + 9;
    }
    caption.style.setProperty("--depth", `${depth}px`);
    stem.style.setProperty("--depth", `${depth}px`);
    reserved.push({ left: labelLeft, right: labelRight, top: depth, bottom: depth + height });
  }
  incidents.style.setProperty("--event-floor", `${Math.ceil(Math.max(...reserved.map(box => box.bottom)) + 12)}px`);
  details.scrollTop = scrollTop;
}

function select(poet, lane, name) {
  const previous = $("lanes").querySelector(".selected");
  previous.classList.remove("selected");
  previous.querySelector("button").setAttribute("aria-pressed", "false");
  selected = poet;
  lane.classList.add("selected");
  name.setAttribute("aria-pressed", "true");
  name.focus({ preventScroll: true });
  layoutLifeNames();
  renderSelection();
  $("details-viewport").scrollTop = 0;
}

function updateFilterControls() {
  const button = $("poet-filter");
  button.textContent = draftFilter ? `Apply filter (${draftFilter.size})` : appliedFilter ? "Reset filter" : "Filter poets";
  button.setAttribute("aria-disabled", String(draftFilter?.size === 0));
  $("cancel-filter").hidden = !draftFilter;
}

function updateFilterView(message) {
  const top = $("viewport");
  const bottomGap = top.scrollHeight - top.clientHeight - top.scrollTop;
  updateFilterControls();
  renderLanes();
  renderSelection();
  top.scrollTop = Math.max(0, top.scrollHeight - top.clientHeight - bottomGap);
  $("filter-status").textContent = message;
}

function revealFilteredPoet() {
  const top = $("viewport");
  const row = $("lanes").querySelector(".selected");
  const view = top.getBoundingClientRect();
  const bounds = row.getBoundingClientRect();
  const visibleTop = Math.max(view.top, $("eras").getBoundingClientRect().bottom);
  if (bounds.top < visibleTop) top.scrollTop -= visibleTop - bounds.top + 4;
  else if (bounds.bottom > view.bottom) top.scrollTop += bounds.bottom - view.bottom + 4;

  const birthX = x(selected.birth.year);
  if (birthX < top.scrollLeft || birthX > top.scrollLeft + top.clientWidth - Math.min(140, top.clientWidth / 2)) {
    top.scrollLeft = birthX - 12;
  }
}

$("poet-filter").onclick = () => {
  if (draftFilter) {
    if (!draftFilter.size) return;
    appliedFilter = draftFilter;
    draftFilter = null;
    const previous = selected;
    if (!appliedFilter.has(selected)) [selected] = appliedFilter;
    updateFilterView(`Showing ${appliedFilter.size} of ${poets.length} poets.`);
    if (selected !== previous) $("details-viewport").scrollTop = 0;
    revealFilteredPoet();
  } else if (appliedFilter) {
    appliedFilter = null;
    updateFilterView(`Showing all ${poets.length} poets.`);
  } else {
    draftFilter = new Set();
    updateFilterView("Select the poets you want to keep, then choose Apply filter.");
  }
};

function cancelFilter() {
  if (!draftFilter) return;
  draftFilter = null;
  updateFilterView("Filter canceled.");
  $("poet-filter").focus({ preventScroll: true });
}

$("cancel-filter").onclick = cancelFilter;
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !document.querySelector(":popover-open")) cancelFilter();
});

renderChart();
const viewport = $("viewport");
const details = $("details-viewport");
const yearScroll = $("year-scroll");
const yearViews = [viewport, details, yearScroll];
for (const view of yearViews) view.scrollLeft = x(1880) - 12;
const oldestRows = $("lanes").querySelector(".lane").offsetHeight * 2;
viewport.scrollTop = Math.max(0, viewport.scrollHeight - viewport.clientHeight - oldestRows);
const scrollPositions = new Map(yearViews.map(view => [view, view.scrollLeft]));
function syncYears(source) {
  const left = source.scrollLeft;
  if (scrollPositions.get(source) === left) return;
  for (const view of yearViews) {
    if (view !== source && view.scrollLeft !== left) view.scrollLeft = left;
    scrollPositions.set(view, view.scrollLeft);
  }
}
for (const view of yearViews) {
  view.addEventListener("scroll", () => {
    syncYears(view);
    if (view === viewport) {
      const panel = $("eras").querySelector(".period-traits:popover-open");
      if (panel) positionPeriodDropdown(panel);
    }
  }, { passive: true });
}
window.addEventListener("resize", renderChart);

const timeline = $("timeline");
const axisHandle = $("axis-handle");
function setSplit(value) {
  const min = Number(axisHandle.getAttribute("aria-valuemin"));
  const max = Number(axisHandle.getAttribute("aria-valuemax"));
  const percent = Math.min(max, Math.max(min, Math.round(value)));
  timeline.style.setProperty("--split", `${percent}%`);
  axisHandle.setAttribute("aria-valuenow", percent);
}
let axisDrag = null;
axisHandle.onpointerdown = event => {
  if (event.button !== 0 || !event.isPrimary) return;
  axisDrag = { pointer: event.pointerId, y: event.clientY, split: Number(axisHandle.getAttribute("aria-valuenow")) };
  axisHandle.setPointerCapture(event.pointerId);
  axisHandle.focus({ preventScroll: true });
  timeline.classList.add("resizing");
};
axisHandle.onpointermove = event => {
  if (axisDrag?.pointer === event.pointerId) {
    setSplit(axisDrag.split + (event.clientY - axisDrag.y) / timeline.clientHeight * 100);
  }
};
axisHandle.onlostpointercapture = () => {
  axisDrag = null;
  timeline.classList.remove("resizing");
};
axisHandle.onkeydown = event => {
  const current = Number(axisHandle.getAttribute("aria-valuenow"));
  const step = event.shiftKey ? 5 : 1;
  const next = { ArrowUp: current - step, ArrowDown: current + step, Home: 20, End: 85 }[event.key];
  if (typeof next !== "number") return;
  event.preventDefault();
  setSplit(next);
};

const textScales = [85, 100, 115, 130, 145, 160, 175, 190, 200, 215, 230, 245, 260, 275, 290, 300];
let textLevel = textScales.indexOf(100);
const smaller = $("text-smaller");
const larger = $("text-larger");
function changeTextSize(step) {
  const nextLevel = textLevel + step;
  if (nextLevel < 0 || nextLevel >= textScales.length) return;
  const totalScroll = viewport.scrollHeight - viewport.clientHeight;
  const progress = totalScroll > 0 ? viewport.scrollTop / totalScroll : 0;
  textLevel = nextLevel;
  document.documentElement.style.setProperty("--text-scale", textScales[textLevel] / 100);
  smaller.disabled = textLevel === 0;
  larger.disabled = textLevel === textScales.length - 1;
  layoutEras();
  layoutLifeNames();
  renderSelection();
  viewport.scrollTop = progress * (viewport.scrollHeight - viewport.clientHeight);
}
smaller.onclick = () => changeTextSize(-1);
larger.onclick = () => changeTextSize(1);
