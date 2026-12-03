async function renderHomePage() {
  document.title = "HAL — Lieux accessibles"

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
