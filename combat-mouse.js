(() => {
    const canvas = document.querySelector('#unity-canvas');
    if (!canvas) return;

    const requestPointerLock = canvas.requestPointerLock?.bind(canvas);
    let active = false;
    let requesting = false;
    let useUncapturedMotion = false;
    let readyAt = Infinity;
    let x = 0;
    let y = 0;

    function clearMotion() { x = 0; y = 0; }

    canvas.requestPointerLock = (...options) => {
        if (window.CombatTouch?.enabled || !requestPointerLock || requesting || !active || !document.hasFocus() ||
            document.pointerLockElement === canvas) return Promise.resolve();
        try {
            requesting = true;
            return Promise.resolve(requestPointerLock(...options)).catch(() => {}).finally(() => { requesting = false; });
        } catch {
            requesting = false;
            return Promise.resolve();
        }
    };

    document.addEventListener('pointerlockchange', () => {
        useUncapturedMotion = false;
        clearMotion();
        readyAt = document.pointerLockElement === canvas ? performance.now() + 75 : Infinity;
    });

    window.addEventListener('blur', () => {
        useUncapturedMotion = false;
        clearMotion();
    });
    canvas.addEventListener('pointerdown', event => {
        if (!active || event.button !== 0 || document.pointerLockElement === canvas) return;
        useUncapturedMotion = true;
        canvas.requestPointerLock();
    });
    canvas.addEventListener('contextmenu', event => event.preventDefault());
    window.addEventListener('mousemove', event => {
        if (!active) return;
        const locked = document.pointerLockElement === canvas;
        if (locked ? performance.now() < readyAt : !useUncapturedMotion || event.target !== canvas) return;
        x += event.movementX;
        y -= event.movementY;
    }, true);

    window.CombatMouse = {
        setActive(enabled) {
            active = enabled;
            window.CombatTouch?.setCombat(enabled);
            useUncapturedMotion = false;
            clearMotion();
            if (!active && document.pointerLockElement === canvas) document.exitPointerLock();
        },
        drain() {
            const touch = window.CombatTouch?.drainLook() ?? [0, 0];
            const delta = [x + touch[0], y + touch[1]];
            clearMotion();
            return delta;
        }
    };
})();
