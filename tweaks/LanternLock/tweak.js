const SPRITES = {};
let lanterns = [], moon = null, label = null;
let frame = 0;

function daysLeft(text) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text || ""));
    if (!m) return null;
    const target = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((target - today) / 86400000);
}

ER.start({
    name: "Lantern Lock",
    prefix: "erll-",
    interval: 0.5,
    onStart: function (api) {
        const s = api.screen();
        moon = api.image([s.w / 2 - 14, 168, 28, 28], "moon", false);
        label = api.label([24, 200, s.w - 48, 24], "", 14);
        api.add(api.root(), moon); api.add(api.root(), label);
        const n = api.prefBool("daily") ? 1 : 3;
        for (let i = 0; i < n; i++) {
            const v = api.image([40 + i * 70, 230, 28, 40], "lantern", false);
            api.add(api.root(), v);
            lanterns.push(v);
        }
    },
    onTick: function (api) {
        frame++;
        const onLock = api.views("CSCoverSheetView").length > 0;
        moon.setHidden_(!onLock);
        label.setHidden_(!onLock);
        const left = daysLeft(api.prefStr("eventDate", "2027-02-08"));
        const name = api.prefStr("eventName", "Ramadan");
        if (left === null) label.setText_(name);
        else if (left > 0) label.setText_(name + " · " + left + " days");
        else label.setText_(name + " mubarak");
        for (let i = 0; i < lanterns.length; i++) {
            lanterns[i].setHidden_(!onLock);
            lanterns[i].setFrame_([40 + i * 70, 230 + Math.sin((frame + i) / 3) * 4, 28, 40]);
            api.setSprite(lanterns[i], "lantern", frame);
        }
    },
    onStop: function () { lanterns = []; moon = label = null; }
});
