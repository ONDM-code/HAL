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
  `;
}

function destroyResultsMap() {
  if (state.map) {
    state.map.remove();
    state.map = null;
  }
}

function getStatusClass(level = "Non renseigné") {
  return level.toLowerCase().replaceAll(" ", "-").replaceAll("é", "e");
}

function highlightCard(placeId) {
  const card = document.querySelector(`[data-place-id="${placeId}"]`);

  if (!card) {
    return;
  }

  if (typeof card.scrollIntoView === "function") {
    card.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }

  card.classList.remove("place-card-highlight");

  void card.offsetWidth;

  card.classList.add("place-card-highlight");

  window.setTimeout(() => {
    card.classList.remove("place-card-highlight");
  }, 1600);
}

function initializeResultsMap(places) {
  const container = document.querySelector("#results-map");
  const status = document.querySelector("#map-status");

  if (!container) {
    return;
  }

  if (typeof L === "undefined") {
    status.textContent =
      "La carte n’a pas pu être chargée. La liste reste disponible.";
    return;
  }

  destroyResultsMap();

  const map = L.map(container, {
    scrollWheelZoom: false,
  });

  state.map = map;

  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);

  // Seuls les lieux qui ont des coordonnées peuvent être placés.
  const located = places
    .map((place, index) => ({ place, number: index + 1 }))
    .filter(({ place }) => {
      return (
        place.latitude != null &&
        place.longitude != null &&
        Number.isFinite(Number(place.latitude)) &&
        Number.isFinite(Number(place.longitude))
      );
    });

  if (located.length === 0) {
    map.setView([46.6, 2.5], 5);

    status.textContent =
      places.length === 0 ? "" : "Aucune position disponible pour ces lieux.";

    window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return;
  }

  const bounds = [];

  if (state.userPosition) {
    const here = [state.userPosition.latitude, state.userPosition.longitude];

    bounds.push(here);

    L.circleMarker(here, {
      radius: 7,
      color: "#0B2B4B",
      fillColor: "#07847A",
      fillOpacity: 0.9,
      weight: 2,
    })
      .addTo(map)
      .bindPopup("Vous êtes ici");
  }

  located.forEach(({ place, number }) => {
    const position = [Number(place.latitude), Number(place.longitude)];

    bounds.push(position);

    const icon = L.divIcon({
      className: "map-pin-wrapper",
      html: `<span class="map-pin">${number}</span>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
      popupAnchor: [0, -16],
    });

    const marker = L.marker(position, {
      icon,
      title: `${number}. ${place.nom}`,
      alt: `${number}. ${place.nom}`,
    }).addTo(map);

    marker.bindPopup(`
      <strong>${escapeHtml(place.nom)}</strong><br />
      <small>${escapeHtml(
        place.categorie || "Catégorie non renseignée",
      )}</small><br />
      ${escapeHtml(place.adresse)}, ${escapeHtml(place.ville)}<br />
      ${
        place._distance != null
          ? `<strong>${formatDistance(place._distance)}</strong><br />`
          : ""
      }
      <a href="#/lieu/${encodeURIComponent(place.id_lieu)}">
        Voir la fiche
      </a>
    `);

    marker.on("click", () => {
      highlightCard(place.id_lieu);
    });

    const card = document.querySelector(`[data-place-id="${place.id_lieu}"]`);

    if (card) {
      card.addEventListener("mouseenter", () => {
        const element = marker.getElement();

        if (element) {
          element.classList.add("map-pin-active");
        }
      });

      card.addEventListener("mouseleave", () => {
        const element = marker.getElement();

        if (element) {
          element.classList.remove("map-pin-active");
        }
      });
    }
  });

  if (bounds.length === 1) {
    map.setView(bounds[0], 15);
  } else {
    map.fitBounds(bounds, { padding: [30, 30] });
  }

  const missing = places.length - located.length;

  status.textContent =
    missing > 0
      ? `${missing} lieu${missing > 1 ? "x" : ""} sans position, non affiché${missing > 1 ? "s" : ""} sur la carte.`
      : "";

  window.setTimeout(() => {
    map.invalidateSize();
  }, 150);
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
          data-place-id="${escapeHtml(String(place.id_lieu))}"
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
                  ? `<strong>${formatDistance(place._distance)}</strong>`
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
  destroyResultsMap();
  renderLoadingPage();

  const city = params.get("ville") || "";
  const around = params.get("autour") === "1";
  const profile = params.get("profil") || state.selectedProfile;

  state.selectedProfile = profile;

  if (around) {
    await getUserPosition();
  }

  const [data, categories] = await Promise.all([
    getPlaces(params),
    getCategories(),
  ]);

  state.places = data.lieux;
  state.pagination = {
    total: data.total,
    page: data.page,
    pages: data.pages,
    par_page: data.par_page,
  };

  document.title = city
    ? `Lieux accessibles à ${city} — HAL`
    : around
      ? "Lieux accessibles à proximité — HAL"
      : "Recherche de lieux — HAL";

  if (around && state.userPosition) {
    state.places.forEach((place) => {
      place._distance = getDistanceKm(place);
    });
  }

  if (state.sort === "nom") {
    state.places.sort((firstPlace, secondPlace) => {
      return firstPlace.nom.localeCompare(secondPlace.nom, "fr");
    });
  }

  if (state.sort === "distance") {
    state.places.sort(
      (firstPlace, secondPlace) =>
        (firstPlace._distance ?? Infinity) -
        (secondPlace._distance ?? Infinity),
    );
  }

  const profileName =
    profile === "tous"
      ? "Tous les profils"
      : (profiles.find((item) => item.id === profile)?.name ?? profile);

  const currentCategorie = params.get("categorie") || "";

  const currentProfil = profile;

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
            ${city ? `à ${escapeHtml(city)}` : around ? "à proximité" : ""}
          </h1>

          <p>
            ${state.pagination.total}
            lieu${state.pagination.total > 1 ? "x" : ""}
            correspondent à votre profil
            <strong>« ${escapeHtml(profileName)} »</strong>
          </p>
        </div>

        <div class="results-top-side">
          <details class="view-burger">
            <summary>
              <i
                class="fa-solid fa-table-columns"
                aria-hidden="true"
              ></i>

              Affichage

              <span class="view-burger-current">
                ${resultsViewLabel()}
              </span>

              <i
                class="fa-solid fa-chevron-down"
                aria-hidden="true"
              ></i>
            </summary>

            <div
              class="view-switcher"
              role="group"
              aria-label="Mode d’affichage des résultats"
            >
              <button
                type="button"
                class="view-option ${state.resultsView === "map" ? "active" : ""}"
                data-results-view="map"
                aria-pressed="${state.resultsView === "map"}"
              >
                <i
                  class="fa-solid fa-map-location-dot"
                  aria-hidden="true"
                ></i>

                Juste la carte
              </button>

              <button
                type="button"
                class="view-option ${state.resultsView === "list" ? "active" : ""}"
                data-results-view="list"
                aria-pressed="${state.resultsView === "list"}"
              >
                <i
                  class="fa-solid fa-list"
                  aria-hidden="true"
                ></i>

                Juste le texte
              </button>

              <button
                type="button"
                class="view-option ${state.resultsView === "both" ? "active" : ""}"
                data-results-view="both"
                aria-pressed="${state.resultsView === "both"}"
              >
                <i
                  class="fa-solid fa-table-columns"
                  aria-hidden="true"
                ></i>

                Carte et texte
              </button>
            </div>
          </details>

          <a href="#/" class="outline-button">
            <i
              class="fa-solid fa-magnifying-glass"
              aria-hidden="true"
            ></i>

            Modifier la recherche
          </a>
        </div>
      </section>

      <main class="results-layout ${resultsViewClass()}">
        <aside class="filters">
          <div class="filters-heading">
            <h2>
              <i
                class="fa-solid fa-filter"
                aria-hidden="true"
              ></i>

              Filtres
            </h2>

            <button
              type="button"
              id="toggle-filters"
              aria-expanded="true"
              aria-controls="filters-body"
            >
              Masquer les filtres
            </button>
          </div>

          <div id="filters-body" class="filters-body">
            <button type="button" id="clear-filters">
              Tout effacer
            </button>

            <div class="active-profile">
            <i
              class="fa-solid ${
                profiles.find((item) => item.id === profile)?.icon ??
                "fa-universal-access"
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

          ${createChoiceGroup(
            "Type de lieu",
            [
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
            ],
            { collapsed: true },
          )}

          ${createChoiceGroup(
            "Profil d’accessibilité",
            [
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
            ],
            { collapsed: false },
          )}

          <button type="button" class="filter-button">
            Afficher ${state.pagination.total}
            résultat${state.pagination.total > 1 ? "s" : ""}
          </button>
          </div>
        </aside>

        <section class="place-list">
          <div class="list-heading">
            <p>
              <strong>${state.pagination.total} résultats</strong>
              ${
                state.sort === "distance" && around && state.userPosition
                  ? "triés par distance"
                  : "classés par pertinence"
              }
            </p>

            <label>
              Trier :

              <select id="sort-results">
                <option
                  value="pertinence"
                  ${state.sort === "pertinence" ? "selected" : ""}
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
                        ${state.sort === "distance" ? "selected" : ""}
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
  `;

  initializeResultsPage(params);
}

function resultsViewClass() {
  if (state.resultsView === "map") {
    return "view-map-only";
  }

  if (state.resultsView === "list") {
    return "view-list-only";
  }

  return "view-both";
}

function resultsViewLabel() {
  if (state.resultsView === "map") {
    return "Juste la carte";
  }

  if (state.resultsView === "list") {
    return "Juste le texte";
  }

  return "Carte et texte";
}

function applyResultsView() {
  const layout = document.querySelector(".results-layout");

  if (layout) {
    layout.classList.remove("view-both", "view-map-only", "view-list-only");

    layout.classList.add(resultsViewClass());
  }

  document.querySelectorAll("[data-results-view]").forEach((button) => {
    const active = button.dataset.resultsView === state.resultsView;

    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  });

  if (state.resultsView !== "list" && state.map) {
    window.setTimeout(() => {
      state.map.invalidateSize();
    }, 150);
  }

  const burger = document.querySelector(".view-burger");

  if (burger) {
    burger.removeAttribute("open");

    const label = burger.querySelector(".view-burger-current");

    if (label) {
      label.textContent = resultsViewLabel();
    }
  }
}

function initializeResultsPage(params) {
  document.querySelectorAll("[data-results-view]").forEach((button) => {
    button.addEventListener("click", () => {
      state.resultsView = button.dataset.resultsView;

      applyResultsView();
    });
  });

  const filterButtons = document.querySelectorAll("[data-filter-group]");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const group = button.dataset.filterGroup;
      const value = decodeURIComponent(button.dataset.filterValue);

      const nextParams = new URLSearchParams(params);

      nextParams.delete("page");

      if (group === "categorie") {
        if (
          value === "" ||
          (params.get("categorie") || "").toLowerCase() === value.toLowerCase()
        ) {
          nextParams.delete("categorie");
        } else {
          nextParams.set("categorie", value);
        }
      }

      if (group === "profil") {
        nextParams.set("profil", value);

        if (value !== "tous") {
          state.selectedProfile = value;
        }
      }

      navigate(`/recherche?${nextParams.toString()}`);
    });
  });

  const filtersAside = document.querySelector(".filters");
  const toggleFilters = document.querySelector("#toggle-filters");

  toggleFilters.addEventListener("click", () => {
    const collapsed = filtersAside.classList.toggle("filters-collapsed");

    toggleFilters.setAttribute("aria-expanded", collapsed ? "false" : "true");

    toggleFilters.textContent = collapsed
      ? "Afficher les filtres"
      : "Masquer les filtres";
  });

  document.querySelectorAll(".filter-group-toggle").forEach((button) => {
    button.addEventListener("click", () => {
      const group = button.closest(".filter-group");

      const collapsed = group.classList.toggle("filter-group-collapsed");

      button.setAttribute("aria-expanded", collapsed ? "false" : "true");
    });
  });

  const clearButton = document.querySelector("#clear-filters");

  clearButton.addEventListener("click", () => {
    const nextParams = new URLSearchParams();

    nextParams.set("profil", params.get("profil") || state.selectedProfile);

    navigate(`/recherche?${nextParams.toString()}`);
  });

  const sortSelect = document.querySelector("#sort-results");

  sortSelect.addEventListener("change", () => {
    state.sort = sortSelect.value;
    renderResultsPage(params);
  });

  const paginationButtons = document.querySelectorAll("[data-page]");

  paginationButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const targetPage = Number(button.dataset.page);

      if (!Number.isInteger(targetPage) || targetPage < 1 || button.disabled) {
        return;
      }

      const nextParams = new URLSearchParams(params);

      nextParams.set("page", String(targetPage));

      navigate(`/recherche?${nextParams.toString()}`);
    });
  });

  initializeResultsMap(state.places);
}
