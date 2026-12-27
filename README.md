# Knock Now

A door sign for people who work at home. It says when you are talking and when it is fine to knock, and it does that without a microphone.

![The desk window. The sign on the door says "Knock now. Nobody has been talking for a while."](docs/knock.png)

*Taken in simulate mode, as the orange banner says. Nobody was at the desk.*

One window stays on your desk. The other, the door sign, goes on a second screen that people in the hallway can see. The door gets a title and one line of text, and nothing else.

## Set it up

Knock Now needs [Node.js](https://nodejs.org), version 22.12 at least. Fetch the packages and check that the tests pass:

```sh
npm install
npm test
```

This downloads roughly 400 MB, most of it SDK files for systems other than yours. Electron follows when you first open the app.

### Watch the sign without a camera

`npm run simulate` runs the sign on an imaginary person at the desk. It needs no key, and neither the camera nor the SDK is touched. You control that person from the keyboard:

- **F3** has them talk, and **F2** has them leave or come back
- **F7** brings a visitor into the room
- **F4** loses the signal for two seconds, and **F6** raises their pulse
- **F8** moves the clock on by 30 seconds

### Put it on your own door

You'll need a key from the [Presage developer portal](https://physiology.presagetech.com/auth/register). Run `npm start`, open **Set up the camera**, paste the key in, select the camera and **Save**. The app also accepts the key from `SMARTSPECTRA_API_KEY`.

Light your face evenly and keep your upper chest in the frame. A breathing rate takes about 30 seconds to appear.

It has been run on Windows 11 and nowhere else yet. According to Presage, the SDK also works on Apple silicon Macs and on Linux (x64 and arm64).

## How the sign decides

| What the SDK reports | What the sign makes of it | Source |
| --- | --- | --- |
| `TALKING` | "Don't knock", and starts the count of quiet seconds again | [src/core/sign.js](src/core/sign.js) |
| `PULSE_RATE`, `BREATHING_RATE` | Evidence that somebody is there. Without it the sign says "Can't tell" | [src/core/sign.js](src/core/sign.js) |
| `validationStatus`, and whether `TALKING` samples still arrive | "Nobody here" and "Two people" | [src/core/signals.js](src/core/signals.js) |

"Knock now" needs all of these at once: a face within the last 4 seconds, only one of them, no talking for as long as you chose (5 to 60 seconds), and a stable pulse or breath within the last minute. [test/sign.test.js](test/sign.test.js) checks that on 2,000 random days.

The pulse rule comes from a test that went wrong. Shown a picture of a spreadsheet, the SDK reported a face and a moment of talking, and the sign invited people to knock. It never found a pulse in the spreadsheet, so now a pulse or a breath is what counts. That stops pictures, not deliberate fakes: an animated portrait with a pulse painted in gets through.

Limits: silence on a call looks the same as no call, so choose a longer wait if you mostly listen. The sign reads one person. It can't tell who you are talking to. **Don't knock, whatever happens** is always there for the rest.

## Camera and data

People in the hallway see a title and one line. Here is what happens to the rest.

- **Consent:** nothing starts until you press "I'm 18 or over. Turn the camera on". Presage requires users of its SDK to be adults. The button to stop is on screen for as long as the camera is on.
- **Sound:** none is captured. Talking is read from the picture.
- **On this computer:** your camera's name and the API key are saved, the key in encrypted form through the operating system. Pictures are never saved, and readings are forgotten when you stop.
- **At Presage, in the United States:** the SDK delivers measured numbers and session records there, plus the IP address and hashed device identifiers that go with checking the key.
- **AI notes:** Presage has Anthropic's AI comment on the numbers. That can't be disabled from an app. Knock Now ignores the comments.
- **Telemetry from the SDK:** disabled.
- **How long Presage keeps it:** see the [privacy policy](https://presagetech.com/legal/privacy-policy).

The sign uses a pulse to tell a person from a still picture. It says nothing about anyone's health.

## Credits

Parts of [Still Here](https://github.com/thek-piano-8265/still-here), an MIT project, were adapted to start the SDK, open the camera and draw the readings. Claude wrote most of the code. The lettering is [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/), used under the SIL Open Font License. For the SmartSpectra SDK, see the licence in its npm package.

Knock Now itself is [MIT](LICENSE) licensed.
