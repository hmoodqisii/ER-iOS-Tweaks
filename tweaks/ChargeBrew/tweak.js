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
    const y = band.y + band.h + 6;
    if (dallah) dallah.setFrame_([band.x + band.w / 2 - 28, y, 40, 40]);
    if (cup) cup.setFrame_([band.x + band.w / 2 + 8, y + 18, 36, 36]);
    if (steam) steam.setFrame_([band.x + band.w / 2 + 16, y - 4, 20, 24]);
    if (dateView) dateView.setFrame_([band.x + band.w / 2 - 10, y + 56, 22, 22]);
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
    interval: 0.25,
    onStart: function (api) {
        const root = api.root();
        dallah = api.image([0, 0, 40, 40], themeName(api), false);
        cup = api.image([0, 0, 36, 36], "cup", false);
        steam = api.image([0, 0, 20, 24], "steam", false);
        dateView = api.image([0, 0, 22, 22], "date", false);
        dallah.setHidden_(true); cup.setHidden_(true); steam.setHidden_(true); dateView.setHidden_(true);
        api.add(root, dallah); api.add(root, cup); api.add(root, steam); api.add(root, dateView);
        place(api);
        lastState = api.battery().state;
        if (api.prefBool("preview")) begin(api);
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
        api.setSprite(dallah, themeName(api), frame);
        const fill = Math.max(0, Math.min(5, Math.round((bat.level < 0 ? 0.5 : bat.level) * 5)));
        api.setSprite(cup, "cup", fill);
        api.setSprite(steam, "steam", frame);
        if (bat.level >= 0.99) dateView.setHidden_(false);
        if (elapsed > 5) {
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
