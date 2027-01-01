const SPRITES = {};
const P = "erda-";
let fish = [];
let frame = 0;

function rebuild(api) {
    for (const f of fish) { try { f.view.removeFromSuperview(); } catch (_) {} }
    fish = [];
    const n = api.prefStr("crowd", "calm") === "busy" ? 12 : 8;
    const dock = api.dock();
    const y = api.prefBool("coverDock") ? dock[1] + 8 : dock[1] - 28;
    for (let i = 0; i < n; i++) {
        const gold = i === n - 1;
        const view = api.image([dock[0] + i * 18, y, 28, 16], gold ? "gold" : "fish", true);
        api.add(api.root(), view);
        api.tap(view, P + "fish");
        fish.push({ view: view, x: dock[0] + 8 + i * 22, y: y, vx: (i % 2 ? 1 : -1) * (1.2 + (i % 3) * 0.3), gold: gold, boost: 0 });
    }
}

ER.start({
    name: "Dock Aquarium",
    prefix: P,
    interval: 0.1,
    onStart: function (api) { rebuild(api); },
    onGesture: function (name) {
        if (name !== P + "fish") return;
        for (const f of fish) f.boost = Math.round(12 * ER.api.preset().intensity);
    },
    onPrefs: function (api) { rebuild(api); },
    onTick: function (api) {
        frame++;
        const dock = api.dock();
        const night = api.hour() >= 21 || api.hour() < 6;
        const left = dock[0];
        const right = dock[0] + dock[2] - 28;
        for (const f of fish) {
            const speed = f.boost > 0 ? 2.4 : 1;
            if (f.boost > 0) f.boost--;
            if (night && !f.gold && frame % 8 !== 0) {
                f.view.setAlpha_(0.45);
            } else {
                f.view.setAlpha_(1);
                f.x += f.vx * speed * api.motionScale() * api.preset().speed;
            }
            if (f.x < left) { f.x = left; f.vx = Math.abs(f.vx); }
            if (f.x > right) { f.x = right; f.vx = -Math.abs(f.vx); }
            f.view.setFrame_([f.x, f.y + Math.sin((frame + f.x) / 8) * 3, 28, 16]);
            api.setSprite(f.view, f.gold ? "gold" : "fish", frame);
        }
    },
    onStop: function () { fish = []; }
});
