const SPRITES = {};
const P = "erfd-";
let pot = null, cup = null, label = null, btn = null;
let ends = 0, pausedLeft = 0, running = false;

function minutes(api) {
    const m = Number(api.prefStr("minutes", "25"));
    return m === 15 || m === 1 ? m : 25;
}

ER.start({
    name: "Focus Dallah",
    prefix: P,
    interval: 1,
    onStart: function (api) {
        const band = api.island();
        pot = api.image([band.x - 8, band.y + band.h + 8, 32, 32], "dallah", false);
        cup = api.image([band.x + 28, band.y + band.h + 10, 28, 28], "cup", false);
        label = api.label([band.x - 20, band.y + band.h + 42, 90, 20], "Focus", 12);
        btn = api.label([band.x + 74, band.y + band.h + 10, 52, 24], "Start", 12);
        btn.setUserInteractionEnabled_(true);
        api.add(api.root(), pot); api.add(api.root(), cup); api.add(api.root(), label); api.add(api.root(), btn);
        api.tap(btn, P + "btn");
        if (api.prefBool("startTimer")) {
            running = true;
            ends = Date.now() + minutes(api) * 60000;
        }
    },
    onGesture: function (name) {
        const api = ER.api;
        if (name !== P + "btn") return;
        if (!running) {
            running = true;
            ends = Date.now() + (pausedLeft || minutes(api) * 60000);
            pausedLeft = 0;
        } else {
            pausedLeft = Math.max(0, ends - Date.now());
            running = false;
        }
    },
    onPrefs: function (api) {
        if (api.prefBool("startTimer") && !running) {
            running = true;
            ends = Date.now() + minutes(api) * 60000;
        }
    },
    onTick: function (api) {
        if (!running) {
            label.setText_(pausedLeft ? "Paused" : "Focus");
            return;
        }
        const left = Math.max(0, ends - Date.now());
        const total = minutes(api) * 60000;
        const fill = Math.max(0, Math.min(5, Math.round((1 - left / total) * 5)));
        api.setSprite(cup, "cup", fill);
        api.setSprite(pot, "dallah", Math.floor(Date.now() / 1000));
        const sec = Math.ceil(left / 1000);
        label.setText_(Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"));
        if (left <= 0) {
            running = false;
            label.setText_("خذ لك استراحة");
        }
    },
    onStop: function () { pot = cup = label = btn = null; running = false; }
});
