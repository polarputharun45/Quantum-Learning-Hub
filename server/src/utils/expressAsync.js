/**
 * Wraps an Express 4 Router so rejected Promises from async route handlers
 * are automatically forwarded to Express error-handling middleware.
 */
function wrapHandler(fn) {
  if (typeof fn !== 'function' || fn.length === 4) return fn;
  return function asyncWrapper(req, res, next) {
    try {
      const maybePromise = fn(req, res, next);
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(next);
      }
    } catch (err) {
      next(err);
    }
  };
}

function wrapRouter(router) {
  for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
    const orig = router[method].bind(router);
    router[method] = (path, ...handlers) => orig(path, ...handlers.map(wrapHandler));
  }
  return router;
}

module.exports = { wrapHandler, wrapRouter };
