function renderAboutPage() {
  document.title = "Comment ça marche — HAL"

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
