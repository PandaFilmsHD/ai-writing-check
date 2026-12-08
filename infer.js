// Runs the AI model on a background thread so the page (and Alex-bot) never freezes during a scan.
let S = {};
onmessage = async e => {
  const d = e.data;
  try {
    if (d.t === 'init') {
      importScripts(d.ortUrl);
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmPaths = d.paths;
      postMessage({ q: d.q, ok: 1 });
    } else if (d.t === 'load') {
      S[d.id] = await ort.InferenceSession.create(d.bytes, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
      postMessage({ q: d.q, ok: 1 });
    } else if (d.t === 'run') {
      const T = a => new ort.Tensor('int64', a, [d.B, d.L]);
      const r = (await S[d.id].run({ input_ids: T(d.ids), attention_mask: T(d.am), token_type_ids: T(d.tt) })).logits;
      const data = r.data;
      postMessage({ q: d.q, ok: 1, data, dims: r.dims }, [data.buffer]);
    }
  } catch (err) { postMessage({ q: d.q, err: String((err && err.message) || err) }); }
};
