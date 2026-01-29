const API_URL = "https://restcountries.com/v3.1/all?fields=name,flags,cca2,cca3,region,capital,population";
let allCountries = [];
let favorites = JSON.parse(localStorage.getItem("favorites")) || [];

// Pagination
let currentPage = 1;
const perPage = 12;
let filteredList = [];

// DOM Elements
const container = document.getElementById("countriesContainer");
const favoritesContainer = document.getElementById("favoritesContainer");
const favStatus = document.getElementById("favStatus");
const favoritesBtn = document.getElementById("favoritesBtn");
const favoritesModal = new bootstrap.Modal(document.getElementById("favoritesModal"));

const status = document.getElementById("status");
const searchBy = document.getElementById("searchBy");
const searchInput = document.getElementById("searchInput");
const regionSelect = document.getElementById("regionSelect");
const pagination = document.getElementById("pagination");

// Modal DOM
const modalTitle = document.getElementById("modalTitle");
const modalFlag = document.getElementById("modalFlag");
const modalOfficial = document.getElementById("modalOfficial");
const modalCode = document.getElementById("modalCode");
const modalRegion = document.getElementById("modalRegion");
const modalCapital = document.getElementById("modalCapital");
const modalPopulation = document.getElementById("modalPopulation");

const countryModal = new bootstrap.Modal(document.getElementById("countryModal"));


// Fetch Countries
async function fetchCountries() {
  const res = await fetch(API_URL);
  allCountries = await res.json();
  allCountries.sort((a, b) => a.name.common.localeCompare(b.name.common));
  applyFilters();
}

// Render Countries
function render(list) {
  filteredList = list;
  container.innerHTML = "";

  const start = (currentPage - 1) * perPage;
  const pageItems = list.slice(start, start + perPage);

  pageItems.forEach(c => {
    const isFav = favorites.some(f => f.cca3 === c.cca3);

    const col = document.createElement("div");
    col.className = "col-md-3 col-sm-6";

    col.innerHTML = `
      <div class="country-card h-100">
        <img src="${c.flags.png}" class="flag-img">

        <div class="country-details">
          <button class="favorite-btn ${isFav ? "active" : ""}" type="button">
            <i class="bi ${isFav ? "bi-heart-fill" : "bi-heart"}"></i>
          </button>

          <div class="country-name">${c.name.common}</div>
          <p><strong>Code:</strong> ${c.cca2} (${c.cca3})</p>
          <p><strong>Region:</strong> ${c.region}</p>
          <p><strong>Capital:</strong> ${c.capital?.[0] || "N/A"}</p>
        </div>
      </div>
    `;

    const card = col.querySelector(".country-card");
    const favBtn = col.querySelector(".favorite-btn");

    // ❤️ Favorite click only
    favBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFavorite(c);
    });

    // 🧭 Card click opens modal
    card.addEventListener("click", () => {
      showCountry(c);
    });

    container.appendChild(col);
  });

  renderPagination();
}

// Toggle Favorite
function toggleFavorite(country) {
  const exists = favorites.find(f => f.cca3 === country.cca3);

  if (exists) {
    favorites = favorites.filter(f => f.cca3 !== country.cca3);
  } else {
    favorites.push(country);
  }

  localStorage.setItem("favorites", JSON.stringify(favorites));
  render(filteredList);
}

// Favorites Modal
favoritesBtn.addEventListener("click", () => {
  renderFavorites();
  favoritesModal.show();
});

function renderFavorites() {
  favoritesContainer.innerHTML = "";

  if (!favorites.length) {
    favStatus.textContent = "No favorite countries yet.";
    return;
  }

  favStatus.textContent = "";

  favorites.forEach(c => {
    const col = document.createElement("div");
    col.className = "col-md-4 col-sm-6";

    col.innerHTML = `
      <div class="country-card h-100">
        <img src="${c.flags.png}" class="flag-img">
        <div class="country-details">
          <div class="country-name">${c.name.common}</div>
        </div>
      </div>
    `;

    col.addEventListener("click", () => showCountry(c));
    favoritesContainer.appendChild(col);
  });
}

// Show Country Modal
function showCountry(c) {
  modalTitle.textContent = c.name.common;
  modalFlag.src = c.flags.png;
  modalOfficial.textContent = c.name.official;
  modalCode.textContent = `${c.cca2} (${c.cca3})`;
  modalRegion.textContent = c.region;
  modalCapital.textContent = c.capital?.[0] || "N/A";
  modalPopulation.textContent = c.population.toLocaleString();

  countryModal.show();
}

// Filters
function applyFilters() {
  currentPage = 1;

  const type = searchBy.value;
  const value = searchInput.value.trim().toLowerCase();
  const region = regionSelect.value;

  const filtered = allCountries.filter(c => {
    const regionMatch = !region || c.region === region;

    if (!type || !value) return regionMatch;

    let match = true;

    if (type === "name") match = c.name.common.toLowerCase().includes(value);
    if (type === "capital") match = c.capital?.[0]?.toLowerCase().includes(value);
    if (type === "code") match = c.cca2?.toLowerCase() === value || c.cca3?.toLowerCase() === value;

    return match && regionMatch;
  });

  render(filtered);
  status.textContent = `Showing ${filtered.length} countries.`;
}

// Pagination
function renderPagination() {
  pagination.innerHTML = "";

  const totalPages = Math.ceil(filteredList.length / perPage);
  if (totalPages <= 1) return;

  let startPage = Math.max(1, currentPage - 2);
  let endPage = Math.min(totalPages, currentPage + 2);

  const prev = document.createElement("li");
  prev.className = `page-item ${currentPage === 1 ? "disabled" : ""}`;
  prev.innerHTML = `<a class="page-link">Prev</a>`;
  prev.onclick = () => {
    if (currentPage > 1) {
      currentPage--;
      render(filteredList);
    }
  };
  pagination.appendChild(prev);

  if (startPage > 1) {
    addPageButton(1);
    if (startPage > 2) addDots();
  }

  for (let i = startPage; i <= endPage; i++) {
    addPageButton(i);
  }

  if (endPage < totalPages) {
    if (endPage < totalPages - 1) addDots();
    addPageButton(totalPages);
  }

  const next = document.createElement("li");
  next.className = `page-item ${currentPage === totalPages ? "disabled" : ""}`;
  next.innerHTML = `<a class="page-link">Next</a>`;
  next.onclick = () => {
    if (currentPage < totalPages) {
      currentPage++;
      render(filteredList);
    }
  };
  pagination.appendChild(next);

  function addPageButton(page) {
    const li = document.createElement("li");
    li.className = `page-item ${page === currentPage ? "active" : ""}`;
    li.innerHTML = `<a class="page-link">${page}</a>`;
    li.onclick = () => {
      currentPage = page;
      render(filteredList);
    };
    pagination.appendChild(li);
  }

  function addDots() {
    const li = document.createElement("li");
    li.className = "page-item disabled";
    li.innerHTML = `<span class="page-link">...</span>`;
    pagination.appendChild(li);
  }
}

// UX
searchBy.addEventListener("change", () => {
  searchInput.disabled = false;
  searchInput.value = "";
  searchInput.placeholder = "Search by " + searchBy.options[searchBy.selectedIndex].text + "...";
  applyFilters();
});

searchInput.addEventListener("input", applyFilters);
regionSelect.addEventListener("change", applyFilters);


// 🌙 DARK MODE WITH LOCAL STORAGE SAVE
const themeToggle = document.getElementById("themeToggle");
const savedTheme = localStorage.getItem("theme");

if (savedTheme === "dark") {
  document.body.classList.add("dark-theme");
  themeToggle.textContent = "☀️ Light";
} else {
  themeToggle.textContent = "🌙 Dark";
}

themeToggle.addEventListener("click", () => {
  const isDark = document.body.classList.toggle("dark-theme");

  if (isDark) {
    localStorage.setItem("theme", "dark");
    themeToggle.textContent = "☀️ Light";
  } else {
    localStorage.setItem("theme", "light");
    themeToggle.textContent = "🌙 Dark";
  }
});

// Init
fetchCountries();
