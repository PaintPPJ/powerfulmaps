import { maps } from "./map.js";

const mapList = document.getElementById("mapsList");
const searchInput = document.getElementById("searchInput");
const minLocations = document.getElementById("minLocations");
const categoryFilter = document.getElementById("categoryFilter");
const sectionFilter = document.getElementById("sectionFilter");
const emptyState = document.getElementById("emptyState");
const continentFilter = document.getElementById("continentFilter");
const countryFilter = document.getElementById("countryFilter");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");

const mapCount = document.getElementById("mapCount");
const totalLocations = document.getElementById("totalLocations");
const totalLikes = document.getElementById("totalLikes");
const totalPlays = document.getElementById("totalPlays");

const INITIAL_MAP_LIMIT = 50;

// สถานะการเรียงลำดับตาราง
let sortKey = null; // "name" | "locations" | "category" | "section" | "continent" | "country" | null
let sortDir = "asc"; // "asc" | "desc"

const sortHeaders = [...document.querySelectorAll("thead th")].filter((th) => {
  if (th.dataset.sort) return true;
  const label = th.textContent.trim().toLowerCase();
  const mapKey = {
    name: "name",
    locations: "locations",
    category: "category",
    section: "section",
    continent: "continent",
    country: "country",
  }[label];
  if (mapKey) {
    th.dataset.sort = mapKey;
    return true;
  }
  return false;
});

// เตรียม .sort-indicator ให้ทุกหัวตารางที่เรียงได้
sortHeaders.forEach((th) => {
  if (!th.querySelector(".sort-indicator")) {
    const span = document.createElement("span");
    span.className = "sort-indicator";
    span.setAttribute("aria-hidden", "true");
    th.append(" ", span);
  }
});

function parseLocationsNumber(value) {
  if (value === null || value === undefined || value === "" || value === "-" || value === "—") {
    return null;
  }
  const num = Number(String(value).replace(/,/g, "").trim());
  return Number.isFinite(num) ? num : null;
}

function getSortValue(map, key) {
  if (key === "locations") {
    return parseLocationsNumber(map.locations);
  }
  return String(map[key] ?? "").trim();
}

function updateSortIndicators() {
  sortHeaders.forEach((th) => {
    const key = th.dataset.sort;
    const isActive = key === sortKey;
    th.classList.toggle("is-sorted", isActive);
    th.setAttribute(
      "aria-sort",
      isActive ? (sortDir === "asc" ? "ascending" : "descending") : "none"
    );

    const indicator = th.querySelector(".sort-indicator");
    if (indicator) {
      indicator.textContent = !isActive ? "" : sortDir === "asc" ? "↑" : "↓";
    }
  });
}

function populateFilterOptions() {
  const previousCategory = categoryFilter.value;
  const previousContinent = continentFilter.value;
  const previousSection = sectionFilter?.value;

  const continents = [...new Set(
    maps
      .map(map => map.continent)
      .filter(value => value && value !== "-")
  )].sort();

  const categoryOrder = [
    "World",
    "Country",
    "Continent",
    "Group of countries",
    "Two countries",
    "Subdivision lv.1",
    "Area code zone",
    "High-Volume Map Creator"
  ];

  const availableCategories = new Set(
    maps
      .map(map => map.category?.trim())
      .filter(value => value && value !== "-")
  );

  const categories = [
    ...categoryOrder.filter(category => availableCategories.has(category)),
    ...[...availableCategories]
      .filter(category => !categoryOrder.includes(category))
      .sort((a, b) => a.localeCompare(b))
  ];

  categoryFilter.replaceChildren(new Option("Any", "Any"));
  categories.forEach(category => {
    categoryFilter.add(new Option(category, category));
  });

  categoryFilter.value = categories.includes(previousCategory)
    ? previousCategory
    : "Any";

  const sections = [...new Set(
    maps
      .map(map => map.section?.trim())
      .filter(value => value && value !== "-")
  )].sort((a, b) => a.localeCompare(b));

  continentFilter.replaceChildren(new Option("Any", "Any"));
  countryFilter.replaceChildren(new Option("Any", "Any"));

  continents.forEach(continent => {
    continentFilter.add(new Option(continent, continent));
  });

  continentFilter.value = continents.includes(previousContinent)
    ? previousContinent
    : "Any";

  if (sectionFilter) {
    sectionFilter.replaceChildren(new Option("Any", "Any"));
    sections.forEach(section => {
      sectionFilter.add(new Option(section, section));
    });
    sectionFilter.value = sections.includes(previousSection)
      ? previousSection
      : "Any";
  }

  updateDependentFilters();
}

function updateDependentFilters() {
  const category = categoryFilter.value;
  const selectedContinent = continentFilter.value;
  const previousCountry = countryFilter.value;

  if (category === "World") {
    continentFilter.value = "Any";
    countryFilter.value = "Any";
    continentFilter.disabled = true;
    countryFilter.disabled = true;
    return;
  }

  continentFilter.disabled = false;

  if (category === "Continent") {
    countryFilter.replaceChildren(new Option("Any", "Any"));
    countryFilter.disabled = true;
    return;
  }

  countryFilter.disabled = false;

  const countries = [...new Set(
    maps
      .filter(map =>
        map.country &&
        map.country !== "-" &&
        (selectedContinent === "Any" || map.continent === selectedContinent)
      )
      .map(map => map.country)
  )].sort();

  countryFilter.replaceChildren(new Option("Any", "Any"));
  countries.forEach(country => {
    countryFilter.add(new Option(country, country));
  });

  countryFilter.value = countries.includes(previousCountry)
    ? previousCountry
    : "Any";
}

function renderMaps(data) {
  if (!mapList) {
    console.error('ไม่พบ <tbody id="mapsList"> ใน index.html');
    return;
  }

  mapList.replaceChildren();

  data.slice(0, INITIAL_MAP_LIMIT).forEach((map) => {
    const tr = document.createElement("tr");

    const nameTd = document.createElement("td");
    const nameBox = document.createElement("div");
    nameBox.className = "map-name";

    const icon = document.createElement("span");
    icon.className = map.isExternalCreator
      ? "map-icon external-map-icon"
      : "map-icon";
    icon.textContent = "🌐";

    const link = document.createElement("a");
    link.textContent = map.name;
    link.href = map.url || "#";
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    const isSpecialMap = [
      "SlashP’s Maps",
      "John Harvey Kellogg’s Maps"
    ].includes(map.name);

    link.className = isSpecialMap
      ? "map-link special-map-link"
      : "map-link";

    nameBox.append(icon, link);
    nameTd.append(nameBox);
    tr.append(nameTd);

    const values = [
      map.locations,
      map.category,
      map.section,
      map.continent,
      map.country,
    ];

    values.forEach((value, index) => {
      const td = document.createElement("td");

      if (index === 0) {
        td.className = "numeric";
      }

      if (index === 1 && value) {
        const tag = document.createElement("span");
        tag.className = "tag";
        tag.textContent = value;
        td.append(tag);
      } else {
        const num = index === 0 ? parseLocationsNumber(value) : null;
        td.textContent =
          num !== null
            ? num.toLocaleString("en-US")
            : typeof value === "number"
              ? value.toLocaleString("en-US")
              : value || "—";
      }

      tr.append(td);
    });

    mapList.append(tr);
  });

  if (emptyState) {
    emptyState.hidden = data.length !== 0;
  }

  if (mapCount) {
    mapCount.textContent = `${data.length} maps`;
  }

  if (totalLocations) {
    totalLocations.textContent = data
      .reduce((sum, map) => sum + (parseLocationsNumber(map.locations) ?? 0), 0)
      .toLocaleString("en-US");
  }

  if (totalLikes) {
    totalLikes.textContent = data
      .reduce((sum, map) => sum + (Number(map.likes) || 0), 0)
      .toLocaleString("en-US");
  }

  if (totalPlays) {
    totalPlays.textContent = data
      .reduce((sum, map) => sum + (Number(map.plays) || 0), 0)
      .toLocaleString("en-US");
  }
}

function filterMaps() {
  const keyword = searchInput.value.trim().toLowerCase();
  const min = Number(minLocations.value) || 0;
  const category = categoryFilter.value;
  const section = sectionFilter?.value || "Any";
  const continent = continentFilter.value;
  const country = countryFilter.value;

  const filteredMaps = maps.filter((map) => {
    const searchableText = [
      map.name,
      map.url,
      map.code,
      map.category,
      map.section,
      map.continent,
      map.country,
    ]
      .filter((value) => value != null)
      .join(" ")
      .toLowerCase();

    const matchesSearch = searchableText.includes(keyword);
    const locNum = parseLocationsNumber(map.locations) ?? 0;
    const matchesLocations = locNum >= min;
    const matchesCategory = category === "Any" || map.category === category;
    const matchesSection = section === "Any" || map.section?.trim() === section;
    const matchesContinent = continent === "Any" || map.continent === continent;
    const matchesCountry = country === "Any" || map.country === country;

    return (
      matchesSearch &&
      matchesLocations &&
      matchesCategory &&
      matchesSection &&
      matchesContinent &&
      matchesCountry
    );
  });

  const isHighVolume = (map) =>
    (map.category || "").trim() === "High-Volume Map Creator";

  if (sortKey) {
    filteredMaps.sort((a, b) => {
      const valA = getSortValue(a, sortKey);
      const valB = getSortValue(b, sortKey);

      if (sortKey === "locations") {
        if (valA === null && valB === null) return 0;
        if (valA === null) return 1;
        if (valB === null) return -1;
        return sortDir === "asc" ? valA - valB : valB - valA;
      }

      const emptyA = !valA || valA === "-" || valA === "—";
      const emptyB = !valB || valB === "-" || valB === "—";
      if (emptyA && emptyB) return 0;
      if (emptyA) return 1;
      if (emptyB) return -1;

      const cmp = valA.toLowerCase().localeCompare(valB.toLowerCase(), undefined, {
        numeric: true,
      });
      return sortDir === "asc" ? cmp : -cmp;
    });
  } else {
    filteredMaps.sort((a, b) => {
      const hvA = isHighVolume(a);
      const hvB = isHighVolume(b);
      if (hvA && !hvB) return -1;
      if (!hvA && hvB) return 1;

      const categoryA = (a.category || "").trim().toLowerCase();
      const categoryB = (b.category || "").trim().toLowerCase();
      if (categoryA === "world" && categoryB !== "world") return -1;
      if (categoryA !== "world" && categoryB === "world") return 1;

      return 0;
    });
  }

  updateSortIndicators();
  renderMaps(filteredMaps);
}

function resetFilters() {
  searchInput.value = "";

  const hasAnyMin = [...minLocations.options].some((opt) => opt.value === "Any");
  minLocations.value = hasAnyMin ? "Any" : "0";

  categoryFilter.value = "Any";
  if (sectionFilter) sectionFilter.value = "Any";
  continentFilter.value = "Any";
  countryFilter.value = "Any";

  sortKey = null;
  sortDir = "asc";

  updateDependentFilters();
  filterMaps();
}

// Event Listeners
sortHeaders.forEach((th) => {
  th.style.cursor = "pointer";
  th.addEventListener("click", () => {
    const key = th.dataset.sort;

    if (sortKey === key) {
      if (sortDir === "asc") {
        sortDir = "desc";
      } else {
        sortKey = null;
        sortDir = "asc";
      }
    } else {
      sortKey = key;
      sortDir = key === "locations" ? "desc" : "asc";
    }

    filterMaps();
  });
});

searchInput.addEventListener("input", filterMaps);
minLocations.addEventListener("change", filterMaps);
sectionFilter?.addEventListener("change", filterMaps);

categoryFilter?.addEventListener("change", () => {
  updateDependentFilters();
  filterMaps();
});

continentFilter.addEventListener("change", () => {
  updateDependentFilters();
  filterMaps();
});

countryFilter.addEventListener("change", filterMaps);
resetFiltersBtn?.addEventListener("click", resetFilters);

if (Array.isArray(maps)) {
  populateFilterOptions();
  filterMaps();
} else {
  console.error("ไม่พบตัวแปร maps จาก ./map.js");
}