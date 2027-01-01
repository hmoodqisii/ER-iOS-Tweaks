const SPRITES = {};
let thief = null, copy = null;
let phase = "idle", x = 0, home = null, frame = 0;

ER.start({
    name: "Shadow Thief",
    prefix: "erst-",
    interval: 0.08,
    onStart: function (api) {
        thief = api.image([-40, 240, 36, 42], "thief", true);
        api.tap(thief, "erst-thief");
        thief.setHidden_(true);
        api.add(api.root(), thief);
        if (api.prefBool("startPrank")) {
            const icons = api.icons();
            if (icons.length) {
                home = icons[0].rect;
                copy = api.snapshot(icons[0].view) || api.view(home, false);
                copy.setFrame_(home);
                api.add(api.root(), copy);
                phase = "steal";
                x = -40;
                thief.setHidden_(false);
            }
        }
    },
    onGesture: function (name) {
        if (name === "erst-thief" && phase === "steal") phase = "back";
    },
    onDoubleTap: function (name) {
        if (name !== "erst-thief") return;
        if (copy) { try { copy.removeFromSuperview(); } catch (_) {} copy = null; }
        if (thief) thief.setHidden_(true);
        phase = "idle";
    },
    onPrefs: function (api) {
        if (api.prefBool("startPrank") && phase === "idle") {
            const icons = api.icons();
            if (!icons.length) return;
            home = icons[0].rect;
            copy = api.snapshot(icons[0].view) || api.view(home, false);
            copy.setFrame_(home);
            api.add(api.root(), copy);
            phase = "steal";
            x = -40;
            thief.setHidden_(false);
        }
    },
    onTick: function (api) {
        frame++;
        if (phase === "idle" || !home) return;
        if (api.views("CSCoverSheetView").length) {
            if (copy) { try { copy.removeFromSuperview(); } catch (_) {} copy = null; }
            thief.setHidden_(true);
            phase = "idle";
            return;
        }
        api.setSprite(thief, "thief", frame);
        if (phase === "steal") {
            x += 8 * api.preset().speed;
            thief.setFrame_([x, home[1], 36, 42]);
            if (copy) copy.setFrame_([x + 20, home[1], home[2], home[3]]);
            if (x > api.screen().w - 50) phase = "back";
        } else if (phase === "back") {
            x -= 8 * api.preset().speed;
            thief.setFrame_([x, home[1], 36, 42]);
            if (copy) copy.setFrame_([Math.max(home[0], x + 20), home[1], home[2], home[3]]);
            if (x <= home[0]) {
                if (copy) { try { copy.removeFromSuperview(); } catch (_) {} copy = null; }
                thief.setHidden_(true);
                phase = "idle";
            }
        }
    },
    onStop: function () {
        if (copy) { try { copy.removeFromSuperview(); } catch (_) {} }
        thief = copy = null;
        phase = "idle";
    }
});
