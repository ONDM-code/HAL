const app = document.querySelector("#app");
const API_URL = "http://127.0.0.1:5000";

const profiles = [
  {
    id: "moteur",
    name: "Moteur",
    icon: "fa-wheelchair",
    description: "Rampe, ascenseur, largeur des portes…",
  },
  {
    id: "visuel",
    name: "Visuel",
    icon: "fa-eye",
    description: "Contraste, braille, bandes de guidage…",
  },
  {
    id: "auditif",
    name: "Auditif",
    icon: "fa-ear-deaf",
    description: "Boucle magnétique, sous-titrage…",
  },
  {
    id: "cognitif",
    name: "Cognitif",
    icon: "fa-face-smile",
    description: "Signalétique simple, espace calme…",
  },
];

const state = {
  selectedProfile: "moteur",
  aroundMe: false,
  userPosition: null,
  places: [],

  pagination: {
    total: 0,
    page: 1,
    pages: 1,
    par_page: 20,
  },

  sort: "pertinence",
  resultsView: "both",
  map: null,
};

const DEFAULT_SETTINGS = {
  textSize: 100,
  highContrast: false,
  darkMode: false,
  adaptedFont: false,
};

function getRoute() {
  const hash = window.location.hash.slice(1) || "/";

  const [path, queryString = ""] = hash.split("?");

  return {
    path,
    params: new URLSearchParams(queryString),
    segments: path.split("/").filter(Boolean),
  };
}

function navigate(path) {
  window.location.hash = path;
}

function escapeHtml(value = "") {
  const element = document.createElement("div");
  element.textContent = String(value ?? "");
  return element.innerHTML;
}

function createStatus(level = "Non renseigné") {
  const className = level
    .toLowerCase()
    .replaceAll(" ", "-")
    .replaceAll("é", "e");

  let icon = "fa-circle-info";

  if (level === "Accessible") {
    icon = "fa-check";
  }

  if (level === "Non accessible") {
    icon = "fa-xmark";
  }

  return `
    <span class="status status-${className}">
      <i
        class="fa-solid ${icon}"
        aria-hidden="true"
      ></i>

      ${escapeHtml(level)}
    </span>
  `;
}

function getAccessibilitySettings() {
  try {
    const savedSettings = localStorage.getItem("hal-accessibility-settings");

    if (!savedSettings) {
      return { ...DEFAULT_SETTINGS };
    }

    return {
      ...DEFAULT_SETTINGS,
      ...JSON.parse(savedSettings),
    };
  } catch (error) {
    console.error("Impossible de lire les réglages :", error);

    return { ...DEFAULT_SETTINGS };
  }
}

function saveAccessibilitySettings(settings) {
  localStorage.setItem("hal-accessibility-settings", JSON.stringify(settings));

  applyAccessibilitySettings(settings);
}

function applyAccessibilitySettings(settings) {
  document.documentElement.dataset.textSize = String(settings.textSize);

  document.documentElement.classList.toggle(
    "high-contrast",
    settings.highContrast,
  );

  document.documentElement.classList.toggle("dark-mode", settings.darkMode);

  document.documentElement.classList.toggle(
    "adapted-font",
    settings.adaptedFont,
  );
}

function updateAccessibilitySetting(name, value) {
  const settings = getAccessibilitySettings();

  settings[name] = value;

  saveAccessibilitySettings(settings);

  return settings;
}

function createToggleButton(name, checked, accessibleLabel) {
  return `
    <span class="toggle-wrap">
      <span
        class="toggle-state ${checked ? "on" : ""}"
        aria-hidden="true"
      >
        ${checked ? "Activé" : "Désactivé"}
      </span>

      <button
        type="button"
        class="toggle-button ${checked ? "active" : ""}"
        data-setting="${name}"
        role="switch"
        aria-checked="${checked}"
        aria-label="${accessibleLabel}"
      >
        <span></span>
      </button>
    </span>
  `;
}

function createHeader(activePage = "home", options = {}) {
  const contrast = options.contrast === true;
  return `
    <header class="site-header ${contrast ? "header-contrast" : ""}">
      <a href="#/" class="logo" aria-label="HAL — Accueil">
        <span class="logo-mark">
          <img src="./assets/logo.png" alt="" />
        </span>

        <span>HAL</span>
      </a>

      <button
        class="nav-toggle"
        type="button"
        aria-expanded="false"
        aria-controls="site-nav"
        aria-label="Ouvrir le menu de navigation"
      >
        <i
          class="fa-solid fa-bars"
          aria-hidden="true"
        ></i>
      </button>

      <div id="site-nav" class="header-menu">
        <nav aria-label="Navigation principale">
          <a
            href="#/"
            class="${activePage === "home" ? "active" : ""}"
          >
            Accueil
          </a>

          <a
            href="#/a-propos"
            class="${activePage === "about" ? "active" : ""}"
          >
            Comment ça marche ?
          </a>

          <a
            href="#/quiz"
            class="${activePage === "quiz" ? "active" : ""}"
          >
            Quiz
          </a>

          <a
            href="#/checklist"
            class="${activePage === "checklist" ? "active" : ""}"
          >
            Checklist
          </a>
        </nav>

        <a href="#/contribution" class="contribute-cta">
          <i
            class="fa-solid fa-hand-holding-heart"
            aria-hidden="true"
          ></i>

          Tu veux ajouter un lieu ?
        </a>

        <a href="#/reglages" class="settings-button">
          <i
            class="fa-solid fa-gear"
            aria-hidden="true"
          ></i>

          Réglages d’accessibilité
        </a>
      </div>
    </header>
  `;
}

function initializeHeaderNav() {
  document.addEventListener("click", (event) => {
    const header = document.querySelector(".site-header");

    if (!header) {
      return;
    }

    const toggle = event.target.closest(".nav-toggle");

    if (toggle) {
      const open = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute(
        "aria-label",
        open ? "Fermer le menu de navigation" : "Ouvrir le menu de navigation",
      );
      return;
    }

    if (header.classList.contains("nav-open")) {
      const link = event.target.closest(".header-menu a");

      if (link) {
        header.classList.remove("nav-open");

        const button = header.querySelector(".nav-toggle");

        if (button) {
          button.setAttribute("aria-expanded", "false");
          button.setAttribute("aria-label", "Ouvrir le menu de navigation");
        }
      }
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }

    const header = document.querySelector(".site-header");

    if (header && header.classList.contains("nav-open")) {
      header.classList.remove("nav-open");

      const button = header.querySelector(".nav-toggle");

      if (button) {
        button.setAttribute("aria-expanded", "false");
        button.setAttribute("aria-label", "Ouvrir le menu de navigation");
        button.focus();
      }
    }
  });
}

function createFooter(dark = false) {
  return `
   <footer class="site-footer ${dark ? "footer-dark" : ""}">
      <a href="#/" class="footer-logo">
        <span class="footer-logo-mark">
          <img src="./assets/logo.png" alt="" />
        </span>

        <strong>HAL</strong>
      </a>

      <p>
        Trouvez des lieux adaptés à vos besoins,
        partout en France.
      </p>

      <nav aria-label="Navigation secondaire">
        <a href="#/reglages">Accessibilité</a>
        <a href="#/quiz">Quiz</a>
        <a href="#/checklist">Checklist</a>
        <a href="#/contribution">Contribuer</a>
        <a href="#/a-propos">Sources des données</a>
        <a href="#/mentions">Mentions légales</a>
      </nav>

      <small>© 2026 HAL</small>
    </footer>
  `;
}

function createProfileCards() {
  return profiles
    .map((profile) => {
      const selected = state.selectedProfile === profile.id;

      return `
        <button
          type="button"
          class="profile-card ${selected ? "selected" : ""}"
          data-profile="${profile.id}"
          aria-pressed="${selected}"
        >
          <span class="profile-icon">
            <i
              class="fa-solid ${profile.icon}"
              aria-hidden="true"
            ></i>
          </span>

          <span class="profile-copy">
            <strong>${profile.name}</strong>
            <small>${profile.description}</small>
          </span>

          ${
            selected
              ? `
                <span class="selected-check">
                  <i
                    class="fa-solid fa-check"
                    aria-hidden="true"
                  ></i>
                </span>
              `
              : ""
          }
        </button>
      `;
    })
    .join("");
}

function getSelectedProfileName() {
  const profile = profiles.find((item) => item.id === state.selectedProfile);

  return profile?.name ?? "Moteur";
}

async function getPlaces(params = new URLSearchParams()) {
  const url = new URL(`${API_URL}/lieux`);

  const ville = params.get("ville");
  const categorie = params.get("categorie");
  const page = params.get("page") || "1";

  const profilId = params.get("profil") || state.selectedProfile;

  const profil = profiles.find((item) => item.id === profilId);

  const handicap = params.get("handicap") || profil?.name;

  if (ville) {
    url.searchParams.set("ville", ville);
  }

  if (categorie) {
    url.searchParams.set("categorie", categorie);
  }

  if (profilId !== "tous" && handicap) {
    url.searchParams.set("handicap", handicap);
  }

  url.searchParams.set("page", page);

  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Erreur API : ${response.status}`);
    }

    const data = await response.json();

    return {
      total: Number(data.total) || 0,
      page: Number(data.page) || 1,
      pages: Number(data.pages) || 1,
      par_page: Number(data.par_page) || 20,
      lieux: Array.isArray(data.lieux) ? data.lieux : [],
    };
  } catch (error) {
    console.error("Impossible de récupérer les lieux :", error);

    return {
      total: 0,
      page: 1,
      pages: 1,
      par_page: 20,
      lieux: [],
    };
  }
}

async function getPlace(placeId) {
  try {
    const response = await fetch(
      `${API_URL}/lieux/${encodeURIComponent(placeId)}`,
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error(`Erreur API : ${response.status}`);
    }

    const data = await response.json();

    return {
      ...data,
      criteres: Array.isArray(data.criteres) ? data.criteres : [],
    };
  } catch (error) {
    console.error("Impossible de récupérer le lieu :", error);

    return null;
  }
}

async function getCategories() {
  try {
    const response = await fetch(`${API_URL}/categories`);

    if (!response.ok) {
      throw new Error(`Erreur API : ${response.status}`);
    }

    const data = await response.json();

    return Array.isArray(data.categories) ? data.categories : [];
  } catch (error) {
    console.error("Impossible de récupérer les catégories :", error);

    return [];
  }
}

function getUserPosition() {
  if (state.userPosition) {
    return Promise.resolve(state.userPosition);
  }

  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        state.userPosition = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };

        resolve(state.userPosition);
      },
      () => resolve(null),
      { timeout: 10000 },
    );
  });
}

function getDistanceKm(place) {
  if (
    !state.userPosition ||
    place.latitude == null ||
    place.longitude == null
  ) {
    return null;
  }

  const toRad = (value) => (Number(value) * Math.PI) / 180;

  const earthRadius = 6371;

  const lat1 = toRad(state.userPosition.latitude);
  const lat2 = toRad(place.latitude);

  const deltaLat = toRad(place.latitude - state.userPosition.latitude);

  const deltaLon = toRad(place.longitude - state.userPosition.longitude);

  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;

  return 2 * earthRadius * Math.asin(Math.sqrt(a));
}

function formatDistance(km) {
  if (km == null) {
    return "";
  }

  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

function createPagination() {
  const { page, pages, total } = state.pagination;

  if (pages <= 1) {
    return "";
  }

  return `
    <nav class="pagination" aria-label="Pagination des lieux">
      <button
        type="button"
        class="pagination-button"
        data-page="${page - 1}"
        ${page <= 1 ? "disabled" : ""}
      >
        ← Précédent
      </button>

      <span class="pagination-info">
        Page ${page} sur ${pages}
        <small>${total} lieux au total</small>
      </span>

      <button
        type="button"
        class="pagination-button"
        data-page="${page + 1}"
        ${page >= pages ? "disabled" : ""}
      >
        Suivant →
      </button>
    </nav>
  `;
}

function createChoiceGroup(title, items, options = {}) {
  const groupId = `group-${title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll(" ", "-")}`;

  const rows = items
    .map((item) => {
      return `
        <button
          type="button"
          class="filter-check"
          data-filter-group="${item.group}"
          data-filter-value="${encodeURIComponent(item.value)}"
          aria-pressed="${item.selected}"
        >
          <span class="${item.selected ? "checked" : ""}">
            ${
              item.selected
                ? `
                  <i
                    class="fa-solid fa-check"
                    aria-hidden="true"
                  ></i>
                `
                : ""
            }
          </span>

          ${escapeHtml(item.label)}
        </button>
      `;
    })
    .join("");

  return `
    <section class="filter-group ${
      options.collapsed ? "filter-group-collapsed" : ""
    }">
      <h3>
        <button
          type="button"
          class="filter-group-toggle"
          aria-expanded="${options.collapsed ? "false" : "true"}"
          aria-controls="${groupId}"
        >
          ${title}

          <i
            class="fa-solid fa-chevron-down"
            aria-hidden="true"
          ></i>
        </button>
      </h3>

      <div id="${groupId}" class="filter-group-body">
        ${rows}
      </div>
    </section>
  `;
}

function renderLoadingPage() {
  app.innerHTML = `
    <main class="loading-page" aria-live="polite">
      <i
        class="fa-solid fa-spinner fa-spin"
        aria-hidden="true"
      ></i>

      <p>Chargement des lieux…</p>
    </main>
  `;
}

function renderNotFoundPage() {
  document.title = "Page introuvable — HAL";

  app.innerHTML = `
    <div class="page">
      ${createHeader()}

      <main class="empty-page">
        <i
          class="fa-solid fa-circle-exclamation"
          aria-hidden="true"
        ></i>

        <h1>Page introuvable</h1>

        <p>
          Cette page n’existe pas ou n’est pas encore terminée.
        </p>

        <a href="#/" class="primary-button">
          Retour à l’accueil
        </a>
      </main>

      ${createFooter()}
    </div>
  `;
}
async function renderRouter() {
  destroyResultsMap();

  const currentRoute = getRoute();

  window.scrollTo(0, 0);

  if (currentRoute.path === "/") {
    await renderHomePage();
    return;
  }

  if (currentRoute.path === "/recherche") {
    await renderResultsPage(currentRoute.params);
    return;
  }

  if (
    currentRoute.segments[0] === "lieu" &&
    currentRoute.segments[1] &&
    currentRoute.segments[2] === "visuel"
  ) {
    await renderVisualPage(currentRoute.segments[1]);
    return;
  }

  if (
    currentRoute.segments[0] === "lieu" &&
    currentRoute.segments[1] &&
    currentRoute.segments[2] === "cognitif"
  ) {
    await renderCognitivePage(currentRoute.segments[1]);
    return;
  }

  if (
    currentRoute.segments[0] === "lieu" &&
    currentRoute.segments[1] &&
    currentRoute.segments.length === 2
  ) {
    await renderDetailPage(currentRoute.segments[1]);
    return;
  }

  if (currentRoute.path === "/reglages") {
    renderSettingsPage();
    return;
  }
  if (currentRoute.path === "/a-propos") {
    renderAboutPage();
    return;
  }

  if (currentRoute.path === "/mentions") {
    renderMentionsPage();
    return;
  }

  if (currentRoute.path === "/quiz") {
    renderQuizPage();
    return;
  }

  if (currentRoute.path === "/checklist") {
    renderChecklistPage();
    return;
  }

  if (currentRoute.path === "/contribution") {
    renderContributionPage();
    return;
  }

  renderNotFoundPage();
}
