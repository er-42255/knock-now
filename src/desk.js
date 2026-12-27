'use strict';

// Your side of the door: the camera, what the sign says now, and how long it waits.

const { h, setText } = require('./dom');
const { run } = require('./shell');
const { current } = require('./core/signals');
const { SIGNS, createSign, observe, decide } = require('./core/sign');

const WAITS = [5, 10, 20, 60];

function desk() {
    let sign = createSign();
    let how = 'camera';
    let sent = '';
    let log = [];

    const title = h('strong', {}, '');
    const text = h('span', {}, '');
    const plate = h('div', { class: 'plate', role: 'status' }, title, text);
    const quiet = h('i');
    const count = h('p', { class: 'count' }, '');
    const hold = h('button', { class: 'btn', 'aria-pressed': 'false', onclick: () => {
        sign.held = !sign.held;
        hold.setAttribute('aria-pressed', String(sign.held));
    } }, "Don't knock, whatever happens");
    const waits = WAITS.map((s) => h('button', { class: 'chip', 'aria-pressed': 'false', onclick: () => pick(s) }, `${s} s`));
    const list = h('ol', { class: 'log' });
    const el = h('main', { class: 'desk' },
        h('p', { class: 'caption' }, 'On the door right now'), plate,
        h('div', { class: 'quiet', 'aria-hidden': 'true' }, quiet), count,
        h('div', { class: 'row' }, h('button', { class: 'btn main', onclick: () => window.signalApp.openDoor() }, 'Open the door sign'), hold),
        h('div', { class: 'wait', role: 'group', 'aria-labelledby': 'wait' }, h('p', { id: 'wait' }, 'Let people knock after this much quiet'), waits),
        h('h2', {}, 'What the sign has said'), list);

    function pick(seconds) {
        sign.quietMs = seconds * 1000;
        waits.forEach((b, i) => b.setAttribute('aria-pressed', String(WAITS[i] === seconds)));
    }

    function show({ state, quietFor = 0, left = 0 }) {
        const words = SIGNS[state];
        setText(title, words.title);
        setText(text, words.text);
        plate.dataset.state = state;
        quiet.style.width = `${state === 'knock' ? 100 : state === 'settling' ? 100 * quietFor / sign.quietMs : 0}%`;
        setText(count, state === 'settling' ? `Quiet for ${Math.floor(quietFor / 1000)} s. ${Math.ceil(left / 1000)} s to go.`
            : state === 'knock' ? `Quiet for ${Math.floor(quietFor / 1000)} s.` : '');
        if (state === sent) return;
        sent = state;
        // Only these words leave this window. No picture, no pulse, no times.
        window.signalApp.sendDoor({ state, ...words });
        log = [h('li', {}, h('time', {}, new Date().toLocaleTimeString('en-GB')), words.title), ...log].slice(0, 5);
        list.replaceChildren(...log);
    }

    run({
        title: 'A door sign that knows when you stop talking',
        lead: "Headphones on, door shut, and nobody outside can tell whether you're on a call. Knock Now tells them, without listening to you.",
        facts: [
            ['The picture', 'It is read on this computer and never saved. It never goes on the door.'],
            ['The microphone', "It isn't used. The camera sees that you are talking, not what you say."],
            ['The numbers', 'The SDK sends your pulse and breathing numbers to Presage in the United States, where an AI writes notes about them. This app cannot turn that off and never uses the notes.'],
            ['The door', 'It only ever shows one of nine short messages. Your pulse is never one of them.'],
        ],
        withoutCamera: 'Set the sign by hand',
        metrics: ['TALKING', 'PULSE_RATE', 'BREATHING_RATE'],
        line: '#161616',
        screen: {
            el,
            start(_at, chosen) {
                sign = createSign({ quietMs: sign.quietMs });
                how = chosen;
                sent = '';
                log = [];
                list.replaceChildren();
                hold.setAttribute('aria-pressed', 'false');
                pick(sign.quietMs / 1000);
            },
            tick(at, signals) {
                if (how === 'camera' && signals.faceSeen !== null) {
                    observe(sign, {
                        at,
                        face: signals.faceSeen,
                        twoFaces: signals.twoFaces,
                        talking: signals.talking,
                        live: !!current(signals, 'pulse', at)?.stable || !!current(signals, 'breathing', at)?.stable,
                        blind: signals.code === 5 || signals.code === 6,
                        canHear: !signals.talkingMissing,
                    });
                }
                show(how === 'camera' && signals.faceSeen === null && !sign.held ? { state: 'looking' } : decide(sign, at));
            },
            stop() { window.signalApp.sendDoor({ state: 'off', ...SIGNS.off }); },
        },
    });
}

module.exports = { desk };