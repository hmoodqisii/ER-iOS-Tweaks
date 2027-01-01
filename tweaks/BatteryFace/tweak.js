const SPRITES = {};
let face = null, poked = 0;

function mood(api, bat) {
    if (api.charging(bat.state)) return "charge";
    if (bat.level >= 0 && bat.level < 0.2) return "tired";
    if (bat.level >= 0.6) return "happy";
    return "ok";
}

ER.start({
    name: "Battery Face",
    prefix: "erbf-",
    interval: 5,
    onStart: function (api) {
        face = api.image([0, 0, 22, 22], "face_ok", true);
        api.add(api.root(), face);
        api.tap(face, "erbf-face");
    },
    onGesture: function (name) {
        if (name === "erbf-face") poked = 8;
    },
    onDoubleTap: function (name) {
        if (name === "erbf-face") poked = 16;
    },
    onTick: function (api) {
        const bat = api.battery();
        const coat = api.prefStr("coat", "face") === "cactus" ? "cactus" : "face";
        if (poked > 0) poked--;
        api.setSprite(face, coat + "_" + (poked > 0 ? "happy" : mood(api, bat)), 0);
        const bars = api.views("STUIStatusBarBatteryView");
        if (bars.length) {
            const r = api.convert(bars[0]) || api.frame(bars[0]);
            face.setFrame_([r[0] - 26, r[1] - 4, 22, 22]);
            face.setHidden_(false);
        } else {
            const s = api.screen();
            face.setFrame_([s.w - 78, 16, 22, 22]);
        }
    },
    onStop: function () { face = null; poked = 0; }
});
