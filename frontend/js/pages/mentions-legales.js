function renderMentionsPage() {
  document.title = "Mentions légales — HAL";

  const couleurs = [
    {
      classe: "color-navy",
      nom: "Bleu nuit",
      usage: "#0B2B4B · titres et actions",
    },
    {
      classe: "color-teal",
      nom: "Sarcelle",
      usage: "#07847A · accents",
    },
    {
      classe: "color-light",
      nom: "Fond clair",
      usage: "#F5F8FA · surfaces",
    },
    {
      classe: "color-orange",
      nom: "Orange",
      usage: "#E36F3D · attention",
    },
  ];

  const couleursHtml = couleurs
    .map((couleur) => {
      return `
        <div>
          <span
            class="color-sample ${couleur.classe}"
            aria-hidden="true"
          ></span>

          <p>
            <strong>${couleur.nom}</strong>
            <small>${couleur.usage}</small>
          </p>
        </div>
      `;
    })
    .join("");

  const sections = [
    {
      titre: "Éditeur du site",
      contenu:
        "HAL est un projet tutoré à but éducatif. Il est développé par des étudiants dans le cadre de leur formation, sans but commercial.",
    },
    {
      titre: "Hébergement",
      contenu:
        "Le code du projet est hébergé sur GitHub. Les données sont stockées dans une base SQLite exploitée par l'API locale du projet.",
    },
    {
      titre: "Sources des données",
      contenu:
        "Les informations d'accessibilité proviennent de données ouvertes (Acceslibre, OpenStreetMap) et des contributions vérifiées des utilisateurs. Chaque fiche indique sa source.",
    },
    {
      titre: "Données personnelles",
      contenu:
        "HAL ne demande aucune création de compte. Les réglages d'accessibilité et la checklist sont enregistrés localement sur votre appareil et ne sont jamais transmis.",
    },
    {
      titre: "Licences",
      contenu:
        "Les cartes sont fournies par Leaflet et OpenStreetMap (licence ODbL). Les données Acceslibre sont réutilisées selon les conditions de leur licence ouverte.",
    },
  ];

  const sectionsHtml = sections
    .map((section) => {
      return `
        <article class="mentions-section">
          <h2>${section.titre}</h2>

          <p>${section.contenu}</p>
        </article>
      `;
    })
    .join("");

  app.innerHTML = `
    <div class="page mentions-page">
      ${createHeader("mentions")}

      <main class="mentions-main">
        <section class="about-introduction">
          <p class="eyebrow">
            <span></span>
            Informations légales
          </p>

          <h1>
            Mentions légales
            <br />
            <em>et charte graphique.</em>
          </h1>

          <p>
            Ce que vous devez savoir sur HAL,
            ses sources et son identité visuelle.
          </p>
        </section>

        ${sectionsHtml}

        <section class="visual-identity">
          <header>
            <small>CHARTE GRAPHIQUE</small>

            <h2>Typographie et couleurs</h2>

            <p>
              Des choix sobres et lisibles pour faciliter
              la consultation de l'application.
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
              ${couleursHtml}
            </div>
          </div>
        </section>
      </main>

      ${createFooter()}
    </div>
  `;
}
