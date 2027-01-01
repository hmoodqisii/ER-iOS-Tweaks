const SPRITES = {};
const P = "erdg-";
let plants = [];
let fly = null, frame = 0, grown = 0;

function theme(api) {
    const t = api.prefStr("theme", "plain");
    if (t === "plain") {
        const occ = api.occasion();
        if (occ === "ramadan" || occ === "fitr" || occ === "adha") return "ramadan";
        if (occ === "national" || occ === "founding") return "national";
    }
    return ["plain", "spring", "ramadan", "national"].indexOf(t) >= 0 ? t : "plain";
}

ER.start({
    name: "Dock Garden",
    prefix: P,
    interval: 1,
    onStart: function (api) {
        const dock = api.dock();
        fly = api.image([0, 0, 20, 16], "fly", false);
        fly.setHidden_(true);
        api.add(api.root(), fly);
        for (let i = 0; i < 3; i++) {
            const view = api.image([dock[0] + 24 + i * 48, dock[1] - 36, 28, 36], theme(api), true);
            api.add(api.root(), view);
            api.tap(view, P + "plant");
            plants.push(view);
        }
        grown = 0;
    },
    onGesture: function (name) {
        if (name !== P + "plant" || !fly) return;
        const dock = ER.api.dock();
        fly.setHidden_(false);
        fly.setFrame_([dock[0] + 40, dock[1] - 58, 20, 16]);
    },
    onPrefs: function (api) {
        for (const p of plants) api.setSprite(p, theme(api), Math.min(3, grown));
    },
    onTick: function (api) {
        frame++;
        const docks = api.views("SBFloatingDockPlatterView");
        const visible = docks.length > 0;
        const step = api.prefBool("fastGrow") ? 1 : 8;
        if (frame % step === 0 && grown < 3) grown++;
        const dock = api.dock();
        for (let i = 0; i < plants.length; i++) {
            plants[i].setHidden_(!visible);
            plants[i].setFrame_([dock[0] + 24 + i * 48, dock[1] - 36, 28, 36]);
            api.setSprite(plants[i], theme(api), grown);
        }
        if (fly) api.setSprite(fly, "fly", frame);
    },
    onStop: function () { plants = []; fly = null; grown = 0; }
});
