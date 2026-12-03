export default function PeriodTabs(){
    return (<div className="period-tabs" id="period-tabs">
        <button className="period-tab active" data-period="1">1M</button>
        <button className="period-tab" data-period="3">3M</button>
        <button className="period-tab" data-period="6">6M</button>
        <button className="period-tab" data-period="12">12M</button>
        <div className="period-custom-wrap">
          <button className="period-tab" id="period-custom-btn" onClick={(event) => toggleCustomPicker(event)}>
            Custom &#8964;
          </button>
          <div className="period-custom-dropdown" id="period-custom-dropdown">
            <div className="pcd-title">Custom date range</div>
            <div className="pcd-fields">
              <div className="pcd-field">
                <label>From</label>
                <input type="date" id="custom-date-from"/>
              </div>
              <div className="pcd-field">
                <label>To</label>
                <input type="date" id="custom-date-to"/>
              </div>
            </div>
            <button className="pcd-apply" onClick={() => applyCustomDates()}>Apply range</button>
          </div>
        </div>
      </div>);
}

function toggleCustomPicker(e: React.MouseEvent<HTMLButtonElement>) {
  e.stopPropagation();
  const dd = document.getElementById('period-custom-dropdown') as HTMLDivElement;
  const isOpen = dd.classList.contains('open');
  dd.classList.toggle('open', !isOpen);

  // Set sensible defaults if empty
  if (!isOpen) {
    const today = new Date();
    const prior = new Date();
    prior.setDate(today.getDate() - 90);
    const toEl   = document.getElementById('custom-date-to') as HTMLInputElement;
    const fromEl = document.getElementById('custom-date-from') as HTMLInputElement;
    if (!toEl.value)   toEl.value   = today.toISOString().slice(0, 10);
    if (!fromEl.value) fromEl.value = prior.toISOString().slice(0, 10);
  }
}



async function applyCustomDates() {
  const fromVal = (document.getElementById('custom-date-from') as HTMLInputElement).value;
  const toVal   = (document.getElementById('custom-date-to') as HTMLInputElement).value;
  if (!fromVal || !toVal) return;

  const from = new Date(fromVal);
  const to   = new Date(toVal);
  if (from > to) return;

  const fmt = (d: Date) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' });

  // Mark custom button active, clear others
  document.querySelectorAll('.period-tab').forEach(b => b.classList.remove('active'));
  const btn = document.getElementById('period-custom-btn') as HTMLButtonElement;
  btn.classList.add('active');
  btn.innerHTML = `${fmt(from)} &ndash; ${fmt(to)} &#8964;`;

  // Close dropdown
  (document.getElementById('period-custom-dropdown') as HTMLDivElement).classList.remove('open');

  // Compute approximate month span so the BQ query window matches the selection
  // const monthSpan = Math.max(1, Math.round((to - from) / (1000 * 60 * 60 * 24 * 30.44)));

  // Store, reload signals for the selected window, then rebuild everything
  // IntentDash.period     = 'custom';
  // IntentDash.customFrom = from;
  // IntentDash.customTo   = to;
  // IntentDash.signals    = await loadSignals(monthSpan, { trends: true });
  // IntentDash.filtered   = IntentDash._applyCurrentFilters(IntentDash.signals);
  // await IntentDash._buildAll();
  // IntentDash._updateSummary();
}


// function applyCustomDates() {
//   const fromInput = document.getElementById('custom-date-from') as HTMLInputElement;
//   const toInput = document.getElementById('custom-date-to') as HTMLInputElement;
//   const from = fromInput.value;
//   const to = toInput.value;
// }