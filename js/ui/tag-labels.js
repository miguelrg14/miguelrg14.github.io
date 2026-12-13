// Display names of the tags, shared by the site (js/main.js) and the project
// pages (tools/build-share-pages.js), so both spell every tag the same way.
export const tagLabels = {
    "c#": "C#", "c++": "C++", "blueprints": "Blueprints", "net": ".NET", "ai": "AI", "ui": "UI",
    "2d": "2D", "3d": "3D", "vfx": "VFX", "rpg": "RPG", "sql": "SQL",
    "html": "HTML", "css": "CSS", "php": "PHP", "javascript": "JavaScript",
    "mysql": "MySQL", "sqlite": "SQLite", "python": "Python", "node": "Node.js",
    "git": "Git", "github": "GitHub",
    "djing": "DJing", "fl studio": "FL Studio", "webgl": "WebGL",
    "first-person": "First-person", "top-down": "Top-down",
    "wave shooter": "Wave shooter", "arcade shooter": "Arcade shooter",
    "dungeon crawler": "Dungeon crawler", "boss fights": "Boss fights",
    "pixel art": "Pixel art", "procedural mesh": "Procedural mesh",
    "board games": "Board games", "low poly": "Low poly", "opengl": "OpenGL"
};
// Tags that name an official tool or language (shown as its logo on cards).
export const toolTags = new Set([
    "unity", "unreal", "blender", "photoshop", "illustrator", "opengl",
    "fl studio", "c++", "c#", "blueprints", "net", "html", "css", "javascript", "php",
    "mysql", "sqlite", "python", "node", "git", "github"
]);
export const tagLabel = (tag) => tagLabels[tag] || tag.replace(/\b\w/g, (c) => c.toUpperCase());
