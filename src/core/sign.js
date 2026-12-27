'use strict';

// Decides what the sign on the door says. No camera and no page in here.
//
// The sign may only invite a knock when there is live evidence of a person who
// has stopped talking. Whenever it can't tell, it says so.

const AWAY_MS = 4_000;          // no face for this long: nobody is here
const PROOF_MS = 60_000;        // a pulse or a breath within the last minute

const SIGNS = Object.freeze({
    off: { title: 'No sign', text: 'The camera is off. Knock and see.' },
    looking: { title: 'One moment', text: 'The sign is starting.' },
    talking: { title: "Don't knock", text: 'Someone is talking.' },
    settling: { title: 'Not yet', text: 'They may still be on a call.' },
    knock: { title: 'Knock now', text: 'Nobody has been talking for a while.' },
    away: { title: 'Nobody here', text: 'Try another room.' },
    company: { title: 'Two people', text: 'Give them a minute.' },
    unsure: { title: "Can't tell", text: 'Knock softly.' },
    held: { title: "Don't knock", text: 'Set by hand.' },
});

function createSign({ quietMs = 10_000 } = {}) {
    return { quietMs, held: false, startedAt: null, faceAt: -Infinity, proofAt: -Infinity, talkedAt: -Infinity, twoFaces: false, blind: false, canHear: true };
}

/** Facts from the SDK for this moment. */
function observe(sign, { at, face, twoFaces = false, talking = false, live = false, blind = false, canHear = true }) {
    sign.startedAt ??= at;
    if (face) sign.faceAt = at;
    // Talking is no proof of a person. Shown a picture of a spreadsheet, the SDK
    // once reported talking for a moment. It never found a pulse in it.
    if (live) sign.proofAt = at;
    if (talking) sign.talkedAt = at;
    sign.twoFaces = twoFaces;
    sign.blind = blind;             // too dark or too bright to say anything
    sign.canHear = canHear;         // false when the API key doesn't include talking
}

/** { state, quietFor, left } */
function decide(sign, at) {
    if (sign.held) return { state: 'held' };
    if (sign.startedAt === null) return { state: 'off' };
    if (sign.twoFaces) return { state: 'company' };
    if (at - sign.faceAt > AWAY_MS) {
        if (sign.blind) return { state: 'unsure' };
        const settled = sign.faceAt > -Infinity || at - sign.startedAt > 2 * AWAY_MS;
        return { state: settled ? 'away' : 'looking' };
    }
    if (!sign.canHear) return { state: 'unsure' };
    // Quiet is counted from the last word, or from when the camera came on.
    const quietFor = at - Math.max(sign.talkedAt, sign.startedAt);
    if (sign.talkedAt > -Infinity && quietFor < 1_000) return { state: 'talking', quietFor };
    if (quietFor < sign.quietMs) return { state: 'settling', quietFor, left: sign.quietMs - quietFor };
    // A photograph on the wall never talks either.
    if (at - sign.proofAt > PROOF_MS) return { state: 'unsure', quietFor };
    return { state: 'knock', quietFor };
}

module.exports = { SIGNS, AWAY_MS, PROOF_MS, createSign, observe, decide };