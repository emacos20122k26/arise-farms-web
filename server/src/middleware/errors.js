export function notFoundHandler(_req, res) {
  res.status(404).json({ error: 'Route not found' });
}

export function errorHandler(error, req, res, next) {
  void req;
  void next;
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }

  if (error?.name === 'ZodError') {
    return res.status(400).json({
      error: 'Invalid request',
      details: error.issues.map(({ code, path, message }) => ({ code, path, message })),
    });
  }

  if (error?.code === 'P2002') {
    return res.status(409).json({ error: 'A record with that value already exists' });
  }

  if (error?.code === 'P2025' || error?.code === 'P2034') {
    return res.status(409).json({ error: 'The record changed before this request completed; please retry' });
  }

  if (error?.status && error.status < 500) {
    return res.status(error.status).json({ error: error.message });
  }

  console.error('Unhandled API error', error);
  return res.status(500).json({ error: 'Internal server error' });
}
