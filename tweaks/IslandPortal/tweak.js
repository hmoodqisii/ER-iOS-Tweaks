const SPRITES = {};
const P = "erpo-";
let mark = null, gate = null, bits = [];
let openUntil = 0, frame = 0;

function closePortal() {
    openUntil = 0;
    if (gate) gate.setHidden_(true);
    for (const b of bits) b.setHidden_(true);
}

ER.start({
    name: "Island Portal",
    prefix: P,
    interval: 0.08,
    onStart: function (api) {
        const band = api.island();
        mark = api.view([band.x + band.w / 2 - 10, band.y + band.h + 6, 20, 20], true);
        mark.setBackgroundColor_(api.color(0.6, 0.4, 0.9, 0.7));
        try { mark.layer().setCornerRadius_(10); } catch (_) {}
        gate = api.image([band.x + band.w / 2 - 28, band.y + band.h + 28, 56, 56], "portal", false);
        gate.setHidden_(true);
        api.add(api.root(), mark); api.add(api.root(), gate);
        api.tap(mark, P + "mark");
        for (let i = 0; i < 4; i++) {
            const p = api.image([0, 0, 18, 18], "planet", false);
            p.setHidden_(true);
            api.add(api.root(), p);
            bits.push(p);
        }
    },
    onGesture: function (name) {
        if (name === P + "mark") openUntil = Date.now() + 8000;
    },
    onTick: function (api) {
        frame++;
        if (!openUntil) return;
        if (Date.now() > openUntil) { closePortal(); return; }
        const band = api.island();
        const cx = band.x + band.w / 2;
        const cy = band.y + band.h + 56;
        gate.setHidden_(false);
        api.setSprite(gate, "portal", frame);
        gate.setFrame_([cx - 28, cy - 28, 56, 56]);
        const theme = api.prefStr("theme", "space");
        for (let i = 0; i < bits.length; i++) {
            const a = frame / 8 + i * 1.6;
            bits[i].setHidden_(false);
            bits[i].setFrame_([cx + Math.cos(a) * 36 - 9, cy + Math.sin(a) * 22 - 9, 18, 18]);
            api.setSprite(bits[i], "planet", theme === "gold" ? 3 : i);
        }
    },
    onStop: function () { mark = gate = null; bits = []; openUntil = 0; }
});
