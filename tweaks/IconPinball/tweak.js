const SPRITES = {};
const P = "erip-";
let balls = [];
let basket = null, scoreLabel = null, exitBtn = null;
let running = false, ends = 0, score = 0;
let faded = [];

function restoreOriginals() {
    for (const item of faded) {
        try { item.view.setAlpha_(item.alpha); } catch (_) {}
    }
    faded = [];
}

function fadeOriginals(api) {
    restoreOriginals();
    if (!api.prefBool("fadeOriginals")) return;
    const icons = api.icons();
    for (const item of icons) {
        let alpha = 1;
        try { alpha = Number(item.view.alpha()); } catch (_) {}
        faded.push({ view: item.view, alpha: alpha });
        try { item.view.setAlpha_(0.15); } catch (_) {}
    }
}

function clearBalls() {
    for (const b of balls) { try { b.view.removeFromSuperview(); } catch (_) {} }
    balls = [];
}

function stopRound(api, why) {
    running = false;
    clearBalls();
    restoreOriginals();
    api.stopMotion();
    if (basket) basket.setHidden_(true);
    if (scoreLabel) scoreLabel.setText_("انتهت الجولة: " + score);
    api.log("pinball stop", why, score);
}

function startRound(api) {
    clearBalls();
    const icons = api.icons();
    const n = Math.max(3, Math.min(10, api.prefNum("count", 6)));
    const s = api.screen();
    for (let i = 0; i < n; i++) {
        const src = icons[i % Math.max(1, icons.length)];
        let view = null;
        if (src) view = api.snapshot(src.view);
        if (!view) view = api.image([0, 0, 36, 36], "ball", false);
        const x = 30 + (i * 37) % Math.max(40, s.w - 70);
        view.setFrame_([x, 80, 36, 36]);
        try { view.setUserInteractionEnabled_(false); } catch (_) {}
        api.add(api.root(), view);
        const pace = api.preset().speed;
        balls.push({ view: view, x: x, y: 80, vx: (i % 2 ? 1 : -1) * 1.4 * pace, vy: 1.2 * pace, spin: i });
    }
    fadeOriginals(api);
    api.startMotion();
    running = true;
    score = 0;
    ends = Date.now() + 20000;
    if (basket) basket.setHidden_(false);
    api.log("pinball start", balls.length);
}

ER.start({
    name: "بينبول الأيقونات",
    prefix: P,
    interval: 0.05,
    onStart: function (api) {
        const root = api.root();
        const s = api.screen();
        basket = api.image([s.w / 2 - 36, s.h - 150, 72, 36], "basket", true);
        api.tap(basket, P + "basket");
        scoreLabel = api.label([16, 64, s.w - 32, 24], "بينبول الأيقونات", 14);
        exitBtn = api.label([s.w - 84, 92, 68, 28], "إيقاف", 14);
        exitBtn.setUserInteractionEnabled_(true);
        basket.setHidden_(true);
        api.add(root, basket); api.add(root, scoreLabel); api.add(root, exitBtn);
        api.tap(exitBtn, P + "stop");
        if (api.prefBool("startGame")) startRound(api);
    },
    onGesture: function (name) {
        if (name === P + "stop") stopRound(ER.api, "button");
        if (name === P + "basket" && basket) {
            const f = ER.api.frame(basket);
            basket.setFrame_([Math.max(8, f[0] - 18), f[1], f[2], f[3]]);
        }
    },
    onDoubleTap: function (name) {
        if (name === P + "basket" && running) stopRound(ER.api, "basket");
    },
    onPrefs: function (api) {
        if (api.prefBool("startGame") && !running) startRound(api);
        if (!api.prefBool("startGame") && running) stopRound(api, "pref");
    },
    onTick: function (api) {
        if (!running) return;
        if (Date.now() >= ends) { stopRound(api, "time"); return; }
        const s = api.screen();
        const tilt = api.tilt();
        const basketF = api.frame(basket);
        const pace = api.motionScale() * api.preset().speed;
        api.setSprite(basket, "basket", Math.floor(Date.now() / 240));
        for (const b of balls) {
            b.vx += tilt.x * 0.8 * pace;
            b.vy += (0.35 - tilt.y * 0.4) * pace;
            b.x += b.vx;
            b.y += b.vy;
            if (b.x < 4) { b.x = 4; b.vx = Math.abs(b.vx); }
            if (b.x > s.w - 40) { b.x = s.w - 40; b.vx = -Math.abs(b.vx); }
            if (b.y < 70) { b.y = 70; b.vy = Math.abs(b.vy); }
            if (b.y > s.h - 40) { b.y = s.h - 40; b.vy = -Math.abs(b.vy) * 0.7; }
            const hit = b.x + 18 > basketF[0] && b.x < basketF[0] + basketF[2] && b.y + 30 > basketF[1] && b.y < basketF[1] + basketF[3];
            if (hit) {
                score++;
                b.y = 80;
                b.vy = 1.2;
            }
            const bs = Math.round(36 * api.preset().size);
            b.view.setFrame_([b.x, b.y, bs, bs]);
            try { api.setSprite(b.view, "ball", frame + b.spin); } catch (_) {}
        }
        scoreLabel.setText_("النتيجة " + score);
    },
    onHot: function (api) { if (running) stopRound(api, "hot"); },
    onStop: function () {
        clearBalls();
        restoreOriginals();
        basket = scoreLabel = exitBtn = null;
        running = false;
    }
});
