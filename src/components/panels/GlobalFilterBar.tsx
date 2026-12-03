/**
 * Static filter bar shown at the top of the Global view.
 * pills are rendered as plain markup without dropdown logic.
 */
export default function GlobalFilterBar() {
  return (
    <div className="co-filter-bar">
      <div className="co-filter-pill">
        <span className="fpill-label">Brand</span>
        <span className="fpill-val">Nestlé</span>
        <span className="fpill-arrow">&#8964;</span>
      </div>
      <div className="co-filter-pill">
        <span className="fpill-label">Market</span>
        <span className="fpill-val">All</span>
        <span className="fpill-arrow">&#8964;</span>
      </div>
      <div className="co-filter-pill">
        <span className="fpill-label">Zone</span>
        <span className="fpill-val">Global</span>
        <span className="fpill-arrow">&#8964;</span>
      </div>
      <div className="co-filter-pill active-pill">
        <span className="fpill-check">&#10003;</span>
        <span className="fpill-label">Category</span>
        <span className="fpill-val">All</span>
        <span className="fpill-arrow">&#8964;</span>
      </div>
    </div>
  );
}
