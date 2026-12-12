(() => {
    const enabled = navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches ||
        new URLSearchParams(location.search).get('touchPreview') === '1';
    const game = document.querySelector('#game');
    const layer = document.querySelector('#touch-controls');
    const stick = document.querySelector('#touch-stick');
    const knob = stick.firstElementChild;
    const combatActions = document.querySelector('#touch-combat');
    const menuActions = document.querySelector('#touch-menu');
    const portrait = matchMedia('(orientation: portrait)');
    const buttons = new Map();
    let combat = false;
    let ready = false;
    let joystick = null;
    let lookPointer = null;
    let pressed = 0;
    let move = [0, 0];
    let look = [0, 0];

    function syncLayout() {
        document.body.classList.toggle('touch-device', enabled);
        layer.hidden = !enabled || !ready;
        combatActions.hidden = !combat;
        stick.hidden = !combat;
        menuActions.hidden = combat;
    }

    function localDelta(x, y) {
        return portrait.matches ? [y, -x] : [x, y];
    }

    function reset() {
        joystick = lookPointer = null;
        buttons.clear();
        pressed = 0;
        move = [0, 0];
        look = [0, 0];
        knob.style.transform = '';
    }

    function moveStick(event) {
        const bounds = stick.getBoundingClientRect();
        const centerX = bounds.left + bounds.width / 2;
        const centerY = bounds.top + bounds.height / 2;
        const [x, y] = localDelta(event.clientX - centerX, event.clientY - centerY);
        const radius = Math.min(bounds.width, bounds.height) * .37;
        const scale = Math.max(radius, Math.hypot(x, y));
        move = [x / scale, -y / scale];
        knob.style.transform = 'translate(' + (move[0] * radius) + 'px, ' + (-move[1] * radius) + 'px)';
    }

    function consume(event) {
        event.preventDefault();
        event.stopPropagation();
    }

    if (enabled) {
        game.addEventListener('pointerdown', event => {
            const control = event.target.closest('[data-touch-button], #touch-stick');
            if (control) {
                consume(event);
                if (control === stick) {
                    if (!combat || joystick !== null) return;
                    joystick = event.pointerId;
                    moveStick(event);
                } else {
                    const bit = 1 << Number(control.dataset.touchButton);
                    buttons.set(event.pointerId, bit);
                    pressed |= bit;
                }
                control.setPointerCapture(event.pointerId);
            } else if (event.target.id === 'unity-canvas') {
                consume(event);
                if (!combat || lookPointer !== null) return;
                lookPointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
                event.target.setPointerCapture(event.pointerId);
            }
        }, true);

        game.addEventListener('pointermove', event => {
            if (joystick === event.pointerId) {
                consume(event);
                moveStick(event);
            } else if (lookPointer?.id === event.pointerId) {
                consume(event);
                const [x, y] = localDelta(event.clientX - lookPointer.x, event.clientY - lookPointer.y);
                look[0] += x * 1.65;
                look[1] -= y * 1.65;
                lookPointer.x = event.clientX;
                lookPointer.y = event.clientY;
            }
        }, true);

        function release(event) {
            if (buttons.delete(event.pointerId)) consume(event);
            if (joystick === event.pointerId) {
                consume(event);
                joystick = null;
                move = [0, 0];
                knob.style.transform = '';
            }
            if (lookPointer?.id === event.pointerId) {
                consume(event);
                lookPointer = null;
            }
        }

        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
            game.addEventListener(type, release, true);
        window.addEventListener('blur', reset);
        document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
        portrait.addEventListener('change', reset);
        window.addEventListener('combat-arena-ready', () => { ready = true; syncLayout(); });
    }

    window.CombatTouch = {
        enabled,
        setCombat(active) {
            combat = active;
            reset();
            syncLayout();
        },
        read() {
            let mask = pressed;
            for (const bit of buttons.values()) mask |= bit;
            pressed = 0;
            return [move[0], move[1], mask];
        },
        drainLook() {
            const delta = look;
            look = [0, 0];
            return delta;
        }
    };
    syncLayout();
})();
