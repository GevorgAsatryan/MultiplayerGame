// Dev-only fake hub so the UI can be previewed without the server.
// Activate with:  http://localhost:5288/?mock
window.createMockConnection = function () {
  const handlers = {};
  const Qs = [
    ["Two days ago, I was 25 years old, and next year I will be 28. What day is my birthday?", ["A) January 1", "B) February 29", "C) December 30", "D) December 31"], "D", 15],
    ["You are running a race and you overtake the person in second place. What place are you in now?", ["A) 1st", "B) 2nd", "C) 3rd", "D) Last"], "B", 10],
    ["Mary's father has 5 daughters: Chacha, Cheche, Chichi, Chocho, and...?", ["A) Chuchu", "B) Mary", "C) Anna", "D) Lily"], "B", 10],
  ];
  let i = 0, score = 0, state = "Disconnected";
  const emit = (n, ...a) => handlers[n] && handlers[n](...a);
  const ask = () => setTimeout(() => emit("ShowQuestion", Qs[i][0], Qs[i][1], Qs[i][3]), 400);
  return {
    get state() { return state; },
    on(n, f) { handlers[n] = f; },
    onclose() {}, onreconnecting() {}, onreconnected() {},
    async start() { state = "Connected"; },
    async stop() { state = "Disconnected"; },
    async invoke(method, _user, answer) {
      if (method === "RegisterUser") {
        setTimeout(() => emit("PairLookUp", "Looking for pair."), 100);
        setTimeout(() => { emit("PairFound", "Your pair is Alex"); i = 0; score = 0; ask(); }, 1800);
        return true;
      }
      if (method === "SendAndCheckAnswer") {
        const ok = answer !== "Timeout" && answer.toUpperCase() === Qs[i][2];
        if (ok) { score++; emit("ShowScore", true, score); i++; i < Qs.length ? ask() : setTimeout(() => emit("WhoWon", "You Won"), 600); }
        else { emit("ShowScore", false, score); setTimeout(() => emit("GameFinished", "You Lost"), 600); }
        return ok;
      }
      if (method === "StartAgain") { i = 0; score = 0; setTimeout(() => { emit("PairFound", "Your pair is Alex"); ask(); }, 1500); }
    },
  };
};
