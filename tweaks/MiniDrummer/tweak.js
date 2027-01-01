const SPRITES = {};
const P = "ermd-";
let camel = null, drum = null, note = null, hat = null;
let hits = 0, frame = 0, bounce = 0;

ER.start({
    name: "Mini Drummer",
    prefix: P,
    interval: 0.2,
    onStart: function (api) {
        const s = api.screen();
        camel = api.image([18, s.h - 168, 52, 46], "camel", false);
        drum = api.image([70, s.h - 150, 48, 34], "drum", true);
        note = api.image([96, s.h - 180, 18, 22], "note", false);
        hat = api.image([22, s.h - 186, 36, 22], "hat", false);
        note.setHidden_(true);
        hat.setHidden_(true);
        api.add(api.root(), camel); api.add(api.root(), drum); api.add(api.root(), note); api.add(api.root(), hat);
        api.tap(drum, P + "drum");
    },
    onGesture: function (name) {
        if (name !== P + "drum") return;
        hits++;
        bounce = 6;
        note.setHidden_(false);
        if (hits >= 8) hat.setHidden_(false);
    },
    onTick: function (api) {
        frame++;
        const media = api.mediaState();
        const dancing = !api.prefBool("silent") && api.prefBool("danceWithMedia") && media === "playing";
        api.setSprite(camel, "camel", dancing || bounce ? frame : 0);
        if (bounce > 0) bounce--;
        else if (!dancing) note.setHidden_(true);
        if (media === "paused") note.setHidden_(false);
        if (hits >= 16) api.setSprite(hat, "hat", 1);
        else if (hits >= 8) api.setSprite(hat, "hat", 0);
        if (hits >= 24) api.setSprite(hat, "hat", 2);
    },
    onStop: function () { camel = drum = note = hat = null; hits = 0; }
});
