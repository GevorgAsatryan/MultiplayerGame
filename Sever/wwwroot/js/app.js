(() => {
  "use strict";

  // ---- config --------------------------------------------------------------
  // Same origin as the Sever project.
  //   REST (UserController, no route prefix): POST /Register, POST /Login, GET /Quizzes, POST /JoinQuiz/{quizId}
  //   Hub (QuestionsGame):  /QuestionsGame  -> JoinGroup(quizId), RequestQuestion(), RequestQuestionForWinners(), SendAndCheckAnswer(answer)
  const HUB_URL = "/QuestionsGame";
  const useMock = new URLSearchParams(location.search).has("mock");
  const TYPE_TEXT = 1;            // QuestionType.TextAnswer; MultipleChoice = 0
  const K_TOKEN = "dq_token", K_USER = "dq_user", K_REG = "dq_registered_", K_HELP = "dq_help_seen";
  const T = (k, v) => I18N.t(k, v);
  const TN = (k, n, v) => I18N.tn(k, n, v);
  const FX = window.DuelFx || { sound() {}, confetti() {}, ics() {}, soundOn: false, setSound() {} };

  // ---- helpers -------------------------------------------------------------
  const $ = (id) => document.getElementById(id);
  const screens = ["auth", "quizzes", "lobby", "game", "waiting", "result"];
  let currentScreen = "auth";
  const show = (name) => {
    currentScreen = name;
    screens.forEach((s) => $("screen-" + s).classList.toggle("active", s === name));
  };
  const first = (o, ...keys) => { for (const k of keys) if (o && o[k] !== undefined && o[k] !== null) return o[k]; return undefined; };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const initial = (n) => (n || "?").trim().charAt(0).toUpperCase() || "?";
  const colorOf = (n) => { let h = 0; for (const ch of String(n || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return "c" + (h % 4); };

  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => (t.hidden = true), 4200);
  }
  function setConn(on, key) {
    $("conn").className = "conn " + (on ? "on" : "off");
    I18N.set($("connText"), key);
  }
  function setMsg(id, msg) { const e = $(id); e.textContent = msg || ""; e.hidden = !msg; }

  // The server stores DateTime as UTC wall-clock time and serializes it without a "Z".
  const fromServer = (s) => new Date(/[zZ]$|[+-]\d\d:\d\d$/.test(s) ? s : s + "Z");
  const isSet = (s) => !!s && fromServer(s).getFullYear() > 1900; // 0001-01-01 = never set
  const fmt = (s) => fromServer(s).toLocaleString(I18N.locale(), { dateStyle: "medium", timeStyle: "short" });
  const DAY = { en: "d", hy: "օր", ru: "д" };
  function countdown(ms) {
    let s = Math.max(0, Math.ceil(ms / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400;
    const h = Math.floor(s / 3600); s -= h * 3600;
    const m = Math.floor(s / 60); s -= m * 60;
    const p = (n) => String(n).padStart(2, "0");
    return (d ? d + DAY[I18N.lang] + " " : "") + (h || d ? h + ":" + p(m) + ":" + p(s) : p(m) + ":" + p(s));
  }

  // ---- state ---------------------------------------------------------------
  let token = sessionStorage.getItem(K_TOKEN);
  let user = null;                 // { userId, username, email }
  try { user = JSON.parse(sessionStorage.getItem(K_USER)); } catch (_) { user = null; }
  let quizzes = [];                // normalized /Quizzes result
  let room = null;                 // { groupId, groupName, topic }
  let players = [];                // PlayersUpdated
  let score = null, qNumber = 0, answered = false, lastTimeout = false, selectedBtn = null;
  let answeredCount = 0, streak = 0, inTieBreak = false, lastUpdated = null, lastResult = null;
  let holdUntil = 0, queue = Promise.resolve(), rejoining = false, busy = false;
  let countdownTimer = null, tickTimer = null;
  let connection = null, tieRounds = 0, pendingQuiz = null;
  const tables = new Map();        // element id -> { rows, winnerIds }, re-rendered when the language changes

  // ---- REST ----------------------------------------------------------------
  function errorText(data, res) {
    if (typeof data === "string" && data) return data;
    if (data && typeof data === "object") {
      const m = first(data, "message", "Message");
      if (m) return m;
      const e = first(data, "errors", "Errors");
      const list = e ? (Array.isArray(e) ? e : Object.values(e).flat()) : Array.isArray(data) ? data : Object.values(data).flat();
      const strings = list.filter((x) => typeof x === "string");
      if (strings.length) return strings.join(" ");
    }
    return res.status + " " + res.statusText;
  }
  async function api(method, path, body, auth = true) {
    if (useMock) return window.DuelMock.request(method, path, body, auth ? token : null);
    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth && token) headers.Authorization = "Bearer " + token;
    let res;
    try { res = await fetch(path, { method, headers, cache: "no-store", body: body === undefined ? undefined : JSON.stringify(body) }); }
    catch (_) { throw makeError(T("common.unreachable"), 0); }
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (_) { data = text; }
    if (res.status === 401 && auth) {
      logout();
      setMsg("authError", res.redirected ? T("auth.redirected", { url: res.url }) : T("auth.expired"));
      throw makeError("Unauthorized", 401);
    }
    if (!res.ok) throw makeError(I18N.tm(errorText(data, res)) + " (" + method + " " + path + " → " + res.status + ")", res.status);
    return data;
  }
  function makeError(message, status) { const e = new Error(message); e.status = status; return e; }

  // ---- auth ----------------------------------------------------------------
  function setTab(which) {
    const login = which === "login";
    $("tabLogin").setAttribute("aria-selected", login);
    $("tabRegister").setAttribute("aria-selected", !login);
    $("loginForm").hidden = !login;
    $("registerForm").hidden = login;
    setMsg("authError"); $("authOk").hidden = true;
  }
  $("tabLogin").addEventListener("click", () => setTab("login"));
  $("tabRegister").addEventListener("click", () => setTab("register"));

  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("loginEmail").value.trim(), password = $("loginPassword").value;
    setMsg("authError"); $("authOk").hidden = true;
    if (!email || !password) return setMsg("authError", T("auth.enter"));
    $("loginBtn").disabled = true;
    try {
      const r = await api("POST", "/Login", { Email: email, Password: password }, false);
      token = first(r, "token", "Token");
      user = { userId: first(r, "userId", "UserId"), username: first(r, "username", "Username"), email: first(r, "email", "Email") };
      sessionStorage.setItem(K_TOKEN, token);
      sessionStorage.setItem(K_USER, JSON.stringify(user));
      $("loginPassword").value = "";
      enterApp();
    } catch (err) { setMsg("authError", err.message); }
    finally { $("loginBtn").disabled = false; }
  });

  $("registerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = $("regUsername").value.trim(), email = $("regEmail").value.trim(), password = $("regPassword").value;
    setMsg("authError");
    if (username.length < 3 || username.length > 30) return setMsg("authError", T("auth.unlen"));
    if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg("authError", T("auth.emailbad"));
    if (password.length < 6) return setMsg("authError", T("auth.pwlen"));
    $("registerBtn").disabled = true;
    try {
      await api("POST", "/Register", { Username: username, Email: email, Password: password }, false);
      $("loginEmail").value = email; $("regPassword").value = "";
      setTab("login");
      $("authOk").textContent = T("auth.created"); $("authOk").hidden = false;
      $("loginPassword").focus();
    } catch (err) { setMsg("authError", err.message); }
    finally { $("registerBtn").disabled = false; }
  });

  function enterApp() {
    $("userName").textContent = user ? user.username : "";
    $("userChip").hidden = false;
    $("meName").textContent = user ? user.username : T("g.you");
    $("meAvatar").textContent = initial(user && user.username);
    setConn(false, "conn.idle");
    show("quizzes");
    loadQuizzes();
    startTick();
    let seen = false; try { seen = localStorage.getItem(K_HELP) === "1"; } catch (_) { /* storage off */ }
    if (!seen && !useMock) { try { $("helpDlg").showModal(); localStorage.setItem(K_HELP, "1"); } catch (_) { /* ignore */ } }
  }
  async function logout() {
    token = null; user = null; room = null; busy = false; inTieBreak = false;
    sessionStorage.removeItem(K_TOKEN); sessionStorage.removeItem(K_USER);
    stopTimer(); stopTick();
    await disconnect();
    $("userChip").hidden = true;
    document.body.className = "";
    setConn(false, "conn.offline");
    setTab("login");
    show("auth");
  }
  $("logoutBtn").addEventListener("click", logout);

  // ---- header buttons: sound, help ------------------------------------------
  function renderSound() {
    const b = $("soundBtn");
    b.setAttribute("aria-pressed", String(FX.soundOn));
    b.textContent = FX.soundOn ? "♪" : "×";
    b.dataset.i18nTitle = FX.soundOn ? "sound.on" : "sound.off";
    b.title = T(b.dataset.i18nTitle); b.setAttribute("aria-label", b.title);
  }
  $("soundBtn").addEventListener("click", () => { FX.setSound(!FX.soundOn); renderSound(); });
  $("helpBtn").addEventListener("click", () => $("helpDlg").showModal());
  $("helpClose").addEventListener("click", () => $("helpDlg").close());

  // ---- quiz list -----------------------------------------------------------
  const registeredKey = () => K_REG + (user ? user.userId : "");
  const getRegistered = () => { try { return JSON.parse(localStorage.getItem(registeredKey())) || []; } catch (_) { return []; } };
  const unmarkRegistered = (gid) => { try { localStorage.setItem(registeredKey(), JSON.stringify(getRegistered().filter((x) => x !== gid))); } catch (_) { /* storage off */ } };
  const markRegistered = (gid) => { try { const l = new Set(getRegistered()); l.add(gid); localStorage.setItem(registeredKey(), JSON.stringify([...l])); } catch (_) { /* storage off */ } };

  function renderUpdated() { $("refreshedAt").textContent = lastUpdated ? T("q.updated", { time: lastUpdated.toLocaleTimeString(I18N.locale()) }) : ""; }
  async function loadQuizzes(manual) {
    const box = $("quizList");
    const btn = $("refreshBtn");
    if (manual === true) { btn.disabled = true; I18N.set(btn, "q.refreshing"); }
    try {
      const list = await api("GET", "/Quizzes");
      quizzes = (list || []).map((q) => ({
        groupId: first(q, "groupId", "GroupId"), quizId: first(q, "quizId", "QuizId"), topic: first(q, "topic", "Topic"),
        registrationDate: first(q, "registrationDate", "RegistrationDate"),
        startDate: first(q, "startDate", "StartDate"), endDate: first(q, "endDate", "EndDate"),
      })).sort((a, b) => fromServer(a.startDate) - fromServer(b.startDate));
      renderQuizzes();
      lastUpdated = new Date(); renderUpdated();
      if (manual === true) toast(quizzes.length ? TN("q.upd", quizzes.length) : T("q.upd.none"));
    } catch (err) {
      if (err.status === 401) return;
      if (manual === true) toast(T("q.refreshfail", { msg: err.message }));
      else box.replaceChildren(emptyNote(T("q.loadfail", { msg: err.message })));
    } finally {
      btn.disabled = false; I18N.set(btn, "q.refresh");
    }
  }
  const emptyNote = (text, sub) => {
    const d = document.createElement("div"); d.className = "empty"; d.textContent = text;
    if (sub) { const p = document.createElement("div"); p.style.cssText = "font-size:14px;margin-top:6px"; p.textContent = sub; d.append(p); }
    return d;
  };
  $("refreshBtn").addEventListener("click", () => loadQuizzes(true));

  // A card's state depends on the clock, so cards are built once and refreshed every second.
  const cards = new Map();
  function renderQuizzes() {
    const box = $("quizList");
    box.replaceChildren();
    cards.clear();
    if (!quizzes.length) { box.append(emptyNote(T("q.none"), T("q.none2"))); return; }
    for (const q of quizzes) {
      const el = document.createElement("div"); el.className = "quiz-card";
      const info = document.createElement("div"); info.className = "info";
      const pill = document.createElement("span"); pill.className = "pill";
      const h = document.createElement("h3"); h.textContent = q.topic;
      const when = document.createElement("div"); when.className = "when";
      info.append(pill, h, when);
      const actions = document.createElement("div"); actions.className = "actions";
      const cal = document.createElement("button"); cal.type = "button"; cal.className = "btn small cal"; cal.textContent = "📅";
      cal.addEventListener("click", () => FX.ics(q.topic, fromServer(q.startDate), fromServer(q.endDate), "Duel Quiz"));
      const btn = document.createElement("button"); btn.type = "button"; btn.className = "btn small sun";
      btn.addEventListener("click", () => onCardAction(q));
      actions.append(cal, btn);
      el.append(info, actions);
      box.append(el);
      cards.set(q.groupId, { q, pill, when, btn, cal });
    }
    updateCards();
  }
  function cardState(q) {
    const now = Date.now();
    const reg = isSet(q.registrationDate) ? fromServer(q.registrationDate).getTime() : 0;
    const start = fromServer(q.startDate).getTime(), end = fromServer(q.endDate).getTime();
    const registered = getRegistered().includes(q.groupId);
    if (now >= end) return { pill: T("q.pill.ended"), cls: "closed", when: T("q.when.ended", { date: fmt(q.endDate) }), label: T("q.btn.ended"), action: null, upcoming: false };
    if (now < reg) return { pill: T("q.pill.soon"), cls: "soon", when: T("q.when.soon", { reg: fmt(q.registrationDate), cd: countdown(reg - now), start: fmt(q.startDate) }), label: T("q.btn.notopen"), action: null, upcoming: true };
    if (now < start) {
      return registered
        ? { pill: T("q.pill.reg"), cls: "reg", when: T("q.when.upcoming", { start: fmt(q.startDate), cd: countdown(start - now) }), label: T("q.btn.wait"), action: null, upcoming: true }
        : { pill: T("q.pill.open"), cls: "soon", when: T("q.when.upcoming", { start: fmt(q.startDate), cd: countdown(start - now) }), label: T("q.btn.register"), action: "register", upcoming: true };
    }
    return { pill: T("q.pill.live"), cls: "live", when: T("q.when.live", { start: fmt(q.startDate), cd: countdown(end - now) }), label: registered ? T("q.btn.play") : T("q.btn.register"), action: registered ? "play" : "register", upcoming: false };
  }
  function updateCards() {
    for (const c of cards.values()) {
      const s = cardState(c.q);
      c.pill.textContent = s.pill; c.pill.className = "pill " + s.cls;
      c.when.textContent = s.when; c.when.style.whiteSpace = "pre-line";
      c.btn.textContent = s.label; c.btn.disabled = !s.action || busy;
      c.btn.dataset.action = s.action || "";
      c.cal.hidden = !s.upcoming; c.cal.title = T("q.cal.tip"); c.cal.setAttribute("aria-label", T("q.cal"));
    }
  }
  function startTick() { stopTick(); tickTimer = setInterval(() => { if (currentScreen === "quizzes") updateCards(); }, 1000); }
  function stopTick() { clearInterval(tickTimer); tickTimer = null; }

  async function onCardAction(q) {
    const s = cardState(q);
    if (!s.action || busy) return;
    busy = true; updateCards(); FX.sound("click");
    try {
      if (s.action === "register") {
        // Register -> UserController.JoinQuiz: adds the user as a member of the quiz.
        await api("POST", "/JoinQuiz/" + q.groupId);
        markRegistered(q.groupId);
        toast(Date.now() >= fromServer(q.startDate).getTime() ? T("q.registered.live", { topic: q.topic }) : T("q.registered.later", { topic: q.topic, start: fmt(q.startDate) }));
        FX.sound("good");
        busy = false; updateCards();
        return;
      }
      // Play -> hub JoinGroup (the server checks that the user registered and that the quiz has started).
      await enterRoom(q);
    } catch (err) {
      if (err.status !== 401) toast(err.message);
      busy = false; updateCards();
    }
  }

  // ---- hub connection ------------------------------------------------------
  function buildConnection() {
    const c = useMock
      ? window.DuelMock.createConnection(() => token, () => user)
      : new signalR.HubConnectionBuilder().withUrl(HUB_URL, { accessTokenFactory: () => token }).withAutomaticReconnect().build();

    c.on("JoinGroupFailed", (msg) => {
      toast(msg ? I18N.tm(msg) : T("h.joinfail"));
      if (/register/i.test(msg || "") && room == null && pendingQuiz != null) unmarkRegistered(pendingQuiz);   // the server has no record: show Register again
      leaveToList(false);
    });
    c.on("QuizNotStarted", (info) => {
      const when = info && first(info, "startDate", "StartDate");
      toast(T("h.notstarted") + (when ? " " + T("h.startsat", { date: fmt(when) }) : ""));
      leaveToList(false);
    });
    c.on("PlayersUpdated", (list) => { players = (list || []).map((p) => ({ userId: first(p, "userId", "UserId"), username: first(p, "username", "Username") })); renderPlayers(); });
    c.on("JoinGroupSuccessful", (info) => {
      room = { groupId: first(info, "groupId", "GroupId"), groupName: first(info, "groupName", "GroupName"), topic: first(info, "topic", "Topic") };
      if (rejoining) { rejoining = false; return; }
      score = null; qNumber = 0; answered = false; answeredCount = 0; streak = 0; inTieBreak = false; lastResult = null;
      renderStreak();
      I18N.set($("lobbyRoom"), "lobby.room", { name: room.groupName });
      $("lobbyTopic").textContent = room.topic;
      $("gameTopic").textContent = room.topic;
      $("meScore").textContent = "–";
      $("startBtn").disabled = false;
      renderPlayers();
      show("lobby");
      FX.sound("click");
      busy = false;
    });
    c.on("ReceiveQuestion", (q) => { tieRounds = 0; queue = queue.catch(() => {}).then(() => showQuestion(q)).catch(() => {}); });
    c.on("ShowScore", (correct, newScore) => {
      score = newScore; answeredCount++;
      $("meScore").textContent = score;
      streak = correct ? streak + 1 : 0; renderStreak();
      const fb = $("feedback");
      fb.className = "feedback " + (correct ? "good" : "bad");
      I18N.set(fb, correct ? "g.good" : lastTimeout ? "g.timeup" : "g.bad");
      if (selectedBtn) selectedBtn.classList.add(correct ? "good" : "bad");
      FX.sound(correct ? "good" : "bad");
      holdUntil = Date.now() + 900;                       // let the player see the result before the next question
    });
    c.on("QuestionError", (msg) => toast(msg ? I18N.tm(msg) : T("h.qerror")));
    c.on("Warning", (msg) => toast(I18N.tm(msg)));
    c.on("ResultsUpdated", (rows) => { renderStandings($("liveTable"), normResults(rows)); });
    c.on("WaitingForOthers", () => {
      queue = queue.catch(() => {}).then(async () => {
        const wait = holdUntil - Date.now(); if (wait > 0) await sleep(wait);
        if (currentScreen === "result") return;          // the last player to finish gets QuizCompleted first, then this
        stopTimer();
        I18N.set($("waitScoreText"), "w.score", { n: score == null ? 0 : score });
        I18N.set($("waitTitle"), "w.done");
        I18N.set($("waitMsg"), "w.waiting");
        show("waiting");
        FX.sound("done");
      });
    });
    // Tie at the top: the server resets IsFinished for the tied players only (FinishQuiz in QuestionsGame).
    c.on("NewGameStartedForWinners", (info) => {
      tieRounds++;
      queue = queue.catch(() => {}).then(async () => {
        const wait = holdUntil - Date.now(); if (wait > 0) await sleep(wait);
        stopTimer();
        const tied = (first(info, "players", "Players") || []).map((p) => ({ username: first(p, "username", "Username"), score: Number(first(p, "score", "Score")) || 0 }));
        const mine = tied.some((p) => user && p.username === user.username);
        const names = tied.map((p) => p.username).join(", ");
        I18N.set($("waitScoreText"), "w.score", { n: score == null ? 0 : score });
        $("liveTable").replaceChildren(); tables.delete("liveTable");
        if (mine) {
          inTieBreak = true;
          const others = tied.filter((p) => p.username !== user.username).map((p) => p.username).join(", ");
          I18N.set($("waitTitle"), "w.tie");
          I18N.set($("waitMsg"), "w.tiewith", { names: others || T("w.another") });
          show("waiting");
          FX.sound("tie");
          await sleep(2200);                                   // let the player read the message
          if (tieRounds > 3) {                                  // the server keeps declaring a tie without sending a question
            I18N.set($("waitTitle"), "w.stilltied");
            I18N.set($("waitMsg"), "w.noq");
            return;
          }
          try { await connection.invoke("RequestQuestionForWinners"); } catch (_) { toast(T("w.tiefail")); }
        } else {
          I18N.set($("waitTitle"), "w.tiebreak");
          I18N.set($("waitMsg"), "w.tiebreakothers", { names });
          show("waiting");
        }
      });
    });
    c.on("QuizCompleted", (res) => { queue = queue.catch(() => {}).then(async () => { const wait = holdUntil - Date.now(); if (wait > 0) await sleep(wait); try { finish(res); } catch (e) { console.error("finish failed", e, res); toast(String(e && e.message || e)); } }); });

    c.onclose && c.onclose(() => {
      setConn(false, "conn.idle");
      if (["lobby", "game", "waiting"].includes(currentScreen)) { toast(T("conn.lost")); leaveToList(false); }
    });
    c.onreconnecting && c.onreconnecting(() => setConn(false, "conn.re"));
    c.onreconnected && c.onreconnected(async () => {
      setConn(true, "conn.on");
      // The server keys players by connection id, so re-join the room on the new connection.
      if (!room) return;
      try {
        rejoining = true;
        await connection.invoke("JoinGroup", room.groupId);
        if (currentScreen === "game" && answered) await connection.invoke(inTieBreak ? "RequestQuestionForWinners" : "RequestQuestion");
      } catch (err) { rejoining = false; toast(T("h.rejoinfail", { msg: err.message })); leaveToList(false); }
    });
    return c;
  }
  async function ensureConnection() {
    if (!connection) connection = buildConnection();
    if (connection.state !== "Connected") await connection.start();
    setConn(true, "conn.on");
  }
  async function disconnect() {
    const c = connection; connection = null;
    if (c) { try { await c.stop(); } catch (_) { /* already closed */ } }
  }
  async function leaveToList(reload) {
    stopTimer(); busy = false; room = null; rejoining = false; inTieBreak = false;
    await disconnect();
    setConn(false, "conn.idle");
    document.body.className = "";
    show("quizzes");
    if (reload !== false) loadQuizzes(); else updateCards();
  }

  async function enterRoom(q) {
    try {
      pendingQuiz = q.groupId;
      await ensureConnection();
      await connection.invoke("JoinGroup", q.groupId);   // replies with JoinGroupSuccessful / JoinGroupFailed / QuizNotStarted
    } catch (err) {
      toast(T("h.couldnotjoin", { msg: err.message }));
      await disconnect(); setConn(false, "conn.idle");
      busy = false; updateCards();
    }
  }

  // ---- lobby ---------------------------------------------------------------
  function renderPlayers() {
    const box = $("playerList"); box.replaceChildren();
    for (const p of players) {
      const chip = document.createElement("div"); chip.className = "pchip" + (user && p.userId === user.userId ? " me" : "");
      const av = document.createElement("div"); av.className = "avatar " + colorOf(p.username); av.textContent = initial(p.username);
      const name = document.createElement("span"); name.textContent = p.username;
      chip.append(av, name); box.append(chip);
    }
    $("lobbySub").textContent = players.length > 1 ? TN("lobby.many", players.length) : T("lobby.first");
  }
  $("leaveBtn").addEventListener("click", () => leaveToList(true));
  async function startQuiz() {
    if ($("startBtn").disabled || currentScreen !== "lobby") return;
    $("startBtn").disabled = true; FX.sound("click");
    try { await connection.invoke("RequestQuestion"); }
    catch (err) { toast(T("lobby.startfail", { msg: err.message })); $("startBtn").disabled = false; }
  }
  $("startBtn").addEventListener("click", startQuiz);

  // ---- question ------------------------------------------------------------
  function startTimer(seconds, onEnd) {
    stopTimer();
    const bar = $("timerBar"), box = $("timer"), txt = $("timerText");
    let left = seconds;
    box.classList.remove("low");
    bar.style.transition = "none"; bar.style.transform = "scaleX(1)";
    txt.textContent = left;
    void bar.getBoundingClientRect();
    bar.style.transition = "";
    countdownTimer = setInterval(() => {
      left--;
      txt.textContent = Math.max(left, 0);
      bar.style.transform = "scaleX(" + Math.max(left, 0) / seconds + ")";
      box.classList.toggle("low", left <= 5);
      if (left > 0 && left <= 5) FX.sound("tick");
      if (left <= 0) { stopTimer(); onEnd(); }
    }, 1000);
  }
  function stopTimer() { clearInterval(countdownTimer); countdownTimer = null; }
  function renderStreak() {
    const s = $("streak");
    s.hidden = streak < 2;
    if (streak >= 2) s.textContent = TN("g.streak", streak);
  }

  async function showQuestion(raw) {
    const q = {
      id: first(raw, "id", "Id"), text: first(raw, "text", "Text"), time: Number(first(raw, "time", "Time")) || 15,
      type: Number(first(raw, "type", "Type")), options: first(raw, "options", "Options") || [],
    };
    const wait = holdUntil - Date.now();
    if (wait > 0) await sleep(wait);
    qNumber++; answered = false; lastTimeout = false; selectedBtn = null;
    document.body.className = "";
    I18N.set($("qNumber"), "g.qn", { n: qNumber });
    $("tieBadge").hidden = !inTieBreak;
    $("questionText").textContent = q.text;
    const fb = $("feedback"); fb.className = "feedback"; fb.textContent = ""; delete fb.dataset.i18n; delete fb.dataset.i18nVars;

    const box = $("options"); box.replaceChildren();
    const form = $("textForm");
    if (q.type === TYPE_TEXT) {
      box.hidden = true; form.hidden = false; $("keyHint").hidden = true;
      $("textAnswer").value = ""; $("textAnswer").disabled = false; $("textSubmit").disabled = false;
    } else {
      form.hidden = true; box.hidden = false; $("keyHint").hidden = false;
      q.options.forEach((text, i) => {
        const letter = String.fromCharCode(65 + i);
        const b = document.createElement("button");
        b.className = "opt"; b.type = "button";
        if (i < 4) b.dataset.letter = letter;
        b.dataset.index = i;
        const key = document.createElement("span"); key.className = "key"; key.textContent = letter;
        const label = document.createElement("span"); label.className = "label"; label.textContent = text;
        b.append(key, label);
        b.addEventListener("click", () => submit(text, b));   // the server compares the option TEXT with Question.Correct
        box.append(b);
      });
    }
    show("game");
    if (q.type === TYPE_TEXT) $("textAnswer").focus();
    startTimer(q.time, () => submit("Timeout", null));
  }

  async function submit(answer, btn) {
    if (answered) return;
    answered = true; lastTimeout = answer === "Timeout"; selectedBtn = btn;
    stopTimer();
    document.querySelectorAll(".opt").forEach((o) => (o.disabled = true));
    $("textAnswer").disabled = true; $("textSubmit").disabled = true;
    if (btn) btn.classList.add("selected");
    const fb = $("feedback");
    fb.className = "feedback" + (lastTimeout ? " bad" : ""); I18N.set(fb, lastTimeout ? "g.timeup" : "g.sent");
    try {
      await connection.invoke("SendAndCheckAnswer", answer);   // the server then sends ShowScore and the next question
    } catch (err) {
      toast(T("g.sendfail", { msg: err.message }));
      answered = false;                                        // allow another try
      document.querySelectorAll(".opt").forEach((o) => (o.disabled = false));
      $("textAnswer").disabled = false; $("textSubmit").disabled = false;
    }
  }
  $("textForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = $("textAnswer").value.trim();
    if (!v) return $("textAnswer").focus();
    submit(v, null);
  });
  // Press A–D (or 1–4) to pick an option; Enter starts the quiz from the lobby
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === "INPUT" || (e.target.tagName === "BUTTON" && e.key === "Enter")) return;
    if (currentScreen === "lobby" && e.key === "Enter") return startQuiz();
    if (currentScreen !== "game" || answered) return;
    const k = e.key.toUpperCase();
    const idx = /^[1-9]$/.test(k) ? Number(k) - 1 : k.length === 1 && k >= "A" && k <= "Z" ? k.charCodeAt(0) - 65 : -1;
    const b = document.querySelector('.opt[data-index="' + idx + '"]');
    if (b && !b.disabled) b.click();
  });

  // ---- results -------------------------------------------------------------
  const normResults = (rows) => (rows || []).map((r) => ({
    userId: first(r, "userId", "UserId"), username: first(r, "username", "Username"),
    score: Number(first(r, "score", "Score")) || 0, place: first(r, "place", "Place"),
    finished: first(r, "isFinished", "IsFinished") === undefined ? undefined : !!first(r, "isFinished", "IsFinished"),
  }));
  function renderStandings(el, rows, winnerIds) {
    tables.set(el.id, { rows, winnerIds });
    el.replaceChildren();
    if (!rows.length) return;
    const t = document.createElement("table"); t.className = "standings";
    const head = document.createElement("thead"), hr = document.createElement("tr");
    for (const [txt, right] of [["#", false], [T("r.th.player"), false], [T("r.th.correct"), true]]) {
      const th = document.createElement("th"); th.textContent = txt; if (right) th.style.textAlign = "right"; hr.append(th);
    }
    head.append(hr); t.append(head);
    const tb = document.createElement("tbody");
    const sorted = [...rows].sort((a, b) => b.score - a.score);
    sorted.forEach((r) => {
      const rank = 1 + sorted.filter((x) => x.score > r.score).length;
      const tr = document.createElement("tr");
      if (user && r.userId === user.userId) tr.className = "me";
      if (winnerIds && winnerIds.has(r.userId)) tr.className += " win";
      const a = document.createElement("td"); a.textContent = rank === 1 && winnerIds && winnerIds.has(r.userId) ? "🥇" : rank;
      const b = document.createElement("td"); b.textContent = r.username + (r.finished === false ? " " + T("r.playing") : "");
      const c = document.createElement("td"); c.textContent = r.score;
      tr.append(a, b, c); tb.append(tr);
    });
    t.append(tb); el.append(t);
  }
  function finish(res) {
    console.log("QuizCompleted", res);
    stopTimer(); inTieBreak = false;
    const results = normResults(first(res, "results", "Results"));
    // Server sends either Winner (a username, single winner) or Winners (a list); accept both.
    const winnerName = first(res, "winner", "Winner");
    const winners = typeof winnerName === "string"
      ? results.filter((r) => r.username === winnerName)
      : normResults(first(res, "winners", "Winners"));
    const winnerIds = new Set(winners.map((w) => w.userId));
    const me = results.find((r) => user && r.userId === user.userId);
    const iWon = !!me && winnerIds.has(me.userId);
    const myScore = me ? me.score : score || 0;
    const rank = 1 + results.filter((r) => r.score > myScore).length;
    lastResult = { results, winners, winnerIds, iWon, myScore, rank, topic: room ? room.topic : "" };
    show("result");                                       // show the screen first so a rendering problem can never hide it
    try { renderResult(); } catch (e) { console.error("renderResult failed", e); }
    if (iWon && results.length > 1) { FX.sound("win"); FX.confetti(); } else FX.sound("done");
  }
  function renderResult() {
    const L = lastResult; if (!L) return;
    const { results, winners, winnerIds, iWon, myScore, rank } = L;
    document.body.className = iWon && results.length > 1 ? "win" : "";
    $("resultIcon").textContent = iWon ? "🏆" : "🎯";
    $("resultTitle").textContent = results.length < 2 ? T("r.complete") : iWon ? (winners.length > 1 ? T("r.tie") : T("r.won")) : T("r.finished", { n: rank });
    const names = (list) => list.map((w) => w.username).join(", ");
    $("resultSub").textContent = results.length < 2 ? T("r.nice")
      : winners.length > 1 && iWon ? T("r.shared", { names: names(winners.filter((w) => w.userId !== user.userId)) })
      : iWon ? T("r.highest") : T("r.winner", { names: names(winners) });
    $("finalScore").textContent = myScore;
    $("finalScoreText").textContent = TN("r.correct", myScore).replace(/^\d+\s*/, "");
    $("accuracy").textContent = answeredCount > 0 ? T("r.accuracy", { c: myScore, t: answeredCount, p: Math.round((myScore / answeredCount) * 100) }) : "";
    renderStandings($("finalTable"), results, winnerIds);
  }
  async function copyResult() {
    const L = lastResult; if (!L) return;
    const text = T("r.share", { score: L.myScore, topic: L.topic || "", rank: L.results.length > 1 ? T("r.sharerank", { n: L.rank }) : "" }) + " " + location.origin;
    try { await navigator.clipboard.writeText(text); }
    catch (_) { const ta = document.createElement("textarea"); ta.value = text; document.body.append(ta); ta.select(); try { document.execCommand("copy"); } catch (e2) { /* ignore */ } ta.remove(); }
    toast(T("r.copied"));
  }
  $("copyBtn").addEventListener("click", copyResult);
  $("backBtn").addEventListener("click", () => leaveToList(true));

  // ---- language change: refresh everything that was built from text -------------
  I18N.onChange(() => {
    renderSound(); renderUpdated(); updateCards(); renderPlayers(); renderStreak();
    if (lastUpdated && !quizzes.length) renderQuizzes();
    if (room) I18N.set($("lobbyRoom"), "lobby.room", { name: room.groupName });
    for (const [id, tb] of tables) { if (id !== "finalTable") renderStandings($(id), tb.rows, tb.winnerIds); }
    if (currentScreen === "result") renderResult();
  });

  // ---- start ---------------------------------------------------------------
  setTab("login");
  renderSound();
  I18N.set($("waitScoreText"), "w.score", { n: 0 });
  I18N.set($("qNumber"), "g.qn", { n: 1 });
  if (useMock) { toast(T("common.mock")); }
  if (token && user) enterApp();
})();
