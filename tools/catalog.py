"""Package catalog. Build order is the research top 5, then the rest."""

COMMON = [
    {"key": "enabled", "title": "Enable this tweak", "kind": "switch", "default": False},
    {"key": "resumeAfterInject", "title": "Show again after Inject / respring", "kind": "switch", "default": False},
    {"key": "panic", "title": "Panic — stop now and remove every overlay", "kind": "switch", "default": False},
]

NOTE = {
    "kind": "note",
    "title": "Off until you enable it. After Inject it waits unless Show again is on. Panic removes the overlay. Nothing is sent off the phone.",
}


def prefs(*extra):
    return COMMON + list(extra) + [NOTE]


PACKAGES = [
    {
        "folder": "ChargeBrew",
        "id": "er-charge-brew",
        "name": "Charge Brew",
        "section": "Island",
        "description": "Plug in the charger and a dallah pours coffee under the Island.",
        "frames": {"dallah": 4, "rocket": 4, "rose": 4, "cup": 6, "steam": 4, "date": 1},
        "prefs": prefs(
            {"key": "theme", "title": "Theme", "kind": "choice", "default": "dallah", "options": ["dallah", "rocket", "rose"]},
            {"key": "preview", "title": "Play the scene now", "kind": "switch", "default": False},
        ),
    },
    {
        "folder": "IslandEyes",
        "id": "er-island-eyes",
        "name": "Island Eyes",
        "section": "Island",
        "description": "Cartoon eyes under the Dynamic Island. They blink, look around, and react to a tap.",
        "frames": {"look": 3, "blink": 1, "sleep": 1, "tear": 1},
        "prefs": prefs(
            {"key": "offsetY", "title": "Vertical offset", "kind": "slider", "default": 0, "min": -20, "max": 40, "step": 1},
            {"key": "nightSleep", "title": "Sleepy at night", "kind": "switch", "default": True},
        ),
    },
    {
        "folder": "ScreenFalcon",
        "id": "er-screen-falcon",
        "name": "Screen Falcon",
        "section": "Pets",
        "description": "A small falcon stands on the Dock and flies between icons.",
        "frames": {"shaheen_idle": 2, "shaheen_fly": 4, "hur_idle": 2, "hur_fly": 4, "burqa": 1, "bell": 1},
        "prefs": prefs(
            {"key": "coat", "title": "Falcon", "kind": "choice", "default": "shaheen", "options": ["shaheen", "hur"]},
            {"key": "bells", "title": "Decorative bells", "kind": "switch", "default": True},
            {"key": "size", "title": "Size", "kind": "slider", "default": 48, "min": 32, "max": 72, "step": 4},
        ),
    },
    {
        "folder": "MischiefGoose",
        "id": "er-mischief-goose",
        "name": "Mischief Goose",
        "section": "Pranks",
        "description": "You start it. A goose walks, leaves cartoon mud, then a broom cleans up.",
        "frames": {"walk": 4, "flee": 2, "print": 1, "broom": 2, "sign": 1},
        "prefs": prefs(
            {"key": "startPrank", "title": "Start the goose", "kind": "switch", "default": False},
        ),
    },
    {
        "folder": "IconPinball",
        "id": "er-icon-pinball",
        "name": "Icon Pinball",
        "section": "Games",
        "description": "Copies of the current icons bounce. Tilt to drop them in a basket. Original icons stay put.",
        "frames": {"ball": 1, "basket": 1},
        "prefs": prefs(
            {"key": "startGame", "title": "Start a 20 second round", "kind": "switch", "default": False},
            {"key": "count", "title": "Icon copies", "kind": "slider", "default": 6, "min": 3, "max": 10, "step": 1},
        ),
    },
    {
        "folder": "DragonEgg",
        "id": "er-dragon-egg",
        "name": "Dragon Egg",
        "section": "Pets",
        "description": "Tap the egg until it hatches, then feed the dragon.",
        "frames": {"egg": 3, "dragon": 6, "heart": 1, "spark": 1},
        "prefs": prefs(
            {"key": "saveStage", "title": "Save stage on this phone", "kind": "switch", "default": False},
            {"key": "clearSave", "title": "Clear saved stage", "kind": "switch", "default": False},
            {"key": "tapsToHatch", "title": "Taps to hatch", "kind": "slider", "default": 8, "min": 4, "max": 20, "step": 1},
        ),
    },
    {
        "folder": "DockAquarium",
        "id": "er-dock-aquarium",
        "name": "Dock Aquarium",
        "section": "Pets",
        "description": "Fish and bubbles swim just above the Dock.",
        "frames": {"fish": 2, "gold": 2, "bubble": 1},
        "prefs": prefs(
            {"key": "crowd", "title": "Tank", "kind": "choice", "default": "calm", "options": ["calm", "busy"]},
            {"key": "coverDock", "title": "Allow fish over the Dock", "kind": "switch", "default": False},
        ),
    },
    {
        "folder": "MiniDrummer",
        "id": "er-mini-drummer",
        "name": "Mini Drummer",
        "section": "Pets",
        "description": "A small camel hits a drum when you tap it. Silent by default.",
        "frames": {"camel": 2, "drum": 1, "note": 1, "hat": 3},
        "prefs": prefs(
            {"key": "danceWithMedia", "title": "Dance while media is playing", "kind": "switch", "default": True},
            {"key": "silent", "title": "Silent (no extra motion)", "kind": "switch", "default": False},
        ),
    },
    {
        "folder": "TinyBuilders",
        "id": "er-tiny-builders",
        "name": "Tiny Builders",
        "section": "Pets",
        "description": "Ants carry bricks, build a small house, then take it apart.",
        "frames": {"ant": 2, "brick": 1, "house": 2, "tent": 1},
        "prefs": prefs(
            {"key": "ants", "title": "Ants", "kind": "slider", "default": 4, "min": 3, "max": 5, "step": 1},
            {"key": "theme", "title": "Build", "kind": "choice", "default": "house", "options": ["house", "tent"]},
        ),
    },
    {
        "folder": "MusicIsland",
        "id": "er-music-island",
        "name": "Music Island Buddy",
        "section": "Island",
        "description": "A buddy dances beside the Island while media is playing. Bars are decoration, not audio analysis.",
        "frames": {"phones": 1, "dance": 4},
        "prefs": prefs(
            {"key": "style", "title": "Dance", "kind": "choice", "default": "bounce", "options": ["bounce", "sway", "spin"]},
        ),
    },
    {
        "folder": "IslandPortal",
        "id": "er-island-portal",
        "name": "Island Portal",
        "section": "Island",
        "description": "Tap the mark under the Island to open a short cartoon portal.",
        "frames": {"portal": 2, "planet": 4},
        "prefs": prefs(
            {"key": "theme", "title": "Theme", "kind": "choice", "default": "space", "options": ["space", "bubbles", "butterflies", "gold"]},
        ),
    },
    {
        "folder": "DesertScene",
        "id": "er-desert-scene",
        "name": "Desert Live Scene",
        "section": "Home",
        "description": "A drawn desert overlay that follows the clock. It does not replace the wallpaper file.",
        "frames": {"dune": 1, "sun": 1, "star": 1, "fire": 2, "meteor": 1},
        "prefs": prefs(
            {"key": "where", "title": "Show on", "kind": "choice", "default": "home", "options": ["home", "lock", "both"]},
        ),
    },
    {
        "folder": "DockGarden",
        "id": "er-dock-garden",
        "name": "Dock Garden",
        "section": "Home",
        "description": "Plants grow above the Dock during the session. Tap one for a butterfly.",
        "frames": {"plain": 4, "spring": 4, "ramadan": 4, "national": 4, "fly": 2},
        "prefs": prefs(
            {"key": "theme", "title": "Season", "kind": "choice", "default": "plain", "options": ["plain", "spring", "ramadan", "national"]},
            {"key": "fastGrow", "title": "Fast grow for filming", "kind": "switch", "default": False},
        ),
    },
    {
        "folder": "LanternLock",
        "id": "er-lantern-lock",
        "name": "Lantern Lock",
        "section": "Home",
        "description": "Lanterns and a day count on the lock screen. The clock stays uncovered.",
        "frames": {"lantern": 2, "moon": 1},
        "prefs": prefs(
            {"key": "eventDate", "title": "Event date YYYY-MM-DD", "kind": "text", "default": "2027-02-08"},
            {"key": "eventName", "title": "Event name", "kind": "text", "default": "Ramadan"},
            {"key": "daily", "title": "One lantern only", "kind": "switch", "default": False},
        ),
    },
    {
        "folder": "MagicTouch",
        "id": "er-magic-touch",
        "name": "Magic Touch",
        "section": "Home",
        "description": "Taps on this tweak's pad spawn stars, ripples, or hearts. Full-screen capture stays off unless you turn it on.",
        "frames": {"star": 1, "ripple": 1, "heart": 1},
        "prefs": prefs(
            {"key": "shape", "title": "Shape", "kind": "choice", "default": "star", "options": ["star", "ripple", "heart"]},
            {"key": "fullScreen", "title": "Experimental full-screen taps (off by default)", "kind": "switch", "default": False},
        ),
    },
    {
        "folder": "PocketWeather",
        "id": "er-pocket-weather",
        "name": "Pocket Weather",
        "section": "Home",
        "description": "Snow, rain, petals, or cartoon paper drift across the screen. Touches pass through.",
        "frames": {"rain": 1, "snow": 1, "petal": 1, "leaf": 1},
        "prefs": prefs(
            {"key": "kind", "title": "Weather", "kind": "choice", "default": "snow", "options": ["rain", "snow", "petal", "leaf"]},
            {"key": "seconds", "title": "Seconds (0 = light continuous)", "kind": "slider", "default": 15, "min": 0, "max": 60, "step": 5},
            {"key": "tilt", "title": "Drift with tilt", "kind": "switch", "default": True},
        ),
    },
    {
        "folder": "FocusDallah",
        "id": "er-focus-dallah",
        "name": "Focus Dallah",
        "section": "Tools",
        "description": "A focus timer drawn as a dallah and a filling cup. It does not block apps.",
        "frames": {"dallah": 2, "cup": 6},
        "prefs": prefs(
            {"key": "minutes", "title": "Minutes", "kind": "choice", "default": "25", "options": ["15", "25", "1"]},
            {"key": "startTimer", "title": "Start timer", "kind": "switch", "default": False},
        ),
    },
    {
        "folder": "WaterBuddy",
        "id": "er-water-buddy",
        "name": "Water Buddy",
        "section": "Tools",
        "description": "A water drop reminds you to drink. The count stays on the phone.",
        "frames": {"sad": 1, "happy": 1},
        "prefs": prefs(
            {"key": "everyMin", "title": "Remind every (minutes)", "kind": "slider", "default": 45, "min": 15, "max": 120, "step": 5},
            {"key": "goal", "title": "Daily cups", "kind": "slider", "default": 8, "min": 4, "max": 12, "step": 1},
            {"key": "saveCount", "title": "Save today's count on this phone", "kind": "switch", "default": False},
            {"key": "clearCount", "title": "Clear saved count", "kind": "switch", "default": False},
        ),
    },
    {
        "folder": "BatteryFace",
        "id": "er-battery-face",
        "name": "Battery Face",
        "section": "Tools",
        "description": "A small face near the battery that changes with charge. It does not change the battery reading.",
        "frames": {
            "face_happy": 1, "face_ok": 1, "face_tired": 1, "face_charge": 1,
            "cactus_happy": 1, "cactus_ok": 1, "cactus_tired": 1, "cactus_charge": 1,
        },
        "prefs": prefs(
            {"key": "coat", "title": "Look", "kind": "choice", "default": "face", "options": ["face", "cactus"]},
        ),
    },
    {
        "folder": "DecisionWheel",
        "id": "er-decision-wheel",
        "name": "Decision Wheel",
        "section": "Tools",
        "description": "A small wheel picks one of your comma-separated options.",
        "frames": {"wheel": 1, "pointer": 1, "bit": 4},
        "prefs": prefs(
            {"key": "options", "title": "Options, separated by commas", "kind": "text", "default": "كبسة, برقر, بيتزا"},
            {"key": "openWheel", "title": "Open the wheel", "kind": "switch", "default": False},
        ),
    },
    {
        "folder": "CreatorStage",
        "id": "er-creator-stage",
        "name": "Creator Stage",
        "section": "Tools",
        "description": "A 3-2-1 countdown, an optional name, then confetti. It does not record the screen.",
        "frames": {"bit": 4, "star": 1},
        "prefs": prefs(
            {"key": "handle", "title": "Name on screen", "kind": "text", "default": ""},
            {"key": "holdSec", "title": "Name seconds", "kind": "slider", "default": 4, "min": 2, "max": 10, "step": 1},
            {"key": "startShow", "title": "Start the countdown", "kind": "switch", "default": False},
        ),
    },
    {
        "folder": "IconDance",
        "id": "er-icon-dance",
        "name": "Icon Dance",
        "section": "Pranks",
        "description": "Visible icons bounce for five seconds, then their transforms are restored.",
        "frames": {"note": 1},
        "prefs": prefs(
            {"key": "pattern", "title": "Pattern", "kind": "choice", "default": "wave", "options": ["wave", "hop", "jelly"]},
            {"key": "startDance", "title": "Start the dance", "kind": "switch", "default": False},
        ),
    },
    {
        "folder": "ShadowThief",
        "id": "er-shadow-thief",
        "name": "Shadow Thief",
        "section": "Pranks",
        "description": "A cartoon thief carries a temporary copy of one icon and puts it back. The real icon stays.",
        "frames": {"thief": 2},
        "prefs": prefs(
            {"key": "startPrank", "title": "Start the thief", "kind": "switch", "default": False},
        ),
    },
    {
        "folder": "SneakyStickers",
        "id": "er-sneaky-stickers",
        "name": "Sneaky Stickers",
        "section": "Pranks",
        "description": "Joke stickers on the screen edges. They are not system alerts.",
        "frames": {"eye": 1, "glasses": 1, "monster": 1},
        "prefs": prefs(
            {"key": "pack", "title": "Pack", "kind": "choice", "default": "gulf", "options": ["eyes", "gulf", "monsters"]},
            {"key": "phrase", "title": "Gulf phrase", "kind": "text", "default": "قهوتي أول"},
            {"key": "startStickers", "title": "Drop stickers", "kind": "switch", "default": False},
        ),
    },
    {
        "folder": "DateCatch",
        "id": "er-date-catch",
        "name": "Date Catch",
        "section": "Games",
        "description": "A 30 second round: catch dates falling from the Island.",
        "frames": {"date": 1, "star": 1, "cloud": 1, "basket": 1},
        "prefs": prefs(
            {"key": "startGame", "title": "Start Date Catch", "kind": "switch", "default": False},
            {"key": "tilt", "title": "Move basket with tilt", "kind": "switch", "default": False},
            {"key": "clearBest", "title": "Clear local best", "kind": "switch", "default": False},
        ),
    },
    {
        "folder": "BubblePop",
        "id": "er-bubble-pop",
        "name": "Bubble Pop",
        "section": "Games",
        "description": "Pop coloured bubbles under the Island for 20 seconds.",
        "frames": {"bubble": 1, "gold": 1},
        "prefs": prefs(
            {"key": "startGame", "title": "Start Bubble Pop", "kind": "switch", "default": False},
        ),
    },
    {
        "folder": "StarMemory",
        "id": "er-star-memory",
        "name": "Star Memory",
        "section": "Games",
        "description": "Repeat the order of stars that light up under the Island.",
        "frames": {"star": 1, "face": 2},
        "prefs": prefs(
            {"key": "startGame", "title": "Start Star Memory", "kind": "switch", "default": False},
            {"key": "stars", "title": "Stars", "kind": "slider", "default": 4, "min": 4, "max": 6, "step": 1},
        ),
    },
    {
        "folder": "PixelSnake",
        "id": "er-pixel-snake",
        "name": "Pixel Snake",
        "section": "Games",
        "description": "A small snake board with direction buttons. It stays inside its panel.",
        "frames": {"snake": 1, "camel": 1, "apple": 1},
        "prefs": prefs(
            {"key": "theme", "title": "Theme", "kind": "choice", "default": "snake", "options": ["snake", "camel"]},
            {"key": "startGame", "title": "Open the board", "kind": "switch", "default": False},
            {"key": "saveBest", "title": "Save best score on this phone", "kind": "switch", "default": False},
        ),
    },
]
