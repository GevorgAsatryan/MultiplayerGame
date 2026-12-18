/* Shared by index.html (players) and admin.html. English, Armenian (hy), Russian (ru).
 *
 *   I18N.t("key", { name: "x" })        -> translated text, {name} placeholders replaced
 *   I18N.tn("key", 3, { ... })          -> plural form: key.one / key.few / key.many / key.other (n is also {n})
 *   I18N.tm(serverMessage)              -> translates known English messages that the C# server sends
 *   I18N.setLang("hy") / I18N.lang      -> switch / read the language (saved in localStorage "dq_lang")
 *   I18N.onChange(fn)                   -> called after the language changed
 *   Markup: data-i18n="key"  data-i18n-vars='{"n":3}'  data-i18n-ph (placeholder)  data-i18n-title (title + aria-label)  data-i18n-tip (tooltip)
 */
(() => {
  "use strict";
  const LANGS = [["en", "EN", "English"], ["hy", "ՀԱՅ", "Հայերեն"], ["ru", "РУС", "Русский"]];
  const D = { en: {}, hy: {}, ru: {} };
  const K = (key, en, hy, ru) => { D.en[key] = en; D.hy[key] = hy; D.ru[key] = ru; };

  /* ---------- shared ---------- */
  K("lang.label", "Language", "Լեզու", "Язык");
  K("sound.on", "Sound is on", "Ձայնը միացված է", "Звук включён");
  K("sound.off", "Sound is off", "Ձայնը անջատված է", "Звук выключен");
  K("help.btn", "How it works", "Ինչպես է աշխատում", "Как это работает");
  K("common.cancel", "Cancel", "Չեղարկել", "Отмена");
  K("common.save", "Save", "Պահպանել", "Сохранить");
  K("common.close", "Close", "Փակել", "Закрыть");
  K("common.gotit", "Got it", "Հասկանալի է", "Понятно");
  K("common.email", "Email", "Էլ. փոստ", "Эл. почта");
  K("common.password", "Password", "Գաղտնաբառ", "Пароль");
  K("common.username", "Username", "Օգտանուն", "Имя пользователя");
  K("common.unreachable", "Cannot reach the server. Is it running?", "Սերվերի հետ կապ չկա։ Սերվերը գործարկվա՞ծ է։", "Нет связи с сервером. Он запущен?");
  K("common.mock", "Mock mode: no server needed", "Փորձնական ռեժիմ. սերվեր պետք չէ", "Демо-режим: сервер не нужен");

  /* ---------- player: header, connection ---------- */
  K("p.logout", "Log out", "Ելք", "Выйти");
  K("conn.offline", "Offline", "Անջատված է", "Не в сети");
  K("conn.idle", "Not in a quiz", "Վիկտորինայում չես", "Не в викторине");
  K("conn.on", "Connected", "Կապակցված է", "Подключено");
  K("conn.re", "Reconnecting…", "Վերակապակցում…", "Переподключение…");
  K("conn.lost", "Connection lost.", "Կապը խզվեց։", "Соединение потеряно.");

  /* ---------- player: sign in ---------- */
  K("auth.title", "Ready to play?", "Պատրա՞ստ ես խաղալու", "Готовы играть?");
  K("auth.sub", "Sign in to join a quiz and compete with other players.", "Մուտք գործիր, որպեսզի միանաս վիկտորինային և մրցես մյուս խաղացողների հետ։", "Войдите, чтобы присоединиться к викторине и соревноваться с другими игроками.");
  K("auth.signin", "Sign in", "Մուտք", "Войти");
  K("auth.create", "Create account", "Ստեղծել հաշիվ", "Создать аккаунт");
  K("auth.pwhint", "At least 6 characters.", "Առնվազն 6 նիշ։", "Не менее 6 символов.");
  K("auth.unhint", "3–30 characters. Other players will see it.", "3–30 նիշ։ Մյուս խաղացողները կտեսնեն այն։", "От 3 до 30 символов. Его увидят другие игроки.");
  K("auth.enter", "Enter your email and password.", "Մուտքագրիր էլ. փոստը և գաղտնաբառը։", "Введите почту и пароль.");
  K("auth.unlen", "Username must be 3–30 characters.", "Օգտանունը պետք է լինի 3–30 նիշ։", "Имя пользователя должно содержать 3–30 символов.");
  K("auth.emailbad", "Enter a valid email address.", "Մուտքագրիր վավեր էլ. փոստ։", "Введите корректный адрес почты.");
  K("auth.pwlen", "Password must be at least 6 characters.", "Գաղտնաբառը պետք է լինի առնվազն 6 նիշ։", "Пароль должен содержать не менее 6 символов.");
  K("auth.created", "Account created. Sign in to continue.", "Հաշիվը ստեղծվեց։ Մուտք գործիր շարունակելու համար։", "Аккаунт создан. Войдите, чтобы продолжить.");
  K("auth.expired", "Your session expired. Sign in again.", "Սեսիան ավարտվել է։ Մուտք գործիր նորից։", "Сессия истекла. Войдите снова.");
  K("auth.redirected", "The server redirected the request to {url} and the token was lost. Open the site at that address.", "Սերվերը հարցումը վերահղեց {url} հասցեին, և թոքենը կորավ։ Բացիր կայքը այդ հասցեով։", "Сервер перенаправил запрос на {url}, и токен потерялся. Откройте сайт по этому адресу.");

  /* ---------- player: quiz list ---------- */
  K("q.title", "Choose a quiz", "Ընտրիր վիկտորինա", "Выберите викторину");
  K("q.refresh", "Refresh", "Թարմացնել", "Обновить");
  K("q.refreshing", "Refreshing…", "Թարմացվում է…", "Обновляем…");
  K("q.updated", "Updated {time}", "Թարմացվել է {time}", "Обновлено {time}");
  K("q.upd.one", "Updated: {n} quiz", "Թարմացվեց․ {n} վիկտորինա", "Обновлено: {n} викторина");
  K("q.upd.few", "Updated: {n} quizzes", "Թարմացվեց․ {n} վիկտորինա", "Обновлено: {n} викторины");
  K("q.upd.many", "Updated: {n} quizzes", "Թարմացվեց․ {n} վիկտորինա", "Обновлено: {n} викторин");
  K("q.upd.other", "Updated: {n} quizzes", "Թարմացվեց․ {n} վիկտորինա", "Обновлено: {n} викторин");
  K("q.upd.none", "Updated: no open quizzes yet", "Թարմացվեց․ բաց վիկտորինաներ դեռ չկան", "Обновлено: открытых викторин пока нет");
  K("q.refreshfail", "Could not refresh: {msg}", "Չհաջողվեց թարմացնել․ {msg}", "Не удалось обновить: {msg}");
  K("q.loadfail", "Could not load quizzes: {msg}", "Չհաջողվեց բեռնել վիկտորինաները․ {msg}", "Не удалось загрузить викторины: {msg}");
  K("q.none", "No quizzes are open right now. Check back soon.", "Այս պահին բաց վիկտորինաներ չկան։ Վերադարձիր շուտով։", "Сейчас нет открытых викторин. Загляните позже.");
  K("q.none2", "New quizzes appear here as soon as an admin creates them. Press Refresh to check.", "Նոր վիկտորինաները հայտնվում են այստեղ, հենց ադմինը ստեղծում է դրանք։ Սեղմիր «Թարմացնել»։", "Новые викторины появятся здесь, как только администратор их создаст. Нажмите «Обновить».");
  K("q.pill.ended", "Ended", "Ավարտվել է", "Завершена");
  K("q.pill.soon", "Registration soon", "Գրանցումը շուտով", "Скоро регистрация");
  K("q.pill.reg", "Registered", "Գրանցված ես", "Вы зарегистрированы");
  K("q.pill.open", "Open for registration", "Գրանցումը բաց է", "Регистрация открыта");
  K("q.pill.live", "Live now", "Ընթանում է", "Идёт сейчас");
  K("q.when.ended", "Ended {date}", "Ավարտվել է {date}", "Завершилась {date}");
  K("q.when.soon", "Registration opens {reg} (in {cd})\nStarts {start}", "Գրանցումը բացվում է {reg} (ևս {cd})\nՍկսվում է {start}", "Регистрация откроется {reg} (через {cd})\nНачало: {start}");
  K("q.when.upcoming", "Starts {start} (in {cd})", "Սկսվում է {start} (ևս {cd})", "Начало: {start} (через {cd})");
  K("q.when.live", "Started {start} · ends in {cd}", "Սկսվել է {start} · ավարտին ևս {cd}", "Началась {start} · закончится через {cd}");
  K("q.btn.ended", "Ended", "Ավարտվել է", "Завершена");
  K("q.btn.notopen", "Not open yet", "Դեռ փակ է", "Пока закрыта");
  K("q.btn.wait", "Waiting for start", "Սպասում ենք մեկնարկին", "Ждём начала");
  K("q.btn.register", "Register", "Գրանցվել", "Записаться");
  K("q.btn.play", "Play", "Խաղալ", "Играть");
  K("q.registered.live", "Registered for “{topic}”. Press Play to join.", "Գրանցվեցիր «{topic}» վիկտորինային։ Սեղմիր «Խաղալ»՝ միանալու համար։", "Вы записаны на «{topic}». Нажмите «Играть», чтобы войти.");
  K("q.registered.later", "Registered for “{topic}”. It starts {start}.", "Գրանցվեցիր «{topic}» վիկտորինային։ Սկսվում է {start}։", "Вы записаны на «{topic}». Начало: {start}.");
  K("q.cal", "Add to calendar", "Ավելացնել օրացույցում", "Добавить в календарь");
  K("q.cal.tip", "Download a calendar reminder for the start time", "Ներբեռնել օրացույցի հիշեցում մեկնարկի համար", "Скачать напоминание для календаря о начале");
  K("q.how", "How does it work?", "Ինչպե՞ս է աշխատում", "Как это работает?");
  K("q.how1", "Press Register on a quiz. This saves your place.", "Սեղմիր «Գրանցվել» վիկտորինայի վրա։ Տեղդ կպահվի։", "Нажмите «Записаться» у викторины. Место за вами сохранится.");
  K("q.how2", "When the quiz is live, press Play to enter the lobby.", "Երբ վիկտորինան սկսվի, սեղմիր «Խաղալ»՝ սրահ մտնելու համար։", "Когда викторина начнётся, нажмите «Играть», чтобы войти в лобби.");
  K("q.how3", "Answer before the timer runs out. The highest score wins.", "Պատասխանիր մինչև ժամանակի ավարտը։ Հաղթում է ամենաշատ միավոր հավաքողը։", "Отвечайте, пока не истёк таймер. Побеждает тот, кто набрал больше всех очков.");

  /* ---------- player: hub messages and joining ---------- */
  K("h.joinfail", "Could not join the quiz.", "Չհաջողվեց միանալ վիկտորինային։", "Не удалось присоединиться к викторине.");
  K("h.notstarted", "The quiz has not started yet.", "Վիկտորինան դեռ չի սկսվել։", "Викторина ещё не началась.");
  K("h.startsat", "Starts {date}.", "Սկսվում է {date}։", "Начало: {date}.");
  K("h.qerror", "Could not get the next question.", "Չհաջողվեց ստանալ հաջորդ հարցը։", "Не удалось получить следующий вопрос.");
  K("h.couldnotjoin", "Could not join: {msg}", "Չհաջողվեց միանալ․ {msg}", "Не удалось войти: {msg}");
  K("h.rejoinfail", "Could not rejoin the quiz: {msg}", "Չհաջողվեց նորից միանալ․ {msg}", "Не удалось вернуться в викторину: {msg}");

  /* ---------- player: lobby ---------- */
  K("lobby.room", "Room: {name}", "Սրահ․ {name}", "Комната: {name}");
  K("lobby.first", "You're the first one here. Other players can join while you wait.", "Դու առաջինն ես այստեղ։ Մյուս խաղացողները կարող են միանալ, մինչ սպասում ես։", "Вы здесь первый. Другие игроки могут присоединиться, пока вы ждёте.");
  K("lobby.many.one", "{n} player in the room. Everyone answers the same questions, and the highest score wins.", "Սրահում {n} խաղացող կա։ Բոլորը պատասխանում են նույն հարցերին, հաղթում է ամենաշատ միավոր հավաքողը։", "В комнате {n} игрок. Все отвечают на одни и те же вопросы, побеждает набравший больше очков.");
  K("lobby.many.few", "{n} players in the room. Everyone answers the same questions, and the highest score wins.", "Սրահում {n} խաղացող կա։ Բոլորը պատասխանում են նույն հարցերին, հաղթում է ամենաշատ միավոր հավաքողը։", "В комнате {n} игрока. Все отвечают на одни и те же вопросы, побеждает набравший больше очков.");
  K("lobby.many.many", "{n} players in the room. Everyone answers the same questions, and the highest score wins.", "Սրահում {n} խաղացող կա։ Բոլորը պատասխանում են նույն հարցերին, հաղթում է ամենաշատ միավոր հավաքողը։", "В комнате {n} игроков. Все отвечают на одни и те же вопросы, побеждает набравший больше очков.");
  K("lobby.many.other", "{n} players in the room. Everyone answers the same questions, and the highest score wins.", "Սրահում {n} խաղացող կա։ Բոլորը պատասխանում են նույն հարցերին, հաղթում է ամենաշատ միավոր հավաքողը։", "В комнате {n} игроков. Все отвечают на одни и те же вопросы, побеждает набравший больше очков.");
  K("lobby.tip", "Each player starts on their own. Press Start when you are ready: the timer begins with the first question.", "Յուրաքանչյուր խաղացող սկսում է առանձին։ Սեղմիր «Սկսել», երբ պատրաստ ես․ ժամանակաչափը միանում է առաջին հարցի հետ։", "Каждый игрок начинает сам. Нажмите «Начать», когда будете готовы: таймер запустится с первым вопросом.");
  K("lobby.leave", "Leave", "Հեռանալ", "Выйти");
  K("lobby.start", "Start quiz", "Սկսել վիկտորինան", "Начать викторину");
  K("lobby.startfail", "Could not start: {msg}", "Չհաջողվեց սկսել․ {msg}", "Не удалось начать: {msg}");

  /* ---------- player: game ---------- */
  K("g.you", "You", "Դու", "Вы");
  K("g.correct", "correct", "ճիշտ", "верно");
  K("g.qn", "Question {n}", "Հարց {n}", "Вопрос {n}");
  K("g.timer", "Time left", "Մնացած ժամանակ", "Осталось времени");
  K("g.type", "Type your answer", "Գրիր քո պատասխանը", "Введите ответ");
  K("g.answer", "Your answer", "Քո պատասխանը", "Ваш ответ");
  K("g.submit", "Submit", "Ուղարկել", "Отправить");
  K("g.sent", "Answer sent…", "Պատասխանն ուղարկվեց…", "Ответ отправлен…");
  K("g.good", "Correct!", "Ճիշտ է", "Верно!");
  K("g.bad", "Wrong answer.", "Սխալ պատասխան։", "Неверный ответ.");
  K("g.timeup", "Time's up!", "Ժամանակը սպառվեց", "Время вышло!");
  K("g.sendfail", "Could not send the answer: {msg}", "Չհաջողվեց ուղարկել պատասխանը․ {msg}", "Не удалось отправить ответ: {msg}");
  K("g.keys", "Tip: press A–D or 1–4 to answer.", "Հուշում․ սեղմիր A–D կամ 1–4՝ պատասխանելու համար։", "Подсказка: нажмите A–D или 1–4, чтобы ответить.");
  K("g.streak.one", "🔥 {n} in a row", "🔥 {n} անընդմեջ", "🔥 {n} подряд");
  K("g.streak.few", "🔥 {n} in a row", "🔥 {n} անընդմեջ", "🔥 {n} подряд");
  K("g.streak.many", "🔥 {n} in a row", "🔥 {n} անընդմեջ", "🔥 {n} подряд");
  K("g.streak.other", "🔥 {n} in a row", "🔥 {n} անընդմեջ", "🔥 {n} подряд");
  K("g.tiebreak", "Tie-break question", "Լրացուցիչ հարց՝ ոչ-ոքիի համար", "Вопрос для тай-брейка");

  /* ---------- player: waiting, tie-break ---------- */
  K("w.done", "You finished!", "Ավարտեցիր", "Вы закончили!");
  K("w.score", "Your score: {n}.", "Քո արդյունքը․ {n}։", "Ваш результат: {n}.");
  K("w.waiting", "Waiting for the other players…", "Սպասում ենք մյուս խաղացողներին…", "Ждём остальных игроков…");
  K("w.tie", "It's a tie!", "Ոչ-ոքի է", "Ничья!");
  K("w.tiewith", "You are level with {names}. Tie-break round starting…", "Հավասար ես {names}-ի հետ։ Սկսվում է լրացուցիչ փուլը…", "У вас ничья с игроком(ами): {names}. Начинается тай-брейк…");
  K("w.another", "another player", "մեկ այլ խաղացող", "другой игрок");
  K("w.stilltied", "Still tied", "Դեռ հավասար են", "Всё ещё ничья");
  K("w.noq", "The server has no tie-break question to ask, so the tie cannot be settled.", "Սերվերը լրացուցիչ հարց չունի, ուստի ոչ-ոքին չի կարող լուծվել։", "У сервера нет вопроса для тай-брейка, поэтому ничью не разрешить.");
  K("w.tiebreak", "Tie-break in progress", "Ընթանում է լրացուցիչ փուլը", "Идёт тай-брейк");
  K("w.tiebreakothers", "{names} are tied for first and are playing a tie-break. The result comes when they finish.", "{names}-ը առաջին տեղում հավասար են և խաղում են լրացուցիչ փուլ։ Արդյունքը կհայտնվի, երբ ավարտեն։", "{names} разделили первое место и играют тай-брейк. Результат появится, когда они закончат.");
  K("w.tiefail", "Could not start the tie-break.", "Չհաջողվեց սկսել լրացուցիչ փուլը։", "Не удалось начать тай-брейк.");

  /* ---------- player: result ---------- */
  K("r.complete", "Quiz complete", "Վիկտորինան ավարտվեց", "Викторина завершена");
  K("r.nice", "Nice work.", "Լավ աշխատանք։", "Отличная работа.");
  K("r.tie", "It's a tie", "Ոչ-ոքի", "Ничья");
  K("r.won", "You won", "Դու հաղթեցիր", "Вы победили");
  K("r.finished", "Finished #{n}", "Զբաղեցրիր {n}-րդ տեղը", "Вы заняли {n}-е место");
  K("r.shared", "Shared win with {names}.", "Հաղթանակը կիսում ես {names}-ի հետ։", "Победа разделена с: {names}.");
  K("r.highest", "You had the highest score.", "Դու ունեիր ամենաբարձր արդյունքը։", "У вас лучший результат.");
  K("r.winner", "Winner: {names}.", "Հաղթող․ {names}։", "Победитель: {names}.");
  K("r.correct.one", "{n} correct answer", "{n} ճիշտ պատասխան", "{n} верный ответ");
  K("r.correct.few", "{n} correct answers", "{n} ճիշտ պատասխան", "{n} верных ответа");
  K("r.correct.many", "{n} correct answers", "{n} ճիշտ պատասխան", "{n} верных ответов");
  K("r.correct.other", "{n} correct answers", "{n} ճիշտ պատասխան", "{n} верных ответов");
  K("r.accuracy", "{c} of {t} answered correctly · {p}%", "{t} հարցից ճիշտ՝ {c} · {p}%", "Верно {c} из {t} · {p}%");
  K("r.th.player", "Player", "Խաղացող", "Игрок");
  K("r.th.correct", "Correct", "Ճիշտ", "Верно");
  K("r.playing", "(playing…)", "(խաղում է…)", "(играет…)");
  K("r.back", "Back to quizzes", "Վերադառնալ վիկտորինաներին", "К списку викторин");
  K("r.copy", "Copy result", "Պատճենել արդյունքը", "Скопировать результат");
  K("r.copied", "Result copied", "Արդյունքը պատճենվեց", "Результат скопирован");
  K("r.share", "I scored {score} in “{topic}” on Duel Quiz{rank}", "Duel Quiz-ում «{topic}» վիկտորինայում հավաքեցի {score} միավոր{rank}", "Я набрал(а) {score} в викторине «{topic}» на Duel Quiz{rank}");
  K("r.sharerank", " (place #{n})", " ({n}-րդ տեղ)", " ({n}-е место)");

  /* ---------- player: help dialog ---------- */
  K("help.title", "How to play", "Ինչպես խաղալ", "Как играть");
  K("help.1", "Create an account and sign in.", "Ստեղծիր հաշիվ և մուտք գործիր։", "Создайте аккаунт и войдите.");
  K("help.2", "Press Register on a quiz you like. You can do it any time before it ends.", "Սեղմիր «Գրանցվել» քեզ դուր եկած վիկտորինայի վրա։ Դա կարելի է անել մինչև ավարտը ցանկացած պահին։", "Нажмите «Записаться» у понравившейся викторины. Это можно сделать в любой момент до её окончания.");
  K("help.3", "When the quiz is live, press Play, wait in the lobby and press Start.", "Երբ վիկտորինան սկսվի, սեղմիր «Խաղալ», սպասիր սրահում և սեղմիր «Սկսել»։", "Когда викторина начнётся, нажмите «Играть», подождите в лобби и нажмите «Начать».");
  K("help.4", "Answer before the bar runs out. A wrong answer or a timeout gives no point.", "Պատասխանիր մինչև գծի ավարտը։ Սխալ պատասխանը կամ ժամանակի սպառումը միավոր չի տալիս։", "Отвечайте, пока полоска не закончилась. За неверный ответ или просрочку очки не начисляются.");
  K("help.5", "If players tie for first place, they play a tie-break question.", "Եթե խաղացողները առաջին տեղում հավասար են, նրանք պատասխանում են լրացուցիչ հարցի։", "Если игроки делят первое место, они отвечают на вопрос тай-брейка.");
  K("help.keys", "Shortcuts: A–D or 1–4 pick an answer. Enter sends a typed answer.", "Արագ ստեղներ․ A–D կամ 1–4՝ պատասխան ընտրելու համար։ Enter՝ գրված պատասխանն ուղարկելու համար։", "Горячие клавиши: A–D или 1–4 выбирают ответ. Enter отправляет введённый ответ.");

  /* ---------- admin ---------- */
  K("a.tag", "Admin", "Ադմին", "Админ");
  K("a.signedout", "Signed out", "Դուրս ես եկել", "Вы вышли");
  K("a.signedin", "Signed in", "Մուտք է կատարված", "Вы вошли");
  K("a.signin", "Sign in", "Մուտք", "Войти");
  K("a.logout", "Log out", "Ելք", "Выйти");
  K("a.login.title", "Admin sign in.", "Ադմինի մուտք։", "Вход для администратора.");
  K("a.login.sub", "Create quizzes and manage their questions.", "Ստեղծիր վիկտորինաներ և կառավարիր դրանց հարցերը։", "Создавайте викторины и управляйте их вопросами.");
  K("a.noaccount", "No admin account yet?", "Դեռ ադմինի հաշիվ չունե՞ս", "Ещё нет аккаунта администратора?");
  K("a.createone", "Create one", "Ստեղծել", "Создать");
  K("a.reg.title", "New admin.", "Նոր ադմին։", "Новый администратор.");
  K("a.reg.sub", "Registers a user in the Admin role.", "Գրանցում է օգտատիրոջ Ադմին դերով։", "Регистрирует пользователя с ролью администратора.");
  K("a.reg.btn", "Create admin", "Ստեղծել ադմին", "Создать администратора");
  K("a.haveone", "Already have one?", "Արդեն ունե՞ս", "Уже есть аккаунт?");
  K("a.badcreds", "Invalid email or password.", "Սխալ էլ. փոստ կամ գաղտնաբառ։", "Неверная почта или пароль.");
  K("a.admincreated", "Admin created. Sign in to continue.", "Ադմինը ստեղծվեց։ Մուտք գործիր շարունակելու համար։", "Администратор создан. Войдите, чтобы продолжить.");
  K("a.notadmin", "This account is not in the Admin role.", "Այս հաշիվը Ադմին դերում չէ։", "У этого аккаунта нет роли администратора.");
  K("a.relogin", "Sign in again (the token was rejected or has expired).", "Մուտք գործիր նորից (թոքենը մերժվել է կամ ժամկետն անցել է)։", "Войдите снова (токен отклонён или истёк).");
  K("a.redirected", "The server redirected the request ({url}) and the token was lost. Open this page at that address, or remove the extra UseHttpsRedirection() in Program.cs.", "Սերվերը հարցումը վերահղեց ({url}), և թոքենը կորավ։ Բացիր այս էջը այդ հասցեով կամ հեռացրու ավելորդ UseHttpsRedirection()-ը Program.cs-ում։", "Сервер перенаправил запрос ({url}), и токен потерялся. Откройте страницу по этому адресу или удалите лишний UseHttpsRedirection() в Program.cs.");

  K("a.quizzes", "Quizzes", "Վիկտորինաներ", "Викторины");
  K("a.find", "Find quizzes", "Գտնել վիկտորինաներ", "Найти викторины");
  K("a.finding", "Searching…", "Որոնում…", "Поиск…");
  K("a.newquiz", "+ New quiz", "+ Նոր վիկտորինա", "+ Новая викторина");
  K("a.openbyid", "Open a quiz by ID", "Բացել վիկտորինա ըստ ID-ի", "Открыть викторину по ID");
  K("a.open", "Open", "Բացել", "Открыть");
  K("a.listhint", "The server has no “list quizzes” endpoint, so this browser remembers the quizzes you create or open. “Find quizzes” checks IDs 1–60.", "Սերվերը «վիկտորինաների ցանկ» չունի, ուստի այս բրաուզերը հիշում է քո ստեղծած կամ բացած վիկտորինաները։ «Գտնել վիկտորինաներ»-ը ստուգում է 1–60 ID-ները։", "На сервере нет списка викторин, поэтому браузер запоминает те, что вы создали или открыли. «Найти викторины» проверяет ID от 1 до 60.");
  K("a.found.one", "{n} quiz found", "Գտնվեց {n} վիկտորինա", "Найдена {n} викторина");
  K("a.found.few", "{n} quizzes found", "Գտնվեց {n} վիկտորինա", "Найдено {n} викторины");
  K("a.found.many", "{n} quizzes found", "Գտնվեց {n} վիկտորինա", "Найдено {n} викторин");
  K("a.found.other", "{n} quizzes found", "Գտնվեց {n} վիկտորինա", "Найдено {n} викторин");
  K("a.empty", "No quizzes yet. Create one, or open an existing one by ID.", "Վիկտորինաներ դեռ չկան։ Ստեղծիր նորը կամ բացիր գոյություն ունեցողը ըստ ID-ի։", "Викторин пока нет. Создайте новую или откройте существующую по ID.");
  K("a.ends", "ends {date}", "ավարտվում է {date}", "заканчивается {date}");
  K("a.st.upcoming", "Upcoming", "Սպասվում է", "Скоро");
  K("a.st.reg", "Registration open", "Գրանցումը բաց է", "Регистрация открыта");
  K("a.st.live", "Live", "Ընթանում է", "Идёт");
  K("a.st.ended", "Ended", "Ավարտվել է", "Завершена");
  K("a.gs.title", "Getting started", "Սկսելու համար", "С чего начать");
  K("a.gs.1", "Press “New quiz”, give it a topic and pick the dates.", "Սեղմիր «Նոր վիկտորինա», գրիր թեման և ընտրիր ամսաթվերը։", "Нажмите «Новая викторина», задайте тему и выберите даты.");
  K("a.gs.2", "Open it and add questions: multiple choice or typed answers.", "Բացիր այն և ավելացրու հարցեր՝ տարբերակներով կամ տեքստային պատասխանով։", "Откройте её и добавьте вопросы: с вариантами или с вводом ответа.");
  K("a.gs.3", "Players see it on their page, register, and play when it starts. Watch the results here.", "Խաղացողները կտեսնեն այն իրենց էջում, կգրանցվեն և կխաղան մեկնարկի ժամանակ։ Արդյունքները դիտիր այստեղ։", "Игроки увидят её на своей странице, запишутся и сыграют после начала. Результаты смотрите здесь.");

  K("a.back", "← All quizzes", "← Բոլոր վիկտորինաները", "← Все викторины");
  K("a.meta.quiz", "Quiz #{id}", "Վիկտորինա #{id}", "Викторина №{id}");
  K("a.meta.reg", "Registration {date}", "Գրանցում {date}", "Регистрация {date}");
  K("a.editquiz", "Edit quiz", "Խմբագրել վիկտորինան", "Изменить викторину");
  K("a.deletequiz", "Delete quiz", "Ջնջել վիկտորինան", "Удалить викторину");
  K("a.q.count.one", "{n} question", "{n} հարց", "{n} вопрос");
  K("a.q.count.few", "{n} questions", "{n} հարց", "{n} вопроса");
  K("a.q.count.many", "{n} questions", "{n} հարց", "{n} вопросов");
  K("a.q.count.other", "{n} questions", "{n} հարց", "{n} вопросов");
  K("a.q.extra", "{n} additional", "{n} լրացուցիչ", "дополнительных: {n}");
  K("a.addq", "+ Add question", "+ Ավելացնել հարց", "+ Добавить вопрос");
  K("a.noq", "No questions yet. Add the first one.", "Հարցեր դեռ չկան։ Ավելացրու առաջինը։", "Вопросов пока нет. Добавьте первый.");
  K("a.filter.all", "All", "Բոլորը", "Все");
  K("a.filter.regular", "Regular", "Սովորական", "Обычные");
  K("a.filter.extra", "Additional", "Լրացուցիչ", "Дополнительные");
  K("a.badge.text", "Text answer", "Տեքստային պատասխան", "Ввод ответа");
  K("a.badge.choice", "Multiple choice", "Տարբերակներով", "С вариантами");
  K("a.badge.extra", "Additional", "Լրացուցիչ", "Дополнительный");
  K("a.sec", "{n} s", "{n} վրկ", "{n} с");
  K("a.edit", "Edit", "Խմբագրել", "Изменить");
  K("a.delete", "Delete", "Ջնջել", "Удалить");
  K("a.duplicate", "Duplicate", "Կրկնօրինակել", "Дублировать");
  K("a.dup.done", "Question duplicated", "Հարցը կրկնօրինակվեց", "Вопрос продублирован");
  K("a.correctans", "Correct answer: ", "Ճիշտ պատասխան․ ", "Верный ответ: ");
  K("a.correcttag", "✓ correct", "✓ ճիշտ է", "✓ верный");

  K("a.qd.new", "New quiz", "Նոր վիկտորինա", "Новая викторина");
  K("a.qd.edit", "Edit quiz", "Խմբագրել վիկտորինան", "Изменить викторину");
  K("a.topic", "Topic", "Թեմա", "Тема");
  K("a.reg", "Registration opens", "Գրանցումը բացվում է", "Регистрация открывается");
  K("a.starts", "Starts", "Սկսվում է", "Начало");
  K("a.endsl", "Ends", "Ավարտվում է", "Окончание");
  K("a.tip.reg", "From this moment players can press Register. Leave it empty or set it in the past to open registration right away.", "Այս պահից խաղացողները կարող են սեղմել «Գրանցվել»։ Թող դատարկ կամ նշիր անցյալ՝ գրանցումը անմիջապես բացելու համար։", "С этого момента игроки могут нажать «Записаться». Оставьте пустым или укажите прошлое время, чтобы открыть регистрацию сразу.");
  K("a.tip.start", "Players can press Play from this moment. Before it they only see a countdown.", "Այս պահից խաղացողները կարող են սեղմել «Խաղալ»։ Մինչ այդ նրանք տեսնում են միայն հետհաշվարկը։", "С этого момента игроки могут нажать «Играть». До этого они видят только обратный отсчёт.");
  K("a.tip.end", "After this the quiz disappears from the players’ list and cannot be joined.", "Դրանից հետո վիկտորինան անհետանում է խաղացողների ցանկից, և միանալ այլևս հնարավոր չէ։", "После этого викторина исчезает из списка игроков, и присоединиться уже нельзя.");
  K("a.quick", "Quick set", "Արագ ընտրություն", "Быстро задать");
  K("a.q.now5", "Start in 5 min", "Սկիզբ՝ 5 րոպեից", "Старт через 5 мин");
  K("a.q.now1h", "Start in 1 h", "Սկիզբ՝ 1 ժամից", "Старт через 1 ч");
  K("a.q.tom", "Tomorrow 18:00", "Վաղը 18:00", "Завтра в 18:00");
  K("a.q.d1h", "Lasts 1 h", "Տևում է 1 ժ", "Длится 1 ч");
  K("a.q.d1d", "Lasts 1 day", "Տևում է 1 օր", "Длится 1 день");
  K("a.q.d1w", "Lasts 1 week", "Տևում է 1 շաբաթ", "Длится 1 неделю");
  K("a.err.quizfields", "Fill in the topic, start and end.", "Լրացրու թեման, սկիզբը և ավարտը։", "Заполните тему, начало и окончание.");
  K("a.err.endafter", "The end must be after the start.", "Ավարտը պետք է լինի սկզբից հետո։", "Окончание должно быть позже начала.");
  K("a.err.regafter", "Registration must open before the quiz starts.", "Գրանցումը պետք է բացվի մինչև վիկտորինայի սկիզբը։", "Регистрация должна открываться до начала викторины.");
  K("a.warn.past", "The end is in the past: players will not see this quiz.", "Ավարտը անցյալում է․ խաղացողները չեն տեսնի այս վիկտորինան։", "Окончание уже в прошлом: игроки не увидят эту викторину.");
  K("a.regignored", "Saved, but the server ignored the registration date. Add RegistrationDate to the controller (UpdateQuiz).", "Պահպանվեց, բայց սերվերը անտեսեց գրանցման ամսաթիվը։ Ավելացրու RegistrationDate-ը կոնտրոլերում (UpdateQuiz)։", "Сохранено, но сервер проигнорировал дату регистрации. Добавьте RegistrationDate в контроллер (UpdateQuiz).");
  K("a.quizupdated", "Quiz updated", "Վիկտորինան թարմացվեց", "Викторина обновлена");
  K("a.quizcreated", "Quiz created", "Վիկտորինան ստեղծվեց", "Викторина создана");
  K("a.confirmdelquiz", "Delete quiz #{id} “{topic}” and all its questions? This cannot be undone.", "Ջնջե՞լ #{id} «{topic}» վիկտորինան և նրա բոլոր հարցերը։ Սա հնարավոր չէ չեղարկել։", "Удалить викторину №{id} «{topic}» и все её вопросы? Это нельзя отменить.");
  K("a.quizdeleted", "Quiz deleted", "Վիկտորինան ջնջվեց", "Викторина удалена");

  K("a.qdlg.new", "Add question", "Ավելացնել հարց", "Добавить вопрос");
  K("a.qdlg.edit", "Edit question", "Խմբագրել հարցը", "Изменить вопрос");
  K("a.question", "Question", "Հարց", "Вопрос");
  K("a.type", "Type", "Տեսակ", "Тип");
  K("a.timelimit", "Time limit (seconds)", "Ժամանակ (վայրկյան)", "Время (секунды)");
  K("a.tip.time", "How long a player has for this question. When it runs out the answer counts as a timeout.", "Որքան ժամանակ ունի խաղացողը այս հարցի համար։ Սպառվելուց հետո պատասխանը համարվում է բաց թողնված։", "Сколько времени у игрока на этот вопрос. Когда оно истечёт, ответ засчитывается как просрочка.");
  K("a.kind", "Question kind", "Հարցի տեսակը", "Вид вопроса");
  K("a.kind.regular", "Regular — asked in the quiz", "Սովորական՝ տրվում է վիկտորինայի ընթացքում", "Обычный — задаётся в викторине");
  K("a.kind.extra", "Additional — only for tie-breaks", "Լրացուցիչ՝ միայն ոչ-ոքիի դեպքում", "Дополнительный — только для тай-брейка");
  K("a.tip.kind", "Regular questions are asked to everybody in order. Additional questions are kept back and only asked to players who tie for first place.", "Սովորական հարցերը տրվում են բոլորին հերթականությամբ։ Լրացուցիչ հարցերը պահվում են և տրվում են միայն առաջին տեղում հավասար խաղացողներին։", "Обычные вопросы задаются всем по порядку. Дополнительные хранятся про запас и задаются только тем, кто делит первое место.");
  K("a.tip.text", "Players type this answer. The server ignores upper/lower case, but spelling must match exactly.", "Խաղացողը գրում է այս պատասխանը։ Սերվերը անտեսում է մեծատառ/փոքրատառ տարբերությունը, բայց ուղղագրությունը պետք է համընկնի։", "Игрок вводит этот ответ. Регистр букв сервер не учитывает, но написание должно совпадать точно.");
  K("a.tip.options", "Players see the options as tiles A, B, C… Tick the circle next to the correct one.", "Խաղացողները տարբերակները տեսնում են որպես A, B, C… սալիկներ։ Նշիր ճիշտի կողքի շրջանակը։", "Игроки видят варианты как плитки A, B, C… Отметьте кружок рядом с верным.");
  K("a.type.choice", "Multiple choice", "Տարբերակներով", "С вариантами");
  K("a.type.text", "Text answer", "Տեքստային պատասխան", "Ввод ответа");
  K("a.options", "Options — tick the correct one", "Տարբերակներ․ նշիր ճիշտը", "Варианты — отметьте верный");
  K("a.addopt", "+ Add option", "+ Ավելացնել տարբերակ", "+ Добавить вариант");
  K("a.opt.ph", "Option text", "Տարբերակի տեքստ", "Текст варианта");
  K("a.opt.correct", "Correct option", "Ճիշտ տարբերակ", "Верный вариант");
  K("a.opt.remove", "Remove option", "Հեռացնել տարբերակը", "Удалить вариант");
  K("a.correctlabel", "Correct answer", "Ճիշտ պատասխան", "Верный ответ");
  K("a.chars", "{n}/{max}", "{n}/{max}", "{n}/{max}");
  K("a.err.writeq", "Write the question.", "Գրիր հարցը։", "Напишите вопрос.");
  K("a.err.time", "The time limit must be 3–300 seconds.", "Ժամանակը պետք է լինի 3–300 վայրկյան։", "Время должно быть от 3 до 300 секунд.");
  K("a.err.fillopts", "Fill in every option, or remove the empty ones.", "Լրացրու բոլոր տարբերակները կամ հեռացրու դատարկները։", "Заполните все варианты или удалите пустые.");
  K("a.err.diffopts", "The options must be different.", "Տարբերակները պետք է տարբեր լինեն։", "Варианты должны отличаться.");
  K("a.err.tick", "Tick the correct option.", "Նշիր ճիշտ տարբերակը։", "Отметьте верный вариант.");
  K("a.err.entercorrect", "Enter the correct answer.", "Գրիր ճիշտ պատասխանը։", "Введите верный ответ.");
  K("a.err.min2", "A multiple-choice question needs at least two options.", "Տարբերակներով հարցը պետք է ունենա առնվազն երկու տարբերակ։", "В вопросе с вариантами должно быть минимум два варианта.");
  K("a.extraignored", "Saved, but the server ignored “Additional”. Copy IsAdditional in AddQuestion and UpdateQuestion (AdminController).", "Պահպանվեց, բայց սերվերը անտեսեց «Լրացուցիչ» նշումը։ Պատճենիր IsAdditional-ը AddQuestion-ում և UpdateQuestion-ում (AdminController)։", "Сохранено, но сервер проигнорировал «Дополнительный». Копируйте IsAdditional в AddQuestion и UpdateQuestion (AdminController).");
  K("a.qadded", "Question added", "Հարցը ավելացվեց", "Вопрос добавлен");
  K("a.qupdated", "Question updated", "Հարցը թարմացվեց", "Вопрос обновлён");
  K("a.qdeleted", "Question deleted", "Հարցը ջնջվեց", "Вопрос удалён");
  K("a.confirmdelq", "Delete this question?\n\n“{text}”", "Ջնջե՞լ այս հարցը։\n\n«{text}»", "Удалить этот вопрос?\n\n«{text}»");

  /* ---------- admin: results (GET Admin/quizzes/{id}/results) ---------- */
  K("a.locked", "This quiz has ended. It can no longer be edited or deleted.", "Այս վիկտորինան ավարտվել է։ Այն այլևս չի կարելի խմբագրել կամ ջնջել։", "Эта викторина завершена. Её больше нельзя изменить или удалить.");
  K("a.tab.questions", "Questions", "Հարցեր", "Вопросы");
  K("a.res.title", "Results", "Արդյունքներ", "Результаты");
  K("a.res.refresh", "Refresh", "Թարմացնել", "Обновить");
  K("a.res.live", "Auto-refresh", "Ինքնաթարմացում", "Автообновление");
  K("a.res.csv", "Download CSV", "Ներբեռնել CSV", "Скачать CSV");
  K("a.res.empty", "No answers yet. Results appear here as soon as players answer.", "Պատասխաններ դեռ չկան։ Արդյունքները կհայտնվեն այստեղ, հենց խաղացողները պատասխանեն։", "Ответов пока нет. Результаты появятся здесь, как только игроки начнут отвечать.");
  K("a.res.players", "Players", "Խաղացողներ", "Игроки");
  K("a.res.avg", "Average score", "Միջին արդյունք", "Средний балл");
  K("a.res.acc", "Accuracy", "Ճշգրտություն", "Точность");
  K("a.res.hard", "Hardest question", "Ամենադժվար հարցը", "Самый сложный вопрос");
  K("a.res.easy", "Easiest question", "Ամենահեշտ հարցը", "Самый лёгкий вопрос");
  K("a.res.rate", "{p}% correct", "{p}% ճիշտ", "{p}% верно");
  K("a.res.th.player", "Player", "Խաղացող", "Игрок");
  K("a.res.th.score", "Score", "Միավոր", "Баллы");
  K("a.res.th.wrong", "Wrong", "Սխալ", "Неверно");
  K("a.res.th.timeout", "Timeouts", "Բաց թողնված", "Просрочено");
  K("a.res.details", "Answers", "Պատասխաններ", "Ответы");
  K("a.res.ans.right", "Correct", "Ճիշտ", "Верно");
  K("a.res.ans.wrong", "Wrong", "Սխալ", "Неверно");
  K("a.res.ans.timeout", "Timeout", "Բաց թողնված", "Просрочено");
  K("a.res.updated", "Updated {time}", "Թարմացվել է {time}", "Обновлено {time}");
  K("a.res.fail", "Could not load the results: {msg}", "Չհաջողվեց բեռնել արդյունքները․ {msg}", "Не удалось загрузить результаты: {msg}");
  K("a.res.total", "of {n}", "{n}-ից", "из {n}");

  /* ---------- server messages (English text from the C# code) -> keys ---------- */
  const SERVER = {
    "Invalid email or password.": "a.badcreds",
    "You must log in first.": "srv.login",
    "You must register for this quiz first.": "srv.register",
    "Quiz not found.": "srv.quiz404",
    "Question not found.": "srv.q404",
    "This quiz has already ended.": "srv.ended",
    "Registration for this quiz has not started yet.": "srv.regnotyet",
    "The quiz has not started yet.": "h.notstarted",
    "You have not joined a quiz.": "srv.notjoined",
    "You have already finished the quiz.": "srv.finished",
    "Player not found.": "srv.nplayer",
    "You do not have permission to log in as a player.": "srv.noperm",
    "The correct answer must be one of the provided options.": "srv.correctopt",
    "Provide at least two options, including the correct answer.": "srv.min2",
    "The correct answer is required.": "srv.correctreq",
  };
  K("srv.login", "You must log in first.", "Նախ պետք է մուտք գործես։", "Сначала нужно войти.");
  K("srv.register", "You must register for this quiz first.", "Նախ պետք է գրանցվես այս վիկտորինային։", "Сначала нужно записаться на эту викторину.");
  K("srv.quiz404", "Quiz not found.", "Վիկտորինան չի գտնվել։", "Викторина не найдена.");
  K("srv.q404", "Question not found.", "Հարցը չի գտնվել։", "Вопрос не найден.");
  K("srv.ended", "This quiz has already ended.", "Այս վիկտորինան արդեն ավարտվել է։", "Эта викторина уже закончилась.");
  K("srv.regnotyet", "Registration for this quiz has not started yet.", "Այս վիկտորինայի գրանցումը դեռ չի սկսվել։", "Регистрация на эту викторину ещё не началась.");
  K("srv.notjoined", "You have not joined a quiz.", "Դու դեռ չես միացել վիկտորինայի։", "Вы не присоединились ни к одной викторине.");
  K("srv.finished", "You have already finished the quiz.", "Դու արդեն ավարտել ես վիկտորինան։", "Вы уже завершили викторину.");
  K("srv.nplayer", "Player not found.", "Խաղացողը չի գտնվել։", "Игрок не найден.");
  K("srv.noperm", "You do not have permission to log in as a player.", "Դու իրավունք չունես մուտք գործելու որպես խաղացող։", "У вас нет прав входить как игрок.");
  K("srv.correctopt", "The correct answer must be one of the provided options.", "Ճիշտ պատասխանը պետք է լինի տարբերակներից մեկը։", "Верный ответ должен быть одним из вариантов.");
  K("srv.min2", "Provide at least two options, including the correct answer.", "Նշիր առնվազն երկու տարբերակ՝ ներառյալ ճիշտ պատասխանը։", "Укажите минимум два варианта, включая верный ответ.");
  K("srv.correctreq", "The correct answer is required.", "Ճիշտ պատասխանը պարտադիր է։", "Верный ответ обязателен.");

  /* ---------- engine ---------- */
  const KEY = "dq_lang";
  const pick = () => {
    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch (_) { /* storage off */ }
    if (saved && D[saved]) return saved;
    const nav = (navigator.language || "en").slice(0, 2).toLowerCase();
    return D[nav] ? nav : "en";
  };
  const listeners = [];
  const api = {
    lang: pick(),
    langs: LANGS,
    locale() { return { en: "en-GB", hy: "hy-AM", ru: "ru-RU" }[api.lang]; },
    t(key, vars) {
      let s = D[api.lang][key];
      if (s === undefined) s = D.en[key];
      if (s === undefined) return key;
      return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m)) : s;
    },
    tn(key, n, vars) {
      const cat = new Intl.PluralRules(api.lang === "hy" ? "hy" : api.lang).select(n);
      const k = D[api.lang][key + "." + cat] !== undefined ? key + "." + cat : key + ".other";
      return api.t(k, Object.assign({ n }, vars));
    },
    tm(msg) {
      const msgStr = typeof msg === "string" ? msg : "";
      const base = msgStr.replace(/ \([A-Z]+ \/\S+ → \d+\)$/, "");      // strip the " (GET /Quizzes → 403)" suffix added by the api helpers
      const k = SERVER[base];
      return k ? api.t(k) + msgStr.slice(base.length) : msgStr;
    },
    apply(root) {
      const r = root || document;
      r.querySelectorAll("[data-i18n]").forEach((el) => {
        let vars; if (el.dataset.i18nVars) { try { vars = JSON.parse(el.dataset.i18nVars); } catch (_) { /* ignore */ } }
        el.textContent = api.t(el.dataset.i18n, vars);
      });
      r.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = api.t(el.dataset.i18nPh); });
      r.querySelectorAll("[data-i18n-title]").forEach((el) => { const s = api.t(el.dataset.i18nTitle); el.title = s; el.setAttribute("aria-label", s); });
      r.querySelectorAll("[data-i18n-tip]").forEach((el) => { el.dataset.tip = api.t(el.dataset.i18nTip); if (!el.hasAttribute("aria-label")) el.setAttribute("role", "note"); });
    },
    /** Set an element's text from a key and remember the key so the text follows language changes. */
    set(el, key, vars) {
      el.dataset.i18n = key;
      if (vars) el.dataset.i18nVars = JSON.stringify(vars); else delete el.dataset.i18nVars;
      el.textContent = api.t(key, vars);
    },
    setLang(l) {
      if (!D[l]) return;
      api.lang = l;
      try { localStorage.setItem(KEY, l); } catch (_) { /* storage off */ }
      document.documentElement.lang = l;
      api.apply();
      renderSwitch();
      listeners.forEach((f) => { try { f(l); } catch (e) { console.error(e); } });
    },
    onChange(f) { listeners.push(f); },
  };

  function renderSwitch() {
    const box = document.getElementById("langSwitch");
    if (!box) return;
    box.replaceChildren();
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", api.t("lang.label"));
    for (const [code, short, name] of LANGS) {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = short; b.title = name; b.lang = code;
      b.setAttribute("aria-pressed", String(code === api.lang));
      b.addEventListener("click", () => api.setLang(code));
      box.append(b);
    }
  }

  window.I18N = api;
  const boot = () => { document.documentElement.lang = api.lang; api.apply(); renderSwitch(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
