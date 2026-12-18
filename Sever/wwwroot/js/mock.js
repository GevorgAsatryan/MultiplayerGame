// Dev-only fake backend so the UI can be previewed without the server.
// Activate with:  http://localhost:5288/?mock
// It mimics UserController (POST /Register, POST /Login, GET /Quizzes, POST /JoinQuiz/{id})
// and the QuestionsGame hub (JoinGroup, RequestQuestion, RequestQuestionForWinners, SendAndCheckAnswer).
window.DuelMock = (function () {
  const wall = (ms) => new Date(Date.now() + ms).toISOString().slice(0, 19); // UTC wall time, no "Z", like the server
  const delay = (ms) => new Promise((r) => setTimeout(r, ms));
  const err = (status, message) => { const e = new Error(message); e.status = status; return e; };

  const accounts = new Map(); // email -> { userId, username, password }
  const joined = new Set([1]);                       // quiz 1 is already registered, as if done before it started

  const groups = [
    { GroupId: 1, QuizId: 1, Topic: "General knowledge", GroupName: "general", RegistrationDate: wall(-86400e3), StartDate: wall(-60e3), EndDate: wall(86400e3) },
    { GroupId: 2, QuizId: 2, Topic: "C# and .NET", GroupName: "csharp", RegistrationDate: wall(-3600e3), StartDate: wall(45e3), EndDate: wall(2 * 86400e3) },
    { GroupId: 3, QuizId: 3, Topic: "SignalR basics", GroupName: "signalr", RegistrationDate: wall(3600e3), StartDate: wall(2 * 3600e3), EndDate: wall(86400e3) },
  ];
  const questions = [
    { id: 1, text: "Which planet is known as the Red Planet?", time: 12, type: 0, options: ["Venus", "Mars", "Jupiter", "Mercury"], correct: "Mars" },
    { id: 2, text: "Which keyword makes a C# method asynchronous?", time: 12, type: 0, options: ["async", "yield", "defer"], correct: "async" },
    { id: 3, text: "What is the capital of Armenia?", time: 15, type: 1, options: [], correct: "Yerevan" },
    { id: 4, text: "Which HTTP status means “Not Found”?", time: 10, type: 0, options: ["200", "301", "404", "500"], correct: "404" },
  ];

  async function request(method, path, body, token) {
    await delay(150);
    let m;
    if (method === "POST" && path === "/Register") {
      if (!body.Username || body.Username.length < 3) throw err(400, "Username must be 3–30 characters.");
      if (accounts.has(body.Email)) throw err(400, "Username already exists.");
      accounts.set(body.Email, { userId: "u-" + accounts.size, username: body.Username, password: body.Password });
      return { Message: "Registration successful." };
    }
    if (method === "POST" && path === "/Login") {
      let a = accounts.get(body.Email);
      if (!a && body.Password === "demo") { a = { userId: "u-demo", username: body.Email.split("@")[0], password: "demo" }; accounts.set(body.Email, a); } // demo login: any email + password "demo"
      if (!a || a.password !== body.Password) throw err(401, "Invalid email or password.");
      return { UserId: a.userId, Username: a.username, Email: body.Email, Token: "mock-" + a.userId };
    }
    if (!token) throw err(401, "Unauthorized");
    if (method === "GET" && path === "/Quizzes") return JSON.parse(JSON.stringify(groups));
    if (method === "POST" && (m = path.match(/^\/JoinQuiz\/(\d+)$/))) {
      const g = groups.find((x) => x.GroupId === Number(m[1]));
      if (!g) throw err(404, "Quiz group not found.");
      if (new Date(g.RegistrationDate + "Z") > new Date()) throw err(400, "Registration for this quiz has not started yet.");
      joined.add(g.GroupId);
      return { Message: "Successfully joined the quiz.", GroupId: g.GroupId, GroupName: g.GroupName, Topic: g.Topic };
    }
    throw err(404, "Not found.");
  }

  function createConnection(getToken, getUser) {
    const handlers = {};
    let state = "Disconnected";
    let me = null, group = null, idx = 0, score = 0, finished = false, tieBreak = false, tbAsked = false;
    const emit = (name, ...args) => setTimeout(() => (handlers[name] || []).forEach((f) => f(...args)), 60);

    function nextQuestion() {
      if (tieBreak && !tbAsked && idx >= questions.length) {
        tbAsked = true;   // one extra tie-break question, then the bot loses
        idx = -1;
        return emit("ReceiveQuestion", { id: 99, text: "Tie-break: how many days are in a leap year?", time: 15, type: 1, options: [] });
      }
      if (idx >= questions.length) return finish();
      const q = questions[idx];
      emit("ReceiveQuestion", { id: q.id, text: q.text, time: q.time, type: q.type, options: q.options });
    }
    function finish() {
      if (finished) return;
      finished = true;
      const rows = [{ userId: "bot-1", username: "Ani", score: 2, isFinished: true }, { userId: me.userId, username: me.username, score, isFinished: true }].sort((a, b) => b.score - a.score);
      setTimeout(() => {
        const top = Math.max(...rows.map((r) => r.score));
        const winners = rows.filter((r) => r.score === top);
        if (winners.length > 1 && !tieBreak) {            // same as FinishQuiz: tie -> NewGameStartedForWinners
          tieBreak = true; finished = false;
          emit("WaitingForOthers");
          emit("NewGameStartedForWinners", { Players: winners.map((w) => ({ Username: w.username, Score: w.score })) });
          return;
        }
        setTimeout(() => emit("WaitingForOthers"), 20);   // real hub order: QuizCompleted first, then WaitingForOthers to the last finisher
        emit("QuizCompleted", { Results: rows.map((r, i) => ({ UserId: r.userId, Username: r.username, Place: i + 1, Score: r.score })), Winner: rows[0].username });
      }, 1500);
    }

    const api = {
      get state() { return state; },
      on(name, fn) { (handlers[name] = handlers[name] || []).push(fn); },
      onclose() {}, onreconnecting() {}, onreconnected() {},
      async start() { await delay(120); state = "Connected"; },
      async stop() { state = "Disconnected"; },
      async invoke(name, arg) {
        await delay(60);
        if (state !== "Connected") throw new Error("Connection is not active.");
        if (name === "JoinGroup") {
          if (!getToken()) throw new Error("Unauthorized");
          group = groups.find((g) => g.GroupId === arg);
          me = getUser();
          if (!group) { emit("JoinGroupFailed", "Quiz group not found."); return; }
          if (new Date(group.StartDate + "Z") > new Date()) { emit("QuizNotStarted", { Message: "The quiz has not started yet.", StartDate: group.StartDate }); return; }
          if (!joined.has(group.GroupId)) { emit("JoinGroupFailed", "You must register for this quiz first."); return; }
          idx = 0; score = 0; finished = false; tieBreak = false; tbAsked = false;
          emit("PlayersUpdated", [{ userId: me.userId, username: me.username }, { userId: "bot-1", username: "Ani" }]);
          emit("JoinGroupSuccessful", { groupId: group.GroupId, quizId: group.QuizId, groupName: group.GroupName, topic: group.Topic, startDate: group.StartDate });
          return;
        }
        if (name === "RequestQuestion") { nextQuestion(); return; }
        if (name === "RequestQuestionForWinners") { nextQuestion(); return; }
        if (name === "SendAndCheckAnswer") {
          if (!arg || finished) return false;
          const q = idx < 0 ? { correct: "366" } : questions[idx];
          const ok = arg !== "Timeout" && q.correct.toLowerCase() === String(arg).toLowerCase();
          if (ok) score++;
          idx = idx < 0 ? questions.length : idx + 1;
          emit("ShowScore", ok, score);
          nextQuestion();
          return true;
        }
      },
    };
    return api;
  }

  return { request, createConnection };
})();
