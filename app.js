(function () {
  const React = window.React;
    const h = React.createElement

    /* ------------------------------------------------------------------ */
    /*  Constants                                                          */
    /* ------------------------------------------------------------------ */

    const PANEL_ID = 'transformer-lab'
    const NS = 'transformer-lab'

    const STAGES = [
      {
        id: 'tokens',
        title: 'Tokenize',
        icon: '🔤',
        z: -260,
        color: '#56ccf2',
        formula: 'text → tokens → ids',
        description:
          'Raw text is split into tokens. Each token is mapped to an integer ID.',
      },
      {
        id: 'embed',
        title: 'Embed',
        icon: '🧊',
        z: -130,
        color: '#6fcf97',
        formula: 'E = Embedding(token_id)',
        description:
          'Token IDs index into an embedding matrix. The result is a dense vector of size d_model.',
      },
      {
        id: 'pos',
        title: 'Position',
        icon: '〰️',
        z: 0,
        color: '#f2c94c',
        formula:
          'PE(pos,2i)=sin(pos/10000^{2i/d_model})\nPE(pos,2i+1)=cos(pos/10000^{2i/d_model})',
        description:
          'Sinusoidal positional encodings are added so the model knows word order.',
      },
      {
        id: 'attention',
        title: 'Attention',
        icon: '👁️',
        z: 130,
        color: '#bb6bd9',
        formula:
          'Attention(Q,K,V)=softmax(QKᵀ/√d_k)V',
        description:
          'Queries, keys and values are projected from the embeddings. Scaled dot-product attention decides which tokens to focus on.',
      },
      {
        id: 'ffn',
        title: 'Feed-Forward',
        icon: '⚙️',
        z: 260,
        color: '#f2994a',
        formula: 'FFN(x)=max(0,xW₁+b₁)W₂+b₂',
        description:
          'A position-wise two-layer MLP expands the representation and projects it back.',
      },
      {
        id: 'output',
        title: 'Output',
        icon: '🎯',
        z: 390,
        color: '#eb5757',
        formula: 'logits = xW_out  →  softmax',
        description:
          'The final hidden state is projected to vocabulary logits and normalised into next-token probabilities.',
      },
    ]

    const TOKENS = [
      'The',
      'animal',
      "didn't",
      'cross',
      'the',
      'street',
      'because',
      'it',
    ]

    /** Illustrative attention probabilities; not measured model outputs. */
    const ATTENTION_PRIORS = [0.02, 0.62, 0.03, 0.05, 0.02, 0.10, 0.04, 0.12]

    const CORRECT_ATTENTION_INDEX = 1 // "animal"

    /* ------------------------------------------------------------------ */
    /*  Styles                                                             */
    /* ------------------------------------------------------------------ */

    const CSS = `
      .tf3d-root {
        box-sizing: border-box;
        height: 100%;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        color: var(--dsw-alias-text-primary, #e6edf3);
        background: var(--dsw-alias-bg-base, #0d1117);
        font-family: var(--dsw-font-family, ui-sans-serif, system-ui, sans-serif);
      }

      /* macOS native window buttons live at the very top-left.
         Reserve their vertical space so the toolbar never sits underneath. */
      .tf3d-safe-area { height: 0; flex: none; }
      html[data-platform="darwin"] .tf3d-safe-area {
        height: max(
          var(--dsh-frame-top-clearance, 48px),
          env(titlebar-area-height, 0px)
        );
      }

      .tf3d-toolbar {
        flex: none;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 16px;
        background: color-mix(in srgb, var(--dsw-alias-bg-base, #0d1117) 78%, transparent);
        backdrop-filter: blur(12px);
        border-bottom: 1px solid var(--dsw-alias-border-subtle, #21262d);
        z-index: 20;
      }

      .tf3d-title {
        font-size: 14px;
        font-weight: 650;
        letter-spacing: 0.01em;
        white-space: nowrap;
      }

      .tf3d-spacer { flex: 1; }

      .tf3d-btn {
        appearance: none;
        border: 1px solid var(--dsw-alias-border-default, #30363d);
        background: var(--dsw-alias-bg-subtle, #161b22);
        color: inherit;
        font: inherit;
        font-size: 12px;
        border-radius: 7px;
        padding: 5px 11px;
        cursor: pointer;
        white-space: nowrap;
      }
      .tf3d-btn:hover { background: var(--dsw-alias-bg-elevated, #1f252d); }
      .tf3d-btn.primary {
        background: #6fcf97;
        border-color: #6fcf97;
        color: #08110c;
        font-weight: 700;
      }
      .tf3d-btn:disabled { opacity: 0.45; cursor: default; }

      .tf3d-score {
        font-size: 12px;
        font-variant-numeric: tabular-nums;
        color: var(--dsw-alias-text-secondary, #8b949e);
      }

      .tf3d-body {
        flex: 1;
        min-height: 0;
        position: relative;
        overflow: hidden;
      }

      .tf3d-viewport {
        position: absolute;
        inset: 0;
        perspective: 1200px;
        overflow: hidden;
        cursor: grab;
        touch-action: none;
        user-select: none;
      }
      .tf3d-viewport:active { cursor: grabbing; }

      .tf3d-scene {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 0;
        height: 0;
        transform-style: preserve-3d;
        transition: transform 0.08s linear;
      }

      .tf3d-stage {
        position: absolute;
        width: 160px;
        min-height: 78px;
        padding: 10px 8px 8px;
        border-radius: 14px;
        border: 1px solid var(--dsw-alias-border-default, #30363d);
        background:
          linear-gradient(160deg, rgba(255,255,255,0.06), transparent 55%),
          var(--dsw-alias-bg-subtle, #161b22);
        box-shadow: 0 18px 40px rgba(0,0,0,0.45);
        text-align: center;
        cursor: pointer;
        transform-style: preserve-3d;
        backface-visibility: hidden;
        transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
      }
      .tf3d-stage:hover {
        border-color: var(--dsw-alias-border-strong, #484f58);
        background:
          linear-gradient(160deg, rgba(255,255,255,0.10), transparent 55%),
          var(--dsw-alias-bg-elevated, #1f252d);
      }
      .tf3d-stage.active {
        box-shadow: 0 0 0 1px currentColor, 0 18px 50px rgba(0,0,0,0.6);
      }
      .tf3d-stage-icon { font-size: 22px; line-height: 1; }
      .tf3d-stage-title {
        margin-top: 6px;
        font-size: 12px;
        font-weight: 650;
      }

      .tf3d-token {
        position: absolute;
        width: 64px;
        height: 64px;
        transform-style: preserve-3d;
        cursor: pointer;
      }
      .tf3d-token-face {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: 650;
        color: #08110c;
        background: #56ccf2;
        border: 1px solid rgba(0,0,0,0.25);
        border-radius: 6px;
        backface-visibility: hidden;
      }
      .tf3d-token.active .tf3d-token-face {
        background: #f2c94c;
        box-shadow: 0 0 18px rgba(242,201,76,0.6);
      }

      .tf3d-attention-svg {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 1100px;
        height: 500px;
        margin-left: -550px;
        margin-top: -250px;
        pointer-events: none;
        overflow: visible;
      }

      .tf3d-hint {
        position: absolute;
        left: 16px;
        bottom: 16px;
        max-width: 310px;
        padding: 12px 14px;
        border-radius: 12px;
        border: 1px solid var(--dsw-alias-border-default, #30363d);
        background: color-mix(in srgb, var(--dsw-alias-bg-subtle, #161b22) 92%, transparent);
        backdrop-filter: blur(14px);
        font-size: 12px;
        line-height: 1.45;
        box-shadow: 0 12px 32px rgba(0,0,0,0.45);
        z-index: 12;
      }
      .tf3d-hint { max-width: 470px; }
      .token-choices { display:flex; flex-wrap:wrap; gap:5px; margin-bottom:10px; }
      .stage-nav { display:flex; gap:8px; padding:10px 16px; flex-wrap:wrap; border-bottom:1px solid #21262d; }
      .lab-note { color:#8b949e; padding:8px 16px; font-size:12px; }
      .weight-list { display:grid; grid-template-columns:1fr 1fr; gap:6px; margin:10px 0; font-size:12px; }
      button:focus-visible, [role=button]:focus-visible { outline:2px solid #56ccf2; outline-offset:3px; }
      .tf3d-toolbar { flex-wrap:wrap; }
      @media(max-width:720px) { .tf3d-hint { left:8px; right:8px; bottom:8px; max-width:none; } .tf3d-detail { left:8px; right:8px; top:8px; bottom:180px; width:auto !important; } .tf3d-body { min-height:400px; } .tf3d-root { overflow:auto; } }
      .tf3d-hint strong { display: block; margin-bottom: 4px; font-size: 12px; }
      .tf3d-hint .correct { color: #6fcf97; }
      .tf3d-hint .wrong { color: #eb5757; }

      .tf3d-detail {
        position: absolute;
        right: 16px;
        top: 16px;
        bottom: 16px;
        width: min(340px, 40vw);
        overflow: auto;
        padding: 16px;
        border-radius: 14px;
        border: 1px solid var(--dsw-alias-border-default, #30363d);
        background: color-mix(in srgb, var(--dsw-alias-bg-subtle, #161b22) 94%, transparent);
        backdrop-filter: blur(16px);
        box-shadow: 0 18px 50px rgba(0,0,0,0.5);
        z-index: 14;
      }
      .tf3d-detail h2 {
        margin: 0 0 6px;
        font-size: 15px;
        line-height: 1.2;
      }
      .tf3d-detail p {
        margin: 0 0 12px;
        font-size: 12px;
        line-height: 1.55;
        color: var(--dsw-alias-text-secondary, #8b949e);
      }
      .tf3d-formula {
        margin: 10px 0 12px;
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid var(--dsw-alias-border-subtle, #21262d);
        background: var(--dsw-alias-bg-base, #0d1117);
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 11px;
        line-height: 1.5;
        white-space: pre-wrap;
        color: #f2c94c;
      }
      .tf3d-slider-row {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-top: 10px;
      }
      .tf3d-slider-row label { font-size: 11px; white-space: nowrap; }
      .tf3d-slider-row input { width: 100%; accent-color: #bb6bd9; }

      .tf3d-close {
        position: absolute;
        right: 10px;
        top: 8px;
        border: 0;
        background: transparent;
        color: inherit;
        font-size: 18px;
        cursor: pointer;
        opacity: 0.6;
      }
      .tf3d-close:hover { opacity: 1; }

      @media (max-width: 720px) {
        .tf3d-detail { width: min(300px, 70vw); }
        .tf3d-stage { width: 130px; min-height: 66px; }
      }
    `

    /* ------------------------------------------------------------------ */
    /*  Helpers                                                            */
    /* ------------------------------------------------------------------ */

    function injectStyles() {
      const id = 'dsh-transformer-lab-styles'
      if (document.getElementById(id)) return
      const style = document.createElement('style')
      style.id = id
      style.textContent = CSS
      document.head.appendChild(style)
    }

    function normaliseWeights(logits, temperature) {
      const t = Math.max(0.25, temperature)
      const scaled = logits.map((v) => Math.pow(v, 1 / t))
      const sum = scaled.reduce((a, b) => a + b, 0)
      return scaled.map((v) => v / sum)
    }

    /* ------------------------------------------------------------------ */
    /*  Icon                                                               */
    /* ------------------------------------------------------------------ */

    function LabIcon({ size = 18 }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          'aria-hidden': true,
          focusable: false,
        },
        h('path', {
          d: 'M12 3 21 8v8l-9 5-9-5V8l9-5Z',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M3 8l9 5 9-5M12 13v8',
          stroke: 'currentColor',
          strokeWidth: 1.2,
          opacity: 0.65,
        }),
        h('circle', {
          cx: 12,
          cy: 12,
          r: 2.1,
          fill: 'currentColor',
          opacity: 0.9,
        }),
      )
    }

    /* ------------------------------------------------------------------ */
    /*  Token cube                                                         */
    /* ------------------------------------------------------------------ */

    function TokenCube({ label, index, x, z, active, onClick }) {
      const size = 64
      const half = size / 2
      const faces = [
        { transform: `rotateY(0deg) translateZ(${half}px)`, className: 'front' },
        { transform: `rotateY(90deg) translateZ(${half}px)`, className: 'right' },
        { transform: `rotateY(180deg) translateZ(${half}px)`, className: 'back' },
        { transform: `rotateY(-90deg) translateZ(${half}px)`, className: 'left' },
        { transform: `rotateX(90deg) translateZ(${half}px)`, className: 'top' },
        { transform: `rotateX(-90deg) translateZ(${half}px)`, className: 'bottom' },
      ]

      return h(
        'div',
        {
          className: `tf3d-token${active ? ' active' : ''}`,
          style: {
            transform: `translate3d(${x}px, 50px, ${z}px)`,
            left: -size / 2,
            top: -size / 2,
          },
          onClick: (event) => {
            event.stopPropagation()
            onClick(index)
          },
          title: label,
          role: 'button', tabIndex: 0, 'aria-label': `Select token ${label} (${index + 1})`,
          onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(index); } },
        },
        faces.map((face, i) =>
          h(
            'div',
            {
              key: i,
              className: `tf3d-token-face ${face.className}`,
              style: { transform: face.transform },
            },
            i === 0 ? label : '',
          ),
        ),
      )
    }

    /* ------------------------------------------------------------------ */
    /*  Stage card                                                         */
    /* ------------------------------------------------------------------ */

    function StageCard({ stage, index, active, onClick }) {
      return h(
        'div',
        {
          className: `tf3d-stage${active ? ' active' : ''}`,
          role: 'button', tabIndex: 0, 'aria-label': `Inspect ${stage.title}`,
          onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(stage); } },
          style: {
            left: -80,
            top: -39,
            transform: `translate3d(${(index - 2.5) * 165}px, -110px, ${stage.z * 0.45}px)`,
            borderColor: active ? stage.color : undefined,
            color: stage.color,
          },
          onClick: (event) => {
            event.stopPropagation()
            onClick(stage)
          },
        },
        h('div', { className: 'tf3d-stage-icon' }, stage.icon),
        h('div', { className: 'tf3d-stage-title', style: { color: 'var(--dsw-alias-text-primary, #e6edf3)' } }, stage.title),
      )
    }

    /* ------------------------------------------------------------------ */
    /*  Main panel                                                         */
    /* ------------------------------------------------------------------ */

    function TransformerLabPanel() {
      const [rotation, setRotation] = React.useState({ x: 28, y: -12 })
      const [scale, setScale] = React.useState(0.74)
      const [selectedStage, setSelectedStage] = React.useState(null)
      const [running, setRunning] = React.useState(false)
      const [progress, setProgress] = React.useState(0)
      const [selectedToken, setSelectedToken] = React.useState(null)
      const [challengeActive, setChallengeActive] = React.useState(true)
      const [answered, setAnswered] = React.useState(null)
      const [score, setScore] = React.useState(0)
      const [temperature, setTemperature] = React.useState(1)

      const dragRef = React.useRef(null)
      const rafRef = React.useRef(null)

      React.useEffect(() => {
        injectStyles()
      }, [])

      /* ---------------- forward-pass animation ---------------- */
      React.useEffect(() => {
        if (!running) return
        let start = performance.now()
        const duration = 4800

        const tick = (now) => {
          const t = Math.min(1, (now - start) / duration)
          setProgress(t)
          if (t < 1) {
            rafRef.current = requestAnimationFrame(tick)
          } else {
            setRunning(false)
          }
        }

        rafRef.current = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(rafRef.current)
      }, [running])

      /* ---------------- orbit drag ---------------- */
      const onPointerDown = (event) => {
        if (event.target.closest('[role="button"], button, input')) return
        dragRef.current = {
          x: event.clientX,
          y: event.clientY,
          rotX: rotation.x,
          rotY: rotation.y,
        }
        event.currentTarget.setPointerCapture?.(event.pointerId)
      }

      const onPointerMove = (event) => {
        if (!dragRef.current) return
        const dx = event.clientX - dragRef.current.x
        const dy = event.clientY - dragRef.current.y
        setRotation({
          x: Math.max(-15, Math.min(85, dragRef.current.rotX - dy * 0.35)),
          y: dragRef.current.rotY + dx * 0.35,
        })
      }

      const onPointerUp = () => {
        dragRef.current = null
      }

      /* ---------------- zoom ---------------- */
      const onWheel = (event) => {
        setScale((s) => Math.max(0.45, Math.min(1.6, s - event.deltaY * 0.0012)))
      }

      /* ---------------- actions ---------------- */
      const runForward = () => {
        if (running) return
        setProgress(0)
        setSelectedToken(null)
        setAnswered(null)
        setChallengeActive(true)
        setRunning(true)
      }

      const resetScene = () => {
        setRotation({ x: 28, y: -12 })
        setScale(0.74)
        setSelectedStage(null)
        setScore(0)
        setTemperature(1)
        setProgress(0)
        setRunning(false)
        setSelectedToken(null)
        setAnswered(null)
        setChallengeActive(true)
      }

      const handleTokenClick = (index) => {
        if (challengeActive) {
          if (index === CORRECT_ATTENTION_INDEX) {
            setAnswered('correct')
            setScore((s) => s + 10)
            setChallengeActive(false)
          } else {
            setAnswered('wrong')
          }
          setSelectedToken(index)
          return
        }
        setSelectedToken((prev) => (prev === index ? null : index))
      }

      const weights = normaliseWeights(ATTENTION_PRIORS, temperature)
      const tokenGroupZ = -180 + progress * 360

      /* ---------------- attention beams ---------------- */
      const tokenX = (i) => 90 + i * 130
      const tokenY = 300
      const targetIndex = 7
      const targetX = tokenX(targetIndex)

      const beams = weights.map((weight, i) => {
        if (i === targetIndex) return null
        const x1 = tokenX(i)
        const y1 = tokenY
        const x2 = targetX
        const y2 = tokenY
        const midX = (x1 + x2) / 2
        const midY = y1 - 110
        const active =
          (challengeActive || answered === 'correct' || selectedToken !== null) &&
          i === CORRECT_ATTENTION_INDEX
        const opacity = active ? Math.min(1, 0.25 + weight * 2.2) : 0.12 + weight * 0.5
        const width = active ? 3.5 : 1.2 + weight * 3

        return h('path', {
          key: i,
          d: `M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2}`,
          fill: 'none',
          stroke: i === CORRECT_ATTENTION_INDEX ? '#6fcf97' : '#56ccf2',
          strokeWidth: width,
          strokeLinecap: 'round',
          opacity,
          style: { transition: 'opacity 0.25s, stroke-width 0.25s' },
        })
      })

      /* ---------------- render ---------------- */
      return h(
        'div',
        { className: 'tf3d-root' },

        /* macOS safe area — keeps the toolbar below the native window buttons */
        h('div', { className: 'tf3d-safe-area' }),

        /* toolbar */
        h(
          'div',
          { className: 'tf3d-toolbar' },
          h('div', { className: 'tf3d-title' }, 'Transformer Lab'),
          h('div', { className: 'tf3d-spacer' }),
          h(
            'span',
            { className: 'tf3d-score' },
            `Score ${score}`,
          ),
          h(
            'button',
            {
              className: 'tf3d-btn primary',
              onClick: runForward,
              disabled: running,
            },
            running ? 'Running…' : 'Run forward pass',
          ),
          h(
            'button',
            { className: 'tf3d-btn', onClick: resetScene },
            'Reset',
          ),
        ),

        h('nav', {className:'stage-nav', 'aria-label':'Transformer stages'}, STAGES.map((stage)=>h('button',{key:stage.id, className:'tf3d-btn', onClick:()=>setSelectedStage(stage)}, stage.title))),
        h('div', {className:'lab-note'}, 'Drag to orbit · Scroll to zoom · Illustrative pipeline and preset weights, not a running language model.'),
        h('progress', {value:progress, max:1, 'aria-label':'Forward pass progress', style:{width:'100%', height:4, border:0, flex:'none'}}),
        /* 3D scene */
        h(
          'div',
          { className: 'tf3d-body' },
          h(
            'div',
            {
              className: 'tf3d-viewport',
              onPointerDown,
              onPointerMove,
              onPointerUp,
              onPointerCancel: onPointerUp,
              onWheel,
            },
            h(
              'div',
              {
                className: 'tf3d-scene',
                style: {
                  transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg) scale(${scale})`,
                },
              },

              /* stages */
              STAGES.map((stage, index) =>
                h(StageCard, {
                  key: stage.id,
                  index,
                  stage,
                  active: selectedStage?.id === stage.id,
                  onClick: setSelectedStage,
                }),
              ),

              /* token group */
              h(
                'div',
                {
                  style: {
                    position: 'absolute',
                    transformStyle: 'preserve-3d',
                    transform: `translateZ(${tokenGroupZ}px)`,
                  },
                },
                TOKENS.map((label, i) =>
                  h(TokenCube, {
                    key: i,
                    label,
                    index: i,
                    x: tokenX(i) - 545,
                    z: 0,
                    active: selectedToken === i,
                    onClick: handleTokenClick,
                  }),
                ),
                h(
                  'svg',
                  {
                    className: 'tf3d-attention-svg',
                    viewBox: '0 0 1100 500',
                    'aria-hidden': true,
                  },
                  beams,
                ),
              ),
            ),
          ),

          /* challenge / hint card */
          h(
            'div',
            { className: 'tf3d-hint', 'aria-live': 'polite' },
            h('div', {className: 'token-choices'}, TOKENS.map((label,i)=>h('button',{key:i, className:'tf3d-btn', onClick:()=>handleTokenClick(i), 'aria-label':`Answer ${label} (${i+1})`},label))),
            h('strong', null, challengeActive ? 'Challenge' : 'Result'),
            answered === 'wrong' && challengeActive
              ? h('span', {className: 'wrong', role: 'status'}, 'Not quite. Try the noun that the example is designed to connect with “it”.')
              : challengeActive
              ? h(
                  'span',
                  null,
                  'Which token has the largest preset attention weight from “it”? Choose below or click a cube.',
                )
              : answered === 'correct'
                ? h(
                    'span',
                    { className: 'correct' },
                    `Correct! In this toy example, “animal” has the largest weight (${weights[1].toFixed(2)}). +10 points`,
                  )
                : h(
                    'span',
                    { className: 'wrong' },
                    'Not quite. Look for the noun that "it" refers to.',
                  ),
          ),

          /* stage details */
          selectedStage &&
            h(
              'aside',
              { className: 'tf3d-detail', 'aria-label': `${selectedStage.title} details` },
              h(
                'button',
                {
                  className: 'tf3d-close',
                  onClick: () => setSelectedStage(null),
                  'aria-label': 'Close details',
                },
                '×',
              ),
              h('h2', null, `${selectedStage.icon} ${selectedStage.title}`),
              h('p', null, selectedStage.description),
              h('div', { className: 'tf3d-formula' }, selectedStage.formula),

              selectedStage.id === 'attention' && h('div', {className:'weight-list'}, weights.map((weight,i)=>h('div',{key:i}, `${TOKENS[i]}: ${(weight*100).toFixed(1)}%`))),
              selectedStage.id === 'attention' &&
                h(
                  'div',
                  { className: 'tf3d-slider-row' },
                  h('label', { htmlFor: 'tf3d-temp' }, `Temperature ${temperature.toFixed(2)}`),
                  h('input', {
                    id: 'tf3d-temp',
                    type: 'range',
                    min: 0.4,
                    max: 2,
                    step: 0.05,
                    value: temperature,
                    onChange: (e) => setTemperature(Number(e.target.value)),
                  }),
                ),
            ),
        ),
      )
    }


ReactDOM.createRoot(document.getElementById("app")).render(h(TransformerLabPanel));
})();
