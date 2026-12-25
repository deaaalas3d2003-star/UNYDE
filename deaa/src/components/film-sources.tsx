/**
 * The two versions of a film: phones (up to 640 px wide) get the light
 * 540 × 960 copy, larger screens the 720 × 1280 original. The browser
 * picks one when the video loads. A browser that does not read `media` on
 * a video's sources takes the first, the original, so nothing is lost.
 */
export function FilmSources({ src, small }: { src: string; small: string }) {
  return (
    <>
      <source src={src} type="video/mp4" media="(min-width: 641px)" />
      <source src={small} type="video/mp4" />
    </>
  );
}
