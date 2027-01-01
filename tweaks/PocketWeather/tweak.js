const SPRITES = {};
let flakes = [];
let started = 0;

function kind(api) {
    const k = api.prefStr("kind", "snow");
    return ["rain", "snow", "petal", "leaf"].indexOf(k) >= 0 ? k : "snow";
}

ER.start({
    name: "Pocket Weather",
    prefix: "erpw-",
    interval: 0.08,
    onStart: function (api) {
        const s = api.screen();
        started = Date.now();
        if (api.prefBool("tilt")) api.startMotion();
        for (let i = 0; i < 18; i++) {
            const v = api.image([Math.random() * s.w, Math.random() * s.h, 12, 12], kind(api), false);
            api.add(api.root(), v);
            flakes.push({ view: v, x: Math.random() * s.w, y: Math.random() * s.h, vy: 1.4 + Math.random() * 1.6 });
        }
    },
    onPrefs: function (api) {
        for (const f of flakes) api.setSprite(f.view, kind(api), 0);
        started = Date.now();
    },
    onTick: function (api) {
        const limit = api.prefNum("seconds", 15);
        if (limit > 0 && Date.now() - started > limit * 1000) {
            for (const f of flakes) f.view.setHidden_(true);
            api.stopMotion();
            return;
        }
        const s = api.screen();
        const tilt = api.prefBool("tilt") ? api.tilt() : { x: 0 };
        for (const f of flakes) {
            f.view.setHidden_(false);
            f.y += f.vy * api.motionScale() * api.preset().speed;
            f.x += tilt.x * 3 * api.motionScale() * api.preset().intensity;
            if (f.y > s.h) { f.y = -12; f.x = Math.random() * s.w; }
            if (f.x < -12) f.x = s.w;
            if (f.x > s.w) f.x = -12;
            f.view.setFrame_([f.x, f.y, 12, 12]);
        }
    },
    onHot: function (api) {
        for (const f of flakes) f.view.setHidden_(true);
        api.stopMotion();
    },
    onStop: function () { flakes = []; }
});
