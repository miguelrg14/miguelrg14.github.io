/*
 * Every game and repository on the site comes from this list.
 * To add a project, copy one entry, change its fields and put its cover in assets/projects/.
 *
 *   kind      "game" shows it on the Games page (and its repo on the Code page);
 *             "code" shows it only on the Code page
 *   group     Code page section: graphics, ai, engines, dotnet, web
 *   tags      What the project is and the main tools used to make it; the
 *             longer context lives in the role, team and summary fields
 *   updated  last push to the source repo (drives the Recent sort)
 *   rebuilt   optional year of a later remake: a badge on its card and page, and the
 *             home timeline lists the project again under that year
 *   pin       optional: true shows this project on the Home "My work" row of its kind
 *             instead of the most recently updated one
 *   compare   optional before/after slider on the project page:
 *             { title, caption, before: { src, label, alt }, after: { src, label, alt } }
 *             (two pictures of the same size, for example the original and the remake)
 *   featured  the first featured game is shown as the banner on the Games page
 *   highlights optional list of short points shown in the project details
 *   video     optional short muted clip that plays when the card is hovered or focused
 *   moments   optional photos and clips from events (a stand at a fair, a talk),
 *             shown after the project's own pictures in the sheet and on its page:
 *             { kind: "image" | "video", src, alt, poster (video only) }
 *   links     kind is one of: play, itch, video, download, source;
 *             "video" links become the first slides in the card media player;
 *             frame: 1-3 uses that frame of the video as its picture, for two
 *             trailers that share the same uploaded cover
 */
window.PROJECT_GROUPS = [
    { id: "games", title: "Games", intro: "Source code of the games on the Games page." },
    { id: "graphics", title: "Graphics and simulation", intro: "Rendering from scratch in C++ and OpenGL, shaders and VFX in Unity, and procedural meshes." },
    { id: "ai", title: "Game AI", intro: "Classic game AI techniques, each one playable." },
    { id: "engines", title: "Engine labs", intro: "Gameplay systems, multiplayer and ECS engines in Unity, Unreal Engine and C++." },
    { id: "dotnet", title: "C# and .NET", intro: "University coursework rebuilt as tested .NET solutions with downloadable releases." },
    { id: "web", title: "Web", intro: "HTML, CSS, JavaScript, PHP and MySQL." }
];

window.PROJECTS = [
    {
        id: "z-battle-yard",
        updated: "2026-11-24",
        kind: "game",
        featured: true,
        title: "Z Battle Yard",
        year: "2022–2023",
        team: "Solo project",
        role: "Design, gameplay code, level art and audio",
        summary: "Endless first-person zombie wave shooter inspired by Call of Duty: Zombies. Defend an abandoned train station, earn points, buy weapons and perks, roll the Mystery Box and open new parts of the map. Developed during an internship at ESNE Asturias and shown at CometCon Gijón 2023.",
        highlights: [
            "Game rules (waves, ammo, scoring, loot) live in an engine-free C# assembly, unit tested in Unity and on plain .NET.",
            "Weapons, perks and power-ups are ScriptableObjects, so new items need no code changes.",
            "NavMesh zombies whose speed and health scale every wave, with ragdolls on death.",
            "Profiled UI and spawning spikes: merged canvases and added LODs.",
            "CI runs tests, builds Windows, Linux and WebGL, smoke-tests the Linux build and publishes to GitHub Pages and itch.io."
        ],
        tags: ["browser", "first-person", "wave shooter", "zombies", "3d", "unity", "c#"],
        image: "assets/projects/z-battle-yard.webp",
        video: "assets/projects/z-battle-yard.mp4",
        alt: "First-person view of a rifle inside a bright blue train station",
        links: [
            { kind: "play", label: "Play in the browser", url: "https://miguelrg14.github.io/Z-Battle-Yard/" },
            { kind: "itch", label: "itch.io", url: "https://miguel-rg14.itch.io/z-battle-yard" },
            { kind: "download", label: "Download", url: "https://github.com/miguelrg14/Z-Battle-Yard/releases/latest" },
            { kind: "source", label: "Source code", url: "https://github.com/miguelrg14/Z-Battle-Yard" }
        ]
    },
    {
        id: "ivers-tales",
        updated: "2026-11-30",
        kind: "game",
        featured: true,
        title: "Iver's Tales",
        year: "2023–2024",
        team: "Team of 7 at UDIT",
        role: "Production, sound direction and UI",
        summary: "3D dungeon crawler where Iver, a small robot cat, uses a hammer, a dash and three elemental spells to solve puzzles and beat the bosses of a gothic kingdom. Shown at PS Talents and Match in Games 2024.",
        highlights: [
            "Ran production for a team of 7: 17 sprints and about 1,600 logged hours, with estimated vs. actual time per task.",
            "Researched 61 publishers and contacted 10 with personalised pitches; wrote the business plan and elevator pitch.",
            "Programmed the menus, options and UI flow, the sound-effect manager and audio mixers.",
            "Built the see-through walls camera system with the AI programmer.",
            "CI with Unity tests and a Playwright test that plays the WebGL build in a headless browser."
        ],
        tags: ["browser", "dungeon crawler", "top-down", "puzzle", "boss fights", "3d", "unity", "c#"],
        image: "assets/projects/ivers-tales.webp",
        alt: "Iver fights a boss on a glowing red tiled floor",
        moments: [
            { kind: "image", src: "assets/projects/ivers-tales-match-in-games.webp", alt: "Match in Games 2024 at UDIT, Madrid: the fair where we presented Iver's Tales to the industry" }
        ],
        links: [
            { kind: "video", label: "Match in Games trailer", url: "https://youtu.be/tyXA4DVSutY" },
            { kind: "video", label: "Gameplay trailer", url: "https://youtu.be/MaFjHQh38OQ", frame: 2 },
            { kind: "play", label: "Play in the browser", url: "https://miguelrg14.github.io/Ivers-Tales/" },
            { kind: "itch", label: "itch.io", url: "https://iguanago.itch.io/ivers-tales" },
            { kind: "download", label: "Download", url: "https://github.com/miguelrg14/Ivers-Tales/releases/latest" },
            { kind: "source", label: "Source code", url: "https://github.com/miguelrg14/Ivers-Tales" }
        ]
    },
    {
        id: "horror-project",
        updated: "2026-11-24",
        kind: "game",
        featured: false,
        title: "Horror Project",
        year: "2021–2022",
        team: "Team of 3 at ESNE",
        role: "Audio system and menus, music composition and 3D art support",
        summary: "First-person horror prototype. Explore a dark house with a lantern that needs batteries, inspect objects in 3D and find the keys that open the three locks on the final door. Shown at CometCon Gijón 2022.",
        highlights: [
            "Audio system with one generic AudioChannel class and a sound bank, routed through an Audio Mixer.",
            "Main menu, pause menu, options and credits, with settings saved between sessions.",
            "All the music and sound design, plus 3D props modelled and textured in Substance.",
            "Core logic moved to an engine-free assembly, tested in Unity and with plain .NET.",
            "Upgraded from Unity 2020.3 to Unity 6 and cut the project from about 4 GB to 390 MB."
        ],
        tags: ["browser", "horror", "first-person", "puzzle", "3d", "unity", "c#"],
        image: "assets/projects/horror-project.webp",
        alt: "Red-lit main menu of Horror Project",
        moments: [
            { kind: "image", src: "assets/projects/horror-project-cometcon.webp", alt: "Visitors playing Horror Project at the ESNE stand, CometCon Gijón 2022" },
            { kind: "video", src: "assets/projects/horror-project-cometcon.mp4", poster: "assets/projects/horror-project-cometcon-clip.webp", alt: "A visitor playing Horror Project at CometCon Gijón 2022" }
        ],
        links: [
            { kind: "video", label: "Watch trailer", url: "https://www.youtube.com/watch?v=vVJ0DhUESY4" },
            { kind: "play", label: "Play in the browser", url: "https://miguelrg14.github.io/Horror-Project/" },
            { kind: "itch", label: "itch.io", url: "https://lucasgarcia002.itch.io/horror-project" },
            { kind: "download", label: "Download", url: "https://github.com/miguelrg14/Horror-Project/releases/latest" },
            { kind: "source", label: "Source code", url: "https://github.com/miguelrg14/Horror-Project" }
        ]
    },
    {
        id: "rope-monster",
        updated: "2026-11-23",
        kind: "game",
        featured: false,
        title: "Rope Monster",
        year: "2023",
        team: "Team of 3 at ESNE",
        role: "Game and level design, UI, music and sound",
        summary: "Casual 2D mobile game: guide a little monster up a vertical level while it drags a friend hanging from a rope, dodging traps and enemies before the acid catches you.",
        highlights: [
            "Designed the UI and coded the main menu, options, level select, shop and wardrobe screens.",
            "Level design of all 9 levels across three biomes: jungle, crypt and underworld.",
            "Composed and recorded every music track and sound effect in FL Studio and Audacity.",
            "Volume sliders in percent mapped to decibels, with Music, SFX and UI mixer groups.",
            "Portfolio clean-up: fixed level select, audio and save bugs, added tests and a Playwright browser test."
        ],
        tags: ["browser", "casual", "mobile", "2d", "climbing", "unity", "c#"],
        image: "assets/projects/rope-monster.webp",
        alt: "Rope Monster cover art: a blue monster above the game's title",
        contain: true,
        links: [
            { kind: "play", label: "Play in the browser", url: "https://miguelrg14.github.io/Rope-Monster/" },
            { kind: "download", label: "Android APK", url: "https://github.com/miguelrg14/Rope-Monster/releases" },
            { kind: "itch", label: "itch.io", url: "https://martinx902.itch.io/rope-monster" },
            { kind: "source", label: "Source code", url: "https://github.com/miguelrg14/Rope-Monster" }
        ]
    },
    {
        id: "last-grounds",
        updated: "2026-11-24",
        kind: "game",
        featured: false,
        title: "Last Grounds",
        year: "2020–2021",
        rebuilt: "2026",
        team: "Solo project",
        role: "Design and programming",
        summary: "Top-down pixel-art zombie horde shooter. Hold the last barricade, switch between three weapons and survive five days until rescue arrives. The Unity 6 version adds six modes, five zombie types, local leaderboards and touch and gamepad controls.",
        highlights: [
            "My first game (GameMaker, 2020–2021), ported to Unity 6 in 2026 with the original art, sound and feel.",
            "Duplicated GameMaker objects and rooms turned into data: one spawner, one barricade and a GameModeData asset per mode.",
            "Swept box casts so fast bullets never tunnel, and a prefab pool for the 30-shots-per-second MP7.",
            "Finished what the original left half-done: weapon switching, Story mode, the police zombie and the scientist's teleport.",
            "Plays with keyboard, gamepad and touch; CI builds WebGL, Windows, Linux and Android."
        ],
        tags: ["browser", "arcade shooter", "top-down", "zombies", "pixel art", "2d", "mobile", "unity", "c#"],
        image: "assets/projects/readme/last-grounds/preview.webp",
        alt: "Title, gameplay and game over screens of Last Grounds",
        contain: true,
        links: [
            { kind: "play", label: "Play in the browser", url: "https://miguelrg14.github.io/Last-Grounds/" },
            { kind: "itch", label: "itch.io", url: "https://miguel-rg14.itch.io/last-grounds" },
            { kind: "download", label: "Download", url: "https://github.com/miguelrg14/Last-Grounds/releases/latest" },
            { kind: "source", label: "Source code", url: "https://github.com/miguelrg14/Last-Grounds" }
        ]
    },
    {
        id: "sticky-fabric",
        updated: "2026-11-25",
        kind: "code",
        group: "graphics",
        featured: false,
        title: "Sticky Fabric",
        year: "2024–2025",
        team: "Solo project",
        summary: "A procedural mesh that behaves like chewing gum: vertices stick to whatever touches them, stretch and snap back past their elastic limit, with no softbody springs, joints or shaders.",
        highlights: [
            "Per-vertex state machine (rest, glued, broken, returning) instead of softbody springs, joints or shaders.",
            "Elastic return integrated exactly, so the motion is the same at 30 or 300 FPS.",
            "Solver kept free of UnityEngine: the same NUnit tests run in Unity and with dotnet test.",
            "Removed an O(n²) per-frame mesh upload from the thesis prototype; no per-frame allocations.",
            "Headless simulation used as a CI smoke test and to plot the stretch curves."
        ],
        tags: ["browser", "procedural mesh", "simulation", "3d", "tests", "unity", "c#"],
        image: "assets/projects/sticky-fabric.webp",
        contain: true,
        video: "assets/projects/sticky-fabric.mp4",
        alt: "A capsule pushing through a stretchy fabric mesh in Unity",
        links: [
            { kind: "play", label: "Play in the browser", url: "https://miguelrg14.github.io/U_TFG_Sticky-Fabric/" },
            { kind: "download", label: "Download", url: "https://github.com/miguelrg14/U_TFG_Sticky-Fabric/releases/latest" },
            { kind: "source", label: "Source code", url: "https://github.com/miguelrg14/U_TFG_Sticky-Fabric" }
        ]
    },
    {
        id: "3d-renderer",
        pin: true,
        updated: "2026-11-19",
        kind: "code",
        group: "graphics",
        featured: false,
        title: "3D Renderer",
        year: "2024–2025",
        team: "Solo project",
        summary: "Real-time renderer written from scratch in C++17 and OpenGL 3.3: FPS camera, scene graph, Assimp models, Blinn-Phong lighting, fog, skybox, heightmap terrain and a post-processing pass.",
        highlights: [
            "Procedural plane, cone and cylinder built with VAOs, VBOs and EBOs for any number of slices.",
            "First-person camera and a scene graph with local transforms passed down the hierarchy.",
            "Per-pixel Blinn-Phong lighting, distance fog and a cube-map skybox.",
            "Heightmap terrain displaced on the GPU from half-float vertex data.",
            "Off-screen framebuffer with a sepia post-process and a switchable retro resolution."
        ],
        tags: ["renderer", "shaders", "opengl", "3d", "c++"],
        image: "assets/projects/3d-renderer.webp",
        video: "assets/projects/3d-renderer.mp4",
        alt: "Rendered scene with a sandy skybox and imported models",
        links: [
            { kind: "download", label: "Download", url: "https://github.com/miguelrg14/VS_3D-Renderer/releases/latest" },
            { kind: "source", label: "Source code", url: "https://github.com/miguelrg14/VS_3D-Renderer" }
        ]
    },
    {
        id: "u-shaders-vfx",
        updated: "2026-11-24",
        kind: "code",
        group: "graphics",
        featured: false,
        title: "Shaders and VFX",
        year: "2026",
        team: "Solo project",
        summary: "A personal library of 52 shader and image-effect demos in the Built-in Render Pipeline, plus real-time VFX Graph scenes in URP. Each demo has notes, materials and its own scene, with a playable browser build and Windows release.",
        highlights: [
            "52 shader and image-effect demos in the Built-in pipeline, each with its own scene and notes.",
            "Covers dissolves, stencils, fog, water, grass, cel shading, parallax, interior mapping and LUT grading.",
            "Real-time VFX made with VFX Graph in URP, one scene per effect.",
            "Procedurally generated textures, a shared demo menu and a playable WebGL build."
        ],
        tags: ["browser", "shaders", "vfx", "unity", "c#", "3d"],
        image: "assets/projects/readme/u-shaders-vfx/demo-menu.webp",
        alt: "Main menu of the shaders and VFX demo library",
        links: [
            { kind: "play", label: "Play demos", url: "https://miguelrg14.github.io/U_Shaders-and-VFX/" },
            { kind: "download", label: "Download", url: "https://github.com/miguelrg14/U_Shaders-and-VFX/releases/latest" },
            { kind: "source", label: "Source code", url: "https://github.com/miguelrg14/U_Shaders-and-VFX" }
        ]
    },
    {
        id: "ai-cookbook",
        updated: "2026-12-20",
        kind: "code",
        group: "ai",
        featured: true,
        title: "AI Cookbook",
        year: "2022–2026",
        team: "Solo project",
        summary: "Twenty game AI demos in one Unity project, from behaviour trees, GOAP and utility AI to pathfinding, crowds, stealth, squad tactics, a chess engine, reinforcement learning and neuroevolution.",
        highlights: [
            "Every technique written from scratch, measured and covered by tests, with a debug view of what each agent is deciding.",
            "Chess engine with full rules, a transposition table, quiescence search and an opening book, checked with perft.",
            "Q-Learning and SARSA reproduce the cliff-walking result from Sutton & Barto, next to Expected SARSA and Double Q-Learning.",
            "A*, Dijkstra and greedy search over a 3D valley, a navigation mesh rebuilt live, and crowds on flow fields with ORCA.",
            "Planning and teamwork: GOAP, hierarchical task networks, influence maps, an AI director and coordinated squads."
        ],
        tags: ["browser", "ai", "simulation", "unity", "c#", "3d", "board games", "tests"],
        image: "assets/projects/ai-cookbook.webp",
        video: "assets/projects/ai-cookbook.mp4",
        alt: "Zombie infection demo: green agents chasing citizens on a field",
        links: [
            { kind: "play", label: "Play in the browser", url: "https://miguelrg14.github.io/U_AI_Cookbook/" },
            { kind: "download", label: "Download", url: "https://github.com/miguelrg14/U_AI_Cookbook/releases/latest" },
            { kind: "source", label: "Source code", url: "https://github.com/miguelrg14/U_AI_Cookbook" }
        ]
    },
    {
        id: "unity-lab",
        updated: "2026-11-20",
        kind: "code",
        group: "engines",
        featured: false,
        title: "Unity Lab",
        year: "2022–2025",
        team: "Solo project",
        summary: "Physics racing against AI drivers and online over TCP against a dedicated .NET 8 server, plus an RTS with box selection, state-machine units, a vision system and an AI opponent.",
        highlights: [
            "WheelCollider cars with AI drivers that brake before corners and dodge obstacles with raycast whiskers.",
            "Online races over TCP: a length-prefixed binary protocol shared by the Unity client and my .NET 8 server.",
            "Server owns identities and slots; each client gets a bounded send queue, so a slow one never stalls the rest.",
            "RTS units run state machines on a NavMesh; a vision matrix sends only enter/leave events instead of searching every frame.",
            "Rules live in engine-free assemblies: the same NUnit tests run in Unity and with dotnet test."
        ],
        tags: ["browser", "multiplayer", "ai", "unity", "c#", "3d"],
        image: "assets/projects/unity-lab.webp",
        alt: "Four low-poly cars racing on a white track",
        links: [
            { kind: "play", label: "Play in the browser", url: "https://miguelrg14.github.io/Unity-Lab/" },
            { kind: "download", label: "Download", url: "https://github.com/miguelrg14/Unity-Lab/releases/latest" },
            { kind: "source", label: "Source code", url: "https://github.com/miguelrg14/Unity-Lab" }
        ]
    },
    {
        id: "ue-lab",
        updated: "2026-11-24",
        kind: "code",
        group: "engines",
        featured: false,
        title: "UE Lab",
        year: "2022–2025",
        team: "Solo project",
        summary: "Five Unreal Engine projects: materials, a listen-server multiplayer FPS, pawn swapping with replication, farming NPCs driven by Behavior Trees and EQS in Blueprints, and a factory simulation in C++.",
        highlights: [
            "Five Unreal Engine 5.8 projects, each focused on one engine system.",
            "Listen-server multiplayer FPS with RPCs, replication, RepNotify and Chaos destruction.",
            "Autonomous NPCs with Behavior Trees, Blackboards and EQS queries with custom contexts and tasks.",
            "C++ factory simulation with delegates, thread-pool tasks, a UMG HUD driven from C++ and GoogleTest unit tests.",
            "Material graphs: animated emissives, fresnel, distance-based colour and master materials with instances."
        ],
        tags: ["multiplayer", "ai", "unreal", "c++", "blueprints", "3d"],
        image: "assets/projects/ue-lab.webp",
        contain: true,
        alt: "First-person shooter HUD in Unreal Engine with ammo and health bars",
        links: [
            { kind: "download", label: "Download", url: "https://github.com/miguelrg14/UE_Lab/releases/latest" },
            { kind: "source", label: "Source code", url: "https://github.com/miguelrg14/UE_Lab" }
        ]
    },
    {
        id: "ecs-engine",
        updated: "2026-11-24",
        kind: "code",
        group: "engines",
        featured: false,
        title: "ECS Engine",
        year: "2026",
        team: "Solo project",
        summary: "A small game engine written from scratch in C++20 and OpenGL 3.3 around a data-oriented entity component system: sparse-set components, a priority task kernel, transforms with hierarchy, typed events, collisions and a playable demo. Includes live ImGui debug tools, 51 unit tests and CI builds.",
        highlights: [
            "Sparse-set component pools: O(1) add, remove and lookup, components packed contiguously.",
            "Priority-ordered task kernel, typed publish/subscribe events and C++ scripts per entity.",
            "OpenGL 3.3 renderer kept independent of the ECS, with Blinn-Phong lighting and fog.",
            "Own AABB collisions with sweep-and-prune broad phase and trigger events.",
            "Dear ImGui debug tools with time per system and a live inspector; 51 unit tests on every build."
        ],
        tags: ["engine", "renderer", "opengl", "3d", "c++"],
        image: "assets/projects/readme/ecs-engine/debug-tools.webp",
        alt: "Debug tools of the ECS Engine over the playable demo",
        links: [
            { kind: "download", label: "Download build", url: "https://github.com/miguelrg14/ECS_Engine/releases/latest" },
            { kind: "source", label: "Source code", url: "https://github.com/miguelrg14/ECS_Engine" }
        ]
    },
    {
        id: "genesis-engine",
        updated: "2026-03-24",
        kind: "code",
        group: "engines",
        featured: false,
        title: "Genesis Engine",
        year: "2026",
        team: "Solo project",
        summary: "Modular game engine built to learn engine architecture from TheCherno's series: an ECS, layer stack, event dispatcher, GLFW and OpenGL context, ImGui debug panels, spdlog logging and Premake builds on Windows with C++20.",
        highlights: [
            "Modular ECS engine in C++20, following The Cherno's Game Engine series plus my own research.",
            "Window and input with GLFW, modern OpenGL loaded with Glad, logging with spdlog.",
            "Project files generated with Premake, and Dear ImGui for debug and editor tools."
        ],
        tags: ["engine", "opengl", "3d", "c++"],
        image: "assets/projects/genesis-engine.svg",
        alt: "Genesis Engine cover with an isometric ECS node",
        links: [
            { kind: "source", label: "Source code", url: "https://github.com/miguelrg14/Genesis-Engine" }
        ]
    },
    {
        id: "csharp-fundamentals",
        updated: "2026-11-19",
        kind: "code",
        group: "dotnet",
        featured: false,
        title: "C# Fundamentals",
        year: "2020–2021",
        team: "Solo project",
        summary: "Battle Tower, a turn-based RPG, three board games, a library of generic data structures written from scratch and 29 exercises, with about 150 unit tests.",
        highlights: [
            "Battle Tower keeps every rule in TowerRun, apart from the console, with JSON save/load and a high-score table.",
            "Generic stack, queue and sorted, doubly linked and circular lists written from scratch, with a guided demo app.",
            "Tic-tac-toe, Connect Four and Battleship with board rules free of console code.",
            "About 150 xUnit tests; randomness takes a seeded Random, so runs are reproducible.",
            "Self-contained builds for Windows, Linux and macOS, no .NET install needed."
        ],
        tags: ["net", "rpg", "tests", "c#"],
        image: "assets/projects/csharp-fundamentals.webp",
        contain: true,
        alt: "Console window with the Battle Tower title in ASCII art",
        links: [
            { kind: "download", label: "Download", url: "https://github.com/miguelrg14/VS_CSharp-Fundamentals/releases/latest" },
            { kind: "source", label: "Source code", url: "https://github.com/miguelrg14/VS_CSharp-Fundamentals" }
        ]
    },
    {
        id: "winforms-games",
        updated: "2026-11-19",
        kind: "code",
        group: "dotnet",
        featured: false,
        title: "C# WinForms Games",
        year: "2020–2022",
        team: "Solo project",
        summary: "Object-oriented programming through five desktop games, from a duel to two-player Blackjack with trump cards, with every rule kept in a unit-tested library.",
        highlights: [
            "Five Windows Forms projects in one launcher, from inheritance basics to two-player Blackjack with trump cards.",
            "Game rules live in a UI-free library and are unit tested on every push; the forms only call them and redraw.",
            "Interfaces for behaviour: any IAttacker can hit any IDamageable, so one attack method serves every pair.",
            "Forms built in code and sprites drawn at runtime with GDI+, with no third-party art.",
            "A CI workflow plays each game through UI Automation to record the demos."
        ],
        tags: ["net", "board games", "tests", "c#"],
        image: "assets/projects/winforms-games.webp",
        contain: true,
        alt: "Blackjack game window with two players' health and cards",
        links: [
            { kind: "download", label: "Download", url: "https://github.com/miguelrg14/VS_CSharp-WinForms-Games/releases/latest" },
            { kind: "source", label: "Source code", url: "https://github.com/miguelrg14/VS_CSharp-WinForms-Games" }
        ]
    },
    {
        id: "csharp-networking",
        updated: "2026-11-19",
        kind: "code",
        group: "dotnet",
        featured: false,
        title: "C# Networking",
        year: "2020–2021",
        team: "Solo project",
        summary: "Multi-client TCP group chat with async server, unique nicknames, commands, and history, search and stats stored in SQLite, plus the threading and socket exercises that led to it.",
        highlights: [
            "Async TcpListener server: one task per client, so a slow connection never blocks the rest.",
            "Line-based framing over the TCP stream; writes go through a semaphore so broadcasts never mix bytes.",
            "History in SQLite with parameterized queries; /search and /stats run as SQL (GROUP BY + COUNT).",
            "Storage behind IMessageStore: the in-memory and SQLite stores pass the same contract tests.",
            "End-to-end tests start a real server on a free port and connect real clients."
        ],
        tags: ["net", "networking", "chat", "c#", "sqlite"],
        image: "assets/projects/csharp-networking.webp",
        alt: "Terminal windows with a chat server and two clients",
        links: [
            { kind: "download", label: "Download", url: "https://github.com/miguelrg14/VS_CSharp-Networking/releases/latest" },
            { kind: "source", label: "Source code", url: "https://github.com/miguelrg14/VS_CSharp-Networking" }
        ]
    },
    {
        id: "web-fundamentals",
        updated: "2026-11-19",
        kind: "code",
        group: "web",
        featured: false,
        title: "Web Fundamentals",
        year: "2021–2022",
        team: "Solo project",
        summary: "Three static sites and an online furniture shop in PHP and MySQL with accounts, a cart and orders. The first version of this site started there.",
        highlights: [
            "Three static sites live on GitHub Pages: semantic, accessible HTML validated in CI.",
            "Responsive CSS with flexbox, grid, clamp() font sizes and keyframe animations.",
            "DNI/NIE letter calculator with the logic split from the page and covered by unit tests.",
            "PHP 8.3 + MySQL furniture shop with accounts, sessions, cart and orders.",
            "Runs with one docker compose command or in GitHub Codespaces, nothing to install."
        ],
        tags: ["browser", "web", "tests", "html", "css", "javascript", "php", "mysql"],
        image: "assets/projects/web-fundamentals.webp",
        contain: true,
        alt: "Costa Verde tourism site with a photo of the Asturian coast",
        links: [
            { kind: "play", label: "Live demos", url: "https://miguelrg14.github.io/Web-Fundamentals_HTML-CSS-JS-PHP/" },
            { kind: "download", label: "Download", url: "https://github.com/miguelrg14/Web-Fundamentals_HTML-CSS-JS-PHP/releases/latest" },
            { kind: "source", label: "Source code", url: "https://github.com/miguelrg14/Web-Fundamentals_HTML-CSS-JS-PHP" }
        ]
    }
];
