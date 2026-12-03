const quizQuestions = [
  {
    cat: "ACCESSIBILITÉ MOTRICE",
    q: "À quoi sert une rampe d’accès ?",
    a: [
      "À faciliter le passage des personnes en fauteuil roulant",
      "À rendre l’entrée plus décorative",
      "À remplacer la signalétique",
    ],
    correct: 0,
    why: "Une rampe permet de franchir une différence de niveau sans utiliser des marches.",
  },
  {
    cat: "ACCESSIBILITÉ VISUELLE",
    q: "À quoi servent les bandes de guidage podotactiles ?",
    a: [
      "À guider les personnes déficientes visuelles grâce au relief au sol",
      "À délimiter les places assises",
      "À absorber les bruits",
    ],
    correct: 0,
    why: "Le relief au sol donne des repères tactiles aux personnes aveugles ou malvoyantes.",
  },
  {
    cat: "ACCESSIBILITÉ AUDITIVE",
    q: "À quoi sert une boucle magnétique ?",
    a: [
      "À transmettre le son directement dans un appareil auditif compatible",
      "À rendre les panneaux plus faciles à lire",
      "À faciliter l’accès des personnes en fauteuil roulant",
    ],
    correct: 0,
    why: "Une boucle magnétique transmet le son à un appareil auditif compatible et limite les bruits ambiants.",
  },
  {
    cat: "ACCESSIBILITÉ COGNITIVE",
    q: "Quel élément facilite l’orientation d’une personne ayant des difficultés de compréhension ?",
    a: [
      "Des pictogrammes clairs et une signalétique simple",
      "Des consignes longues et complexes",
      "Des panneaux avec uniquement des abréviations",
    ],
    correct: 0,
    why: "Des pictogrammes compréhensibles et des consignes simples facilitent le repérage et l’autonomie.",
  },
  {
    cat: "INFORMATIONS",
    q: "Que signifie le statut « Non renseigné » sur une fiche ?",
    a: [
      "L’information n’est pas connue ou n’a pas été collectée",
      "Le lieu est forcément inaccessible",
      "Le lieu est accessible",
    ],
    correct: 0,
    why: "Une information absente ne permet pas de conclure. « Non renseigné » ne signifie pas « Non accessible ».",
  },
  {
    cat: "ACCESSIBILITÉ MOTRICE",
    q: "Quel élément est important pour une personne en fauteuil roulant à l’entrée d’un établissement ?",
    a: [
      "Une largeur de passage suffisante et un seuil franchissable",
      "Une porte très lourde",
      "Un escalier sans alternative",
    ],
    correct: 0,
    why: "La largeur de passage et l’absence d’obstacle au seuil facilitent l’entrée en fauteuil.",
  },
  {
    cat: "ACCESSIBILITÉ VISUELLE",
    q: "Pourquoi utiliser un contraste élevé entre le texte et son fond ?",
    a: [
      "Pour améliorer la lisibilité des informations",
      "Pour décorer les murs",
      "Pour diminuer la taille des caractères",
    ],
    correct: 0,
    why: "Un contraste suffisant aide notamment les personnes malvoyantes à distinguer les textes et les éléments.",
  },
  {
    cat: "ACCESSIBILITÉ AUDITIVE",
    q: "Quel aménagement peut aider une personne sourde à recevoir une alerte ?",
    a: [
      "Un signal lumineux en complément du signal sonore",
      "Une annonce uniquement orale",
      "Une affiche placée derrière elle",
    ],
    correct: 0,
    why: "Les alertes visuelles complètent les signaux sonores et rendent l’information perceptible autrement.",
  },
  {
    cat: "ACCESSIBILITÉ COGNITIVE",
    q: "Quelle présentation est la plus facile à comprendre ?",
    a: [
      "Des phrases courtes, des mots simples et des étapes claires",
      "Un long paragraphe technique",
      "Des instructions avec beaucoup de jargon",
    ],
    correct: 0,
    why: "Le langage clair et les étapes structurées rendent les informations plus faciles à comprendre.",
  },
  {
    cat: "DONNÉES ET SOURCES",
    q: "Pourquoi afficher la source d’une information d’accessibilité ?",
    a: [
      "Pour savoir d’où vient l’information et pouvoir l’évaluer",
      "Pour garantir automatiquement qu’elle est toujours exacte",
      "Pour éviter de mettre une date",
    ],
    correct: 0,
    why: "La provenance aide à comprendre l’origine de la donnée et à juger son contexte.",
  },
  {
    cat: "DONNÉES ET SOURCES",
    q: "Que faut-il faire si Acceslibre et OpenStreetMap donnent des informations contradictoires ?",
    a: [
      "Conserver les deux valeurs et leurs sources pour vérification",
      "Supprimer les deux informations",
      "Choisir au hasard une des deux valeurs",
    ],
    correct: 0,
    why: "Les valeurs contradictoires et leur provenance doivent être conservées pour permettre une vérification.",
  },
  {
    cat: "CONTRIBUTION",
    q: "Que devient une information envoyée par un utilisateur ?",
    a: [
      "Elle est vérifiée et modérée avant publication",
      "Elle est publiée automatiquement",
      "Elle remplace immédiatement toutes les autres sources",
    ],
    correct: 0,
    why: "La modération limite les erreurs et les contributions abusives avant publication.",
  },
  {
    cat: "ACCESSIBILITÉ MOTRICE",
    q: "Pourquoi indiquer si des toilettes adaptées sont disponibles ?",
    a: [
      "Pour permettre aux visiteurs d’anticiper leurs besoins",
      "Parce que cela remplace les informations sur l’entrée",
      "Parce que cette information concerne uniquement le personnel",
    ],
    correct: 0,
    why: "La présence et les caractéristiques des sanitaires peuvent être déterminantes pour préparer une visite.",
  },
  {
    cat: "ACCESSIBILITÉ COGNITIVE",
    q: "À quoi peut servir un espace calme dans un établissement ?",
    a: [
      "À offrir un endroit moins stimulant pour les personnes sensibles au bruit ou à l’agitation",
      "À stocker le matériel de nettoyage uniquement",
      "À remplacer les sorties de secours",
    ],
    correct: 0,
    why: "Un espace calme peut réduire les stimulations sensorielles et faciliter la visite de certaines personnes.",
  },
  {
    cat: "BONNES PRATIQUES",
    q: "Quelle attitude adopter si vous ne connaissez pas un critère d’accessibilité ?",
    a: [
      "Indiquer que l’information est inconnue plutôt que de deviner",
      "Répondre oui pour rassurer",
      "Répondre non sans vérifier",
    ],
    correct: 0,
    why: "Il vaut mieux signaler une information inconnue que diffuser une réponse non vérifiée.",
  },
];

function shuffleQuizQuestions() {
  for (let i = quizQuestions.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [quizQuestions[i], quizQuestions[j]] = [quizQuestions[j], quizQuestions[i]];
  }
}

function shuffleQuizAnswers() {
  quizQuestions.forEach((question) => {
    const indices = question.a.map((_, index) => index);

    for (let i = indices.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }

    question.a = indices.map((index) => question.a[index]);
    question.correct = indices.indexOf(question.correct);
  });
}

const quizState = {
  current: 0,
  score: 0,
  validated: false,
};

function renderQuizPage() {
  document.title = "Quiz accessibilité — HAL";

  quizState.current = 0;
  quizState.score = 0;
  quizState.validated = false;

  shuffleQuizQuestions();
  shuffleQuizAnswers();

  app.innerHTML = `
    <div class="page">
      ${createHeader("quiz")}

      <main class="quiz-main">
        <section class="quiz-hero">
          <p class="eyebrow">
            <span></span>
            Quiz · 15 questions
          </p>

          <h1>Testez vos connaissances</h1>

          <p>
            Quelques minutes pour mieux comprendre
            l’accessibilité des lieux.
          </p>
        </section>

        <div id="quizStage" class="quiz-layout">
          <section class="quiz-card">
            <div class="quiz-meta">
              <span id="questionCounter"></span>
              <span id="percentDone"></span>
            </div>

            <div
              class="quiz-progress"
              role="progressbar"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <span id="quizProgress"></span>
            </div>

            <p id="questionCategory" class="quiz-category"></p>

            <h2 id="questionText" class="quiz-question"></h2>

            <p class="quiz-help">Choisissez une seule réponse.</p>

            <div id="answerOptions"></div>

            <p id="quizWarning" class="quiz-warning" hidden>
              Choisissez une réponse avant de valider.
            </p>

            <button
              id="validateAnswer"
              class="primary-button quiz-submit"
              type="button"
            >
              Valider ma réponse
            </button>
          </section>

          <aside class="quiz-aside" aria-label="Explications">
            <div id="feedbackGood" class="quiz-feedback" hidden>
              <div class="quiz-feedback-head">
                <span class="quiz-feedback-symbol" aria-hidden="true">✓</span>

                <div>
                  <small>Résultat</small>
                  <strong>Bonne réponse</strong>
                </div>
              </div>

              <p></p>

              <button type="button" disabled></button>
            </div>

            <div id="feedbackBad" class="quiz-feedback quiz-feedback-bad" hidden>
              <div class="quiz-feedback-head">
                <span class="quiz-feedback-symbol" aria-hidden="true">×</span>

                <div>
                  <small>Résultat</small>
                  <strong>Mauvaise réponse</strong>
                </div>
              </div>

              <p></p>

              <button type="button" disabled></button>
            </div>
          </aside>
        </div>

        <section id="quizResultPage" class="quiz-result" hidden>
          <p class="eyebrow">
            <span></span>
            Quiz terminé
          </p>

          <h1 id="quizResultTitle">Bravo, vous avez terminé !</h1>

          <p>Vous connaissez déjà mieux les bases de l’accessibilité.</p>

          <div class="quiz-score-card">
            <p class="quiz-score-label">Votre score</p>

            <p class="quiz-score-number">
              <span id="finalScore">0</span>
              <small>sur ${quizQuestions.length}</small>
            </p>

            <div id="scoreBars" class="quiz-score-bars"></div>

            <p id="scoreCaption" class="quiz-score-caption"></p>
          </div>

          <div class="quiz-result-actions">
            <button
              id="restartQuiz"
              class="quiz-restart-button"
              type="button"
            >
              ⟳ Recommencer le quiz
            </button>

            <a href="#/a-propos" class="primary-button">
              En savoir plus sur HAL
            </a>
          </div>
        </section>
      </main>

      ${createFooter()}
    </div>
  `;

  initializeQuizPage();
}

function initializeQuizPage() {
  const validateButton = document.getElementById("validateAnswer");
  const restartButton = document.getElementById("restartQuiz");

  validateButton.addEventListener("click", () => {
    if (quizState.validated) {
      return;
    }

    const selected = document.querySelector('input[name="quizAnswer"]:checked');

    const warning = document.getElementById("quizWarning");

    if (!selected) {
      warning.hidden = false;
      return;
    }

    warning.hidden = true;
    quizState.validated = true;

    const correct =
      Number(selected.value) === quizQuestions[quizState.current].correct;

    if (correct) {
      quizState.score += 1;
    }

    document.querySelectorAll('input[name="quizAnswer"]').forEach((input) => {
      input.disabled = true;
    });

    showQuizFeedback(correct);
  });

  restartButton.addEventListener("click", () => {
    renderQuizPage();
  });

  renderQuizQuestion();
}

function renderQuizQuestion() {
  quizState.validated = false;

  const question = quizQuestions[quizState.current];

  const counter = document.getElementById("questionCounter");
  const percent = document.getElementById("percentDone");
  const progress = document.getElementById("quizProgress");
  const category = document.getElementById("questionCategory");
  const text = document.getElementById("questionText");
  const options = document.getElementById("answerOptions");

  counter.textContent = `Question ${quizState.current + 1} sur ${quizQuestions.length}`;
  percent.textContent = `${Math.round(((quizState.current + 1) / quizQuestions.length) * 100)} % terminé`;
  progress.style.width = `${((quizState.current + 1) / quizQuestions.length) * 100}%`;

  category.textContent = question.cat;
  text.textContent = question.q;

  options.innerHTML = "";

  question.a.forEach((answer, index) => {
    const label = document.createElement("label");
    label.className = "answer-option";

    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "quizAnswer";
    radio.value = index;

    radio.addEventListener("change", () => {
      document.querySelectorAll(".answer-option").forEach((element) => {
        element.classList.remove("selected");
      });

      label.classList.add("selected");
      document.getElementById("quizWarning").hidden = true;
    });

    const text = document.createElement("span");
    text.textContent = answer;

    label.append(radio, text);
    options.append(label);
  });

  document.getElementById("validateAnswer").disabled = false;
  document.getElementById("validateAnswer").textContent = "Valider ma réponse";

  document.getElementById("feedbackGood").hidden = true;
  document.getElementById("feedbackBad").hidden = true;
}

function showQuizFeedback(correct) {
  const question = quizQuestions[quizState.current];

  const box = correct
    ? document.getElementById("feedbackGood")
    : document.getElementById("feedbackBad");

  box.hidden = false;
  box.querySelector("p").textContent = correct
    ? question.why
    : `La bonne réponse était : « ${question.a[question.correct]} ». ${question.why}`;

  const button = box.querySelector("button");
  button.disabled = false;
  button.textContent =
    quizState.current === quizQuestions.length - 1
      ? "Voir mon résultat →"
      : "Question suivante →";
  button.onclick = goToNextQuizQuestion;

  const validateButton = document.getElementById("validateAnswer");
  validateButton.disabled = true;
  validateButton.textContent = correct ? "Bonne réponse ✓" : "Réponse validée";
}

function goToNextQuizQuestion() {
  quizState.current += 1;

  if (quizState.current >= quizQuestions.length) {
    showQuizResult();
    return;
  }

  renderQuizQuestion();
}

function showQuizResult() {
  document.getElementById("quizStage").hidden = true;
  document.getElementById("quizResultPage").hidden = false;

  document.getElementById("finalScore").textContent = quizState.score;
  document.getElementById("scoreCaption").textContent =
    `${quizState.score} bonne(s) réponse(s) sur ${quizQuestions.length}`;

  const bars = document.getElementById("scoreBars");
  bars.innerHTML = "";

  for (let i = 0; i < quizQuestions.length; i += 1) {
    const bar = document.createElement("span");

    if (i < quizState.score) {
      bar.classList.add("filled");
    }

    bars.append(bar);
  }

  const title = document.getElementById("quizResultTitle");

  title.textContent =
    quizState.score >= 12
      ? "Bravo, vous avez terminé !"
      : quizState.score >= 8
        ? "Bon travail, continuez !"
        : "Continuez à apprendre !";
}
