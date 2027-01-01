const SPRITES = {};
const P = "ersf-";
let bird = null, hat = null, bell = null;
let x = 40, y = 200, tx = 40, ty = 200, flying = false, frame = 0, wait = 0;

function coat(api) { return api.prefStr("coat", "shaheen") === "hur" ? "hur" : "shaheen"; }
function size(api) { return Math.max(32, Math.min(84, api.scaleSize(api.prefNum("size", 48)))); }

function perch(api) {
    const dock = api.dock();
    const icons = api.icons();
    if (icons.length) {
        const pick = icons[Math.floor(Math.random() * icons.length)];
        tx = pick.rect[0] + pick.rect[2] / 2 - size(api) / 2;
        ty = pick.rect[1] - size(api) + 8;
    } else {
        tx = dock[0] + 12 + Math.random() * Math.max(20, dock[2] - size(api) - 12);
        ty = dock[1] - size(api) + 6;
    }
    flying = true;
    wait = 0;
}

function dockPerch(api) {
    const dock = api.dock();
    tx = dock[0] + dock[2] / 2 - size(api) / 2;
    ty = dock[1] - size(api) + 6;
    flying = true;
    wait = 0;
}

ER.start({
    name: "Screen Falcon",
    prefix: P,
    interval: 0.06,
    onStart: function (api) {
        const root = api.root();
        const s = size(api);
        bird = api.image([x, y, s, s], coat(api) + "_idle", true);
        hat = api.image([x, y, s, s * 0.5], "burqa", false);
        bell = api.image([x, y, 16, 16], "bell", false);
        hat.setHidden_(true);
        api.add(root, bird); api.add(root, hat); api.add(root, bell);
        api.tap(bird, P + "bird");
        perch(api);
    },
    onGesture: function (name) {
        if (name === P + "bird") perch(ER.api);
    },
    onDoubleTap: function (name) {
        if (name === P + "bird") dockPerch(ER.api);
    },
    onBanner: function (api) {
        const move = api.mood("falcon-banner", ["perch", "dock"]);
        if (move === "dock") dockPerch(api);
        else perch(api);
    },
    onTick: function (api) {
        frame++;
        const s = size(api);
        const bat = api.battery();
        hat.setHidden_(!api.charging(bat.state));
        bell.setHidden_(!api.prefBool("bells"));
        if (flying) {
            const ease = api.reduceMotion() ? 1 : 0.16 * api.preset().speed;
            x += (tx - x) * Math.min(1, ease);
            y += (ty - y) * Math.min(1, ease);
            api.setSprite(bird, coat(api) + "_fly", frame);
            if (Math.abs(tx - x) < 2 && Math.abs(ty - y) < 2) {
                flying = false;
                wait = frame + Math.round(36 / api.preset().speed);
            }
        } else {
            api.setSprite(bird, coat(api) + "_idle", frame);
            if (frame >= wait) perch(api);
        }
        bird.setFrame_([x, y, s, s]);
        hat.setFrame_([x + 6, y - 4, s - 8, s * 0.45]);
        bell.setFrame_([x + s - 14, y + s - 16, 16, 16]);
    },
    onStop: function () { bird = hat = bell = null; flying = false; }
});
