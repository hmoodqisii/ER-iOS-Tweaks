const SPRITES = {};
const P = "ercb-";
let dallah = null, cup = null, steam = null, dateView = null;
let playing = false, celebrate = false, unplugUntil = 0, lastState = null, frame = 0;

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

function showScene(on) {
    if (dallah) dallah.setHidden_(!on);
    if (cup) cup.setHidden_(!on);
    if (steam) steam.setHidden_(!on);
    if (!on && dateView) dateView.setHidden_(true);
}

function begin(api) {
    playing = true;
    celebrate = false;
    showScene(true);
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
        showScene(false);
        api.add(root, dallah); api.add(root, cup); api.add(root, steam); api.add(root, dateView);
        api.tap(dallah, P + "pot");
        api.tap(cup, P + "cup");
        place(api);
        lastState = api.battery().state;
        if (api.prefBool("preview") || api.charging(lastState)) begin(api);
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
        const charging = api.charging(bat.state);
        if (lastState !== null && !api.charging(lastState) && charging) begin(api);
        if (lastState !== null && api.charging(lastState) && !charging) {
            unplugUntil = Date.now() + 1600;
            playing = true;
            showScene(true);
            api.log("unplug");
        }
        lastState = bat.state;
        if (api.prefBool("preview") && !playing && !charging) begin(api);
        if (charging) playing = true;
        if (!playing && Date.now() > unplugUntil) {
            showScene(false);
            return;
        }
        if (!playing) return;
        place(api);
        const pace = Math.max(1, Math.round(frame * api.preset().speed * (celebrate ? 1.6 : 1)));
        api.setSprite(dallah, themeName(api), pace);
        const level = bat.level < 0 ? 0.5 : bat.level;
        const fill = Math.max(0, Math.min(5, Math.round(level * 5)));
        api.setSprite(cup, "cup", fill);
        api.setSprite(steam, "steam", pace);
        if (charging && level >= 0.99) {
            celebrate = true;
            dateView.setHidden_(false);
        }
        if (!charging && Date.now() > unplugUntil && !api.prefBool("preview")) {
            playing = false;
            celebrate = false;
            showScene(false);
        }
    },
    onPrefs: function (api) {
        if (api.prefBool("preview")) begin(api);
    },
    onStop: function () {
        dallah = cup = steam = dateView = null;
        playing = false;
        celebrate = false;
        lastState = null;
    }
});
