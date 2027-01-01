const SPRITES = {};
let saved = [];
let dancing = false, ends = 0, frame = 0;

function restore() {
    for (const item of saved) {
        try { item.view.setTransform_(item.transform); } catch (_) {}
    }
    saved = [];
    dancing = false;
}

function startDance(api) {
    restore();
    const icons = api.icons();
    for (const item of icons) {
        let transform = [1, 0, 0, 1, 0, 0];
        try { transform = item.view.transform() || transform; } catch (_) {}
        saved.push({ view: item.view, transform: transform, rect: item.rect });
    }
    dancing = saved.length > 0;
    ends = Date.now() + 5000;
    api.log("dance", saved.length);
}

ER.start({
    name: "Icon Dance",
    prefix: "erid-",
    interval: 0.08,
    onStart: function (api) {
        if (api.prefBool("startDance")) startDance(api);
    },
    onPrefs: function (api) {
        if (api.prefBool("startDance") && !dancing) startDance(api);
        if (!api.prefBool("startDance") && dancing) restore();
    },
    onTick: function (api) {
        frame++;
        if (!dancing) return;
        if (Date.now() >= ends) { restore(); return; }
        const pattern = api.prefStr("pattern", "wave");
        for (let i = 0; i < saved.length; i++) {
            const t = frame / 3 + i * 0.4;
            let scale = 1, ty = 0;
            if (pattern === "hop") ty = -Math.abs(Math.sin(t)) * 8;
            else if (pattern === "jelly") scale = 1 + Math.sin(t) * 0.08;
            else ty = Math.sin(t) * 6;
            try { saved[i].view.setTransform_([scale, 0, 0, scale, 0, ty]); } catch (_) {}
        }
    },
    onStop: function () { restore(); }
});
