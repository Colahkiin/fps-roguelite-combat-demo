(() => {
    const canvas = document.querySelector('#unity-canvas');
    if (!canvas) return;

    const requestPointerLock = canvas.requestPointerLock?.bind(canvas);
    let active = false;
    let requesting = false;
    let readyAt = Infinity;
    let x = 0;
    let y = 0;

    function clearMotion() { x = 0; y = 0; }

    canvas.requestPointerLock = (...options) => {
        if (!requestPointerLock || requesting || !active || !document.hasFocus() ||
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
        clearMotion();
        readyAt = document.pointerLockElement === canvas ? performance.now() + 75 : Infinity;
    });

    window.addEventListener('blur', clearMotion);
    canvas.addEventListener('pointerdown', event => {
        if (active && event.button === 0 && document.pointerLockElement !== canvas)
            canvas.requestPointerLock();
    });
    canvas.addEventListener('contextmenu', event => event.preventDefault());
    window.addEventListener('mousemove', event => {
        if (!active || document.pointerLockElement !== canvas || performance.now() < readyAt) return;
        x += event.movementX;
        y -= event.movementY;
    }, true);

    window.CombatMouse = {
        setActive(enabled) {
            active = enabled;
            clearMotion();
            if (!active && document.pointerLockElement === canvas) document.exitPointerLock();
        },
        drain() {
            const delta = [x, y];
            clearMotion();
            return delta;
        }
    };
})();
