const SPRITES = {};
const P = "erwb-";
const KEY = "er.water.buddy.count";
let drop = null, drank = null, later = null, countLabel = null;
let cups = 0, nextAt = 0, showing = false;

function todayKey() {
    const d = new Date();
    return KEY + "." + d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
}

ER.start({
    name: "Water Buddy",
    prefix: P,
    interval: 1,
    onStart: function (api) {
        const band = api.island();
        if (api.prefBool("clearCount")) api.storeDel(todayKey());
        if (api.prefBool("saveCount")) cups = Number(api.storeGet(todayKey())) || 0;
        drop = api.image([band.x + band.w / 2 - 14, band.y + band.h + 8, 28, 32], "sad", false);
        drank = api.label([band.x - 10, band.y + band.h + 44, 54, 22], "شربت", 12);
        later = api.label([band.x + 50, band.y + band.h + 44, 54, 22], "بعدين", 12);
        countLabel = api.label([band.x + 10, band.y + band.h + 68, 80, 18], "", 11);
        drank.setUserInteractionEnabled_(true);
        later.setUserInteractionEnabled_(true);
        drop.setHidden_(true); drank.setHidden_(true); later.setHidden_(true);
        api.add(api.root(), drop); api.add(api.root(), drank); api.add(api.root(), later); api.add(api.root(), countLabel);
        api.tap(drank, P + "drank");
        api.tap(later, P + "later");
        nextAt = Date.now() + api.prefNum("everyMin", 45) * 60000;
        countLabel.setText_(cups + " / " + api.prefNum("goal", 8));
    },
    onGesture: function (name) {
        const api = ER.api;
        if (name === P + "drank") {
            cups++;
            api.setSprite(drop, "happy", 0);
            if (api.prefBool("saveCount")) api.storeSet(todayKey(), cups);
            countLabel.setText_(cups + " / " + api.prefNum("goal", 8));
        }
        if (name === P + "drank" || name === P + "later") {
            showing = false;
            drop.setHidden_(true); drank.setHidden_(true); later.setHidden_(true);
            nextAt = Date.now() + api.prefNum("everyMin", 45) * 60000;
        }
    },
    onTick: function (api) {
        if (api.views("CSCoverSheetView").length) {
            drop.setHidden_(true); drank.setHidden_(true); later.setHidden_(true); countLabel.setHidden_(true);
            return;
        }
        countLabel.setHidden_(false);
        if (!showing && Date.now() >= nextAt) {
            showing = true;
            drop.setHidden_(false); drank.setHidden_(false); later.setHidden_(false);
            api.setSprite(drop, "sad", 0);
        }
    },
    onStop: function () { drop = drank = later = countLabel = null; showing = false; }
});
