import { Router } from 'express';
import { runJavaScriptInSandbox } from '../sandbox/workerRunner.js';

const router = Router();

const SANDBOX_SUPPORTED_LANGUAGES = new Set(['javascript']);

router.post('/', async (req, res) => {
  const { language = 'javascript', code } = req.body || {};
  const normalizedLang = String(language).toLowerCase();

  if (!SANDBOX_SUPPORTED_LANGUAGES.has(normalizedLang)) {
    return res.status(400).json({
      ok: false,
      unsupported: true,
      error: `Server sandbox execution is currently enabled for JavaScript only. "${language}" uses client-side execution tracing or conceptual visualization.`,
    });
  }

  const result = await runJavaScriptInSandbox(code);
  return res.status(result.ok ? 200 : 422).json(result);
});

export default router;
