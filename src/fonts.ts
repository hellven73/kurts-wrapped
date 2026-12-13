let ready: Promise<void> | undefined;
export function prepareFonts() {
  return (ready ??= (async () => {
    await Promise.all([
      document.fonts.load(
        '400 200px "Bebas Neue"',
        "20 52 TESTS WEEKS ONE UNFORGETTABLE YEAR",
      ),
      document.fonts.load('600 32px "Space Grotesk Variable"'),
      document.fonts.load('400 16px "Inter Variable"'),
      document.fonts.load('400 30px "Caveat"'),
    ]);
    await document.fonts.ready;
  })());
}
