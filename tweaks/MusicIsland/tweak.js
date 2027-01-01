const SPRITES = {};
const P = "ermi-";
let buddy = null, phones = null, bars = [];
let frame = 0, style = 0;

ER.start({
    name: "Music Island Buddy",
    prefix: P,
    interval: 0.16,
    onStart: function (api) {
        const band = api.island();
        buddy = api.image([band.x - 36, band.y + 8, 28, 36], "dance", true);
        phones = api.image([band.x + band.w + 6, band.y + 6, 32, 24], "phones", false);
        api.add(api.root(), buddy); api.add(api.root(), phones);
        api.tap(buddy, P + "buddy");
        for (let i = 0; i < 4; i++) {
            const bar = api.view([band.x + 16 + i * 22, band.y + band.h + 8, 8, 10], false);
            bar.setBackgroundColor_(api.color(1, 0.8, 0.3, 0.8));
            api.add(api.root(), bar);
            bars.push(bar);
        }
        buddy.setHidden_(true); phones.setHidden_(true);
    },
    onGesture: function (name) {
        if (name === P + "buddy") style = (style + 1) % 3;
    },
    onTick: function (api) {
        frame++;
        const media = api.mediaState();
        const on = media === "playing" || media === "paused";
        buddy.setHidden_(!on);
        phones.setHidden_(!on);
        for (const bar of bars) bar.setHidden_(media !== "playing");
        if (media === "paused") {
            buddy.setFrame_([api.island().x - 36, api.island().y + 8, 28, 36]);
            return;
        }
        if (!on) return;
        const band = api.island();
        const bob = Math.sin(frame / 2) * (style === 1 ? 2 : 5);
        buddy.setFrame_([band.x - 36, band.y + 8 + bob, 28, 36]);
        api.setSprite(buddy, "dance", frame + style);
        for (let i = 0; i < bars.length; i++) {
            const h = 8 + ((frame + i * 3) % 10);
            bars[i].setFrame_([band.x + 16 + i * 22, band.y + band.h + 18 - h, 8, h]);
        }
    },
    onStop: function () { buddy = phones = null; bars = []; }
});
