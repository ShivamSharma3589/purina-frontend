/**
 * Fallback shown while a lazy route's chunk downloads.
 *
 * Fills the content area rather than sitting in the corner, so the page does
 * not look broken for the fraction of a second a chunk takes to arrive.
 */
export default function RouteLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="route-loader" role="status" aria-live="polite">
      <div className="route-spinner" aria-hidden="true" />
      <span className="route-loader-label">{label}</span>
    </div>
  );
}
