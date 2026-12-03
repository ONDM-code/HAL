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
 
function createDetailMap() {
  return `
    <div class="map-wrapper">
      <div
        id="detail-map"
        class="detail-map"
        role="region"
        aria-label="Carte du lieu"
      ></div>

      <p id="detail-map-status" class="map-status" role="status"></p>
    </div>
  `
}

function initializeDetailMap(place) {
  const container = document.querySelector("#detail-map")
  const status = document.querySelector("#detail-map-status")

  if (!container || !status) {
    return
  }

  if (typeof L === "undefined") {
    status.textContent =
      "La carte n’a pas pu être chargée. Vérifiez votre connexion."
    return
  }

  if (
    place.latitude == null ||
    place.longitude == null ||
    !Number.isFinite(Number(place.latitude)) ||
    !Number.isFinite(Number(place.longitude))
  ) {
    status.textContent =
      "Ce lieu n’a pas de coordonnées enregistrées : la carte ne peut pas être affichée."
    return
  }

  const position = [Number(place.latitude), Number(place.longitude)]

  const map = L.map(container).setView(position, 16)

  L.tileLayer(
    "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
      maxZoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
  ).addTo(map)

  L.marker(position)
    .addTo(map)
    .bindPopup(
      `<strong>${escapeHtml(place.nom)}</strong><br>${escapeHtml(place.adresse ?? "")}`,
    )
    .openPopup()

  window.setTimeout(() => {
    map.invalidateSize()
  }, 150)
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

  document.title = `${place.nom} — HAL`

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

            ${createDetailMap()}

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

  initializeDetailPage(place)
}

function initializeDetailPage(place) {
  initializeDetailMap(place)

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

  document.title = `${place.nom} — Accessibilité visuelle — HAL`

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

  document.title = `${place.nom} — Facilité de compréhension — HAL`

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

