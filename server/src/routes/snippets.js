import { Router } from 'express';
import crypto from 'node:crypto';

const router = Router();
const snippetStore = new Map();
const MAX_STORED_SNIPPETS = 500;

router.post('/', (req, res) => {
  const { techId, code, title } = req.body || {};
  if (typeof techId !== 'string' || typeof code !== 'string' || !code.trim()) {
    return res.status(400).json({ ok: false, error: 'techId and non-empty code are required.' });
  }
  if (code.length > 20_000) {
    return res.status(400).json({ ok: false, error: 'Snippet code exceeds 20,000 character limit.' });
  }

  if (snippetStore.size >= MAX_STORED_SNIPPETS) {
    const oldestKey = snippetStore.keys().next().value;
    snippetStore.delete(oldestKey);
  }

  const id = crypto.randomBytes(4).toString('hex');
  const snippet = {
    id,
    techId,
    title: typeof title === 'string' ? title.slice(0, 100) : 'Shared Snippet',
    code,
    createdAt: new Date().toISOString(),
  };

  snippetStore.set(id, snippet);
  return res.status(201).json({ ok: true, snippet });
});

router.get('/:id', (req, res) => {
  const snippet = snippetStore.get(req.params.id);
  if (!snippet) {
    return res.status(404).json({ ok: false, error: 'Shared snippet not found or expired.' });
  }
  return res.json({ ok: true, snippet });
});

export default router;
