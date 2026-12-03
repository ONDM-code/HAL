const checklistCriteria = {
  moteur: [
    "L’entrée est-elle de plain-pied ou équipée d’une rampe ?",
    "Les portes et passages sont-ils assez larges ?",
    "Des toilettes adaptées sont-elles disponibles ?",
  ],
  visuel: [
    "La signalétique présente-t-elle un contraste suffisant ?",
    "Des bandes de guidage ou repères tactiles sont-ils présents ?",
  ],
  auditif: [
    "Une boucle magnétique est-elle disponible si nécessaire ?",
    "Les alertes importantes sont-elles aussi visuelles ?",
  ],
  cognitif: [
    "Les pictogrammes et consignes sont-ils clairs ?",
    "Existe-t-il un espace calme ou un endroit moins stimulant ?",
  ],
}

function renderChecklistPage() {
  document.title = "Ma checklist accessibilité — HAL"

  app.innerHTML = `
    <div class="page">
      ${createHeader()}

      <main class="checklist-main">
        <section class="checklist-hero">
          <p class="eyebrow">
            <span></span>
            Avant votre visite
          </p>

          <h1>Ma checklist accessibilité</h1>

          <p>
            Vérifiez les éléments importants pour
            préparer votre déplacement.
          </p>
        </section>

        <section class="checklist-panel">
          <div class="field checklist-field">
            <label for="checklist-profile">
              Choisissez le profil à prendre en compte
            </label>

            <select id="checklist-profile">
              <option value="all">Tous les critères</option>
              <option value="moteur">Moteur</option>
              <option value="visuel">Visuel</option>
              <option value="auditif">Auditif</option>
              <option value="cognitif">Cognitif</option>
            </select>
          </div>

          <div class="checklist-progress">
            <strong id="checklist-progress-label"></strong>
            <span id="checklist-progress-percent"></span>
          </div>

          <div
            class="quiz-progress"
            role="progressbar"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <span id="checklist-progress-bar"></span>
          </div>

          <div id="checklist-items"></div>

          <button
            type="button"
            id="reset-checklist"
            class="checklist-reset"
          >
            Réinitialiser la checklist
          </button>
        </section>

        <p class="form-notice">
          Cette checklist est un outil de préparation.
          Elle ne remplace pas la vérification des
          informations auprès de l’établissement.
        </p>
      </main>

      ${createFooter()}
    </div>
  `

  initializeChecklistPage()
}

function initializeChecklistPage() {
  const profileSelect = document.getElementById(
    "checklist-profile",
  )
  const itemsList = document.getElementById("checklist-items")
  const resetButton = document.getElementById(
    "reset-checklist",
  )

  function itemsForProfile() {
    if (profileSelect.value === "all") {
      return Object.entries(checklistCriteria).flatMap(
        ([group, items]) =>
          items.map((text) => ({ group, text })),
      )
    }

    return checklistCriteria[profileSelect.value].map(
      (text) => ({ group: profileSelect.value, text }),
    )
  }

  function updateProgress() {
    const boxes = [
      ...itemsList.querySelectorAll(
        'input[type="checkbox"]',
      ),
    ]

    const done = boxes.filter((box) => box.checked).length
    const percent = boxes.length
      ? Math.round((done / boxes.length) * 100)
      : 0

    document.getElementById(
      "checklist-progress-label",
    ).textContent = `${done} élément(s) vérifié(s) sur ${boxes.length}`
    document.getElementById(
      "checklist-progress-percent",
    ).textContent = `${percent} %`
    document.getElementById(
      "checklist-progress-bar",
    ).style.width = `${percent}%`
  }

  function renderItems() {
    itemsList.innerHTML = ""

    const data = itemsForProfile()

    data.forEach((item, index) => {
      const row = document.createElement("div")
      row.className = "check-item"

      const checkbox = document.createElement("input")
      checkbox.type = "checkbox"
      checkbox.id = `check-${index}`

      checkbox.addEventListener("change", updateProgress)

      const label = document.createElement("label")
      label.htmlFor = checkbox.id
      label.textContent = item.text

      row.append(checkbox, label)
      itemsList.append(row)
    })

    updateProgress()
  }

  profileSelect.addEventListener("change", renderItems)

  resetButton.addEventListener("click", () => {
    itemsList
      .querySelectorAll("input")
      .forEach((box) => {
        box.checked = false
      })

    updateProgress()
  })

  renderItems()
}
