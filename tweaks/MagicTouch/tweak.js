const SPRITES = {};
const P = "ermt-";
let pad = null, bits = [];
let hooked = false, frame = 0;
const POOL = 12;

function shape(api) {
    const s = api.prefStr("shape", "star");
    return s === "ripple" || s === "heart" ? s : "star";
}

function spawn(api, x, y) {
    let slot = bits.find(function (b) { return b.life <= 0; });
    if (!slot) {
        if (bits.length >= POOL) slot = bits[0];
        else {
            const view = api.image([x - 10, y - 10, 20, 20], shape(api), false);
            api.add(api.root(), view);
            slot = { view: view, life: 0 };
            bits.push(slot);
        }
    }
    slot.life = api.reduceMotion() ? 4 : 8;
    slot.view.setHidden_(false);
    slot.view.setAlpha_(1);
    slot.view.setFrame_([x - 10, y - 10, 20, 20]);
    api.setSprite(slot.view, shape(api), 0);
}

ER.start({
    name: "Magic Touch",
    prefix: P,
    interval: 0.1,
    onStart: function (api) {
        const s = api.screen();
        const size = Math.max(44, Math.min(88, api.prefNum("padSize", 56)));
        pad = api.view([s.w - size - 16, s.h - 180, size, size], true);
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
        spawn(api, f[0] + f[2] / 2, f[1] + f[3] / 2);
    },
    onTick: function (api) {
        frame++;
        for (const b of bits) {
            if (b.life <= 0) { b.view.setHidden_(true); continue; }
            b.life--;
            b.view.setAlpha_(Math.max(0, b.life / 8));
            if (b.life <= 0) b.view.setHidden_(true);
        }
    },
    onStop: function () { pad = null; bits = []; }
});
