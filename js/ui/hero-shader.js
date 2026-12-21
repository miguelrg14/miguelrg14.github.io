// Home hero: the gameplay reel is drawn through a small WebGL shader. The
// picture ripples like water around the mouse, with a soft glint and a slight
// colour split, and drifts a little on its own. If WebGL is missing or the
// context is lost, the plain <video> simply stays visible: nothing breaks.
// The loop only runs while the clip plays (hero-reel.js decides when).
const VERTEX = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAGMENT = `
precision mediump float;
uniform sampler2D u_video;
uniform vec2 u_res;
uniform vec2 u_vid;
uniform vec2 u_mouse;
uniform float u_time;
uniform float u_hover;
varying vec2 v_uv;
void main() {
    vec2 uv = v_uv;
    float canvasAspect = u_res.x / u_res.y;
    float videoAspect = u_vid.x / u_vid.y;
    // object-fit: cover
    vec2 scale = canvasAspect > videoAspect ? vec2(1.0, videoAspect / canvasAspect) : vec2(canvasAspect / videoAspect, 1.0);
    vec2 tuv = (uv - 0.5) * scale + 0.5;

    // Water rings around the pointer, fading with distance.
    vec2 p = (uv - u_mouse) * vec2(canvasAspect, 1.0);
    float d = length(p);
    float ring = sin(d * 42.0 - u_time * 5.5) * exp(-d * 5.5);
    tuv += (p / max(d, 0.0001)) * ring * 0.010 * u_hover;
    // A gentle drift so the picture feels alive even without the mouse.
    tuv += vec2(sin(uv.y * 7.0 + u_time * 0.7), cos(uv.x * 6.0 + u_time * 0.55)) * 0.0012;

    // A slight colour split near the pointer.
    float split = 0.0015 + 0.004 * u_hover * exp(-d * 4.0);
    vec3 color;
    color.r = texture2D(u_video, tuv + vec2(split, 0.0)).r;
    color.g = texture2D(u_video, tuv).g;
    color.b = texture2D(u_video, tuv - vec2(split, 0.0)).b;
    // Soft light where the pointer is.
    color += vec3(0.10, 0.14, 0.20) * exp(-d * 8.0) * u_hover;
    gl_FragColor = vec4(color, 1.0);
}`;

export function createHeroShader(video, host) {
    const canvas = document.createElement("canvas");
    canvas.className = "intro-reel intro-shader";
    canvas.setAttribute("aria-hidden", "true");
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false, powerPreference: "low-power" });
    if (!gl) return null;

    const compile = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vs || !fs) return null;
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const u = (name) => gl.getUniformLocation(program, name);
    const uRes = u("u_res");
    const uVid = u("u_vid");
    const uMouse = u("u_mouse");
    const uTime = u("u_time");
    const uHover = u("u_hover");

    // Pointer, in 0..1 with y up, eased so the rings glide after the mouse.
    const mouse = { x: 0.7, y: 0.5, tx: 0.7, ty: 0.5 };
    let hover = 0;
    let hoverTarget = 0;
    host.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse") return;
        const box = canvas.getBoundingClientRect();
        mouse.tx = (event.clientX - box.left) / box.width;
        mouse.ty = 1 - (event.clientY - box.top) / box.height;
        hoverTarget = 1;
    }, { passive: true });
    host.addEventListener("pointerleave", () => { hoverTarget = 0; });

    const resize = () => {
        const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
        const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
        const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
    };
    new ResizeObserver(resize).observe(canvas);

    let frame = 0;
    let lost = false;
    let last = 0;
    const start = performance.now();
    // 30 frames a second is as smooth as the clip itself and halves the GPU
    // and battery cost on laptops.
    const FRAME_MS = 1000 / 30;
    const draw = (now) => {
        frame = requestAnimationFrame(draw);
        if (lost || video.readyState < 2 || !video.videoWidth) return;
        if (now - last < FRAME_MS - 2) return;
        last = now;
        mouse.x += (mouse.tx - mouse.x) * 0.22;
        mouse.y += (mouse.ty - mouse.y) * 0.22;
        hover += (hoverTarget - hover) * 0.11;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform2f(uVid, video.videoWidth, video.videoHeight);
        gl.uniform2f(uMouse, mouse.x, mouse.y);
        gl.uniform1f(uTime, (now - start) / 1000);
        gl.uniform1f(uHover, hover);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        host.classList.add("has-shader");
    };
    const play = () => { if (!frame && !lost) frame = requestAnimationFrame(draw); };
    const pause = () => { cancelAnimationFrame(frame); frame = 0; };
    video.addEventListener("playing", play);
    video.addEventListener("pause", pause);
    video.addEventListener("ended", pause);

    // A lost context falls back to the plain video until the page reloads.
    canvas.addEventListener("webglcontextlost", (event) => {
        event.preventDefault();
        lost = true;
        pause();
        host.classList.remove("has-shader");
    });

    video.after(canvas);
    // The clip may already be running by the time the shader is ready.
    if (!video.paused) play();
    return { canvas };
}
