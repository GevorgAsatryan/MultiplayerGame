(() => {
  "use strict";

  // ---- config --------------------------------------------------------------
  // Same origin as the Sever project (AdminController, route: /Admin/...).
  const API_BASE = "";
  const useMock = new URLSearchParams(location.search).has("mock");
  // QuestionType enum on the server: MultipleChoice = 0, TextAnswer = 1.
  // ASP.NET Core serializes enums as numbers by default, so numbers are used both ways.
  const MULTIPLE_CHOICE = 0, TEXT_ANSWER = 1;
  const KEY_TOKEN = "dq_admin_token", KEY_USER = "dq_admin_user", KEY_QUIZZES = "dq_admin_quizzes";
  const T = (k, v) => I18N.t(k, v);
  const TN = (k, n, v) => I18N.tn(k, n, v);

  // ---- helpers -------------------------------------------------------------
  const $ = (id) => document.getElementById(id);
  const screens = ["login", "register", "quizzes", "quiz"];
  let currentScreen = "login";
  const show = (name) => { currentScreen = name; screens.forEach((s) => $("screen-" + s).classList.toggle("active", s === name)); if (name !== "quiz") stopLive(); };
  const first = (o, ...keys) => { for (const k of keys) if (o && o[k] !== undefined && o[k] !== null) return o[k]; return undefined; };

  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => (t.hidden = true), 4500);
  }
  let connKey = "a.signedout";
  function setConn(on, key, raw) {
    $("conn").className = "conn " + (on ? "on" : "off");
    connKey = raw ? null : key;
    if (raw) { delete $("connText").dataset.i18n; $("connText").textContent = raw; } else I18N.set($("connText"), key);
  }
  function setError(id, msg) {
    const e = $(id);
    e.textContent = msg || "";
    e.hidden = !msg;
  }
  const pad = (n) => String(n).padStart(2, "0");
  const toLocalInput = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());

  // The server stores DateTime as UTC wall-clock time and serializes it WITHOUT a "Z"
  // (QuestionsGame compares EndDate with DateTime.UtcNow), so treat it as UTC when reading.
  function fromServer(s) {
    if (s instanceof Date) return s;
    return new Date(/[zZ]$|[+-]\d\d:\d\d$/.test(s) ? s : s + "Z");
  }
  const fmt = (s) => fromServer(s).toLocaleString(I18N.locale(), { dateStyle: "medium", timeStyle: "short" });
  // A DateTime the server never set comes back as 0001-01-01.
  const isSet = (s) => !!s && fromServer(s).getFullYear() > 1900;

  // ---- state ---------------------------------------------------------------
  let token = sessionStorage.getItem(KEY_TOKEN);
  let userEmail = sessionStorage.getItem(KEY_USER);
  let quiz = null;            // currently open quiz
  let editingQuiz = false;    // quiz dialog: edit vs create
  let editingQuestion = null; // question dialog: question being edited, or null
  let filter = "all";         // question filter: all | regular | extra
  let results = null;         // last normalized results of the open quiz
  let resultsAt = null, resultsErr = null, liveTimer = null, resultsLoading = false;
  const openPlayers = new Set(); // userIds whose answer list is expanded

  const known = () => { try { return JSON.parse(localStorage.getItem(KEY_QUIZZES)) || []; } catch (_) { return []; } };
  const saveKnown = (list) => { try { localStorage.setItem(KEY_QUIZZES, JSON.stringify(list)); } catch (_) { /* storage unavailable */ } };
  function remember(q) {
    const list = known().filter((x) => x.id !== q.id);
    list.push({ id: q.id, topic: q.topic, registrationDate: q.registrationDate, startDate: q.startDate, endDate: q.endDate });
    list.sort((a, b) => a.id - b.id);
    saveKnown(list);
  }
  const forget = (id) => saveKnown(known().filter((x) => x.id !== id));

  // upcoming / registration open / live / ended, from the clock
  function statusOf(q) {
    const now = Date.now();
    const start = fromServer(q.startDate).getTime(), end = fromServer(q.endDate).getTime();
    const reg = isSet(q.registrationDate) ? fromServer(q.registrationDate).getTime() : 0;
    if (now >= end) return ["ended", "closed"];
    if (now >= start) return ["live", "live"];
    if (now >= reg) return ["reg", "reg"];
    return ["upcoming", "soon"];
  }
  const isEnded = (q) => !!q && statusOf(q)[0] === "ended";
  function statusPill(el, q) {
    const [key, cls] = statusOf(q);
    el.className = "pill " + cls;
    el.textContent = T("a.st." + key);
  }

  // ---- server calls --------------------------------------------------------
  async function api(method, path, opts) {
    const { query, body, auth = true } = opts || {};
    if (useMock) return mockApi(method, path, query, body);

    let url = API_BASE + path;
    if (query) url += "?" + new URLSearchParams(query).toString();
    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth && token) headers.Authorization = "Bearer " + token;

    let res;
    try {
      res = await fetch(url, { method, headers, cache: "no-store", body: body === undefined ? undefined : JSON.stringify(body) });
    } catch (_) {
      throw makeError(T("common.unreachable"), 0);
    }
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (_) { data = text; }

    if (res.status === 401 && auth) {
      logout();
      // A redirect (http -> https) makes the browser drop the Authorization header, which also ends in 401.
      const why = res.redirected ? T("a.redirected", { url: res.url }) : T("a.relogin");
      $("loginError").textContent = why; $("loginError").hidden = false;
      throw makeError(why, 401);
    }
    if (res.status === 403) throw makeError(T("a.notadmin"), 403);
    if (!res.ok) {
      let msg = res.status + " " + res.statusText;
      if (Array.isArray(data)) msg = data.join(" ");                    // Identity errors (Register)
      else if (data && typeof data === "object" && first(data, "message", "Message")) msg = first(data, "message", "Message");
      else if (data && data.errors) msg = Object.values(data.errors).flat().join(" "); // [ApiController] validation
      else if (typeof data === "string" && data) msg = data;
      throw makeError(I18N.tm(msg), res.status);
    }
    return data;
  }
  function makeError(message, status) { const e = new Error(message); e.status = status; return e; }

  // Quiz as returned by GET /Admin/Quizzes/{id}; Question.Options is the computed list of option texts.
  function normQuiz(o) {
    return {
      id: first(o, "id", "Id"),
      topic: first(o, "topic", "Topic"),
      registrationDate: first(o, "registrationDate", "RegistrationDate"),
      startDate: first(o, "startDate", "StartDate"),
      endDate: first(o, "endDate", "EndDate"),
      questions: (first(o, "questions", "Questions") || []).map((q) => ({
        id: first(q, "id", "Id"),
        text: first(q, "text", "Text"),
        type: Number(first(q, "type", "Type")),
        correct: first(q, "correct", "Correct"),
        time: first(q, "time", "Time"),
        options: first(q, "options", "Options") || [],
        isAdditional: first(q, "isAdditional", "IsAdditional") === true,
      })),
    };
  }

  // GET Admin/quizzes/{id}/results -> { QuizId, Topic, Results:[{UserId, Username, Score, TotalAnswered, CorrectAnswers,
  //   IncorrectAnswers, Timeouts, Answers:[{QuestionId, Question, Answer, IsCorrect, IsTimeout, SubmittedAt}]}] }
  function normResults(o) {
    const rows = (first(o, "results", "Results") || []).map((r) => {
      const answers = (first(r, "answers", "Answers") || []).map((a) => ({
        questionId: first(a, "questionId", "QuestionId"), question: first(a, "question", "Question") || "",
        answer: first(a, "answer", "Answer") || "", isCorrect: !!first(a, "isCorrect", "IsCorrect"),
        isTimeout: !!first(a, "isTimeout", "IsTimeout"), submittedAt: first(a, "submittedAt", "SubmittedAt"),
      }));
      const correct = first(r, "correctAnswers", "CorrectAnswers");
      const total = first(r, "totalAnswered", "TotalAnswered");
      return {
        userId: first(r, "userId", "UserId"), username: first(r, "username", "Username") || "?",
        score: Number(first(r, "score", "Score")) || 0,
        total: total !== undefined ? Number(total) : answers.length,
        correct: correct !== undefined ? Number(correct) : answers.filter((a) => a.isCorrect).length,
        wrong: Number(first(r, "incorrectAnswers", "IncorrectAnswers")) || 0,
        timeouts: Number(first(r, "timeouts", "Timeouts")) || 0,
        answers,
      };
    });
    rows.sort((a, b) => b.score - a.score);
    return { quizId: first(o, "quizId", "QuizId"), topic: first(o, "topic", "Topic"), rows };
  }

  // ---- auth ----------------------------------------------------------------
  function enter() {
    setConn(true, "a.signedin", userEmail || null);
    $("logoutBtn").hidden = false;
    renderQuizList();
    show("quizzes");
  }
  function logout() {
    token = null; userEmail = null; quiz = null; results = null;
    sessionStorage.removeItem(KEY_TOKEN);
    sessionStorage.removeItem(KEY_USER);
    setConn(false, "a.signedout");
    $("logoutBtn").hidden = true;
    show("login");
  }
  $("logoutBtn").addEventListener("click", logout);
  $("toRegister").addEventListener("click", () => { setError("registerError"); show("register"); });
  $("toLogin").addEventListener("click", () => show("login"));

  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("loginEmail").value.trim(), password = $("loginPassword").value;
    if (!email || !password) return;
    setError("loginError"); $("loginOk").hidden = true;
    $("loginBtn").disabled = true;
    try {
      // The controller's Login/Register actions read their model from the query string.
      const r = await api("GET", "/Admin/Login", { query: { Email: email, Password: password }, auth: false });
      token = first(r, "token", "Token");
      userEmail = email;
      sessionStorage.setItem(KEY_TOKEN, token);
      sessionStorage.setItem(KEY_USER, email);
      $("loginPassword").value = "";
      enter();
    } catch (err) {
      setError("loginError", err.status === 401 ? T("a.badcreds") : err.message);
    } finally { $("loginBtn").disabled = false; }
  });

  $("registerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = $("regUsername").value.trim(), email = $("regEmail").value.trim(), password = $("regPassword").value;
    if (!username || !email || !password) return;
    setError("registerError");
    $("registerBtn").disabled = true;
    try {
      await api("GET", "/Admin/Register", { query: { Username: username, Email: email, Password: password }, auth: false });
      $("loginEmail").value = email;
      $("regPassword").value = "";
      show("login");
      I18N.set($("loginOk"), "a.admincreated");
      $("loginOk").hidden = false;
    } catch (err) { setError("registerError", err.message); }
    finally { $("registerBtn").disabled = false; }
  });

  // ---- quiz list -----------------------------------------------------------
  function renderQuizList() {
    const box = $("quizList");
    box.replaceChildren();
    const list = known();
    if (!list.length) {
      const d = document.createElement("div");
      d.className = "empty";
      d.textContent = T("a.empty");
      box.append(d);
      $("gettingStarted").open = true;
      return;
    }
    $("gettingStarted").open = false;
    for (const q of list) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "quiz-row";
      const id = document.createElement("span"); id.className = "qid"; id.textContent = "#" + q.id;
      const t = document.createElement("span"); t.className = "qtitle"; t.textContent = q.topic;
      const pill = document.createElement("span"); statusPill(pill, q);
      const d = document.createElement("span"); d.className = "qdates"; d.textContent = T("a.ends", { date: fmt(q.endDate) });
      b.append(id, t, pill, d);
      b.addEventListener("click", () => openQuiz(q.id));
      box.append(b);
    }
  }

  async function openQuiz(id) {
    try {
      const changed = !quiz || quiz.id !== Number(id);
      quiz = normQuiz(await api("GET", "/Admin/Quizzes/" + encodeURIComponent(id)));
      if (changed) { setTab("q"); results = null; resultsErr = null; openPlayers.clear(); filter = "all"; syncFilter(); }
      remember(quiz);
      renderQuiz();
      show("quiz");
      if (changed) loadResults(); else renderResults();
    } catch (err) {
      if (err.status === 404) { forget(Number(id)); renderQuizList(); }
      toast(err.message);
    }
  }

  $("openBtn").addEventListener("click", () => { const v = $("openId").value; if (v) openQuiz(v); });
  $("openId").addEventListener("keydown", (e) => { if (e.key === "Enter") $("openBtn").click(); });
  $("backBtn").addEventListener("click", () => { quiz = null; renderQuizList(); show("quizzes"); });

  $("scanBtn").addEventListener("click", async () => {
    const btn = $("scanBtn");
    btn.disabled = true; I18N.set(btn, "a.finding");
    let found = 0;
    for (let id = 1; id <= 60; id++) {
      try { remember(normQuiz(await api("GET", "/Admin/Quizzes/" + id))); found++; }
      catch (err) { if (err.status !== 404) { toast(err.message); break; } }
    }
    btn.disabled = false; I18N.set(btn, "a.find");
    renderQuizList();
    toast(TN("a.found", found));
  });

  // ---- quiz detail ---------------------------------------------------------
  function setTab(which) {
    $("qPanel").hidden = which !== "q";
    $("resultsCard").hidden = which !== "r";
    $("tabQ").classList.toggle("on", which === "q");
    $("tabR").classList.toggle("on", which === "r");
    $("tabQ").setAttribute("aria-selected", which === "q"); $("tabR").setAttribute("aria-selected", which === "r");
    if (which === "r") loadResults();
    else { stopLive(); $("resLive").checked = false; }
  }
  $("tabQ").addEventListener("click", () => setTab("q"));
  $("tabR").addEventListener("click", () => setTab("r"));
  function renderQuiz() {
    if (!quiz) return;
    $("quizTopic").textContent = quiz.topic;
    $("quizMeta").textContent = T("a.meta.quiz", { id: quiz.id }) + " · " +
      (isSet(quiz.registrationDate) ? T("a.meta.reg", { date: fmt(quiz.registrationDate) }) + " · " : "") +
      fmt(quiz.startDate) + " → " + fmt(quiz.endDate);
    statusPill($("quizStatus"), quiz);
    const locked = isEnded(quiz);                       // an ended quiz is read-only (the results stay visible)
    $("lockNote").hidden = !locked;
    ["editQuizBtn", "deleteQuizBtn", "addQuestionBtn"].forEach((id) => { $(id).hidden = locked; });
    const n = quiz.questions.length;
    const extras = quiz.questions.filter((q) => q.isAdditional).length;
    $("qCount").textContent = TN("a.q.count", n) + (extras ? " · " + T("a.q.extra", { n: extras }) : "");
    $("qFilter").hidden = !extras;      // the filter only matters when additional questions exist
    if (!extras && filter !== "all") { filter = "all"; syncFilter(); }

    const box = $("questionList");
    box.replaceChildren();
    if (!n) {
      const d = document.createElement("div");
      d.className = "empty"; d.textContent = T("a.noq");
      box.append(d);
      return;
    }
    quiz.questions.forEach((q, i) => {
      if (filter === "regular" && q.isAdditional) return;
      if (filter === "extra" && !q.isAdditional) return;
      box.append(questionCard(q, i));
    });
  }
  function syncFilter() { document.querySelectorAll("#qFilter .chip").forEach((c) => c.classList.toggle("on", c.dataset.filter === filter)); }
  document.querySelectorAll("#qFilter .chip").forEach((c) => c.addEventListener("click", () => { filter = c.dataset.filter; syncFilter(); renderQuiz(); }));

  function questionCard(q, index) {
    const card = document.createElement("div");
    card.className = "qcard";

    const top = document.createElement("div"); top.className = "qcard-top";
    const text = document.createElement("div"); text.className = "qtext"; text.textContent = (index + 1) + ". " + q.text;
    const actions = document.createElement("div"); actions.className = "actions";
    const edit = document.createElement("button"); edit.type = "button"; edit.className = "btn small"; edit.textContent = T("a.edit");
    edit.addEventListener("click", () => openQuestionDlg(q));
    const dup = document.createElement("button"); dup.type = "button"; dup.className = "btn small"; dup.textContent = T("a.duplicate");
    dup.addEventListener("click", () => duplicateQuestion(q));
    const del = document.createElement("button"); del.type = "button"; del.className = "btn small danger"; del.textContent = T("a.delete");
    del.addEventListener("click", () => deleteQuestion(q));
    if (!isEnded(quiz)) actions.append(edit, dup, del);
    top.append(text, actions);

    const badges = document.createElement("div"); badges.className = "badges";
    const kind = document.createElement("span");
    kind.className = "badge" + (q.type === TEXT_ANSWER ? " text" : "");
    kind.textContent = q.type === TEXT_ANSWER ? T("a.badge.text") : T("a.badge.choice");
    const time = document.createElement("span"); time.className = "badge time"; time.textContent = T("a.sec", { n: q.time });
    badges.append(kind, time);
    if (q.isAdditional) {
      const extra = document.createElement("span"); extra.className = "badge extra"; extra.textContent = T("a.badge.extra");
      badges.append(extra);
      card.classList.add("additional");
    }
    card.append(top, badges);

    if (q.type === TEXT_ANSWER) {
      const a = document.createElement("div"); a.className = "answer";
      const b = document.createElement("b"); b.textContent = q.correct;
      a.append(T("a.correctans"), b);
      card.append(a);
    } else {
      const ul = document.createElement("ul"); ul.className = "optlist";
      q.options.forEach((o, i) => {
        const li = document.createElement("li");
        if (o === q.correct) { li.className = "right"; li.dataset.right = T("a.correcttag"); }
        const key = document.createElement("span"); key.className = "key"; key.textContent = String.fromCharCode(65 + i);
        const label = document.createElement("span"); label.textContent = o;
        li.append(key, label);
        ul.append(li);
      });
      card.append(ul);
    }
    return card;
  }

  document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => $(b.dataset.close).close()));

  // ---- quiz dialog (create / edit) ------------------------------------------
  function updateWarn() {
    const end = new Date($("zEnd").value);
    const warn = !isNaN(end) && end.getTime() < Date.now();
    $("quizWarn").hidden = !warn;
    if (warn) $("quizWarn").textContent = T("a.warn.past");
  }
  ["zEnd", "zStart", "zReg"].forEach((id) => $(id).addEventListener("input", updateWarn));
  document.querySelectorAll("[data-start]").forEach((b) => b.addEventListener("click", () => {
    const old = new Date($("zStart").value), oldEnd = new Date($("zEnd").value);
    const len = !isNaN(old) && !isNaN(oldEnd) && oldEnd > old ? oldEnd - old : 7 * 864e5;
    let d;
    if (b.dataset.start === "tom") { d = new Date(); d.setDate(d.getDate() + 1); d.setHours(18, 0, 0, 0); }
    else d = new Date(Date.now() + Number(b.dataset.start) * 60000);
    $("zStart").value = toLocalInput(d);
    $("zEnd").value = toLocalInput(new Date(d.getTime() + len));      // keep the same duration
    updateWarn();
  }));
  document.querySelectorAll("[data-len]").forEach((b) => b.addEventListener("click", () => {
    let s = new Date($("zStart").value); if (isNaN(s)) s = new Date();
    $("zEnd").value = toLocalInput(new Date(s.getTime() + Number(b.dataset.len) * 60000));
    updateWarn();
  }));

  function openQuizDlg(edit) {
    if (edit && isEnded(quiz)) return toast(T("a.locked"));
    editingQuiz = edit;
    I18N.set($("quizDlgTitle"), edit ? "a.qd.edit" : "a.qd.new");
    $("zTopic").value = edit ? quiz.topic : "";
    $("zReg").value = edit ? (isSet(quiz.registrationDate) ? toLocalInput(fromServer(quiz.registrationDate)) : "") : toLocalInput(new Date());
    $("zStart").value = toLocalInput(edit ? fromServer(quiz.startDate) : new Date(Date.now() + 5 * 60000));
    $("zEnd").value = toLocalInput(edit ? fromServer(quiz.endDate) : new Date(Date.now() + 5 * 60000 + 864e5));
    setError("quizError"); updateWarn();
    $("quizDlg").showModal();
    $("zTopic").focus();
  }
  $("newQuizBtn").addEventListener("click", () => openQuizDlg(false));
  $("editQuizBtn").addEventListener("click", () => openQuizDlg(true));

  $("quizForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const topic = $("zTopic").value.trim();
    const start = new Date($("zStart").value), end = new Date($("zEnd").value);
    const reg = $("zReg").value ? new Date($("zReg").value) : null;
    if (!topic || isNaN(start) || isNaN(end)) return setError("quizError", T("a.err.quizfields"));
    if (end <= start) return setError("quizError", T("a.err.endafter"));
    if (reg && reg > start) return setError("quizError", T("a.err.regafter"));
    $("quizSave").disabled = true;
    try {
      if (editingQuiz) {
        // PUT reads JSON: a "Z" timestamp is kept as UTC.
        const body = { Topic: topic, StartDate: start.toISOString(), EndDate: end.toISOString() };
        if (reg) body.RegistrationDate = reg.toISOString();
        await api("PUT", "/Admin/Quizzes/" + quiz.id, { body });
        $("quizDlg").close();
        await openQuiz(quiz.id);
        toast(reg && !isSet(quiz.registrationDate) ? T("a.regignored") : T("a.quizupdated"));
      } else {
        // CreateQuiz is a GET reading the query string. A "Z" there would be converted to the
        // server's local time, so send the UTC wall-clock time without a zone instead.
        const utc = (d) => d.toISOString().slice(0, 19);
        const query = { Topic: topic, StartDate: utc(start), EndDate: utc(end) };
        if (reg) query.RegistrationDate = utc(reg);
        const r = await api("GET", "/Admin/Quizzes", { query });
        $("quizDlg").close();
        await openQuiz(first(r, "quizId", "QuizId"));
        toast(reg && quiz && !isSet(quiz.registrationDate) ? T("a.regignored") : T("a.quizcreated"));
      }
    } catch (err) { setError("quizError", err.message); }
    finally { $("quizSave").disabled = false; }
  });

  $("deleteQuizBtn").addEventListener("click", async () => {
    if (isEnded(quiz)) return toast(T("a.locked"));
    if (!confirm(T("a.confirmdelquiz", { id: quiz.id, topic: quiz.topic }))) return;
    try {
      await api("DELETE", "/Admin/Quizzes/" + quiz.id);
      forget(quiz.id); quiz = null;
      renderQuizList(); show("quizzes");
      toast(T("a.quizdeleted"));
    } catch (err) { toast(err.message); }
  });

  // ---- question dialog (add / edit) -------------------------------------------
  function addOptionRow(text, correct) {
    const row = document.createElement("div"); row.className = "optrow";
    const radio = document.createElement("input"); radio.type = "radio"; radio.name = "correctOption"; radio.checked = !!correct;
    radio.title = T("a.opt.correct"); radio.setAttribute("aria-label", T("a.opt.correct"));
    const input = document.createElement("input"); input.type = "text"; input.maxLength = 200; input.placeholder = T("a.opt.ph"); input.value = text || "";
    const x = document.createElement("button"); x.type = "button"; x.className = "btn small x"; x.textContent = "✕"; x.title = T("a.opt.remove"); x.setAttribute("aria-label", T("a.opt.remove"));
    x.addEventListener("click", () => {
      if ($("optList").children.length <= 2) return setError("questionError", T("a.err.min2"));
      row.remove();
    });
    row.append(radio, input, x);
    $("optList").append(row);
  }
  function syncType() {
    const choice = Number($("fType").value) === MULTIPLE_CHOICE;
    $("choiceBox").hidden = !choice;
    $("textBox").hidden = choice;
  }
  const countText = () => { $("fTextCount").textContent = T("a.chars", { n: $("fText").value.length, max: 500 }); };
  $("fText").addEventListener("input", countText);
  $("fType").addEventListener("change", () => { setError("questionError"); syncType(); });
  $("addOptBtn").addEventListener("click", () => { if ($("optList").children.length < 8) addOptionRow("", false); });

  function openQuestionDlg(q) {
    if (isEnded(quiz)) return toast(T("a.locked"));
    editingQuestion = q || null;
    I18N.set($("questionDlgTitle"), q ? "a.qdlg.edit" : "a.qdlg.new");
    $("fText").value = q ? q.text : "";
    $("fType").value = String(q ? q.type : MULTIPLE_CHOICE);
    $("fTime").value = q ? q.time : 15;
    $("fAdditional").value = q && q.isAdditional ? "1" : "0";
    $("fCorrect").value = q && q.type === TEXT_ANSWER ? q.correct : "";
    $("optList").replaceChildren();
    if (q && q.type === MULTIPLE_CHOICE && q.options.length) q.options.forEach((o) => addOptionRow(o, o === q.correct));
    else for (let i = 0; i < 4; i++) addOptionRow("", i === 0);
    syncType(); countText();
    setError("questionError");
    $("questionDlg").showModal();
    $("fText").focus();
  }
  $("addQuestionBtn").addEventListener("click", () => openQuestionDlg(null));

  // Body matches CreateQuestionRequestModel: Text, Type, Options, Correct, Time (+ IsAdditional).
  const questionBody = (q) => ({ Text: q.text, Type: q.type, Time: q.time, Options: q.type === MULTIPLE_CHOICE ? q.options : null, Correct: q.correct, IsAdditional: q.isAdditional });

  $("questionForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = $("fText").value.trim();
    const type = Number($("fType").value);
    const time = Math.round(Number($("fTime").value));
    if (!text) return setError("questionError", T("a.err.writeq"));
    if (!(time >= 3 && time <= 300)) return setError("questionError", T("a.err.time"));

    const isAdditional = $("fAdditional").value === "1";
    const body = { Text: text, Type: type, Time: time, Options: null, Correct: "", IsAdditional: isAdditional };
    if (type === MULTIPLE_CHOICE) {
      const rows = [...$("optList").children].map((r) => ({ checked: r.children[0].checked, value: r.children[1].value.trim() }));
      if (rows.length < 2) return setError("questionError", T("a.err.min2"));
      if (rows.some((r) => !r.value)) return setError("questionError", T("a.err.fillopts"));
      if (new Set(rows.map((r) => r.value.toLowerCase())).size !== rows.length) return setError("questionError", T("a.err.diffopts"));
      const right = rows.find((r) => r.checked);
      if (!right) return setError("questionError", T("a.err.tick"));
      body.Options = rows.map((r) => r.value);
      body.Correct = right.value; // the server requires Correct to equal one of the option texts
    } else {
      body.Correct = $("fCorrect").value.trim();
      if (!body.Correct) return setError("questionError", T("a.err.entercorrect"));
    }

    $("questionSave").disabled = true;
    try {
      let savedId;
      const wasEdit = !!editingQuestion;
      if (editingQuestion) { await api("PUT", "/Admin/Questions/" + editingQuestion.id, { body }); savedId = editingQuestion.id; }
      else {
        const res = await api("POST", "/Admin/Quizzes/" + quiz.id + "/Questions", { body });
        savedId = first(res || {}, "questionId", "QuestionId");
      }
      $("questionDlg").close();
      await openQuiz(quiz.id);
      // Read it back: if the server did not store the flag, tell the admin what to add in C#.
      const saved = quiz.questions.find((x) => x.id === savedId);
      if (saved && saved.isAdditional !== isAdditional) toast(T("a.extraignored"));
      else toast(wasEdit ? T("a.qupdated") : T("a.qadded"));
    } catch (err) { setError("questionError", err.message); }
    finally { $("questionSave").disabled = false; }
  });

  async function duplicateQuestion(q) {
    if (isEnded(quiz)) return toast(T("a.locked"));
    try {
      await api("POST", "/Admin/Quizzes/" + quiz.id + "/Questions", { body: questionBody(q) });
      await openQuiz(quiz.id);
      toast(T("a.dup.done"));
    } catch (err) { toast(err.message); }
  }

  async function deleteQuestion(q) {
    if (isEnded(quiz)) return toast(T("a.locked"));
    if (!confirm(T("a.confirmdelq", { text: q.text.slice(0, 90) }).replace(/\\n/g, "\n"))) return;
    try {
      await api("DELETE", "/Admin/Questions/" + q.id);
      toast(T("a.qdeleted"));
      await openQuiz(quiz.id);
    } catch (err) { toast(err.message); }
  }

  // ---- results: GET Admin/quizzes/{id}/results ---------------------------------
  async function loadResults(manual) {
    if (!quiz || resultsLoading) return;
    resultsLoading = true;
    const btn = $("resRefresh"); btn.disabled = true;
    try {
      results = normResults(await api("GET", "/Admin/quizzes/" + quiz.id + "/results"));
      resultsErr = null; resultsAt = new Date();
    } catch (err) {
      if (err.status === 401) { resultsLoading = false; return; }
      resultsErr = err.message;
      if (manual) toast(T("a.res.fail", { msg: err.message }));
    } finally { resultsLoading = false; btn.disabled = false; }
    renderResults();
  }
  $("resRefresh").addEventListener("click", () => loadResults(true));

  function stopLive() { clearInterval(liveTimer); liveTimer = null; }
  $("resLive").addEventListener("change", () => {
    stopLive();
    if ($("resLive").checked) liveTimer = setInterval(() => { if (currentScreen === "quiz") loadResults(); }, 10000);
  });

  // Per-question stats from the Answers lists (hardest / easiest by share of correct answers)
  function questionStats(rows) {
    const m = new Map();
    for (const r of rows) for (const a of r.answers) {
      const s = m.get(a.questionId) || { id: a.questionId, text: a.question, right: 0, n: 0 };
      s.n++; if (a.isCorrect) s.right++;
      m.set(a.questionId, s);
    }
    const list = [...m.values()].filter((s) => s.n > 0).map((s) => ({ ...s, rate: s.right / s.n }));
    if (!list.length) return null;
    list.sort((a, b) => a.rate - b.rate || b.n - a.n);
    return { hardest: list[0], easiest: list[list.length - 1], count: list.length };
  }

  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  function renderResults() {
    const bd = $("resBadge"); bd.hidden = !(results && results.rows.length); if (results) bd.textContent = results.rows.length;
    const box = $("resBody");
    box.replaceChildren();
    $("resUpdated").textContent = resultsAt ? T("a.res.updated", { time: resultsAt.toLocaleTimeString(I18N.locale()) }) : "";
    if (resultsErr) { box.append(el("div", "empty", T("a.res.fail", { msg: resultsErr }))); return; }
    const rows = results ? results.rows : [];
    const hasAnswers = rows.some((r) => r.total > 0);
    if (!rows.length || !hasAnswers) { box.append(el("div", "empty", T("a.res.empty"))); return; }

    // stat tiles
    const totalAns = rows.reduce((s, r) => s + r.total, 0), totalRight = rows.reduce((s, r) => s + r.correct, 0);
    const avg = rows.reduce((s, r) => s + r.score, 0) / rows.length;
    const qs = questionStats(rows);
    const tiles = el("div", "stats");
    const tile = (label, value, sub) => { const t = el("div", "stat"); t.append(el("div", "stat-v", value), el("div", "stat-l", label)); if (sub) t.append(el("div", "stat-s", sub)); tiles.append(t); };
    tile(T("a.res.players"), String(rows.length));
    tile(T("a.res.avg"), (Math.round(avg * 10) / 10).toLocaleString(I18N.locale()));
    tile(T("a.res.acc"), totalAns ? Math.round((totalRight / totalAns) * 100) + "%" : "–");
    if (qs && qs.count > 1) {
      tile(T("a.res.hard"), T("a.res.rate", { p: Math.round(qs.hardest.rate * 100) }), qs.hardest.text);
      tile(T("a.res.easy"), T("a.res.rate", { p: Math.round(qs.easiest.rate * 100) }), qs.easiest.text);
    }
    box.append(tiles);

    // leaderboard
    const max = Math.max(1, ...rows.map((r) => r.score));
    const board = el("div", "board");
    rows.forEach((r, i) => {
      const rank = 1 + rows.filter((x) => x.score > r.score).length;
      const wrap = el("div", "lb-item");
      const head = el("button", "lb-row"); head.type = "button";
      head.setAttribute("aria-expanded", String(openPlayers.has(r.userId)));
      head.append(el("span", "lb-rank", rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : String(rank)));
      const mid = el("span", "lb-mid");
      mid.append(el("span", "lb-name", r.username));
      const bar = el("span", "lb-bar"); const fill = el("span", "lb-fill"); fill.style.width = Math.round((r.score / max) * 100) + "%"; bar.append(fill);
      mid.append(bar);
      head.append(mid);
      const nums = el("span", "lb-num");
      nums.append(el("b", "", String(r.score)), el("span", "", " " + T("a.res.total", { n: r.total })));
      head.append(nums);
      head.append(el("span", "lb-caret", "▾"));
      wrap.append(head);

      const detail = el("div", "lb-detail"); detail.hidden = !openPlayers.has(r.userId);
      const sum = el("div", "lb-sum");
      sum.append(el("span", "ans-tag ok", T("a.res.ans.right") + ": " + r.correct), el("span", "ans-tag bad", T("a.res.ans.wrong") + ": " + r.wrong), el("span", "ans-tag to", T("a.res.ans.timeout") + ": " + r.timeouts));
      detail.append(sum);
      if (r.answers.length) {
        const t = el("table", "ans-table");
        const thead = el("thead"), trh = el("tr");
        [T("a.question"), T("a.res.details"), ""].forEach((h) => trh.append(el("th", "", h)));
        thead.append(trh); t.append(thead);
        const tb = el("tbody");
        for (const a of r.answers) {
          const tr = el("tr", a.isTimeout ? "to" : a.isCorrect ? "ok" : "bad");
          tr.append(el("td", "", a.question), el("td", "", a.isTimeout ? "—" : a.answer),
            el("td", "", a.isTimeout ? "⏱ " + T("a.res.ans.timeout") : a.isCorrect ? "✓ " + T("a.res.ans.right") : "✗ " + T("a.res.ans.wrong")));
          tb.append(tr);
        }
        t.append(tb); detail.append(t);
      }
      wrap.append(detail);
      head.addEventListener("click", () => {
        const open = detail.hidden;
        detail.hidden = !open; head.setAttribute("aria-expanded", String(open));
        if (open) openPlayers.add(r.userId); else openPlayers.delete(r.userId);
      });
      board.append(wrap);
    });
    box.append(board);
  }

  // ---- language change ------------------------------------------------------
  I18N.onChange(() => {
    
    if (currentScreen === "quizzes") renderQuizList();
    if (quiz) { renderQuiz(); renderResults(); }
    countText();
    if ($("quizDlg").open) { updateWarn(); I18N.set($("quizDlgTitle"), editingQuiz ? "a.qd.edit" : "a.qd.new"); }
    if ($("questionDlg").open) {
      I18N.set($("questionDlgTitle"), editingQuestion ? "a.qdlg.edit" : "a.qdlg.new");
      document.querySelectorAll("#optList .optrow").forEach((r) => { r.children[1].placeholder = T("a.opt.ph"); r.children[0].title = T("a.opt.correct"); r.children[2].title = T("a.opt.remove"); });
    }
  });

  // ---- mock server (preview without the backend: /admin.html?mock) -----------
  const mockDb = (() => {
    const now = Date.now();
    return {
      nextQuiz: 3, nextQuestion: 5,
      quizzes: [
        { id: 1, topic: "General knowledge", registrationDate: new Date(now - 2 * 864e5).toISOString().slice(0, 19), startDate: new Date(now - 864e5).toISOString().slice(0, 19), endDate: new Date(now + 6 * 864e5).toISOString().slice(0, 19),
          questions: [
            { id: 1, text: "Which planet is known as the Red Planet?", type: 0, correct: "Mars", time: 15, options: ["Venus", "Mars", "Jupiter", "Mercury"] },
            { id: 2, text: "Capital of Armenia?", type: 1, correct: "Yerevan", time: 20, options: [] },
            { id: 3, text: "Which keyword makes a C# method asynchronous?", type: 0, correct: "async", time: 12, options: ["async", "yield", "defer"] },
            { id: 4, text: "Tie-breaker: how many bits in a byte?", type: 1, correct: "8", time: 10, isAdditional: true, options: [] },
          ] },
        { id: 2, topic: "C# and .NET", registrationDate: new Date(now + 864e5).toISOString().slice(0, 19), startDate: new Date(now + 2 * 864e5).toISOString().slice(0, 19), endDate: new Date(now + 3 * 864e5).toISOString().slice(0, 19), questions: [] },
      ],
    };
  })();
  // Fake results: three players answering the regular questions of a quiz.
  function mockResults(q) {
    const regular = q.questions.filter((x) => !x.isAdditional);
    const plan = { Anna: ["ok", "ok", "ok"], Narek: ["ok", "bad", "ok"], Mariam: ["ok", "bad", "to"], Levon: ["bad", "ok", "bad"] };
    const base = Date.now() - 600000;
    const results = Object.entries(plan).map(([name, marks], pi) => {
      const answers = regular.map((qq, i) => {
        const m = marks[i % marks.length];
        const wrongText = qq.type === 0 ? qq.options.find((o) => o !== qq.correct) : "Gyumri";
        return { QuestionId: qq.id, Question: qq.text, Answer: m === "ok" ? qq.correct : m === "to" ? "Timeout" : wrongText, IsCorrect: m === "ok", IsTimeout: m === "to", SubmittedAt: new Date(base + pi * 30000 + i * 15000).toISOString().slice(0, 19) };
      });
      const c = answers.filter((a) => a.IsCorrect).length, t = answers.filter((a) => a.IsTimeout).length;
      return { UserId: "u" + pi, Username: name, Score: c, TotalAnswered: answers.length, CorrectAnswers: c, IncorrectAnswers: answers.length - c - t, Timeouts: t, Answers: answers };
    }).sort((a, b) => b.Score - a.Score);
    return { QuizId: q.id, Topic: q.topic, Results: results };
  }
  async function mockApi(method, path, query, body) {
    await new Promise((r) => setTimeout(r, 120));
    const fail = (status, message) => { throw makeError(I18N.tm(message), status); };
    const clone = (o) => JSON.parse(JSON.stringify(o));
    let m;
    if (path === "/Admin/Login") return { message: "Login successful.", token: "mock-token", expiresIn: 3600 };
    if (path === "/Admin/Register") return { message: "Admin registered successfully." };
    if (path === "/Admin/Quizzes" && method === "GET") {
      const q = { id: mockDb.nextQuiz++, topic: query.Topic, registrationDate: query.RegistrationDate || "0001-01-01T00:00:00", startDate: query.StartDate, endDate: query.EndDate, questions: [] };
      mockDb.quizzes.push(q);
      return { message: "Quiz created successfully.", quizId: q.id };
    }
    if ((m = path.match(/^\/Admin\/quizzes\/(\d+)\/results$/i))) {
      const q = mockDb.quizzes.find((x) => x.id === Number(m[1]));
      if (!q) fail(404, "Quiz not found.");
      return q.questions.some((x) => !x.isAdditional) ? mockResults(q) : { QuizId: q.id, Topic: q.topic, Results: [] };
    }
    if ((m = path.match(/^\/Admin\/Quizzes\/(\d+)$/i))) {
      const q = mockDb.quizzes.find((x) => x.id === Number(m[1]));
      if (!q) fail(404, "Quiz not found.");
      if (method === "GET") return clone(q);
      if (method === "PUT") { q.topic = body.Topic; q.registrationDate = body.RegistrationDate ? body.RegistrationDate.slice(0, 19) : "0001-01-01T00:00:00"; q.startDate = body.StartDate.slice(0, 19); q.endDate = body.EndDate.slice(0, 19); return { message: "Quiz updated successfully." }; }
      if (method === "DELETE") { mockDb.quizzes.splice(mockDb.quizzes.indexOf(q), 1); return { message: "Quiz deleted successfully." }; }
    }
    if ((m = path.match(/^\/Admin\/Quizzes\/(\d+)\/Questions$/i)) && method === "POST") {
      const q = mockDb.quizzes.find((x) => x.id === Number(m[1]));
      if (!q) fail(404, "Quiz not found.");
      if (body.Type === 0 && !(body.Options || []).includes(body.Correct)) fail(400, "The correct answer must be one of the provided options.");
      const nq = { id: mockDb.nextQuestion++, text: body.Text, type: body.Type, correct: body.Correct, time: body.Time, isAdditional: !!body.IsAdditional, options: body.Type === 0 ? body.Options : [] };
      q.questions.push(nq);
      return { message: "Question added successfully.", questionId: nq.id, quizId: q.id };
    }
    if ((m = path.match(/^\/Admin\/Questions\/(\d+)$/i))) {
      for (const qz of mockDb.quizzes) {
        const i = qz.questions.findIndex((x) => x.id === Number(m[1]));
        if (i < 0) continue;
        if (method === "DELETE") { qz.questions.splice(i, 1); return { message: "Question deleted successfully." }; }
        if (method === "PUT") {
          if (body.Type === 0 && (!body.Options || body.Options.length < 2 || !body.Options.includes(body.Correct))) fail(400, "Provide at least two options, including the correct answer.");
          qz.questions[i] = { id: qz.questions[i].id, text: body.Text, type: body.Type, correct: body.Correct, time: body.Time, isAdditional: !!body.IsAdditional, options: body.Type === 0 ? body.Options : [] };
          return { message: "Question updated successfully." };
        }
      }
      fail(404, "Question not found.");
    }
    fail(404, "Not found.");
  }

  // ---- start ---------------------------------------------------------------
  if (useMock) {
    token = "mock-token"; userEmail = "mock@admin";
    toast(T("common.mock"));
    enter();
  } else if (token) {
    enter();
  }
})();
