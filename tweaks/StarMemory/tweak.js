const SPRITES = {};
const P = "ersm-";
let stars = [];
let face = null, label = null, exitBtn = null;
let seq = [], input = [], showing = false, round = 1, token = 0;

function count(api) { return Math.max(4, Math.min(6, api.prefNum("stars", 4))); }

function flash(api, index, on) {
    if (!stars[index]) return;
    stars[index].setAlpha_(on ? 1 : 0.35);
}

function playSeq(api) {
    showing = true;
    input = [];
    const mine = ++token;
    seq.push(Math.floor(Math.random() * count(api)));
    seq.forEach(function (idx, n) {
        api.later(0.45 * n + 0.2, function () {
            if (mine !== token) return;
            flash(api, idx, true);
        });
        api.later(0.45 * n + 0.5, function () {
            if (mine !== token) return;
            flash(api, idx, false);
            if (n === seq.length - 1) showing = false;
        });
    });
}

ER.start({
    name: "Star Memory",
    prefix: P,
    interval: 0.4,
    onStart: function (api) {
        const band = api.island();
        const n = count(api);
        face = api.image([band.x + band.w / 2 - 12, band.y + band.h + 8, 24, 24], "face", false);
        label = api.label([16, band.y + band.h + 70, api.screen().w - 32, 22], "راقب", 14);
        exitBtn = api.label([api.screen().w - 80, band.y + band.h + 94, 64, 24], "خروج", 13);
        exitBtn.setUserInteractionEnabled_(true);
        api.add(api.root(), face); api.add(api.root(), label); api.add(api.root(), exitBtn);
        api.tap(exitBtn, P + "exit");
        for (let i = 0; i < n; i++) {
            const v = api.image([30 + i * 36, band.y + band.h + 36, 24, 24], "star", true);
            v.setAlpha_(0.35);
            api.add(api.root(), v);
            api.tap(v, P + "s" + i);
            stars.push(v);
        }
        if (api.prefBool("startGame")) { seq = []; round = 1; playSeq(api); }
    },
    onGesture: function (name) {
        const api = ER.api;
        if (name === P + "exit") {
            token++; seq = [];
            const best = Number(api.storeGet("er.star.best")) || 0;
            if (round > best) api.storeSet("er.star.best", round);
            label.setText_("توقفت · الأفضل " + Math.max(best, round));
            return;
        }
        if (showing || !/^ersm-s\d+$/.test(name)) return;
        const idx = Number(name.slice((P + "s").length));
        flash(api, idx, true);
        api.later(0.2, function () { flash(api, idx, false); });
        input.push(idx);
        const at = input.length - 1;
        if (input[at] !== seq[at]) {
            api.setSprite(face, "face", 0);
            label.setText_("حاول مرة ثانية");
            seq = [];
            round = 1;
            playSeq(api);
            return;
        }
        if (input.length === seq.length) {
            round++;
            api.setSprite(face, "face", 1);
            label.setText_("الجولة " + round);
            playSeq(api);
        }
    },
    onPrefs: function (api) {
        if (api.prefBool("startGame") && !seq.length) playSeq(api);
    },
    onTick: function () {},
    onStop: function () { token++; stars = []; face = label = exitBtn = null; seq = []; }
});
