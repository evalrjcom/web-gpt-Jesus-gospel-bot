# Emmaus Scripture Companion

Emmaus is a voice-enabled Bible study app for exploring who Jesus is, what he did, and what Scripture says about knowing, loving, and following him. Elias, an animated study guide, reads replies aloud while the conversation displays the cited passages from the Jesus-Centric KJV.

[Open Emmaus on GitHub Pages](https://evalrjcom.github.io/web-gpt-Jesus-gospel-bot/)

## Ask your first question

1. Select **Use microphone**, allow microphone access, and ask “How do I follow Jesus?” Review the transcription, make any corrections, and press **Enter**. You can also type your question and press **Enter**.
2. Read the reply alongside its Bible references. For this question, Elias points to Jesus’ call to discipleship in Luke 9:23 and his teaching about love in John 13:35.
3. Enter a reference such as `John 13:34-35` to read both verses together. You can also say “First John chapter one verse nine.” Open **Read in context** beneath a citation to see up to two verses on either side. Select **Voice on** to mute spoken replies.

Microphone recognition and the available speaking voices depend on your browser and device. If microphone access is unavailable, the text field and starter questions still work.

## How Elias finds an answer

- **Topic questions** match phrases to short, curated explanations and their supporting passages. Try “Who is Jesus?” or “What does Jesus do today?”
- **Verse references** retrieve the requested verse or range from the bundled Bible text.
- **Other questions** search all 66 books for verses containing the search terms and return up to two matches. A name or distinctive KJV phrase works well.

Free-text searches run in a Web Worker and reuse its index. **Compare Gospel accounts** lets you read parallel passages about Jesus’ baptism, the feeding of the five thousand, and the empty tomb.

All 31,102 verses come from the Jesus-Centric KJV v2.10.0, an independent modernization of the KJV. The app preserves the edition’s capitalization and visible `[JESUS]` annotations. Search and speech skip those annotation markers. [Pinned source text](https://github.com/evalrjcom/jesus-centric-kjv/blob/db4973a158299b71d3c6aadc1c40e947400e57fa/docs/jesus_centric_kjv_all66.txt)

## Run locally

With Git and Python 3 installed, run:

```sh
git clone https://github.com/evalrjcom/web-gpt-Jesus-gospel-bot.git
cd web-gpt-Jesus-gospel-bot
python3 -m http.server 8000
```

Visit [localhost:8000](http://localhost:8000). Serving the folder over HTTP lets the browser load the Bible text. The app uses plain HTML, CSS, and JavaScript and requires no build step or API key.

## Update the app

Edit the `topics` array in `app.js` to add a guided answer. Each entry contains matching phrases separated by `|`, an explanation, and one or more Bible references. Use the local app to ask the new question and check that each reference displays the intended passage.

GitHub Pages publishes the repository root from `main`.

## Voice on iPhone Safari

Tap **Use microphone** and allow the site to use the microphone. If Safari speech recognition is unavailable, tap **Keyboard dictation**, then the microphone on the iPhone keyboard. Review the words and send. Enable Dictation under **Settings → General → Keyboard** if the keyboard microphone is missing.

If an answer appears silently, tap **Read aloud** beneath that answer. This starts playback directly from your tap. Check the iPhone’s media volume and selected audio output if playback starts but you hear nothing.

## Passage links and parallel accounts

Choose **Passage link** beside any citation to open its permanent URL. Copy the address or use the browser share menu. The recipient sees the selected verses and surrounding context. **Compare this event** appears when an answer cites a verse within one of the parallel Gospel readings.

## Release checks

The Pages workflow runs syntax checks, verifies that the compact index matches the Bible, and exercises the app in Chromium before uploading the site. Select **GitHub Actions** as the repository’s Pages publishing source. After updating the Bible, regenerate the index with `python tools/build_index.py`.

### Physical iPhone Safari check

Record the device model, iOS version, app revision and pass/fail observations for each step.

1. In Safari, open the live app and allow microphone access. Say “First John chapter one verse nine.” Confirm the editable transcript, send it, and check the displayed reference.
2. With Bluetooth disconnected and media volume audible, tap **Read aloud**. Confirm the phone speaker reads the displayed passage. Tap **Voice on** to mute and verify playback stops.
3. Deny site microphone permission and retry. Check the recovery message, then use **Keyboard dictation** and send a corrected question.
4. Open a passage link in a fresh tab. Check the highlighted verse and surrounding context. For Mark 1:9, tap **Compare this event** and check the baptism accounts.
5. On an older iPhone, attach Safari Web Inspector from a Mac, start the Memory timeline on a fresh load, submit a first search for “Bartimaeus”, and stop recording after the reply. Record baseline and peak memory in MiB with device, iOS version and revision. Repeat three fresh runs per revision under the same conditions.
