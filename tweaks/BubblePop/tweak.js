const SPRITES = {};
const P = "erbp-";
let bubbles = [];
let scoreLabel = null, exitBtn = null;
let running = false, ends = 0, score = 0, combo = 0, lastColor = -1, frame = 0;
const COLORS = [[0.3, 0.7, 1], [1, 0.5, 0.7], [0.5, 0.9, 0.5], [1, 0.85, 0.3]];

function startGame(api) {
    running = true;
    score = 0;
    combo = 0;
    ends = Date.now() + 20000;
    for (const b of bubbles) b.view.setHidden_(false);
}

function dayKey() {
    const d = new Date();
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
}

function saveScore(api) {
    const best = Number(api.storeGet("er.bubble.best")) || 0;
    if (score > best) api.storeSet("er.bubble.best", score);
    const today = dayKey();
    const last = String(api.storeGet("er.bubble.day") || "");
    let streak = Number(api.storeGet("er.bubble.streak")) || 0;
    if (last !== today) {
        const prev = new Date(Date.now() - 86400000);
        const yday = prev.getFullYear() + "-" + (prev.getMonth() + 1) + "-" + prev.getDate();
        streak = last === yday ? streak + 1 : 1;
        api.storeSet("er.bubble.day", today);
        api.storeSet("er.bubble.streak", streak);
    }
    const goal = 8 + (new Date().getDate() % 7);
    if (scoreLabel) scoreLabel.setText_("النتيجة " + score + " · الأفضل " + Math.max(best, score) + " · هدف اليوم " + goal + " · السلسلة " + streak);
}

function stopGame() {
    running = false;
    for (const b of bubbles) b.view.setHidden_(true);
    if (ER.api) saveScore(ER.api);
}

ER.start({
    name: "فرقعة الفقاعات",
    prefix: P,
    interval: 0.08,
    onStart: function (api) {
        const band = api.island();
        scoreLabel = api.label([16, band.y + band.h + 70, api.screen().w - 32, 22], "فرقعة الفقاعات", 14);
        exitBtn = api.label([api.screen().w - 80, band.y + band.h + 94, 64, 24], "خروج", 13);
        exitBtn.setUserInteractionEnabled_(true);
        api.add(api.root(), scoreLabel); api.add(api.root(), exitBtn);
        api.tap(exitBtn, P + "exit");
        for (let i = 0; i < 8; i++) {
            const view = api.view([0, 0, 28, 28], true);
            try { view.layer().setCornerRadius_(14); } catch (_) {}
            view.setHidden_(true);
            api.add(api.root(), view);
            api.tap(view, P + "b");
            bubbles.push({ view: view, x: 0, y: 0, color: i % 4, gold: false, live: false });
        }
        if (api.prefBool("startGame")) startGame(api);
    },
    onGesture: function (name, rec) {
        if (name === P + "exit") { stopGame(); return; }
        if (name !== P + "b" || !running) return;
        let view = null;
        try { view = rec.view(); } catch (_) {}
        for (const b of bubbles) {
            if (!b.live) continue;
            b.live = false;
            b.view.setHidden_(true);
            if (b.gold) score += 5;
            else if (b.color === lastColor) { combo++; score += combo >= 3 ? 3 : 1; }
            else { combo = 1; score += 1; }
            lastColor = b.color;
            break;
        }
        scoreLabel.setText_("النتيجة " + score);
    },
    onPrefs: function (api) {
        if (api.prefBool("startGame") && !running) startGame(api);
        if (!api.prefBool("startGame") && running) stopGame();
    },
    onTick: function (api) {
        frame++;
        if (!running) return;
        if (Date.now() >= ends) {
            const goal = 8 + (new Date().getDate() % 7);
            stopGame();
            if (scoreLabel && score >= goal) scoreLabel.setText_(scoreLabel.text() + " · التحدي");
            return;
        }
        const band = api.island();
        const s = api.screen();
        for (const b of bubbles) {
            if (!b.live && Math.random() < 0.08) {
                b.live = true;
                b.gold = Math.random() < 0.12;
                b.color = Math.floor(Math.random() * 4);
                b.x = 20 + Math.random() * (s.w - 50);
                b.y = band.y + band.h + 20;
                b.view.setHidden_(false);
                const c = b.gold ? [1, 0.84, 0.2] : COLORS[b.color];
                b.view.setBackgroundColor_(api.color(c[0], c[1], c[2], 0.85));
            }
            if (!b.live) continue;
            b.y += 3.2 * api.preset().speed;
            b.view.setFrame_([b.x, b.y, 28, 28]);
            if (b.y > s.h - 80) { b.live = false; b.view.setHidden_(true); }
        }
    },
    onStop: function () { bubbles = []; scoreLabel = exitBtn = null; running = false; }
});
