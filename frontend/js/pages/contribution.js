function renderContributionPage() {
  document.title = "Ajouter un lieu — HAL";

  app.innerHTML = `
    <div class="page">
      ${createHeader("contribute")}

      <main class="contribution-main">
        <section class="checklist-hero">
          <p class="eyebrow">
            <span></span>
            Contribution citoyenne
          </p>

          <h1>Tu veux ajouter un lieu&nbsp;?</h1>

          <p>
            Partage ce que tu sais sur un lieu.
            Les informations seront vérifiées avant publication.
          </p>
        </section>

        <form id="contribution-form" class="form-shell">
          <section class="form-section">
            <div class="section-label">
              <span class="section-number">1</span>

              <div>
                <h2>Le lieu</h2>
                <p>Indiquez les informations principales.</p>
              </div>
            </div>

            <div class="form-grid">
              <div class="field">
                <label for="place-name">Nom du lieu</label>
                <input id="place-name" required placeholder="Centre culturel des Lilas" />
              </div>

              <div class="field">
                <label for="place-address">Adresse complète</label>
                <input id="place-address" required placeholder="15 rue des Lilas, 75019 Paris" />
              </div>

              <div class="field">
                <label for="place-category">Catégorie</label>
                <select id="place-category" required>
                  <option value="">Choisir…</option>
                  <option>Lieu culturel</option>
                  <option>Restaurant</option>
                  <option>Commerce</option>
                  <option>Transport</option>
                  <option>Santé</option>
                  <option>Administration</option>
                  <option>Loisir / sport</option>
                  <option>Autre</option>
                </select>
              </div>
            </div>
          </section>

          <section class="form-section">
            <div class="section-label">
              <span class="section-number">2</span>

              <div>
                <h2>Critères d’accessibilité</h2>
                <p>Répondez même si vous ne connaissez pas toutes les informations.</p>
              </div>
            </div>

            <div class="access-grid" id="criteria-grid">
              <div class="access-card">
                <h3>
                  <span class="icon-tile" aria-hidden="true">♿</span>
                  Moteur
                </h3>

                <div class="criterion">
                  <div class="criterion-name">Entrée de plain-pied</div>

                  <div class="choice-row">
                    <label class="choice"><input type="radio" name="plainpied" value="Oui" /><span>✓ Oui</span></label>
                    <label class="choice"><input type="radio" name="plainpied" value="Non" /><span>× Non</span></label>
                    <label class="choice"><input type="radio" name="plainpied" value="Je ne sais pas" /><span>? Je ne sais pas</span></label>
                  </div>
                </div>

                <div class="criterion">
                  <div class="criterion-name">Toilettes adaptées</div>

                  <div class="choice-row">
                    <label class="choice"><input type="radio" name="toilettes" value="Oui" /><span>✓ Oui</span></label>
                    <label class="choice"><input type="radio" name="toilettes" value="Non" /><span>× Non</span></label>
                    <label class="choice"><input type="radio" name="toilettes" value="Je ne sais pas" /><span>? Je ne sais pas</span></label>
                  </div>
                </div>
              </div>

              <div class="access-card">
                <h3>
                  <span class="icon-tile" aria-hidden="true">◉</span>
                  Visuel
                </h3>

                <div class="criterion">
                  <div class="criterion-name">Contraste de la signalétique</div>

                  <div class="choice-row">
                    <label class="choice"><input type="radio" name="contraste" value="Oui" /><span>✓ Oui</span></label>
                    <label class="choice"><input type="radio" name="contraste" value="Non" /><span>× Non</span></label>
                    <label class="choice"><input type="radio" name="contraste" value="Je ne sais pas" /><span>? Je ne sais pas</span></label>
                  </div>
                </div>

                <div class="criterion">
                  <div class="criterion-name">Bandes de guidage</div>

                  <div class="choice-row">
                    <label class="choice"><input type="radio" name="guidage" value="Oui" /><span>✓ Oui</span></label>
                    <label class="choice"><input type="radio" name="guidage" value="Non" /><span>× Non</span></label>
                    <label class="choice"><input type="radio" name="guidage" value="Je ne sais pas" /><span>? Je ne sais pas</span></label>
                  </div>
                </div>
              </div>

              <div class="access-card">
                <h3>
                  <span class="icon-tile" aria-hidden="true">♪</span>
                  Auditif
                </h3>

                <div class="criterion">
                  <div class="criterion-name">Boucle magnétique</div>

                  <div class="choice-row">
                    <label class="choice"><input type="radio" name="boucle" value="Oui" /><span>✓ Oui</span></label>
                    <label class="choice"><input type="radio" name="boucle" value="Non" /><span>× Non</span></label>
                    <label class="choice"><input type="radio" name="boucle" value="Je ne sais pas" /><span>? Je ne sais pas</span></label>
                  </div>
                </div>

                <div class="criterion">
                  <div class="criterion-name">Alertes visuelles</div>

                  <div class="choice-row">
                    <label class="choice"><input type="radio" name="alertes" value="Oui" /><span>✓ Oui</span></label>
                    <label class="choice"><input type="radio" name="alertes" value="Non" /><span>× Non</span></label>
                    <label class="choice"><input type="radio" name="alertes" value="Je ne sais pas" /><span>? Je ne sais pas</span></label>
                  </div>
                </div>
              </div>

              <div class="access-card">
                <h3>
                  <span class="icon-tile" aria-hidden="true">☀</span>
                  Cognitif
                </h3>

                <div class="criterion">
                  <div class="criterion-name">Pictogrammes clairs</div>

                  <div class="choice-row">
                    <label class="choice"><input type="radio" name="pictos" value="Oui" /><span>✓ Oui</span></label>
                    <label class="choice"><input type="radio" name="pictos" value="Non" /><span>× Non</span></label>
                    <label class="choice"><input type="radio" name="pictos" value="Je ne sais pas" /><span>? Je ne sais pas</span></label>
                  </div>
                </div>

                <div class="criterion">
                  <div class="criterion-name">Espace calme</div>

                  <div class="choice-row">
                    <label class="choice"><input type="radio" name="calme" value="Oui" /><span>✓ Oui</span></label>
                    <label class="choice"><input type="radio" name="calme" value="Non" /><span>× Non</span></label>
                    <label class="choice"><input type="radio" name="calme" value="Je ne sais pas" /><span>? Je ne sais pas</span></label>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section class="form-section">
            <div class="section-label">
              <span class="section-number">3</span>

              <div>
                <h2>Votre source</h2>
                <p>Expliquez comment vous connaissez ces informations.</p>
              </div>
            </div>

            <div class="two-col">
              <div class="field">
                <label for="source">Comment le savez-vous ?</label>

                <select id="source" required>
                  <option value="">Choisir…</option>
                  <option>Je me suis rendu sur place</option>
                  <option>J’ai contacté l’établissement</option>
                  <option>Site officiel de l’établissement</option>
                  <option>Autre source</option>
                </select>
              </div>

              <div class="field">
                <label for="comment">Commentaire</label>
                <textarea id="comment" placeholder="L’entrée principale a une rampe. La porte est assez large."></textarea>
              </div>
            </div>
          </section>

          <section class="form-section">
            <div class="two-col">
              <div class="field">
                <label for="contributor-email">Adresse e-mail (facultatif)</label>
                <input type="email" id="contributor-email" placeholder="exemple@mail.com" />
              </div>

              <div class="field">
                <label for="contribution-type">Type de contribution</label>

                <select id="contribution-type">
                  <option>Ajouter un établissement</option>
                  <option>Compléter une fiche existante</option>
                  <option>Signaler une erreur</option>
                </select>
              </div>
            </div>
          </section>

          <div class="form-footer">
            <p>
              <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
              Votre contribution ne sera pas publiée immédiatement.
            </p>

            <button class="primary-button" type="submit">
              Envoyer ma contribution →
            </button>
          </div>
        </form>

        <div id="contribution-result" class="form-notice" role="status" hidden></div>

        <p class="form-notice">
          L’envoi est actuellement simulé. Dans la version connectée, la
          contribution sera enregistrée avec le statut « En attente »,
          puis modérée avant publication.
        </p>
      </main>

      ${createFooter()}
    </div>
  `;

  initializeContributionPage();
}

function initializeContributionPage() {
  const form = document.getElementById("contribution-form");
  const result = document.getElementById("contribution-result");

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = document
      .getElementById("place-name")
      .value.trim()
      .replace(/[<>&"]/g, "");

    result.hidden = false;
    result.innerHTML = `
      <strong>
        Merci pour votre contribution concernant
        « ${escapeHtml(name)} ».
      </strong>

      Votre proposition est enregistrée avec le statut
      <strong>En attente de vérification</strong>.
      Elle ne sera pas publiée avant modération.
    `;

    if (typeof result.scrollIntoView === "function") {
      result.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }

    form.reset();
  });
}
