const SPRITES = {};
const P = "ercb-";
let dallah = null, cup = null, steam = null, dateView = null;
let playing = false, t0 = 0, lastState = null, frame = 0;

function themeName(api) {
    const t = api.prefStr("theme", "dallah");
    return t === "rocket" || t === "rose" ? t : "dallah";
}

function place(api) {
    const band = api.island();
    const z = api.preset().size;
    const y = band.y + band.h + 6;
    if (dallah) dallah.setFrame_([band.x + band.w / 2 - 34 * z, y, 48 * z, 48 * z]);
    if (cup) cup.setFrame_([band.x + band.w / 2 + 10, y + 20, 40 * z, 40 * z]);
    if (steam) steam.setFrame_([band.x + band.w / 2 + 18, y - 8, 22 * z, 28 * z]);
    if (dateView) dateView.setFrame_([band.x + band.w / 2 - 10, y + 62, 24, 24]);
}

function begin(api) {
    playing = true;
    t0 = Date.now();
    if (dallah) dallah.setHidden_(false);
    if (cup) cup.setHidden_(false);
    if (steam) steam.setHidden_(false);
    api.log("scene start");
}

ER.start({
    name: "Charge Brew",
    prefix: P,
    interval: 0.12,
    onStart: function (api) {
        const root = api.root();
        dallah = api.image([0, 0, 48, 48], themeName(api), true);
        cup = api.image([0, 0, 40, 40], "cup", true);
        steam = api.image([0, 0, 22, 28], "steam", false);
        dateView = api.image([0, 0, 24, 24], "date", false);
        dallah.setHidden_(true); cup.setHidden_(true); steam.setHidden_(true); dateView.setHidden_(true);
        api.add(root, dallah); api.add(root, cup); api.add(root, steam); api.add(root, dateView);
        api.tap(dallah, P + "pot");
        api.tap(cup, P + "cup");
        place(api);
        lastState = api.battery().state;
        if (api.prefBool("preview")) begin(api);
    },
    onGesture: function (name) {
        if (name === P + "pot" || name === P + "cup") begin(ER.api);
    },
    onDoubleTap: function (name) {
        if (name !== P + "cup" && name !== P + "pot") return;
        if (dateView) dateView.setHidden_(false);
        begin(ER.api);
    },
    onTick: function (api) {
        frame++;
        const bat = api.battery();
        if (lastState !== null && !api.charging(lastState) && api.charging(bat.state)) begin(api);
        lastState = bat.state;
        if (api.prefBool("preview") && !playing) begin(api);
        if (!playing) return;
        place(api);
        const elapsed = (Date.now() - t0) / 1000;
        const pace = Math.max(1, Math.round(frame * api.preset().speed));
        api.setSprite(dallah, themeName(api), pace);
        const fill = Math.max(0, Math.min(5, Math.round((bat.level < 0 ? 0.5 : bat.level) * 5)));
        api.setSprite(cup, "cup", fill);
        api.setSprite(steam, "steam", pace);
        if (bat.level >= 0.99) dateView.setHidden_(false);
        const life = 5 / Math.max(0.6, api.preset().speed);
        if (elapsed > life) {
            playing = false;
            dallah.setHidden_(true); cup.setHidden_(true); steam.setHidden_(true); dateView.setHidden_(true);
        }
    },
    onPrefs: function (api) {
        if (api.prefBool("preview")) begin(api);
    },
    onStop: function () {
        dallah = cup = steam = dateView = null;
        playing = false;
        lastState = null;
    }
});
