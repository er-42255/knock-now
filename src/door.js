'use strict';

// The window that faces the hallway, on a second screen. It gets two short lines
// of text from the desk and knows nothing else.

const { h, setText } = require('./dom');

function door() {
    document.documentElement.classList.add('door');
    const title = h('h1', {}, 'One moment');
    const text = h('p', {}, '');
    const el = h('main', { class: 'plate', role: 'status', 'data-state': 'looking' }, title, text);
    document.body.append(el);
    window.signalApp.onDoor((sign) => {
        el.dataset.state = sign.state;
        setText(title, sign.title);
        setText(text, sign.text);
    });
}

module.exports = { door };