const SPRITES = {};
const P = "erss-";
let stickers = [];
let clearBtn = null, ends = 0;

function clearAll() {
    for (const s of stickers) { try { s.removeFromSuperview(); } catch (_) {} }
    stickers = [];
    if (clearBtn) clearBtn.setHidden_(true);
}

function drop(api) {
    clearAll();
    const s = api.screen();
    const pack = api.prefStr("pack", "gulf");
    const spots = [[8, 120], [s.w - 70, 160], [12, s.h - 220], [s.w - 80, s.h - 260]];
    for (let i = 0; i < spots.length; i++) {
        let view;
        if (pack === "gulf") {
            view = api.label([spots[i][0], spots[i][1], 88, 28], api.prefStr("phrase", "قهوتي أول"), 12);
            view.setUserInteractionEnabled_(true);
        } else {
            view = api.image([spots[i][0], spots[i][1], 36, 28], pack === "monsters" ? "monster" : (i % 2 ? "glasses" : "eye"), true);
        }
        api.add(api.root(), view);
        api.tap(view, P + "one");
        stickers.push(view);
    }
    if (clearBtn) clearBtn.setHidden_(false);
    ends = Date.now() + 30000;
}

ER.start({
    name: "Sneaky Stickers",
    prefix: P,
    interval: 0.5,
    onStart: function (api) {
        clearBtn = api.label([api.screen().w / 2 - 40, 70, 80, 26], "Clear", 13);
        clearBtn.setUserInteractionEnabled_(true);
        clearBtn.setHidden_(true);
        api.add(api.root(), clearBtn);
        api.tap(clearBtn, P + "clear");
        if (api.prefBool("startStickers")) drop(api);
    },
    onGesture: function (name, rec) {
        if (name === P + "clear") { clearAll(); return; }
        if (name === P + "one") {
            try {
                const view = rec.view();
                if (view) view.removeFromSuperview();
            } catch (_) {}
        }
    },
    onPrefs: function (api) {
        if (api.prefBool("startStickers")) drop(api);
    },
    onTick: function () {
        if (ends && Date.now() > ends) { clearAll(); ends = 0; }
    },
    onStop: function () { clearAll(); clearBtn = null; }
});
