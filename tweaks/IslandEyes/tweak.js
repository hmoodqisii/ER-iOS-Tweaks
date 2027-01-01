const SPRITES = {};
const P = "erie-";
let left = null, right = null, pad = null, tear = null;
let frame = 0, mood = 0, moodUntil = 0;

function place(api) {
    const band = api.island();
    const y = band.y + band.h + 4 + api.prefNum("offsetY", 0);
    const cx = band.x + band.w / 2;
    if (left) left.setFrame_([cx - 28, y, 24, 20]);
    if (right) right.setFrame_([cx + 4, y, 24, 20]);
    if (pad) pad.setFrame_([cx - 22, y + 22, 44, 16]);
    if (tear) tear.setFrame_([cx + 22, y + 16, 12, 16]);
}

ER.start({
    name: "Island Eyes",
    prefix: P,
    interval: 0.2,
    onStart: function (api) {
        const root = api.root();
        left = api.image([0, 0, 24, 20], "look", false);
        right = api.image([0, 0, 24, 20], "look", false);
        tear = api.image([0, 0, 12, 16], "tear", false);
        tear.setHidden_(true);
        pad = api.view([0, 0, 44, 16], true);
        pad.setBackgroundColor_(api.color(1, 1, 1, 0.08));
        api.add(root, left); api.add(root, right); api.add(root, tear); api.add(root, pad);
        api.tap(pad, P + "pad");
        place(api);
    },
    onGesture: function (name) {
        if (name !== P + "pad") return;
        mood = mood ? 0 : 1;
        moodUntil = frame + 12;
    },
    onTick: function (api) {
        frame++;
        place(api);
        const night = api.prefBool("nightSleep") && (api.hour() >= 22 || api.hour() < 7);
        const bat = api.battery();
        const low = bat.level >= 0 && bat.level <= 0.2 && !api.charging(bat.state);
        tear.setHidden_(!low);
        if (night) {
            api.setSprite(left, "sleep", 0);
            api.setSprite(right, "sleep", 0);
            return;
        }
        if (!api.reduceMotion() && frame % 18 === 0) {
            api.setSprite(left, "blink", 0);
            api.setSprite(right, "blink", 0);
            return;
        }
        const look = frame % 30 < 10 ? 0 : frame % 30 < 20 ? 1 : 2;
        api.setSprite(left, "look", look);
        api.setSprite(right, "look", mood && frame < moodUntil ? 2 : look);
        if (frame >= moodUntil) mood = 0;
    },
    onStop: function () { left = right = pad = tear = null; frame = 0; }
});
