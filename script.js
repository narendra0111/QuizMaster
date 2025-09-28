// ===== Local fallback questions =====
const questionBank = [
  { question: "What is the capital of France?", options: ["London","Berlin","Paris","Rome"], answer:"Paris" },
  { question: "Which planet is known as the Red Planet?", options: ["Earth","Mars","Jupiter","Saturn"], answer:"Mars" },
  { question: "Which language runs in a web browser?", options:["C","Java","Python","JavaScript"], answer:"JavaScript" },
  { question: "What is 5 + 7?", options:["10","11","12","13"], answer:"12" },
  { question: "Who wrote 'Harry Potter'?", options:["J.R.R. Tolkien","J.K. Rowling","Stephen King","George R.R. Martin"], answer:"J.K. Rowling" },
  { question: "What is the boiling point of water?", options:["90°C","100°C","110°C","120°C"], answer:"100°C" },
  { question: "Which is the smallest continent?", options:["Europe","Australia","Antarctica","South America"], answer:"Australia" },
  { question: "Which element has the chemical symbol 'O'?", options:["Gold","Oxygen","Silver","Iron"], answer:"Oxygen" },
  { question: "How many continents are there?", options:["5","6","7","8"], answer:"7" },
  { question: "Who painted the Mona Lisa?", options:["Michelangelo","Leonardo da Vinci","Van Gogh","Picasso"], answer:"Leonardo da Vinci" }
];

// ===== Helpers =====
function decodeHTML(html) {
  const txt = document.createElement("textarea");
  txt.innerHTML = html;
  return txt.value;
}

// ===== Quiz state =====
let currentQuiz = [];
let currentQuestionIndex = 0;
let score = 0;

// ===== Fetch questions from API with fallback =====
async function generateQuiz() {
  try {
    const res = await fetch('https://opentdb.com/api.php?amount=5&category=23&difficulty=easy&type=multiple');
    const data = await res.json();
    return data.results.map(q => {
      const options = [...q.incorrect_answers, q.correct_answer].sort(() => 0.5 - Math.random());
      return {
        question: decodeHTML(q.question),
        options: options.map(opt => decodeHTML(opt)),
        answer: decodeHTML(q.correct_answer)
      };
    });
  } catch (err) {
    console.error('API failed, using local questions', err);
    return [...questionBank].sort(() => 0.5 - Math.random()).slice(0, 5);
  }
}

// ===== Load question =====
function loadQuestion() {
  const questionElement = document.getElementById("question");
  const optionsContainer = document.getElementById("options-container");
  const result = document.getElementById("result");
  result.textContent = "";
  result.className = "";

  const currentQuestion = currentQuiz[currentQuestionIndex];
  questionElement.textContent = currentQuestion.question;
  optionsContainer.innerHTML = "";

  currentQuestion.options.forEach(option => {
    const label = document.createElement("label");
    label.className = "option";
    label.innerHTML = `<input type="radio" name="answer" value="${option}"> ${option}`;
    optionsContainer.appendChild(label);
  });

  updateScore();
}

// ===== Submit answer =====
function submitAnswer() {
  const options = document.getElementsByName("answer");
  let selected = Array.from(options).find(opt => opt.checked)?.value;

  const result = document.getElementById("result");
  if (!selected) {
    result.textContent = "Please select an answer.";
    return;
  }

  const correctAnswer = currentQuiz[currentQuestionIndex].answer;
  if (selected === correctAnswer) {
    result.textContent = "Correct!";
    result.className = "correct";
    score++;
  } else {
    result.textContent = `Incorrect! Correct answer: ${correctAnswer}`;
    result.className = "incorrect";
  }

  options.forEach(opt => opt.disabled = true);

  setTimeout(() => {
    currentQuestionIndex++;
    if (currentQuestionIndex < currentQuiz.length) loadQuestion();
    else showFinalScreen();
  }, 1500);
}

// ===== Score and final screen =====
function updateScore() {
  const scoreDiv = document.getElementById("score");
  scoreDiv.textContent = `Progress: ${currentQuestionIndex + 1} / ${currentQuiz.length} | Score: ${score}`;
}

function showFinalScreen() {
  const container = document.querySelector(".quiz-container");
  const percentage = Math.round((score / currentQuiz.length) * 100);
  const color = percentage >= 80 ? '#2ecc71' : percentage >= 50 ? '#f1c40f' : '#e74c3c';

  container.innerHTML = `
    <h2>🎉 Quiz Completed!</h2>
    <p style="color:${color};font-size:18px;">
      Your score: ${score} / ${currentQuiz.length} (${percentage}%)
    </p>
    <input type="text" id="username" placeholder="Enter your name" 
      style="width:100%;padding:10px;border-radius:8px;margin-top:10px;border:1px solid #ccc;">
    <button onclick="submitToLeaderboard()">Save Score</button>
    <div id="leaderboard"></div>
    <div class="button-group" style="display:none;" id="post-leaderboard-buttons">
      <button onclick="replaySameQuiz()">🔁 Replay Same Quiz</button>
      <button onclick="startNewQuiz()">🆕 New Quiz</button>
    </div>
  `;
}

// ===== Replay / New Quiz =====
function replaySameQuiz() {
  currentQuestionIndex = 0;
  score = 0;
  renderQuizContainer();
  loadQuestion();
}

async function startNewQuiz() {
  currentQuiz = await generateQuiz();
  currentQuestionIndex = 0;
  score = 0;
  renderQuizContainer();
  loadQuestion();
}

// ===== Render quiz container =====
function renderQuizContainer() {
  document.querySelector(".quiz-container").innerHTML = `
    <h2 id="question"></h2>
    <form id="quizForm">
      <div id="options-container"></div>
      <button type="button" onclick="submitAnswer()">Submit</button>
    </form>
    <div id="result"></div>
    <div id="score"></div>
  `;
}

// ===== Leaderboard =====
function saveScore(name, score) {
  let leaderboard = JSON.parse(localStorage.getItem("leaderboard")) || [];
  const existing = leaderboard.find(entry => entry.name === name);

  if (existing) existing.score = Math.max(existing.score, score), existing.time = Date.now();
  else leaderboard.push({ name, score, time: Date.now() });

  leaderboard.sort((a, b) => (b.score === a.score ? b.time - a.time : b.score - a.score));
  if (leaderboard.length > 5) leaderboard = leaderboard.slice(0, 5);
  localStorage.setItem("leaderboard", JSON.stringify(leaderboard));
}

function submitToLeaderboard() {
  const name = document.getElementById("username").value.trim() || "Anonymous";
  saveScore(name, score);
  showLeaderboard();
}

function showLeaderboard() {
  const leaderboard = JSON.parse(localStorage.getItem("leaderboard")) || [];
  const leaderboardDiv = document.getElementById("leaderboard");

  if (!leaderboard.length) leaderboardDiv.innerHTML = "<p>No scores yet.</p>";
  else {
    leaderboardDiv.innerHTML = `
      <h3 style="text-align:center;margin-top:20px;">🏆 Leaderboard</h3>
      <ol style="padding-left:20px;">
        ${leaderboard.map(e => `<li><strong>${e.name}</strong>: ${e.score}</li>`).join("")}
      </ol>
    `;
    document.getElementById("post-leaderboard-buttons").style.display = "flex";
  }
}

// ===== Dark / Light theme =====
function toggleTheme() {
  const isDark = document.body.classList.contains("dark");
  document.body.classList.toggle("dark", !isDark);
  document.body.classList.toggle("light", isDark);
  localStorage.setItem("quizTheme", document.body.classList.contains("dark") ? "dark" : "light");
  document.querySelector(".theme-toggle button").textContent = isDark ? "🌙 Dark Mode" : "☀️ Light Mode";
}

// ===== On page load =====
window.onload = async () => {
  document.body.classList.add(localStorage.getItem("quizTheme") || "light");
  currentQuiz = await generateQuiz();
  loadQuestion();
};
