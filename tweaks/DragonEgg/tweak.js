const SPRITES = {};
const P = "erde-";
const KEY = "er.dragon.egg.stage";
let egg = null, pet = null, heart = null;
let taps = 0, stage = 0, frame = 0, fed = 0;

function draw(api) {
    if (stage <= 0) {
        egg.setHidden_(false);
        pet.setHidden_(true);
        api.setSprite(egg, "egg", Math.min(2, Math.floor(taps / Math.max(1, api.prefNum("tapsToHatch", 8) / 3))));
    } else {
        egg.setHidden_(true);
        pet.setHidden_(false);
        api.setSprite(pet, "dragon", (stage - 1) * 2 + (frame % 2));
    }
}

ER.start({
    name: "Dragon Egg",
    prefix: P,
    interval: 0.25,
    onStart: function (api) {
        const s = api.screen();
        if (api.prefBool("clearSave")) api.storeDel(KEY);
        if (api.prefBool("saveStage")) {
            const saved = Number(api.storeGet(KEY));
            if (saved >= 1) stage = Math.min(3, saved);
        }
        egg = api.image([16, s.h - 180, 56, 64], "egg", true);
        pet = api.image([16, s.h - 180, 56, 56], "dragon", true);
        heart = api.image([78, s.h - 168, 22, 22], "heart", true);
        api.add(api.root(), egg); api.add(api.root(), pet); api.add(api.root(), heart);
        api.tap(egg, P + "egg");
        api.tap(pet, P + "pet");
        api.tap(heart, P + "feed");
        draw(api);
    },
    onGesture: function (name) {
        const api = ER.api;
        if (name === P + "egg" && stage <= 0) {
            taps++;
            if (taps >= api.prefNum("tapsToHatch", 8)) {
                stage = 1;
                if (api.prefBool("saveStage")) api.storeSet(KEY, stage);
            }
            draw(api);
        } else if (name === P + "feed" && stage > 0) {
            fed++;
            if (fed >= 3 && stage < 3) {
                stage++;
                fed = 0;
                if (api.prefBool("saveStage")) api.storeSet(KEY, stage);
            }
            draw(api);
        } else if (name === P + "pet" && stage > 0) {
            const mood = api.mood("dragon-pet", ["spark", "heart", "idle"]);
            if (mood === "heart") api.setSprite(heart, "heart", 0);
            else api.setSprite(pet, "dragon", stage);
        }
    },
    onTick: function (api) { frame++; draw(api); },
    onPrefs: function (api) {
        if (api.prefBool("clearSave")) { api.storeDel(KEY); stage = 0; taps = 0; fed = 0; }
    },
    onStop: function () { egg = pet = heart = null; }
});
