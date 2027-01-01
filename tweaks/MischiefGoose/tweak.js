const SPRITES = {};
const P = "ermg-";
let goose = null, sign = null, broom = null, label = null;
let prints = [];
let phase = "idle", x = -40, frame = 0, started = 0, fleeing = false;

function clearPrints() {
    for (const p of prints) { try { p.setHidden_(true); } catch (_) {} }
}

function startPrank(api) {
    phase = "walk";
    x = -40;
    fleeing = false;
    started = Date.now();
    clearPrints();
    if (goose) goose.setHidden_(false);
    if (sign) sign.setHidden_(false);
    if (label) label.setHidden_(false);
    if (broom) broom.setHidden_(true);
    api.log("goose start");
}

ER.start({
    name: "Mischief Goose",
    prefix: P,
    interval: 0.08,
    onStart: function (api) {
        const root = api.root();
        const s = api.screen();
        goose = api.image([0, s.h * 0.55, 56, 56], "walk", true);
        sign = api.image([0, s.h * 0.55 - 18, 64, 28], "sign", false);
        label = api.label([0, s.h * 0.55 - 16, 64, 22], "وين القهوة؟", 11);
        broom = api.image([0, s.h * 0.55, 56, 40], "broom", false);
        goose.setHidden_(true); sign.setHidden_(true); label.setHidden_(true); broom.setHidden_(true);
        api.add(root, goose); api.add(root, sign); api.add(root, label); api.add(root, broom);
        api.tap(goose, P + "goose");
        goose.setUserInteractionEnabled_(true);
        for (let i = 0; i < 20; i++) {
            const p = api.image([0, 0, 16, 16], "print", false);
            p.setHidden_(true);
            api.add(api.root(), p);
            prints.push(p);
        }
        if (api.prefBool("startPrank")) startPrank(api);
    },
    onGesture: function (name) {
        if (name === P + "goose" && phase === "walk") fleeing = true;
    },
    onBanner: function (api) {
        if (phase !== "walk") return;
        const move = api.mood("goose-banner", ["flee", "look"]);
        if (move === "flee") fleeing = true;
    },
    onDoubleTap: function (name) {
        if (name !== P + "goose" || phase !== "walk") return;
        fleeing = true;
        phase = "clean";
        goose.setHidden_(true); sign.setHidden_(true); label.setHidden_(true);
        broom.setHidden_(false);
        x = -40;
    },
    onPrefs: function (api) {
        if (api.prefBool("startPrank") && phase === "idle") startPrank(api);
    },
    onTick: function (api) {
        frame++;
        if (phase === "idle") return;
        const s = api.screen();
        const y = s.h * 0.55;
        if (phase === "walk") {
            const pace = api.preset().speed;
            x += (fleeing ? 14 : 5) * pace;
            api.setSprite(goose, fleeing ? "flee" : "walk", frame);
            const gs = Math.round(64 * api.preset().size);
            goose.setFrame_([x, y, gs, gs]);
            sign.setFrame_([x, y - 20, 64, 28]);
            label.setFrame_([x, y - 18, 64, 22]);
            if (!fleeing && frame % 6 === 0) {
                const p = prints.find(function (item) { try { return item.hidden(); } catch (_) { return false; } });
                if (p) {
                    p.setHidden_(false);
                    p.setFrame_([x + 8, y + 44, 16, 16]);
                }
            }
            if (x > s.w + 20 || Date.now() - started > 10000) {
                phase = "clean";
                goose.setHidden_(true); sign.setHidden_(true); label.setHidden_(true);
                broom.setHidden_(false);
                x = -40;
            }
        } else if (phase === "clean") {
            x += 10 * api.preset().speed;
            api.setSprite(broom, "broom", frame);
            broom.setFrame_([x, y + 10, 56, 40]);
            for (const p of prints) {
                const f = api.frame(p);
                if (f[0] < x + 20) p.setHidden_(true);
            }
            if (x > s.w + 20) {
                clearPrints();
                broom.setHidden_(true);
                phase = "idle";
            }
        }
    },
    onStop: function () {
        clearPrints();
        prints = [];
        goose = sign = broom = label = null;
        phase = "idle";
    }
});
