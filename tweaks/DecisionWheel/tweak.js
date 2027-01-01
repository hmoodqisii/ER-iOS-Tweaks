const SPRITES = {};
const P = "erdw-";
let wheel = null, pointer = null, result = null, closeBtn = null, spinBtn = null;
let angle = 0, spinning = false, speed = 0;

function options(api) {
    return api.prefStr("options", "كبسة, برقر, بيتزا").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
}

ER.start({
    name: "Decision Wheel",
    prefix: P,
    interval: 0.05,
    onStart: function (api) {
        const s = api.screen();
        wheel = api.image([s.w / 2 - 70, s.h / 2 - 70, 140, 140], "wheel", false);
        pointer = api.image([s.w / 2 - 8, s.h / 2 - 92, 16, 20], "pointer", false);
        result = api.label([24, s.h / 2 + 80, s.w - 48, 28], "Tap spin", 16);
        spinBtn = api.label([s.w / 2 - 70, s.h / 2 + 116, 64, 28], "Spin", 14);
        closeBtn = api.label([s.w / 2 + 8, s.h / 2 + 116, 64, 28], "Close", 14);
        spinBtn.setUserInteractionEnabled_(true);
        closeBtn.setUserInteractionEnabled_(true);
        api.add(api.root(), wheel); api.add(api.root(), pointer); api.add(api.root(), result); api.add(api.root(), spinBtn); api.add(api.root(), closeBtn);
        api.tap(spinBtn, P + "spin");
        api.tap(closeBtn, P + "close");
        const open = api.prefBool("openWheel");
        wheel.setHidden_(!open); pointer.setHidden_(!open); result.setHidden_(!open); spinBtn.setHidden_(!open); closeBtn.setHidden_(!open);
    },
    onGesture: function (name) {
        if (name === P + "spin") { spinning = true; speed = 0.45 + Math.random() * 0.2; }
        if (name === P + "close") {
            wheel.setHidden_(true); pointer.setHidden_(true); result.setHidden_(true); spinBtn.setHidden_(true); closeBtn.setHidden_(true);
            spinning = false;
        }
    },
    onPrefs: function (api) {
        if (!api.prefBool("openWheel")) return;
        wheel.setHidden_(false); pointer.setHidden_(false); result.setHidden_(false); spinBtn.setHidden_(false); closeBtn.setHidden_(false);
    },
    onTick: function (api) {
        if (!spinning) return;
        angle += speed;
        speed *= 0.97;
        const c = Math.cos(angle), s = Math.sin(angle);
        wheel.setTransform_([c, s, -s, c, 0, 0]);
        if (speed < 0.01) {
            spinning = false;
            const list = options(api);
            const pick = list[Math.floor(Math.random() * list.length)] || "—";
            result.setText_(pick);
        }
    },
    onStop: function () { wheel = pointer = result = closeBtn = spinBtn = null; spinning = false; }
});
