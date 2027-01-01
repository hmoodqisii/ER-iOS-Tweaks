const SPRITES = {};
const P = "erps-";
const KEY = "er.pixel.snake.best";
let cells = [];
let food = null, label = null, board = null;
let buttons = [];
let snake = [], dir = [1, 0], foodAt = [4, 4], alive = false, score = 0;
const COLS = 10, ROWS = 10, CELL = 16;

function draw(api) {
    const theme = api.prefStr("theme", "snake") === "camel" ? "camel" : "snake";
    for (let i = 0; i < cells.length; i++) {
        const x = i % COLS, y = Math.floor(i / COLS);
        const on = snake.some(function (p) { return p[0] === x && p[1] === y; });
        cells[i].setHidden_(!on);
        if (on) api.setSprite(cells[i], theme, 0);
    }
    if (food) food.setFrame_([boardX(api) + foodAt[0] * CELL, boardY(api) + foodAt[1] * CELL, CELL, CELL]);
}

function boardX(api) { return api.screen().w / 2 - (COLS * CELL) / 2; }
function boardY(api) { return api.screen().h - 280; }

function reset() {
    snake = [[2, 5], [1, 5], [0, 5]];
    dir = [1, 0];
    foodAt = [6, 5];
    score = 0;
    alive = true;
}

ER.start({
    name: "Pixel Snake",
    prefix: P,
    interval: 0.15,
    onStart: function (api) {
        const s = api.screen();
        board = api.view([boardX(api) - 6, boardY(api) - 6, COLS * CELL + 12, ROWS * CELL + 12], false);
        board.setBackgroundColor_(api.color(0, 0, 0, 0.35));
        label = api.label([16, boardY(api) - 32, s.w - 32, 22], "الثعبان", 14);
        api.add(api.root(), board); api.add(api.root(), label);
        for (let i = 0; i < COLS * ROWS; i++) {
            const v = api.image([boardX(api) + (i % COLS) * CELL, boardY(api) + Math.floor(i / COLS) * CELL, CELL, CELL], "snake", false);
            v.setHidden_(true);
            api.add(api.root(), v);
            cells.push(v);
        }
        food = api.image([0, 0, CELL, CELL], "apple", false);
        api.add(api.root(), food);
        const names = [["يسار", -1, 0], ["يمين", 1, 0], ["فوق", 0, -1], ["تحت", 0, 1]];
        names.forEach(function (n, i) {
            const b = api.label([s.w / 2 - 110 + i * 56, boardY(api) + ROWS * CELL + 12, 52, 28], n[0], 14);
            b.setUserInteractionEnabled_(true);
            api.add(api.root(), b);
            api.tap(b, P + n[0]);
            buttons.push(b);
        });
        const open = api.prefBool("startGame");
        board.setHidden_(!open); label.setHidden_(!open); food.setHidden_(!open);
        if (open) reset();
    },
    onGesture: function (name) {
        if (name === P + "L") dir = [-1, 0];
        if (name === P + "R") dir = [1, 0];
        if (name === P + "U") dir = [0, -1];
        if (name === P + "D") dir = [0, 1];
    },
    onPrefs: function (api) {
        const open = api.prefBool("startGame");
        board.setHidden_(!open); label.setHidden_(!open); food.setHidden_(!open);
        if (open) reset();
        else alive = false;
    },
    onTick: function (api) {
        if (!alive || !api.prefBool("startGame")) return;
        const head = [snake[0][0] + dir[0], snake[0][1] + dir[1]];
        if (head[0] < 0 || head[1] < 0 || head[0] >= COLS || head[1] >= ROWS || snake.some(function (p) { return p[0] === head[0] && p[1] === head[1]; })) {
            alive = false;
            label.setText_("النتيجة " + score);
            const best = Number(api.storeGet(KEY)) || 0;
            if (score > best) api.storeSet(KEY, score);
            const d = new Date();
            const today = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
            const last = String(api.storeGet(KEY + ".day") || "");
            let streak = Number(api.storeGet(KEY + ".streak")) || 0;
            if (last !== today) {
                streak = last ? streak + 1 : 1;
                api.storeSet(KEY + ".day", today);
                api.storeSet(KEY + ".streak", streak);
            }
            const goal = 3 + (d.getDate() % 5);
            label.setText_("النتيجة " + score + " · الأفضل " + Math.max(best, score) + " · هدف اليوم " + goal + " · السلسلة " + streak);
            return;
        }
        snake.unshift(head);
        if (head[0] === foodAt[0] && head[1] === foodAt[1]) {
            score++;
            foodAt = [Math.floor(Math.random() * COLS), Math.floor(Math.random() * ROWS)];
        } else snake.pop();
        label.setText_("النتيجة " + score);
        draw(api);
    },
    onStop: function () { cells = []; buttons = []; food = label = board = null; alive = false; }
});
