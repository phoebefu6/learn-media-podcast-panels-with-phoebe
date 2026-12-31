<!-- learn-with-phoebe hub banner -->
> ### 📚 Part of [**Learn with Phoebe**](https://phoebefu6.github.io/learn-with-phoebe/)
> The shelf of 287 free, hands-on courses on AI, data, and the craft around them. **[Browse every course ↗](https://phoebefu6.github.io/learn-with-phoebe/)**
<!-- /learn-with-phoebe hub banner -->

# learn-media-podcast-panels-with-phoebe

Six 45-minute sessions on making your point when someone else holds the questions: in an interview, on a podcast and on a panel. By Phoebe Fu.

1. Someone else is steering
2. Three points and a story
3. Answer, bridge, stop
4. Hard and hostile questions (the answer timer)
5. Podcasts: the long talk
6. Panels: being useful in ten minutes

## Run it

Static HTML, no build step. The practice tools need no network. Serve the folder and open `index.html`:

    python3 -m http.server 8000

The microphone in session 4 is optional. It works on localhost or https, measures loudness to find the length of a reply, and never records or sends sound.

## Check the numbers

    node materials/mpp-canon.js > node.json
    python3 materials/mpp_reference.py > python.json
    python3 materials/compare_canon.py python.json node.json            # must report 0 mismatches
    python3 materials/compare_canon.py python.json node.json --plant    # must fail

`assets/mpp-texts.js` holds the same constructed texts as `materials/mpp-texts.json`.

## Licences and data

- The school street, its people, questions, replies, story and counts are constructed. No real journalist, show or company is used as an example of bad behaviour.
- No third-party text, audio or data is shipped. Guides, papers and surveys are linked and summarised in our own words, with a few short quoted phrases.
