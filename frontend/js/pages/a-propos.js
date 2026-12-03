function renderAboutPage() {
  document.title = "Comment ça marche — HAL";

  const steps = [
    {
      number: 1,
      icon: "fa-universal-access",
      title: "Choisissez votre profil",
      text: "Indiquez votre besoin principal : moteur, visuel, auditif ou cognitif.",
    },
    {
      number: 2,
      icon: "fa-magnifying-glass",
      title: "Recherchez un lieu",
      text: "Saisissez une ville et sélectionnez éventuellement une catégorie.",
    },
    {
      number: 3,
      icon: "fa-circle-check",
      title: "Consultez les informations",
      text: "Ouvrez la fiche d’un lieu pour découvrir ses critères d’accessibilité.",
    },
    {
      number: 4,
      icon: "fa-hand-holding-heart",
      title: "Contribuez",
      text: "Ajoutez un lieu ou complétez une fiche.",
    },
  ];

  const niveaux = [
    {
      classe: "niveau-accessible",
      symbole: "✓",
      titre: "Accessible",
      texte: "Le critère est entièrement respecté.",
    },
    {
      classe: "niveau-partiel",
      symbole: "▲",
      titre: "Partiel",
      texte: "Le critère est respecté en partie.",
    },
    {
      classe: "niveau-non-accessible",
      symbole: "×",
      titre: "Non accessible",
      texte: "Le critère n’est pas respecté.",
    },
    {
      classe: "niveau-non-renseigne",
      symbole: "?",
      titre: "Non renseigné",
      texte: "Nous ne disposons pas encore de cette information.",
    },
  ];

  const niveauxHtml = niveaux
    .map((niveau) => {
      return `
        <div class="about-niveau ${niveau.classe}">
          <span class="about-niveau-symbole" aria-hidden="true">
            ${niveau.symbole}
          </span>

          <div>
            <strong>${niveau.titre}</strong>
            <p>${niveau.texte}</p>
          </div>
        </div>
      `;
    })
    .join("");

  const faq = [
    {
      question: "Que signifie « Non renseigné » ?",
      reponse:
        "Cela signifie que nous ne disposons pas de l’information. Cela ne veut pas dire que le lieu est inaccessible.",
    },
    {
      question: "Pourquoi la source et la date sont-elles affichées ?",
      reponse:
        "Elles permettent de comprendre d’où vient l’information et d’évaluer son actualité.",
    },
    {
      question: "Les contributions sont-elles publiées immédiatement ?",
      reponse:
        "Non. Elles sont examinées et modérées avant publication afin de limiter les erreurs.",
    },
    {
      question: "Que se passe-t-il si deux sources se contredisent ?",
      reponse:
        "Les valeurs et leurs provenances sont conservées pour vérification, sans choisir arbitrairement l’une d’elles.",
    },
  ];

  const faqHtml = faq
    .map((item) => {
      return `
        <details class="about-faq-item">
          <summary>${item.question}</summary>

          <p>${item.reponse}</p>
        </details>
      `;
    })
    .join("");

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
      `;
    })
    .join("");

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
            <em>en quatre étapes.</em>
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
            Les quatre étapes
          </h2>

          ${stepsHtml}
        </section>

        <section
          class="about-niveaux"
          aria-labelledby="niveaux-title"
        >
          <h2 id="niveaux-title">Comprendre les niveaux d’accessibilité</h2>

          <p class="about-niveaux-intro">
            La couleur n’est jamais utilisée seule :
            un symbole accompagne chaque niveau.
          </p>

          <div class="about-niveaux-grid">${niveauxHtml}</div>
        </section>

        <section
          class="about-faq"
          aria-labelledby="faq-title"
        >
          <h2 id="faq-title">Questions fréquentes</h2>

          ${faqHtml}
        </section>

        <section class="about-cta">
          <h2>Tu veux ajouter un lieu&nbsp;?</h2>

          <p>
            Partage ce que tu sais sur un lieu :
            chaque contribution est vérifiée avant publication.
          </p>

          <a href="#/contribution" class="about-cta-button">
            <i
              class="fa-solid fa-hand-holding-heart"
              aria-hidden="true"
            ></i>

            Ajouter un lieu
          </a>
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
  `;
}
