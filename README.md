# Transformer Lab

**Neural Observatory · v2.0.0** · [Live site](https://sshnox.github.io/transformer-lab/) · [Changes](CHANGELOG.md) · [Source paper](https://arxiv.org/abs/1706.03762)

Follow a token through two tiny Transformer blocks. Select an attention cell to see the arithmetic behind its color, then change the mask or temperature and watch the values update.

![Dark desktop view of the seven-stage pipeline and attention inspector](docs/preview.png)

## Try it in a minute

[Download the offline HTML](https://github.com/sshnox/transformer-lab/releases/download/v2.0.0/Transformer-Lab-v2.html) and open it in a browser. No server, network connection or API key is required after download.

1. Select **it** in the default sentence. Read the last row of the heatmap from left to right. The diagonal cell shows attention to the token itself.
2. Select a dot above the diagonal. Turn off **Causal mask** to let that query attend to later positions.
3. Raise the attention temperature. Compare the largest and smallest visible weights in the same row. Before rounding, each row sums to one.
4. Choose **Advanced** to inspect the matrices. Switch heads and blocks, then run a pass and answer a knowledge check.

## What the numbers mean

The tokenizer assigns IDs in order of first appearance. Punctuation counts toward the 12-token limit. The model combines eight-dimensional embeddings and sinusoidal positions. Each block has two four-dimensional heads, residual connections, post-layer normalization and a 16-unit ReLU feed-forward layer.

Each head computes `softmax((QKᵀ / √4 + mask) / T) V`. Masked entries receive zero weight. The final block projects back onto the input vocabulary using the embedding weights.

Weights are fixed and untrained. Probabilities illustrate the computation and cannot predict natural language reliably. Changing the sentence can change the vocabulary used for output probabilities even when attention is causal.

## Development

- [model.js](model.js) performs the numerical computation.
- [scene.js](scene.js) draws the rotatable SVG pipeline.
- [app.js](app.js) connects the inspector, playback and quizzes.
- [lab.css](lab.css) defines both themes and responsive layouts.

Run from the repository root with Node.js 24, Python 3.9+ and Google Chrome on Linux.

```sh
node --test tests/model.test.js
python3 bundle.py
bash tests/browser.sh
```

The bundle is a self-contained HTML file. The browser checks exercise it at 390 and 1440 pixels. [GitHub Actions](https://github.com/sshnox/transformer-lab/actions) uploads both screenshots and the HTML as **lab-previews**.

Built and maintained by [Shoaib Shah](https://github.com/sshnox).
