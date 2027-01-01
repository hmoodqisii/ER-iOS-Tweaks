const SPRITES = {};
const P = "erdc-";
const KEY = "er.date.catch.best";
let basket = null, scoreLabel = null, exitBtn = null;
let items = [];
let running = false, ends = 0, score = 0, bx = 160;

function clearItems() {
    for (const it of items) {
        it.live = false;
        try { it.view.setHidden_(true); } catch (_) {}
    }
}

function stopGame(api) {
    running = false;
    clearItems();
    api.stopMotion();
    const best = Number(api.storeGet(KEY)) || 0;
    if (score > best) api.storeSet(KEY, score);
    if (scoreLabel) scoreLabel.setText_("النتيجة " + score);
}

function ensurePool(api) {
    if (items.length) return;
    for (let i = 0; i < 8; i++) {
        const view = api.image([0, 0, 22, 24], "date", false);
        view.setHidden_(true);
        api.add(api.root(), view);
        items.push({ view: view, x: 0, y: 0, kind: "date", live: false });
    }
}

function startGame(api) {
    ensurePool(api);
    clearItems();
    running = true;
    score = 0;
    ends = Date.now() + 30000;
    bx = api.screen().w / 2 - 28;
    if (api.prefBool("tilt")) api.startMotion();
    if (basket) basket.setHidden_(false);
}

ER.start({
    name: "التقاط التمر",
    prefix: P,
    interval: 0.05,
    onStart: function (api) {
        const s = api.screen();
        if (api.prefBool("clearBest")) api.storeDel(KEY);
        basket = api.image([bx, s.h - 150, 56, 28], "basket", true);
        scoreLabel = api.label([16, 64, s.w - 32, 22], "التقاط التمر", 14);
        exitBtn = api.label([s.w - 80, 90, 64, 26], "خروج", 13);
        exitBtn.setUserInteractionEnabled_(true);
        basket.setHidden_(true);
        api.add(api.root(), basket); api.add(api.root(), scoreLabel); api.add(api.root(), exitBtn);
        api.tap(exitBtn, P + "exit");
        api.pan(basket, P + "drag");
        ensurePool(api);
        if (api.prefBool("startGame")) startGame(api);
    },
    onGesture: function (name, rec) {
        const api = ER.api;
        if (name === P + "exit") stopGame(api);
        if (name === P + "drag") {
            try {
                const p = rec.locationInView_(api.host());
                bx = Number(p[0]) - 28;
            } catch (_) {}
        }
    },
    onPrefs: function (api) {
        if (api.prefBool("startGame") && !running) startGame(api);
        if (!api.prefBool("startGame") && running) stopGame(api);
    },
    onTick: function (api) {
        if (!running) return;
        if (Date.now() >= ends) { stopGame(api); return; }
        const s = api.screen();
        if (api.prefBool("tilt")) bx += api.tilt().x * 10;
        bx = Math.max(8, Math.min(s.w - 64, bx));
        basket.setFrame_([bx, s.h - 150, 56, 28]);
        if (Math.random() < 0.18) {
            const slot = items.find(function (it) { return !it.live; });
            if (slot) {
                slot.kind = Math.random() < 0.15 ? "cloud" : Math.random() < 0.25 ? "star" : "date";
                slot.x = 20 + Math.random() * (s.w - 50);
                slot.y = 70;
                slot.live = true;
                slot.view.setHidden_(false);
                api.setSprite(slot.view, slot.kind, 0);
            }
        }
        for (const it of items) {
            if (!it.live) continue;
            it.y += 5 * api.motionScale() * api.preset().speed;
            it.view.setFrame_([it.x, it.y, 22, 24]);
            const hit = it.y > s.h - 160 && it.x + 16 > bx && it.x < bx + 56;
            if (hit) {
                score += it.kind === "cloud" ? -1 : it.kind === "star" ? 3 : 1;
                it.live = false;
                it.view.setHidden_(true);
            } else if (it.y > s.h) {
                it.live = false;
                it.view.setHidden_(true);
            }
        }
        scoreLabel.setText_("النتيجة " + score);
    },
    onStop: function () { clearItems(); basket = scoreLabel = exitBtn = null; running = false; }
});
