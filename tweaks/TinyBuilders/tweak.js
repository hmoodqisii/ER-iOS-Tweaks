const SPRITES = {};
const P = "ertb-";
let ants = [];
let house = null, frame = 0, built = 0, phase = "build";

function reset(api) {
    for (const a of ants) { try { a.view.removeFromSuperview(); } catch (_) {} }
    ants = [];
    const n = Math.max(3, Math.min(5, api.prefNum("ants", 4)));
    const s = api.screen();
    for (let i = 0; i < n; i++) {
        const view = api.image([4, s.h - 210 + i * 8, 22, 16], "ant", false);
        api.add(api.root(), view);
        ants.push({ view: view, x: 4, dir: 1, carry: false });
    }
    built = 0;
    phase = "build";
}

ER.start({
    name: "Tiny Builders",
    prefix: P,
    interval: 0.12,
    onStart: function (api) {
        const s = api.screen();
        const theme = api.prefStr("theme", "house");
        house = api.image([s.w - 78, s.h - 220, 56, 48], theme === "tent" ? "tent" : "house", true);
        api.add(api.root(), house);
        api.tap(house, P + "house");
        reset(api);
    },
    onGesture: function (name) {
        if (name === P + "house" && house) ER.api.setSprite(house, "house", 1);
    },
    onPrefs: function (api) { reset(api); },
    onTick: function (api) {
        frame++;
        const s = api.screen();
        const goal = s.w - 90;
        for (const a of ants) {
            a.x += a.dir * 2.2 * api.preset().speed;
            if (phase === "build" && a.dir > 0 && a.x >= goal) { a.dir = -1; built++; }
            if (a.dir < 0 && a.x <= 6) a.dir = 1;
            if (phase === "clear" && a.dir < 0 && a.x <= 6) built = Math.max(0, built - 1);
            a.view.setFrame_([a.x, api.frame(a.view)[1], 22, 16]);
            api.setSprite(a.view, "ant", frame);
        }
        if (phase === "build" && built >= 12) phase = "show";
        if (phase === "show" && frame % 80 === 0) phase = "clear";
        if (phase === "clear" && built <= 0) phase = "build";
        house.setAlpha_(phase === "build" ? 0.35 + built / 20 : 1);
    },
    onStop: function () { ants = []; house = null; }
});
