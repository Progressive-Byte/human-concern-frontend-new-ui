export function goBackOr(router, fallbackPath) {
  if (typeof window !== "undefined" && window.history.length > 1) {
    router.back();
    return;
  }
  router.push(fallbackPath);
}
