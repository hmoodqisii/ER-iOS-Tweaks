const SPRITES = {};
let sky = null, dune = null, sun = null, fire = null, stars = [], meteor = null;
let frame = 0;

function locked(api) {
    return api.views("CSCoverSheetView").length > 0;
}

ER.start({
    name: "Desert Live Scene",
    prefix: "erds-",
    interval: 0.4,
    onStart: function (api) {
        const s = api.screen();
        const top = api.safeTop();
        sky = api.view([0, top, s.w, s.h - top], false);
        dune = api.image([0, s.h - 150, s.w, 70], "dune", false);
        sun = api.image([s.w - 70, top + 16, 36, 36], "sun", true);
        api.tap(sun, "erds-sun");
        fire = api.image([s.w / 2 - 12, s.h - 168, 24, 28], "fire", false);
        meteor = api.image([-40, top + 24, 36, 16], "meteor", false);
        api.add(api.root(), sky); api.add(api.root(), dune); api.add(api.root(), sun); api.add(api.root(), fire); api.add(api.root(), meteor);
        for (let i = 0; i < 8; i++) {
            const st = api.image([20 + i * 42, api.safeTop() + 24 + (i % 3) * 18, 12, 12], "star", false);
            api.add(api.root(), st);
            stars.push(st);
        }
    },
    onGesture: function (name) {
        if (name === "erds-sun") frame += 6;
    },
    onDoubleTap: function (name) {
        if (name === "erds-sun" && fire) fire.setHidden_(false);
    },
    onTick: function (api) {
        frame++;
        const where = api.prefStr("where", "home");
        const isLock = locked(api);
        const show = where === "both" || (where === "lock" ? isLock : !isLock);
        sky.setHidden_(!show); dune.setHidden_(!show); sun.setHidden_(!show); fire.setHidden_(!show);
        const hour = api.hour();
        const night = hour >= 19 || hour < 6;
        const dusk = hour === 17 || hour === 18;
        sky.setBackgroundColor_(night ? api.color(0.05, 0.07, 0.16, 0.28) : dusk ? api.color(0.7, 0.32, 0.12, 0.22) : api.color(0.45, 0.7, 0.95, 0.16));
        sun.setHidden_(!show || night);
        if (show && !night) {
            const s = api.screen();
            const t = Math.max(0, Math.min(1, (hour - 6) / 12));
            sun.setFrame_([16 + t * (s.w - 68), api.safeTop() + 16 + Math.sin(t * Math.PI) * -8, 36, 36]);
        }
        for (const st of stars) st.setHidden_(!show || !night);
        api.setSprite(fire, "fire", api.reduceMotion() ? 0 : frame);
        if (show && night && !api.reduceMotion() && frame % 20 === 0) {
            meteor.setHidden_(false);
            meteor.setFrame_([api.screen().w - (frame % 10) * 30, api.safeTop() + 28, 36, 16]);
        } else meteor.setHidden_(true);
    },
    onStop: function () { sky = dune = sun = fire = meteor = null; stars = []; }
});
