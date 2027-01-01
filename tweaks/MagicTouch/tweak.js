const SPRITES = {};
const P = "ermt-";
let pad = null, bits = [];
let hooked = false, frame = 0;

function shape(api) {
    const s = api.prefStr("shape", "star");
    return s === "ripple" || s === "heart" ? s : "star";
}

function spawn(api, x, y) {
    const v = api.image([x - 10, y - 10, 20, 20], shape(api), false);
    api.add(api.root(), v);
    bits.push({ view: v, life: 8 });
    if (bits.length > 12) {
        const old = bits.shift();
        try { old.view.removeFromSuperview(); } catch (_) {}
    }
}

ER.start({
    name: "Magic Touch",
    prefix: P,
    interval: 0.1,
    onStart: function (api) {
        const s = api.screen();
        pad = api.view([s.w - 64, s.h - 180, 48, 48], true);
        pad.setBackgroundColor_(api.color(1, 1, 1, 0.12));
        api.add(api.root(), pad);
        api.tap(pad, P + "pad");
        if (api.prefBool("fullScreen") && !hooked) {
            hooked = true;
            try {
                hook("UIWindow", "hitTest:withEvent:", function (self, orig, point, event) {
                    const hit = orig();
                    try {
                        if (api.views("CSCoverSheetView").length) return hit;
                        const x = Number(point[0]), y = Number(point[1]);
                        if (Number.isFinite(x) && Number.isFinite(y)) spawn(api, x, y);
                    } catch (_) {}
                    return hit;
                });
            } catch (e) { api.log("fullscreen hook", String(e)); }
        }
    },
    onGesture: function (name, rec) {
        if (name !== P + "pad") return;
        const api = ER.api;
        const f = api.frame(pad);
        spawn(api, f[0] + 24, f[1] + 24);
    },
    onTick: function (api) {
        frame++;
        bits = bits.filter(function (b) {
            b.life--;
            b.view.setAlpha_(Math.max(0, b.life / 8));
            if (b.life <= 0) { try { b.view.removeFromSuperview(); } catch (_) {} return false; }
            return true;
        });
    },
    onStop: function () { pad = null; bits = []; }
});
