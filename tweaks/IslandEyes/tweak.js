const SPRITES = {};
const P = "erie-";
let left = null, right = null, pad = null, tear = null;
let frame = 0, mood = 0, moodUntil = 0, lookHold = 2, blinkUntil = 0;

function eyeSize(api) {
    const s = Math.round(28 * api.preset().size);
    return Math.max(22, Math.min(40, s));
}

function place(api) {
    const band = api.island();
    const s = eyeSize(api);
    const y = band.y + band.h + 4 + api.prefNum("offsetY", 0);
    const cx = band.x + band.w / 2;
    if (left) left.setFrame_([cx - s - 4, y, s, Math.round(s * 0.8)]);
    if (right) right.setFrame_([cx + 4, y, s, Math.round(s * 0.8)]);
    if (pad) pad.setFrame_([cx - s, y + Math.round(s * 0.85), s * 2, 18]);
    if (tear) tear.setFrame_([cx + s - 4, y + 14, 12, 16]);
}

function lookFromTap(api, recognizer) {
    try {
        const pt = recognizer.locationInView_(api.host());
        const band = api.island();
        const dx = Number(pt[0]) - (band.x + band.w / 2);
        if (dx < -36) lookHold = 0;
        else if (dx < -12) lookHold = 1;
        else if (dx > 36) lookHold = 4;
        else if (dx > 12) lookHold = 3;
        else lookHold = 2;
        moodUntil = frame + 16;
    } catch (_) {
        lookHold = 2;
    }
}

ER.start({
    name: "Island Eyes",
    prefix: P,
    interval: 0.12,
    onStart: function (api) {
        const root = api.root();
        left = api.image([0, 0, 28, 22], "look", false);
        right = api.image([0, 0, 28, 22], "look", false);
        tear = api.image([0, 0, 12, 16], "tear", false);
        tear.setHidden_(true);
        pad = api.view([0, 0, 56, 18], true);
        pad.setBackgroundColor_(api.color(1, 1, 1, 0.08));
        api.add(root, left); api.add(root, right); api.add(root, tear); api.add(root, pad);
        api.tap(pad, P + "pad");
        place(api);
    },
    onGesture: function (name, recognizer) {
        if (name !== P + "pad") return;
        lookFromTap(ER.api, recognizer);
        mood = 1;
    },
    onDoubleTap: function (name) {
        if (name !== P + "pad") return;
        blinkUntil = frame + 4;
        mood = 0;
    },
    onBanner: function (api) {
        const look = api.mood("eyes-banner", [0, 1, 3, 4]);
        lookHold = look;
        moodUntil = frame + 14;
        blinkUntil = frame + 2;
    },
    onTick: function (api) {
        frame++;
        place(api);
        const night = api.prefBool("nightSleep") && (api.hour() >= 22 || api.hour() < 7);
        const bat = api.battery();
        const low = bat.level >= 0 && bat.level <= 0.2 && !api.charging(bat.state);
        tear.setHidden_(!low);
        if (night) {
            api.setSprite(left, "sleep", frame);
            api.setSprite(right, "sleep", frame);
            return;
        }
        if (frame < blinkUntil || (!api.reduceMotion() && frame % Math.max(8, Math.round(16 / api.preset().speed)) === 0)) {
            api.setSprite(left, "blink", frame);
            api.setSprite(right, "blink", frame);
            return;
        }
        if (frame < moodUntil) {
            api.setSprite(left, "look", lookHold);
            api.setSprite(right, "look", lookHold);
            return;
        }
        const span = Math.max(6, Math.round(10 / api.preset().speed));
        const look = Math.floor(frame / span) % 5;
        api.setSprite(left, "look", look);
        api.setSprite(right, "look", look);
        mood = 0;
    },
    onStop: function () { left = right = pad = tear = null; frame = 0; lookHold = 2; }
});
