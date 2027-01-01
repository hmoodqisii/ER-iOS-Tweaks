const SPRITES = {};
let label = null, bits = [];
let phase = "idle", mark = 0;

ER.start({
    name: "Creator Stage",
    prefix: "ercs-",
    interval: 0.2,
    onStart: function (api) {
        const s = api.screen();
        label = api.label([24, s.h / 2 - 20, s.w - 48, 40], "", 28);
        label.setHidden_(true);
        api.add(api.root(), label);
        if (api.prefBool("startShow")) { phase = "count"; mark = Date.now(); }
    },
    onPrefs: function (api) {
        if (api.prefBool("startShow") && phase === "idle") { phase = "count"; mark = Date.now(); }
    },
    onTick: function (api) {
        if (phase === "idle") return;
        const elapsed = (Date.now() - mark) / 1000;
        label.setHidden_(false);
        if (phase === "count") {
            const n = 3 - Math.floor(elapsed);
            label.setText_(n > 0 ? String(n) : "Go");
            if (elapsed >= 3) { phase = "name"; mark = Date.now(); }
        } else if (phase === "name") {
            const handle = api.prefStr("handle", "");
            label.setText_(handle || " ");
            if (elapsed >= api.prefNum("holdSec", 4)) { phase = "party"; mark = Date.now(); }
        } else if (phase === "party") {
            const s = api.screen();
            if (bits.length < 10) {
                const v = api.image([Math.random() * s.w, 80 + Math.random() * 80, 12, 12], "bit", false);
                api.setSprite(v, "bit", bits.length);
                api.add(api.root(), v);
                bits.push(v);
            }
            if (elapsed >= 2) {
                for (const b of bits) { try { b.removeFromSuperview(); } catch (_) {} }
                bits = [];
                label.setHidden_(true);
                phase = "idle";
            }
        }
    },
    onStop: function () { label = null; bits = []; phase = "idle"; }
});
