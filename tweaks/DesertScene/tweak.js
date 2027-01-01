const SPRITES = {};
let sky = null, dune = null, sun = null, fire = null, stars = [], meteor = null, palm = null;
let bits = [];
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
        palm = api.image([18, s.h - 210, 36, 48], "palm", false);
        api.add(api.root(), sky); api.add(api.root(), dune); api.add(api.root(), sun); api.add(api.root(), fire); api.add(api.root(), meteor); api.add(api.root(), palm);
        for (let i = 0; i < 6; i++) {
            const bit = api.image([0, 0, 10, 10], "rain", false);
            bit.setHidden_(true);
            api.add(api.root(), bit);
            bits.push({ view: bit, x: 20 + i * 50, y: top + 40 });
        }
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
        if (palm) palm.setHidden_(!show);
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
        const weather = api.prefBool("weather") && show && !api.reduceMotion();
        const rain = weather && hour >= 6 && hour < 11;
        const sand = weather && hour >= 13 && hour < 16;
        for (let i = 0; i < bits.length; i++) {
            const bit = bits[i];
            if (!rain && !sand) { bit.view.setHidden_(true); continue; }
            bit.view.setHidden_(false);
            api.setSprite(bit.view, sand ? "sand" : "rain", 0);
            bit.y += sand ? 1.2 : 3;
            bit.x += sand ? 2.4 : 0.2;
            if (bit.y > api.screen().h - 40) bit.y = api.safeTop() + 20;
            if (bit.x > api.screen().w) bit.x = 8;
            bit.view.setFrame_([bit.x, bit.y, 10, 10]);
        }
    },
    onStop: function () { sky = dune = sun = fire = meteor = palm = null; stars = []; bits = []; }
});
