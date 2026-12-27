'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { SIGNS, PROOF_MS, createSign, observe, decide } = require('../src/core/sign');

/** Ten looks a second. */
function watch(sign, from, to, facts) {
    for (let at = from; at < to; at += 100) observe(sign, { at, face: true, live: true, ...facts });
    return decide(sign, to).state;
}

test('talking, then a pause, then quiet', () => {
    const sign = createSign();
    assert.strictEqual(watch(sign, 0, 5_000, { talking: true }), 'talking');
    assert.strictEqual(watch(sign, 5_000, 9_000), 'settling');
    assert.strictEqual(watch(sign, 9_000, 15_500), 'knock');
    assert.strictEqual(watch(sign, 15_500, 16_000, { talking: true }), 'talking');
});

test('a short pause in a call never says knock', () => {
    const sign = createSign();
    for (let at = 0; at < 120_000; at += 100) {
        observe(sign, { at, face: true, live: true, talking: at % 12_000 < 4_000 });    // 8 s pauses
        assert.notStrictEqual(decide(sign, at).state, 'knock');
    }
});

test('a silent photograph gets no invitation to knock', () => {
    const sign = createSign();
    assert.strictEqual(watch(sign, 0, PROOF_MS + 5_000, { live: false }), 'unsure');
});

test('a picture that seems to talk, but has no pulse, gets none either', () => {
    const sign = createSign();
    watch(sign, 0, 5_000, { talking: true, live: false });
    assert.strictEqual(watch(sign, 5_000, 30_000, { live: false }), 'unsure');
});

test('a pulse that drops out for a while does not spoil the sign', () => {
    const sign = createSign();
    watch(sign, 0, 20_000);
    assert.strictEqual(watch(sign, 20_000, 60_000, { live: false }), 'knock');
});

test('leaving, and coming back', () => {
    const sign = createSign();
    watch(sign, 0, 20_000);
    assert.strictEqual(watch(sign, 20_000, 23_000, { face: false, live: false }), 'knock');
    assert.strictEqual(watch(sign, 23_000, 26_000, { face: false, live: false }), 'away');
    assert.notStrictEqual(watch(sign, 26_000, 27_000), 'away');
});

test('it admits what it cannot know', () => {
    assert.strictEqual(watch(createSign(), 0, 20_000, { canHear: false }), 'unsure');
    assert.strictEqual(watch(createSign(), 0, 20_000, { face: false, live: false, blind: true }), 'unsure');
    assert.strictEqual(watch(createSign(), 0, 20_000, { twoFaces: true }), 'company');
    assert.strictEqual(decide(createSign(), 0).state, 'off');
});

test('set by hand beats everything', () => {
    const sign = createSign();
    watch(sign, 0, 20_000);
    sign.held = true;
    assert.strictEqual(decide(sign, 20_000).state, 'held');
});

test('2,000 random days: "Knock now" always means live, one person, and quiet for long enough', () => {
    let seed = 42;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let invited = 0;
    for (let day = 0; day < 2_000; day++) {
        const sign = createSign({ quietMs: [5_000, 10_000, 20_000][day % 3] });
        let at = 0;
        let lastTalk = -Infinity;
        let lastProof = -Infinity;
        let lastFace = -Infinity;
        for (let part = 0; part < 12; part++) {
            const facts = { face: random() > 0.2, talking: random() > 0.6, live: random() > 0.4, twoFaces: random() > 0.9 };
            if (!facts.face) facts.talking = facts.live = facts.twoFaces = false;
            for (const end = at + random() * 40_000; at < end; at += 250) {
                observe(sign, { at, ...facts });
                if (facts.talking) lastTalk = at;
                if (facts.live) lastProof = at;
                if (facts.face) lastFace = at;
                if (decide(sign, at).state !== 'knock') continue;
                invited += 1;
                assert.ok(at - lastTalk >= sign.quietMs && at - lastProof <= PROOF_MS && at - lastFace <= 4_000 && !facts.twoFaces);
            }
        }
    }
    assert.ok(invited > 1_000);
});

test('every state has words, and none of them mention the body', () => {
    assert.strictEqual(Object.keys(SIGNS).length, 9);
    for (const { title, text } of Object.values(SIGNS)) assert.doesNotMatch(`${title} ${text}`, /pulse|heart|breath|\d/i);
});