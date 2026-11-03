# Transformer Lab

An interactive 3D learning playground for exploring how text moves through a Transformer pipeline.

I built this project to make the main ideas behind Transformers easier to explore visually. Instead of starting with a full model implementation, I wanted a small browser-based lab where you can inspect each stage, follow a forward-pass animation, and experiment with an attention distribution.

**[Try the live demo](https://sshnox.github.io/transformer-lab/)**

## Features

- CSS 3D scene with draggable orbit and scroll-to-zoom controls.
- Six stages: tokenization, embeddings, position information, attention, feed-forward, and output.
- Clickable stage explanations and example formulas.
- Animated forward pass with a progress indicator.
- A token-selection challenge with feedback and points.
- An attention temperature slider and a live table of illustrative weights.
- Keyboard-accessible stage and answer controls.
- A reference copy of the original DeepSeek Harness plugin source, including its macOS toolbar clearance.

## What this demonstrates

The lab shows a simplified conceptual pipeline:

| Stage | Main idea |
| --- | --- |
| Tokenize | Convert text into token IDs. |
| Embed | Look up a dense vector for each ID. |
| Position | Add information about token order. |
| Attention | Mix token representations using query, key, and value projections. |
| Feed-forward | Transform each position through an MLP. |
| Output | Project hidden states into vocabulary logits. |

The challenge uses **preset attention probabilities**, not values extracted from a trained model. At the default temperature, “animal” has a weight of 0.62. Temperature applies `pᵢ^(1/T) / Σⱼ pⱼ^(1/T)` to these probabilities, equivalent to applying softmax to log probabilities divided by temperature.

This is a teaching aid, not a numerical Transformer implementation. It does not run tokenization, embedding lookup, Q/K/V projection, matrix multiplication, or text generation. The animated cubes represent data flow only. It omits residual connections, layer normalization, multiple heads, causal masking, and stacked layers. Sinusoidal position encoding and ReLU are illustrative choices, not universal features of modern language models. Attention weights alone do not establish linguistic meaning or explain model behavior.

## Getting started

### Use it online

Open the [live demo](https://sshnox.github.io/transformer-lab/) in a modern browser. There is nothing to install.

### Run locally

```bash
git clone https://github.com/sshnox/transformer-lab.git
cd transformer-lab
python3 -m http.server 8000
```

Open `http://localhost:8000`. You can also download the ZIP, extract it, and open `index.html` directly. Internet access is needed to load React and React DOM from jsDelivr.

## Controls

| Action | Control |
| --- | --- |
| Rotate the scene | Drag the empty scene area. |
| Zoom | Scroll over the scene. |
| Inspect a stage | Click a stage card or its navigation button. |
| Start the animation | Click **Run forward pass**. |
| Answer the challenge | Click a cube or an answer button. |
| Adjust attention weights | Open **Attention**, then move **Temperature**. |
| Start over | Click **Reset** to clear the score, view, and challenge. |

Each correct challenge answer earns 10 points. A new forward pass starts a new round; Reset clears the accumulated score. All state stays in memory and resets on page refresh.

## Tech stack

- HTML and plain JavaScript
- React 18.3.1 and React DOM 18.3.1
- CSS 3D transforms and SVG attention arcs
- GitHub Pages for static hosting

No WebGL, backend, API key, model download, or build step is required.

## Project structure

```text
transformer-lab/
├── index.html                 # Browser entry point
├── app.js                     # Interactive lab and styles
├── README.md
├── .nojekyll                  # Static GitHub Pages publishing
└── reference/
    └── harness-plugin/        # Original plugin source
        ├── package.json
        ├── cordis.patch.yml
        ├── index.js
        └── client.js
```

## Deployment

GitHub Pages serves `main` from the repository root. Changes committed to `main` are automatically republished. The repository and live site are public.

## Development and checks

```bash
node --check app.js
```

For a quick manual check, run a forward pass, open each stage, choose an incorrect answer and then “animal”, adjust the attention temperature, and confirm Reset clears the score.

## Harness integration

The `reference/harness-plugin` directory preserves the plugin code from the original conversation. It has not been installed or verified in DeepSeek Harness; the live demo runs independently. The macOS-specific safe area in that source has not been tested in the native app.

## Acknowledgments

Built and maintained by **Shoaib Shah** ([sshnox](https://github.com/sshnox)). I developed the project with AI assistance, starting from [this DeepSeek conversation](https://chat.deepseek.com/share/wu1l79dn3hdgpxz2mk), and adapted it into a standalone web app. React is provided by Meta and contributors under its MIT license. The original plugin manifest declares MIT; that declaration is preserved in the reference directory.

## Contributing

Suggestions and fixes are welcome. Open an issue with the behavior you expected, what happened, and your browser details. For changes to the learning content, include a primary reference and explain how the change improves accuracy.
