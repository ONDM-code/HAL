function renderSettingsPage() {
  document.title = "Réglages d’accessibilité — HAL";

  const settings = getAccessibilitySettings();

  const progress = ((settings.textSize - 100) / 50) * 100;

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
            <section
              class="settings-presets"
              aria-labelledby="presets-title"
            >
              <h2 id="presets-title">Réglages rapides</h2>

              <div class="preset-row">
                <button
                  type="button"
                  class="preset-button"
                  data-preset="lecture"
                >
                  <i
                    class="fa-solid fa-book-open"
                    aria-hidden="true"
                  ></i>

                  Lecture confortable
                </button>

                <button
                  type="button"
                  class="preset-button"
                  data-preset="sombre"
                >
                  <i
                    class="fa-solid fa-moon"
                    aria-hidden="true"
                  ></i>

                  Mode sombre
                </button>

                <button
                  type="button"
                  class="preset-button"
                  data-preset="contraste"
                >
                  <i
                    class="fa-solid fa-circle-half-stroke"
                    aria-hidden="true"
                  ></i>

                  Contraste maximal
                </button>
              </div>
            </section>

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
  `;

  initializeSettingsPage();
}

function initializeSettingsPage() {
  const presets = {
    lecture: { textSize: 125, adaptedFont: true },
    sombre: { darkMode: true },
    contraste: { highContrast: true },
  };

  document.querySelectorAll("[data-preset]").forEach((button) => {
    button.addEventListener("click", () => {
      const preset = presets[button.dataset.preset];

      Object.entries(preset).forEach(([name, value]) => {
        updateAccessibilitySetting(name, value);
      });

      renderSettingsPage();
    });
  });

  const decreaseButton = document.querySelector("#decrease-text");

  const increaseButton = document.querySelector("#increase-text");

  const resetButton = document.querySelector("#reset-settings");

  const toggleButtons = document.querySelectorAll("[data-setting]");

  decreaseButton.addEventListener("click", () => {
    const settings = getAccessibilitySettings();

    const newSize = Math.max(100, settings.textSize - 25);

    updateAccessibilitySetting("textSize", newSize);

    renderSettingsPage();
    decreaseButton.focus();
  });

  increaseButton.addEventListener("click", () => {
    const settings = getAccessibilitySettings();

    const newSize = Math.min(150, settings.textSize + 25);

    updateAccessibilitySetting("textSize", newSize);

    renderSettingsPage();
    increaseButton.focus();
  });

  toggleButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const settingName = button.dataset.setting;
      const settings = getAccessibilitySettings();

      updateAccessibilitySetting(settingName, !settings[settingName]);

      renderSettingsPage();
      document.querySelector(`[data-setting="${settingName}"]`).focus();
    });
  });

  resetButton.addEventListener("click", () => {
    localStorage.removeItem("hal-accessibility-settings");

    applyAccessibilitySettings(DEFAULT_SETTINGS);

    renderSettingsPage();
    resetButton.focus();
  });
}
