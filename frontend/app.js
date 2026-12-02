const app = document.querySelector("#app")
const API_URL = "http://127.0.0.1:5000"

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
]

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
  map: null,
}

const DEFAULT_SETTINGS = {
  textSize: 100,
  highContrast: false,
  darkMode: false,
  adaptedFont: false,
}

function getRoute() {
  const hash = window.location.hash.slice(1) || "/"

  const [path, queryString = ""] = hash.split("?")

  return {
    path,
    params: new URLSearchParams(queryString),
    segments: path.split("/").filter(Boolean),
  }
}

function navigate(path) {
  window.location.hash = path
}

function escapeHtml(value = "") {
  const element = document.createElement("div")
  element.textContent = String(value ?? "")
  return element.innerHTML
}

function createStatus(level = "Non renseigné") {
  const className = level
    .toLowerCase()
    .replaceAll(" ", "-")
    .replaceAll("é", "e")

  let icon = "fa-circle-info"

  if (level === "Accessible") {
    icon = "fa-check"
  }

  if (level === "Non accessible") {
    icon = "fa-xmark"
  }

  return `
    <span class="status status-${className}">
      <i
        class="fa-solid ${icon}"
        aria-hidden="true"
      ></i>

      ${escapeHtml(level)}
    </span>
  `
}

function getAccessibilitySettings() {
  try {
    const savedSettings = localStorage.getItem(
      "hal-accessibility-settings",
    )

    if (!savedSettings) {
      return { ...DEFAULT_SETTINGS }
    }

    return {
      ...DEFAULT_SETTINGS,
      ...JSON.parse(savedSettings),
    }
  } catch (error) {
    console.error(
      "Impossible de lire les réglages :",
      error,
    )

    return { ...DEFAULT_SETTINGS }
  }
}

function saveAccessibilitySettings(settings) {
  localStorage.setItem(
    "hal-accessibility-settings",
    JSON.stringify(settings),
  )

  applyAccessibilitySettings(settings)
}

function applyAccessibilitySettings(settings) {
  document.documentElement.dataset.textSize =
    String(settings.textSize)

  document.documentElement.classList.toggle(
    "high-contrast",
    settings.highContrast,
  )

  document.documentElement.classList.toggle(
    "dark-mode",
    settings.darkMode,
  )

  document.documentElement.classList.toggle(
    "adapted-font",
    settings.adaptedFont,
  )
}

function updateAccessibilitySetting(name, value) {
  const settings = getAccessibilitySettings()

  settings[name] = value

  saveAccessibilitySettings(settings)

  return settings
}

function createToggleButton(
  name,
  checked,
  accessibleLabel,
) {
  return `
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
  `
}

function createHeader(
  activePage = "home",
  options = {},
) {
  const contrast = options.contrast === true
  return `
    <header class="site-header ${contrast ? "header-contrast" : ""}">
      <a href="#/" class="logo" aria-label="HAL — Accueil">
        <span class="logo-mark">
          <img src="./assets/logo.png" alt="" />
        </span>

        <span>HAL</span>
      </a>

      <nav aria-label="Navigation principale">
        <a
          href="#/"
          class="${activePage === "home" ? "active" : ""}"
        >
          Accueil
        </a>

        <a
          href="#/recherche"
          class="${activePage === "search" ? "active" : ""}"
        >
          Rechercher un lieu
        </a>

        <a
          href="#/a-propos"
          class="${activePage === "about" ? "active" : ""}"
        >
          Comment ça marche ?
        </a>
      </nav>

      <a href="#/reglages" class="settings-button">
        <i
          class="fa-solid fa-gear"
          aria-hidden="true"
        ></i>

        Réglages d’accessibilité
      </a>
    </header>
  `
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
        <a href="#/a-propos">Sources des données</a>
        <a href="#/a-propos">Mentions légales</a>
      </nav>

      <small>© 2026 HAL</small>
    </footer>
  `
}

function createProfileCards() {
  return profiles
    .map((profile) => {
      const selected =
        state.selectedProfile === profile.id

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
      `
    })
    .join("")
}

function getSelectedProfileName() {
  const profile = profiles.find(
    (item) => item.id === state.selectedProfile,
  )

  return profile?.name ?? "Moteur"
}

async function getPlaces(params = new URLSearchParams()) {
  const url = new URL(`${API_URL}/lieux`);

  const ville = params.get("ville");
  const categorie = params.get("categorie");
  const page = params.get("page") || "1";

  const profilId = params.get("profil") || state.selectedProfile;

  const profil = profiles.find(
    (item) => item.id === profilId,
  );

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
    console.error(
      "Impossible de récupérer les lieux :",
      error,
    );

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
      criteres: Array.isArray(data.criteres)
        ? data.criteres
        : [],
    };
  } catch (error) {
    console.error(
      "Impossible de récupérer le lieu :",
      error,
    );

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

    return Array.isArray(data.categories)
      ? data.categories
      : [];
  } catch (error) {
    console.error(
      "Impossible de récupérer les catégories :",
      error,
    );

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

  const toRad = (value) =>
    (Number(value) * Math.PI) / 180;

  const earthRadius = 6371;

  const lat1 = toRad(state.userPosition.latitude);
  const lat2 = toRad(place.latitude);

  const deltaLat = toRad(
    place.latitude - state.userPosition.latitude,
  );

  const deltaLon = toRad(
    place.longitude - state.userPosition.longitude,
  );

  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(deltaLon / 2) ** 2;

  return (
    2 *
    earthRadius *
    Math.asin(Math.sqrt(a))
  );
}

function formatDistance(km) {
  if (km == null) {
    return "";
  }

  return km < 1
    ? `${Math.round(km * 1000)} m`
    : `${km.toFixed(1)} km`;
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
 
function createChoiceGroup(title, items) {
  const rows = items
    .map((item) => {
      return `
        <button
          type="button"
          class="filter-check"
          data-filter-group="${item.group}"
          data-filter-value="${encodeURIComponent(
            item.value,
          )}"
          aria-pressed="${item.selected}"
        >
          <span class="${
            item.selected ? "checked" : ""
          }">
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
      `
    })
    .join("")

  return `
    <section class="filter-group">
      <h3>
        ${title}

        <i
          class="fa-solid fa-chevron-down"
          aria-hidden="true"
        ></i>
      </h3>

      ${rows}
    </section>
  `
}

function createMap() {
  return `
    <div class="map-wrapper">
      <div
        id="results-map"
        class="results-map"
        role="region"
        aria-label="Carte des lieux de la liste"
      ></div>

      <p id="map-status" class="map-status" role="status"></p>
    </div>
  `
}

function destroyResultsMap() {
  if (state.map) {
    state.map.remove()
    state.map = null
  }
}

function getStatusClass(level = "Non renseigné") {
  return level
    .toLowerCase()
    .replaceAll(" ", "-")
    .replaceAll("é", "e")
}

function highlightCard(placeId) {
  const card = document.querySelector(
    `[data-place-id="${placeId}"]`,
  )

  if (!card) {
    return
  }

  if (typeof card.scrollIntoView === "function") {
    card.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    })
  }

  card.classList.remove("place-card-highlight")

  void card.offsetWidth

  card.classList.add("place-card-highlight")

  window.setTimeout(() => {
    card.classList.remove("place-card-highlight")
  }, 1600)
}

function initializeResultsMap(places) {
  const container = document.querySelector("#results-map")
  const status = document.querySelector("#map-status")

  if (!container) {
    return
  }

  if (typeof L === "undefined") {
    status.textContent =
      "La carte n’a pas pu être chargée. La liste reste disponible."
    return
  }

  destroyResultsMap()

  const map = L.map(container, {
    scrollWheelZoom: false,
  })

  state.map = map

  L.tileLayer(
    "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
      maxZoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
  ).addTo(map)

  // Seuls les lieux qui ont des coordonnées peuvent être placés.
  const located = places
    .map((place, index) => ({ place, number: index + 1 }))
    .filter(({ place }) => {
      return (
        place.latitude != null &&
        place.longitude != null &&
        Number.isFinite(Number(place.latitude)) &&
        Number.isFinite(Number(place.longitude))
      )
    })

  if (located.length === 0) {
    map.setView([46.6, 2.5], 5)

    status.textContent =
      places.length === 0
        ? ""
        : "Aucune position disponible pour ces lieux."

    window.setTimeout(() => {
      map.invalidateSize()
    }, 150)

    return
  }

  const bounds = []

  if (state.userPosition) {
    const here = [
      state.userPosition.latitude,
      state.userPosition.longitude,
    ]

    bounds.push(here)

    L.circleMarker(here, {
      radius: 7,
      color: "#0B2B4B",
      fillColor: "#07847A",
      fillOpacity: 0.9,
      weight: 2,
    })
      .addTo(map)
      .bindPopup("Vous êtes ici")
  }

  located.forEach(({ place, number }) => {
    const position = [
      Number(place.latitude),
      Number(place.longitude),
    ]

    bounds.push(position)

    const icon = L.divIcon({
      className: "map-pin-wrapper",
      html: `<span class="map-pin">${number}</span>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
      popupAnchor: [0, -16],
    })

    const marker = L.marker(position, {
      icon,
      title: `${number}. ${place.nom}`,
      alt: `${number}. ${place.nom}`,
    }).addTo(map)

    marker.bindPopup(`
      <strong>${escapeHtml(place.nom)}</strong><br />
      <small>${escapeHtml(
        place.categorie || "Catégorie non renseignée",
      )}</small><br />
      ${escapeHtml(place.adresse)}, ${escapeHtml(
        place.ville,
      )}<br />
      ${
        place._distance != null
          ? `<strong>${formatDistance(
              place._distance,
            )}</strong><br />`
          : ""
      }
      <a href="#/lieu/${encodeURIComponent(
        place.id_lieu,
      )}">
        Voir la fiche
      </a>
    `)

    marker.on("click", () => {
      highlightCard(place.id_lieu)
    })

    const card = document.querySelector(
      `[data-place-id="${place.id_lieu}"]`,
    )

    if (card) {
      card.addEventListener("mouseenter", () => {
        const element = marker.getElement()

        if (element) {
          element.classList.add("map-pin-active")
        }
      })

      card.addEventListener("mouseleave", () => {
        const element = marker.getElement()

        if (element) {
          element.classList.remove("map-pin-active")
        }
      })
    }
  })

  if (bounds.length === 1) {
    map.setView(bounds[0], 15)
  } else {
    map.fitBounds(bounds, { padding: [30, 30] })
  }

  const missing = places.length - located.length

  status.textContent =
    missing > 0
      ? `${missing} lieu${missing > 1 ? "x" : ""} sans position, non affiché${missing > 1 ? "s" : ""} sur la carte.`
      : ""

  window.setTimeout(() => {
    map.invalidateSize()
  }, 150)
}


function createPlaceCards(places) {
  if (places.length === 0) {
    return `
      <div class="empty-results">
        <i
          class="fa-solid fa-magnifying-glass"
          aria-hidden="true"
        ></i>

        <h2>Aucun lieu trouvé</h2>

        <p>
          Essayez une autre ville ou une autre catégorie.
        </p>

        <a href="#/" class="primary-button">
          Modifier la recherche
        </a>
      </div>
    `;
  }

  return places
    .map((place, index) => {
      const adresse = place.adresse || "Adresse non renseignée";
      const ville = place.ville || "";
      const categorie = place.categorie || "Catégorie non renseignée";

      return `
        <a
          href="#/lieu/${encodeURIComponent(place.id_lieu)}"
          class="place-card"
          data-place-id="${escapeHtml(
            String(place.id_lieu),
          )}"
        >
          <span class="place-number">
            ${index + 1}
          </span>

          <span class="place-card-content">
            <span class="place-card-top">
              <small>
                ${escapeHtml(categorie)}
              </small>

              <span class="place-status">
                Fiche à consulter
              </span>
            </span>

            <strong class="place-name">
              ${escapeHtml(place.nom)}
            </strong>

            <span class="place-address">
              <i
                class="fa-solid fa-location-dot"
                aria-hidden="true"
              ></i>

              ${escapeHtml(adresse)}
              ${ville ? `, ${escapeHtml(ville)}` : ""}
            </span>

            <span class="place-meta">
              ${
                place._distance != null
                  ? `<strong>${formatDistance(
                      place._distance,
                    )}</strong>`
                  : ""
              }

              <span>
                Consultez la fiche pour découvrir
                les critères d’accessibilité.
              </span>
            </span>
          </span>

          <i
            class="fa-solid fa-chevron-right"
            aria-hidden="true"
          ></i>
        </a>
      `;
    })
    .join("");
}


async function renderResultsPage(params) {
  destroyResultsMap()
  renderLoadingPage()

  const city = params.get("ville") || ""
  const around = params.get("autour") === "1"
  const profile =
    params.get("profil") || state.selectedProfile

  state.selectedProfile = profile

  if (around) {
    await getUserPosition()
  }

  const [data, categories] = await Promise.all([
    getPlaces(params),
    getCategories(),
  ])

  state.places = data.lieux
  state.pagination = {
    total: data.total,
    page: data.page,
    pages: data.pages,
    par_page: data.par_page,
  }

  if (around && state.userPosition) {
    state.places.forEach((place) => {
      place._distance = getDistanceKm(place)
    })
  }

  if (state.sort === "nom") {
    state.places.sort((firstPlace, secondPlace) => {
      return firstPlace.nom.localeCompare(
        secondPlace.nom,
        "fr",
      )
    })
  }

  if (state.sort === "distance") {
    state.places.sort(
      (firstPlace, secondPlace) =>
        (firstPlace._distance ?? Infinity) -
        (secondPlace._distance ?? Infinity),
    )
  }

  const profileName =
    profile === "tous"
      ? "Tous les profils"
      : profiles.find((item) => item.id === profile)
          ?.name ?? profile

  const currentCategorie =
    params.get("categorie") || ""

  const currentProfil = profile

  app.innerHTML = `
    <div class="page">
      ${createHeader("search")}

      <section class="results-top">
        <div>
          <p class="breadcrumb">
            <a href="#/">Accueil</a>

            <i
              class="fa-solid fa-chevron-right"
              aria-hidden="true"
            ></i>

            Résultats
          </p>

          <h1>
            Lieux accessibles
            ${
              city
                ? `à ${escapeHtml(city)}`
                : around
                  ? "à proximité"
                  : ""
            }
          </h1>

          <p>
            ${state.pagination.total}
            lieu${state.pagination.total > 1 ? "x" : ""}
            correspondent à votre profil
            <strong>« ${escapeHtml(profileName)} »</strong>
          </p>
        </div>

        <a href="#/" class="outline-button">
          <i
            class="fa-solid fa-magnifying-glass"
            aria-hidden="true"
          ></i>

          Modifier la recherche
        </a>
      </section>

      <main class="results-layout">
        <aside class="filters">
          <div class="filters-heading">
            <h2>
              <i
                class="fa-solid fa-filter"
                aria-hidden="true"
              ></i>

              Filtres
            </h2>

            <button type="button" id="clear-filters">
              Tout effacer
            </button>
          </div>

          <div class="active-profile">
            <i
              class="fa-solid ${
                profiles.find(
                  (item) => item.id === profile,
                )?.icon ?? "fa-universal-access"
              }"
              aria-hidden="true"
            ></i>

            <span>
              <small>Profil actif</small>
              <strong>${escapeHtml(profileName)}</strong>
            </span>

            <i
              class="fa-solid fa-chevron-right"
              aria-hidden="true"
            ></i>
          </div>

          ${createChoiceGroup("Type de lieu", [
            {
              group: "categorie",
              value: "",
              label: "Toutes les catégories",
              selected: currentCategorie === "",
            },
            ...categories.map((category) => ({
              group: "categorie",
              value: category.nom,
              label: category.nom,
              selected:
                currentCategorie.toLowerCase() ===
                String(category.nom).toLowerCase(),
            })),
          ])}

          ${createChoiceGroup("Profil d’accessibilité", [
            {
              group: "profil",
              value: "tous",
              label: "Tous les profils",
              selected: currentProfil === "tous",
            },
            ...profiles.map((item) => ({
              group: "profil",
              value: item.id,
              label: item.name,
              selected: currentProfil === item.id,
            })),
          ])}

          <button type="button" class="filter-button">
            Afficher ${state.pagination.total}
            résultat${state.pagination.total > 1 ? "s" : ""}
          </button>
        </aside>

        <section class="place-list">
          <div class="list-heading">
            <p>
              <strong>${state.pagination.total} résultats</strong>
              ${
                state.sort === "distance" &&
                around &&
                state.userPosition
                  ? "triés par distance"
                  : "classés par pertinence"
              }
            </p>

            <label>
              Trier :

              <select id="sort-results">
                <option
                  value="pertinence"
                  ${
                    state.sort === "pertinence"
                      ? "selected"
                      : ""
                  }
                >
                  Pertinence
                </option>

                <option
                  value="nom"
                  ${state.sort === "nom" ? "selected" : ""}
                >
                  Nom
                </option>

                ${
                  around && state.userPosition
                    ? `
                      <option
                        value="distance"
                        ${
                          state.sort === "distance"
                            ? "selected"
                            : ""
                        }
                      >
                        Distance
                      </option>
                    `
                    : ""
                }
              </select>
            </label>
          </div>

          <div id="places-container">
            ${createPlaceCards(state.places)}
          </div>

          ${createPagination()}
        </section>

        <aside class="map-panel">
          ${createMap()}
        </aside>
      </main>

      ${createFooter()}
    </div>
  `

  initializeResultsPage(params)
}

function initializeResultsPage(params) {
  const filterButtons =
    document.querySelectorAll("[data-filter-group]")

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const group = button.dataset.filterGroup
      const value = decodeURIComponent(
        button.dataset.filterValue,
      )

      const nextParams = new URLSearchParams(params)

      nextParams.delete("page")

      if (group === "categorie") {
        if (
          value === "" ||
          (params.get("categorie") || "").toLowerCase() ===
            value.toLowerCase()
        ) {
          nextParams.delete("categorie")
        } else {
          nextParams.set("categorie", value)
        }
      }

      if (group === "profil") {
        nextParams.set("profil", value)

        if (value !== "tous") {
          state.selectedProfile = value
        }
      }

      navigate(`/recherche?${nextParams.toString()}`)
    })
  })

  const clearButton =
    document.querySelector("#clear-filters")

  clearButton.addEventListener("click", () => {
    const nextParams = new URLSearchParams()

    nextParams.set(
      "profil",
      params.get("profil") || state.selectedProfile,
    )

    navigate(`/recherche?${nextParams.toString()}`)
  })

  const sortSelect =
    document.querySelector("#sort-results")

  sortSelect.addEventListener("change", () => {
    state.sort = sortSelect.value
    renderResultsPage(params)
  })

  const paginationButtons =
    document.querySelectorAll("[data-page]")

  paginationButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const targetPage = Number(button.dataset.page)

      if (
        !Number.isInteger(targetPage) ||
        targetPage < 1 ||
        button.disabled
      ) {
        return
      }

      const nextParams = new URLSearchParams(params)

      nextParams.set("page", String(targetPage))

      navigate(`/recherche?${nextParams.toString()}`)
    })
  })

  initializeResultsMap(state.places)
}
function getProfileInformation(profileId) {
  return (
    profiles.find((profile) => profile.id === profileId) ??
    profiles[0]
  )
}

function groupCriteriaByHandicap(criteria) {
  return criteria.reduce((groups, criterion) => {
    const raw = String(criterion.handicap ?? "").trim()

    const handicap =
      raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase()

    if (!groups[handicap]) {
      groups[handicap] = []
    }

    groups[handicap].push(criterion)

    return groups
  }, {})
}

function getHandicapIcon(handicap) {
  const icons = {
    Moteur: "fa-wheelchair",
    Visuel: "fa-eye",
    Auditif: "fa-ear-deaf",
    Cognitif: "fa-face-smile",
  }

  return icons[handicap] ?? "fa-universal-access"
}

function createCriteriaGroups(criteria) {
  const groups = groupCriteriaByHandicap(criteria)

  const handicaps = [
    "Moteur",
    "Visuel",
    "Auditif",
    "Cognitif",
  ]

  return handicaps
    .map((handicap, index) => {
      const items = groups[handicap] ?? []
      const opened = index === 0

      const rows =
        items.length > 0
          ? items
              .map((criterion) => {
                return `
                  <div class="criterion-detail-row">
                    <span>
                      <strong>
                        ${escapeHtml(criterion.libelle)}
                      </strong>

                      ${
                        criterion.precision
                          ? `<small>
                              ${escapeHtml(
                                criterion.precision,
                              )}
                            </small>`
                          : ""
                      }
                    </span>

                    <span class="status status-accessible">
                      Oui
                    </span>
                  </div>
                `
              })
              .join("")
          : `
            <div class="criterion-detail-row">
              <span>
                <strong>
                  Information non renseignée
                </strong>

                <small>
                  Aucun critère disponible pour ce profil.
                </small>
              </span>

              ${createStatus("Non renseigné")}
            </div>
          `

      return `
        <section class="criteria-group">
          <button
            type="button"
            class="criteria-title"
            data-accordion="${handicap}"
            aria-expanded="${opened}"
          >
            <i
              class="fa-solid ${getHandicapIcon(handicap)}"
              aria-hidden="true"
            ></i>

            <strong>${handicap}</strong>

            <span>
              ${items.length}
              critère${items.length > 1 ? "s" : ""}
            </span>

            <i
              class="fa-solid ${
                opened
                  ? "fa-chevron-down"
                  : "fa-chevron-right"
              }"
              data-accordion-icon
              aria-hidden="true"
            ></i>
          </button>

          <div
            class="criteria-content ${opened ? "" : "hidden"}"
            data-accordion-content="${handicap}"
          >
            ${rows}
          </div>
        </section>
      `
    })
    .join("")
}
 
function createSmallMap() {
  return `
    <div class="small-map" aria-label="Carte illustrative du lieu">
      <div class="small-map-river"></div>

      <div class="small-map-road road-one"></div>
      <div class="small-map-road road-two"></div>

      <span class="small-map-marker">
        <i
          class="fa-solid fa-location-dot"
          aria-hidden="true"
        ></i>
      </span>
    </div>
  `
}

function createProfileSummary(place, criteria) {
  const profile = getProfileInformation(
    state.selectedProfile,
  )

  const profileCriteria = criteria.filter(
    (criterion) =>
      String(criterion.handicap ?? "").toLowerCase() ===
      profile.name.toLowerCase(),
  )

  const summaryLevel =
    profileCriteria.length > 0
      ? "Renseigné"
      : "Non renseigné"

  const rows =
    profileCriteria.length > 0
      ? profileCriteria
          .map((criterion) => {
            return `
              <div>
                <span class="answer-yes">
                  <i
                    class="fa-solid fa-check"
                    aria-hidden="true"
                  ></i>

                  Oui
                </span>

                <strong>
                  ${escapeHtml(criterion.libelle)}
                </strong>
              </div>
            `
          })
          .join("")
      : `
          <div>
            <span class="answer-unknown">
              <i
                class="fa-solid fa-circle-info"
                aria-hidden="true"
              ></i>

              Non renseigné
            </span>

            <strong>
              Aucun critère pour ce profil
            </strong>
          </div>
        `

  return `
    <section class="summary-card">
      <header>
        <span class="summary-profile-icon">
          <i
            class="fa-solid ${profile.icon}"
            aria-hidden="true"
          ></i>
        </span>

        <span class="summary-profile-title">
          <small>SELON VOTRE PROFIL</small>

          <h2>
            Accessibilité ${profile.name.toLowerCase()}
          </h2>
        </span>

        ${createStatus(summaryLevel)}
      </header>

      <p>
        ${
          place.description
            ? escapeHtml(place.description)
            : "Description non renseignée."
        }
      </p>

      <div class="answer-grid">
        ${rows}
      </div>
    </section>
  `
}

async function renderDetailPage(placeId) {
  renderLoadingPage()

  const place = await getPlace(placeId)

  if (!place) {
    renderNotFoundPage()
    return
  }

  const criteria = place.criteres

  app.innerHTML = `
    <div class="page">
      ${createHeader("search")}

      <main class="detail-main">
        <p class="breadcrumb">
          <a href="#/">Accueil</a>

          <i
            class="fa-solid fa-chevron-right"
            aria-hidden="true"
          ></i>

          <a href="#/recherche">Résultats</a>

          <i
            class="fa-solid fa-chevron-right"
            aria-hidden="true"
          ></i>

          ${escapeHtml(place.nom)}
        </p>

        <header class="detail-heading">
          <div>
            <span class="place-category">
              ${escapeHtml(place.categorie)}
            </span>

            <h1>${escapeHtml(place.nom)}</h1>

            <p>
              <i
                class="fa-solid fa-location-dot"
                aria-hidden="true"
              ></i>

              ${escapeHtml(place.adresse)},
              ${escapeHtml(place.code_postal)}
              ${escapeHtml(place.ville)}
            </p>
          </div>

          <div class="data-label">
            <i
              class="fa-solid fa-universal-access"
              aria-hidden="true"
            ></i>

            <span>
              <small>DONNÉES</small>
              <strong>
                ${escapeHtml(
                  place.source?.nom ??
                    "Source non renseignée",
                )}
              </strong>
            </span>
          </div>
        </header>

        <div class="detail-grid">
          <div class="detail-content">
            ${createProfileSummary(place, criteria)}

            <section class="all-criteria">
              <header>
                <div>
                  <h2>
                    Tous les critères d’accessibilité
                  </h2>

                  <p>
                    Informations détaillées par famille
                    de handicap.
                  </p>
                </div>

                <div class="completion">
                  <span>
                    ${criteria.length} critère${
                      criteria.length > 1 ? "s" : ""
                    } renseigné${criteria.length > 1 ? "s" : ""}
                  </span>
                </div>
              </header>

              ${createCriteriaGroups(criteria)}
            </section>
          </div>

          <aside class="detail-aside">
            <section class="information-card">
              <h2>Informations pratiques</h2>

              <div class="information-row">
                <i
                  class="fa-solid fa-clock"
                  aria-hidden="true"
                ></i>

                <span>
                  <small>HORAIRES</small>
                  <strong>Horaires à vérifier</strong>
                </span>
              </div>

              <div class="information-row">
                <i
                  class="fa-solid fa-location-dot"
                  aria-hidden="true"
                ></i>

                <span>
                  <small>ADRESSE</small>
                  <strong>
                    ${escapeHtml(place.adresse)}
                  </strong>

                  <span>
                    ${escapeHtml(place.code_postal)}
                    ${escapeHtml(place.ville)}
                  </span>
                </span>
              </div>
            </section>

            ${createSmallMap()}

            <section class="verification-card">
              <i
                class="fa-solid fa-check"
                aria-hidden="true"
              ></i>

              <span>
                <strong>Source des informations</strong>

                <p>
                  ${
                    place.source?.url
                      ? `<a
                          href="${escapeHtml(
                            place.source.url,
                          )}"
                          target="_blank"
                          rel="noopener"
                        >
                          Voir la fiche d’origine
                        </a>`
                      : escapeHtml(
                          place.source?.nom ??
                            "Source non renseignée",
                        )
                  }
                </p>
              </span>
            </section>

            <nav
              class="adapted-view-links"
              aria-label="Affichages adaptés"
            >
              <a
                href="#/lieu/${place.id_lieu}/visuel"
              >
                <i
                  class="fa-solid fa-eye"
                  aria-hidden="true"
                ></i>

                Vue fort contraste
              </a>

              <a
                href="#/lieu/${place.id_lieu}/cognitif"
              >
                <i
                  class="fa-solid fa-face-smile"
                  aria-hidden="true"
                ></i>

                Vue simplifiée
              </a>
            </nav>
          </aside>
        </div>
      </main>

      ${createFooter()}
    </div>
  `

  initializeDetailPage()
}

function initializeDetailPage() {
  const accordionButtons =
    document.querySelectorAll("[data-accordion]")

  accordionButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const handicap = button.dataset.accordion

      const content = document.querySelector(
        `[data-accordion-content="${handicap}"]`,
      )

      const icon = button.querySelector(
        "[data-accordion-icon]",
      )

      const willOpen =
        content.classList.contains("hidden")

      content.classList.toggle("hidden")

      button.setAttribute(
        "aria-expanded",
        String(willOpen),
      )

      icon.classList.toggle(
        "fa-chevron-down",
        willOpen,
      )

      icon.classList.toggle(
        "fa-chevron-right",
        !willOpen,
      )
    })
  })
}

async function renderVisualPage(placeId) {
  renderLoadingPage()

  const place = await getPlace(placeId)

  if (!place) {
    renderNotFoundPage()
    return
  }

  const visualCriteria = place.criteres.filter(
    (criterion) =>
      String(criterion.handicap ?? "").toLowerCase() ===
      "visuel",
  )

  const criteriaHtml =
    visualCriteria.length > 0
      ? visualCriteria
          .map((criterion) => {
            return `
              <div class="yes">
                <i
                  class="fa-solid fa-check"
                  aria-hidden="true"
                ></i>

                <span>
                  <small>Oui</small>
                  <strong>
                    ${escapeHtml(criterion.libelle)}
                  </strong>

                  ${
                    criterion.precision
                      ? `<small>
                          ${escapeHtml(
                            criterion.precision,
                          )}
                        </small>`
                      : ""
                  }
                </span>
              </div>
            `
          })
          .join("")
      : `
          <div class="unknown">
            <i
              class="fa-solid fa-circle-info"
              aria-hidden="true"
            ></i>

            <span>
              <small>Non renseigné</small>
              <strong>
                Aucun critère visuel enregistré
                pour ce lieu.
              </strong>
            </span>
          </div>
        `

  app.innerHTML = `
    <div class="page visual-page">
      ${createHeader("search", {
        contrast: true,
      })}

      <main class="visual-main">
        <a
          href="#/lieu/${place.id_lieu}"
          class="visual-back"
        >
          <i
            class="fa-solid fa-arrow-left"
            aria-hidden="true"
          ></i>

          RETOUR À LA FICHE
        </a>

        <header class="visual-title">
          <div>
            <span class="visual-category">
              ${escapeHtml(place.categorie)}
            </span>

            <h1>${escapeHtml(place.nom)}</h1>

            <p>
              <i
                class="fa-solid fa-location-dot"
                aria-hidden="true"
              ></i>

              ${escapeHtml(place.adresse)},
              ${escapeHtml(place.code_postal)}
              ${escapeHtml(place.ville)}
            </p>
          </div>

          <span class="place-category">
            ${visualCriteria.length} critère${
              visualCriteria.length > 1 ? "s" : ""
            } visuel${visualCriteria.length > 1 ? "s" : ""}
          </span>
        </header>

        <div class="visual-grid">
          <section>
            <div class="contrast-summary">
              <div>
                <i
                  class="fa-solid fa-eye"
                  aria-hidden="true"
                ></i>

                <h2>Pour votre confort visuel</h2>
              </div>

              <p>
                Les informations principales sont affichées
                en grands caractères. Les textes et les éléments
                importants sont fortement contrastés.
              </p>
            </div>

            <h2 class="large-section-title">
              L’essentiel
            </h2>

            <div class="large-criteria">
              ${criteriaHtml}
            </div>

            <a
              href="#/lieu/${place.id_lieu}"
              class="contrast-button"
            >
              VOIR TOUS LES CRITÈRES

              <i
                class="fa-solid fa-chevron-right"
                aria-hidden="true"
              ></i>
            </a>
          </section>

          <aside class="visual-information">
            <h2>Informations pratiques</h2>

            <div>
              <i
                class="fa-solid fa-clock"
                aria-hidden="true"
              ></i>

              <span>
                <small>HORAIRES À VÉRIFIER</small>
                <strong>Consulter le lieu</strong>
              </span>
            </div>

            <div>
              <i
                class="fa-solid fa-location-dot"
                aria-hidden="true"
              ></i>

              <span>
                <small>ADRESSE</small>

                <strong>
                  ${escapeHtml(place.adresse)}
                  <br />
                  ${escapeHtml(place.code_postal)}
                  ${escapeHtml(place.ville)}
                </strong>
              </span>
            </div>

            <hr />

            <p class="visual-verification">
              <i
                class="fa-solid fa-check"
                aria-hidden="true"
              ></i>

              Informations enregistrées

              <span>
                Source :
                ${escapeHtml(
                  place.source?.nom ??
                    "Source non renseignée",
                )}
              </span>
            </p>
          </aside>
        </div>
      </main>

      ${createFooter(true)}
    </div>
  `
}

async function renderCognitivePage(placeId) {
  renderLoadingPage()

  const place = await getPlace(placeId)

  if (!place) {
    renderNotFoundPage()
    return
  }

  const criteriaCount = place.criteres.length

  const simpleItems = [
    {
      icon: "fa-location-dot",
      title: "Trouver le lieu",
      text: `${place.adresse}, ${place.code_postal} ${place.ville}`,
      level: "Information disponible",
      missing: false,
    },
    {
      icon: "fa-circle-info",
      title: "Comprendre le lieu",
      text:
        place.description ||
        "Aucune description enregistrée pour ce lieu.",
      level: place.description
        ? "Information disponible"
        : "Information manquante",
      missing: !place.description,
    },
    {
      icon: "fa-universal-access",
      title: "Accessibilité",
      text:
        criteriaCount > 0
          ? `${criteriaCount} critère${
              criteriaCount > 1 ? "s" : ""
            } d’accessibilité enregistré${
              criteriaCount > 1 ? "s" : ""
            } pour ce lieu.`
          : "Aucun critère d’accessibilité enregistré pour ce lieu.",
      level:
        criteriaCount > 0
          ? "Information disponible"
          : "Information manquante",
      missing: criteriaCount === 0,
    },
    {
      icon: "fa-database",
      title: "D’où viennent les informations ?",
      text: place.source?.nom
        ? `Les informations proviennent de : ${place.source.nom}`
        : "Source non renseignée.",
      level: place.source?.nom
        ? "Information disponible"
        : "Information manquante",
      missing: !place.source?.nom,
    },
  ]

  const cards = simpleItems
    .map((item) => {
      return `
        <article class="simple-card">
          <span
            class="simple-icon ${
              item.missing ? "orange" : ""
            }"
          >
            <i
              class="fa-solid ${item.icon}"
              aria-hidden="true"
            ></i>
          </span>

          <div>
            <h3>${item.title}</h3>
            <p>${escapeHtml(item.text)}</p>
          </div>

          <span
            class="simple-level ${
              item.missing ? "missing" : ""
            }"
          >
            <i
              class="fa-solid ${
                item.missing
                  ? "fa-circle-info"
                  : "fa-check"
              }"
              aria-hidden="true"
            ></i>

            ${item.level}
          </span>
        </article>
      `
    })
    .join("")

  app.innerHTML = `
    <div class="page cognitive-page">
      ${createHeader("search")}

      <main class="cognitive-main">
        <a
          href="#/lieu/${place.id_lieu}"
          class="simple-back"
        >
          <i
            class="fa-solid fa-arrow-left"
            aria-hidden="true"
          ></i>

          Retour à la fiche
        </a>

        <header class="cognitive-title">
          <span class="large-place-icon">
            <i
              class="fa-solid fa-building"
              aria-hidden="true"
            ></i>
          </span>

          <div>
            <small>${escapeHtml(place.categorie)}</small>

            <h1>${escapeHtml(place.nom)}</h1>

            <p>
              <i
                class="fa-solid fa-location-dot"
                aria-hidden="true"
              ></i>

              ${escapeHtml(place.adresse)},
              ${escapeHtml(place.ville)}
            </p>
          </div>
        </header>

        <section class="easy-summary">
          <span class="easy-face">
            <i
              class="fa-solid fa-face-smile"
              aria-hidden="true"
            ></i>
          </span>

          <div>
            <small>EN RÉSUMÉ</small>

            <h2>
              Ce lieu possède des informations utiles.
            </h2>

            <p>
              Certaines informations sont encore manquantes.
            </p>
          </div>

          <span
            class="status ${
              criteriaCount > 0
                ? "status-renseigne"
                : "status-non-renseigne"
            }"
          >
            ${criteriaCount} critère${
              criteriaCount > 1 ? "s" : ""
            }
          </span>
        </section>

        <div class="simple-grid">
          <section>
            <h2>Ce qu’il faut savoir</h2>

            <div class="simple-cards">
              ${cards}
            </div>
          </section>

          <aside class="simple-information">
            <h2>Informations utiles</h2>

            <div class="simple-information-row">
              <span>
                <i
                  class="fa-solid fa-clock"
                  aria-hidden="true"
                ></i>
              </span>

              <div>
                <small>HORAIRES</small>
                <strong>À vérifier auprès du lieu</strong>
              </div>
            </div>

            <div class="simple-information-row">
              <span>
                <i
                  class="fa-solid fa-location-dot"
                  aria-hidden="true"
                ></i>
              </span>

              <div>
                <small>ADRESSE</small>

                <strong>
                  ${escapeHtml(place.adresse)}
                  <br />
                  ${escapeHtml(place.code_postal)}
                  ${escapeHtml(place.ville)}
                </strong>
              </div>
            </div>

            <div class="simple-source">
              <i
                class="fa-solid fa-circle-info"
                aria-hidden="true"
              ></i>

              <p>
                Informations provenant de
                <br />
                <strong>
                  ${escapeHtml(
                    place.source?.nom ??
                      "Source non renseignée",
                  )}
                </strong>
              </p>
            </div>
          </aside>
        </div>
      </main>

      ${createFooter()}
    </div>
  `
}

function renderSettingsPage() {
  const settings = getAccessibilitySettings()

  const progress =
    ((settings.textSize - 100) / 50) * 100

  app.innerHTML = `
    <div class="page settings-page">
      ${createHeader()}

      <main class="settings-stage">
        <div class="settings-background">
          <p>
            Les réglages choisis s’appliquent
            à l’ensemble de HAL.
          </p>

          <span></span>
          <span></span>
          <span></span>
        </div>

        <div class="settings-backdrop"></div>

        <aside
          class="settings-panel"
          aria-labelledby="settings-title"
        >
          <header class="settings-panel-header">
            <div>
              <span class="settings-icon">
                <i
                  class="fa-solid fa-gear"
                  aria-hidden="true"
                ></i>
              </span>

              <div>
                <h1 id="settings-title">
                  Réglages d’accessibilité
                </h1>

                <p>
                  Adaptez l’affichage à vos besoins.
                </p>
              </div>
            </div>

            <a
              href="#/"
              class="settings-close"
              aria-label="Fermer les réglages"
            >
              <i
                class="fa-solid fa-xmark"
                aria-hidden="true"
              ></i>
            </a>
          </header>

          <div class="settings-panel-body">
            <section class="text-size-section">
              <div class="setting-label">
                <span>
                  <i
                    class="fa-solid fa-font"
                    aria-hidden="true"
                  ></i>
                </span>

                <div>
                  <h2>Taille du texte</h2>
                  <p>Agrandir les textes du site.</p>
                </div>
              </div>

              <div class="text-size-control">
                <button
                  type="button"
                  id="decrease-text"
                  aria-label="Réduire la taille du texte"
                >
                  A−
                </button>

                <div class="text-size-track">
                  <span
                    class="text-size-progress"
                    style="width: ${progress}%"
                  ></span>

                  <i
                    style="left: ${progress}%"
                  ></i>
                </div>

                <button
                  type="button"
                  id="increase-text"
                  aria-label="Augmenter la taille du texte"
                >
                  A+
                </button>
              </div>

              <div class="text-size-labels">
                <span>Standard</span>
                <strong>${settings.textSize}%</strong>
                <span>Très grand</span>
              </div>
            </section>

            <section class="setting-row">
              <div class="setting-label">
                <span>
                  <i
                    class="fa-solid fa-eye"
                    aria-hidden="true"
                  ></i>
                </span>

                <div>
                  <h2>Contraste élevé</h2>

                  <p>
                    Renforce les couleurs et les contours.
                  </p>
                </div>
              </div>

              ${createToggleButton(
                "highContrast",
                settings.highContrast,
                "Activer le contraste élevé",
              )}
            </section>

            <section class="setting-row">
              <div class="setting-label">
                <span>
                  <i
                    class="fa-solid fa-moon"
                    aria-hidden="true"
                  ></i>
                </span>

                <div>
                  <h2>Mode sombre</h2>

                  <p>
                    Affiche le site avec un fond foncé.
                  </p>
                </div>
              </div>

              ${createToggleButton(
                "darkMode",
                settings.darkMode,
                "Activer le mode sombre",
              )}
            </section>

            <section class="setting-row">
              <div class="setting-label">
                <span>
                  <strong>Aa</strong>
                </span>

                <div>
                  <h2>
                    Police adaptée à la dyslexie
                  </h2>

                  <p>
                    Différencie davantage les caractères.
                  </p>
                </div>
              </div>

              ${createToggleButton(
                "adaptedFont",
                settings.adaptedFont,
                "Activer la police adaptée",
              )}
            </section>

            <div class="settings-preview">
              <small>APERÇU DU TEXTE</small>

              <p>
                Un texte clair et facile à lire
                pour toutes et tous.
              </p>
            </div>
          </div>

          <footer class="settings-panel-footer">
            <button
              type="button"
              id="reset-settings"
              class="reset-button"
            >
              Réinitialiser
            </button>

            <a href="#/" class="primary-button">
              Enregistrer mes réglages
            </a>

            <p>
              <i
                class="fa-solid fa-circle-info"
                aria-hidden="true"
              ></i>

              Vos réglages sont conservés sur cet appareil.
            </p>
          </footer>
        </aside>
      </main>

      ${createFooter()}
    </div>
  `

  initializeSettingsPage()
}

function initializeSettingsPage() {
  const decreaseButton = document.querySelector(
    "#decrease-text",
  )

  const increaseButton = document.querySelector(
    "#increase-text",
  )

  const resetButton = document.querySelector(
    "#reset-settings",
  )

  const toggleButtons = document.querySelectorAll(
    "[data-setting]",
  )

  decreaseButton.addEventListener("click", () => {
    const settings = getAccessibilitySettings()

    const newSize = Math.max(
      100,
      settings.textSize - 25,
    )

    updateAccessibilitySetting(
      "textSize",
      newSize,
    )

    renderSettingsPage()
  })

  increaseButton.addEventListener("click", () => {
    const settings = getAccessibilitySettings()

    const newSize = Math.min(
    150,
    settings.textSize + 25,
    )

    updateAccessibilitySetting(
      "textSize",
      newSize,
    )

    renderSettingsPage()
  })

  toggleButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const settingName = button.dataset.setting
      const settings = getAccessibilitySettings()

      updateAccessibilitySetting(
        settingName,
        !settings[settingName],
      )

      renderSettingsPage()
    })
  })

  resetButton.addEventListener("click", () => {
    localStorage.removeItem(
      "hal-accessibility-settings",
    )

    applyAccessibilitySettings(
      DEFAULT_SETTINGS,
    )

    renderSettingsPage()
  })
}

function renderAboutPage() {
  const steps = [
    {
      number: 1,
      icon: "fa-universal-access",
      title: "Choisissez votre profil",
      text:
        "Indiquez votre besoin principal : moteur, visuel, auditif ou cognitif.",
    },
    {
      number: 2,
      icon: "fa-magnifying-glass",
      title: "Recherchez un lieu",
      text:
        "Saisissez une ville et sélectionnez éventuellement une catégorie.",
    },
    {
      number: 3,
      icon: "fa-circle-check",
      title: "Consultez les informations",
      text:
        "Ouvrez la fiche d’un lieu pour découvrir ses critères d’accessibilité.",
    },
  ]

  const stepsHtml = steps
    .map((step) => {
      return `
        <article class="about-step">
          <span class="about-step-number">
            ${step.number}
          </span>

          <span class="about-step-icon">
            <i
              class="fa-solid ${step.icon}"
              aria-hidden="true"
            ></i>
          </span>

          <h2>${step.title}</h2>

          <p>${step.text}</p>
        </article>
      `
    })
    .join("")

  app.innerHTML = `
    <div class="page about-page">
      ${createHeader("about")}

      <main class="about-main">
        <section class="about-introduction">
          <p class="eyebrow">
            <span></span>
            Comment ça marche ?
          </p>

          <h1>
            Trouver un lieu adapté
            <br />
            <em>en trois étapes.</em>
          </h1>

          <p>
            HAL rassemble des informations d’accessibilité
            pour vous aider à préparer vos déplacements.
          </p>
        </section>

        <section
          class="about-steps"
          aria-labelledby="steps-title"
        >
          <h2 id="steps-title" class="visually-hidden">
            Les trois étapes
          </h2>

          ${stepsHtml}
        </section>

        <section class="data-sources">
          <div class="data-sources-heading">
            <span>
              <i
                class="fa-solid fa-database"
                aria-hidden="true"
              ></i>
            </span>

            <div>
              <small>TRANSPARENCE</small>
              <h2>D’où viennent les informations ?</h2>
            </div>
          </div>

          <div class="data-sources-grid">
            <article>
              <i
                class="fa-solid fa-server"
                aria-hidden="true"
              ></i>

              <div>
                <h3>Base HAL</h3>

                <p>
                  Les lieux et leurs critères sont enregistrés
                  dans la base de données du projet.
                </p>
              </div>
            </article>

            <article>
              <i
                class="fa-solid fa-circle-check"
                aria-hidden="true"
              ></i>

              <div>
                <h3>Informations vérifiables</h3>

                <p>
                  Chaque fiche indique les informations disponibles
                  et celles qui restent à compléter.
                </p>
              </div>
            </article>

            <article>
              <i
                class="fa-solid fa-rotate"
                aria-hidden="true"
              ></i>

              <div>
                <h3>Données évolutives</h3>

                <p>
                  Les informations pourront être mises à jour
                  lorsque de nouvelles données seront disponibles.
                </p>
              </div>
            </article>
          </div>
        </section>

        <section class="visual-identity">
          <header>
            <small>IDENTITÉ VISUELLE</small>

            <h2>Typographie et couleurs</h2>

            <p>
              Des choix sobres et lisibles pour faciliter
              la consultation de l’application.
            </p>
          </header>

          <div class="font-information">
            <small>POLICE PRINCIPALE</small>

            <strong>Atkinson Hyperlegible</strong>

            <p>
              Regular 400 pour les textes et Bold 700
              pour les titres et les actions.
            </p>

            <span aria-hidden="true">
              Aa <small>0123456789</small>
            </span>
          </div>

          <div class="color-information">
            <small>PALETTE PRINCIPALE</small>

            <div class="color-list">
              <div>
                <span
                  class="color-sample color-navy"
                  aria-hidden="true"
                ></span>

                <p>
                  <strong>Bleu nuit</strong>
                  <small>#0B2B4B · titres et actions</small>
                </p>
              </div>

              <div>
                <span
                  class="color-sample color-teal"
                  aria-hidden="true"
                ></span>

                <p>
                  <strong>Sarcelle</strong>
                  <small>#07847A · accents</small>
                </p>
              </div>

              <div>
                <span
                  class="color-sample color-light"
                  aria-hidden="true"
                ></span>

                <p>
                  <strong>Fond clair</strong>
                  <small>#F5F8FA · surfaces</small>
                </p>
              </div>

              <div>
                <span
                  class="color-sample color-orange"
                  aria-hidden="true"
                ></span>

                <p>
                  <strong>Orange</strong>
                  <small>#E36F3D · attention</small>
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      ${createFooter()}
    </div>
  `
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
  `
}

function renderNotFoundPage() {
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
  `
}

async function renderHomePage() {
  const categories = await getCategories()

  const categoryOptions = (
    categories.length > 0
      ? categories
      : [
          { nom: "Restaurant" },
          { nom: "Musée" },
          { nom: "Transport" },
          { nom: "Loisirs" },
        ]
  )
    .map((category) => {
      return `
        <option value="${escapeHtml(category.nom)}">
          ${escapeHtml(category.nom)}s
        </option>
      `
    })
    .join("")

  app.innerHTML = `
    <div class="page">
      ${createHeader("home")}

      <main class="home-main">
        <section class="hero">
          <p class="eyebrow">
            <span></span>
            Des informations vérifiées et utiles
          </p>

          <h1>
            Des lieux accessibles,
            <br />
            <em>pour toutes et tous.</em>
          </h1>

          <p>
            Restaurants, musées, transports et loisirs :
            trouvez facilement les lieux qui répondent
            à vos besoins.
          </p>
        </section>

        <section class="content-section">
          <div class="section-heading">
            <div>
              <span class="step">1</span>
              <h2>Quel est votre besoin principal ?</h2>
            </div>

            <p>
              Vous pourrez affiner ces critères ensuite.
            </p>
          </div>

          <div class="profile-grid">
            ${createProfileCards()}
          </div>
        </section>

        <section class="content-section">
          <div class="section-heading">
            <div>
              <span class="step">2</span>
              <h2>Que recherchez-vous ?</h2>
            </div>
          </div>

          <form id="search-form" class="search-bar">
            <label>
              <span>Où ?</span>

              <div>
                <i
                  class="fa-solid fa-location-dot"
                  aria-hidden="true"
                ></i>

                <input
                  type="text"
                  id="city-input"
                  name="city"
                  value="Paris"
                  placeholder="Ville ou code postal"
                  aria-label="Ville"
                />

                <button
                  type="button"
                  id="around-me"
                  class="around-button ${
                    state.aroundMe ? "active" : ""
                  }"
                  aria-pressed="${state.aroundMe}"
                >
                  <i
                    class="fa-solid fa-person-walking"
                    aria-hidden="true"
                  ></i>

                  Autour de moi
                </button>
              </div>
            </label>

            <label>
              <span>Quel type de lieu ?</span>

              <div>
                <i
                  class="fa-solid fa-building"
                  aria-hidden="true"
                ></i>

                <select
                  id="category-select"
                  name="category"
                  aria-label="Type de lieu"
                >
                  <option value="">
                    Toutes les catégories
                  </option>

                  ${categoryOptions}
                </select>
              </div>
            </label>

            <button type="submit" class="primary-button">
              <i
                class="fa-solid fa-magnifying-glass"
                aria-hidden="true"
              ></i>

              Rechercher
            </button>
          </form>

          <p class="helper" role="status">
            <i
              class="fa-solid fa-circle-info"
              aria-hidden="true"
            ></i>

            <span id="helper-text">
              Les résultats seront adaptés à votre profil
              « ${getSelectedProfileName()} ».
            </span>
          </p>
        </section>
      </main>

      ${createFooter()}
    </div>
  `

  initializeHomePage()
}

function initializeHomePage() {
  const profileButtons = document.querySelectorAll(
    "[data-profile]",
  )

  profileButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedProfile = button.dataset.profile

      renderHomePage()
    })
  })

  const aroundButton =
    document.querySelector("#around-me")

  const cityInput =
    document.querySelector("#city-input")

  const helperText =
    document.querySelector("#helper-text")

  aroundButton.addEventListener("click", async () => {
    if (state.aroundMe) {
      state.aroundMe = false
      cityInput.value = "Paris"
      cityInput.placeholder = "Ville ou code postal"
      aroundButton.classList.remove("active")
      aroundButton.setAttribute("aria-pressed", "false")

      helperText.textContent =
        "Les résultats seront adaptés à votre profil " +
        `« ${getSelectedProfileName()} ».`

      return
    }

    aroundButton.disabled = true
    cityInput.value = ""
    cityInput.placeholder = "Recherche de votre position…"

    helperText.textContent =
      "Recherche de votre position en cours…"

    const position = await getUserPosition()

    aroundButton.disabled = false

    if (!position) {
      cityInput.value = "Paris"
      cityInput.placeholder = "Ville ou code postal"

      helperText.textContent =
        "Position indisponible : autorisez la géolocalisation " +
        "ou saisissez une ville."

      return
    }

    state.aroundMe = true
    cityInput.placeholder = "Autour de ma position"
    aroundButton.classList.add("active")
    aroundButton.setAttribute("aria-pressed", "true")

    helperText.textContent =
      "Position trouvée : la recherche affichera les lieux " +
      "avec leur distance à vol d’oiseau."
  })

  cityInput.addEventListener("input", () => {
    if (cityInput.value.trim()) {
      state.aroundMe = false
      aroundButton.classList.remove("active")
      aroundButton.setAttribute("aria-pressed", "false")
    }
  })

  const searchForm =
    document.querySelector("#search-form")

  searchForm.addEventListener("submit", (event) => {
    event.preventDefault()

    const formData = new FormData(searchForm)

    const city = formData.get("city")?.trim()
    const category = formData.get("category")

    const params = new URLSearchParams()

    if (state.aroundMe) {
      params.set("autour", "1")
    } else if (city) {
      params.set("ville", city)
    }

    if (category) {
      params.set("categorie", category)
    }

    params.set("profil", state.selectedProfile)

    window.location.hash =
      `/recherche?${params.toString()}`
  })
}

async function renderRouter() {
  destroyResultsMap()

  const currentRoute = getRoute()

  window.scrollTo(0, 0)

  if (currentRoute.path === "/") {
    await renderHomePage()
    return
  }

  if (currentRoute.path === "/recherche") {
    await renderResultsPage(currentRoute.params)
    return
  }

  if (
    currentRoute.segments[0] === "lieu" &&
    currentRoute.segments[1] &&
    currentRoute.segments[2] === "visuel"
  ) {
    await renderVisualPage(currentRoute.segments[1])
    return
  }

  if (
    currentRoute.segments[0] === "lieu" &&
    currentRoute.segments[1] &&
    currentRoute.segments[2] === "cognitif"
  ) {
    await renderCognitivePage(currentRoute.segments[1])
    return
  }

  if (
    currentRoute.segments[0] === "lieu" &&
    currentRoute.segments[1] &&
    currentRoute.segments.length === 2
  ) {
    await renderDetailPage(currentRoute.segments[1])
    return
  }

  if (currentRoute.path === "/reglages") {
  renderSettingsPage()
  return
}
   if (currentRoute.path === "/a-propos") {
  renderAboutPage()
  return
}

  renderNotFoundPage()
}


window.addEventListener(
  "hashchange",
  renderRouter,
)

applyAccessibilitySettings(
  getAccessibilitySettings(),
)

renderRouter()