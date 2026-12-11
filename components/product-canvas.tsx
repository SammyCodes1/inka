export function ProductCanvas() {
  return (
    <div className="panel canvas">
      <div className="canvas-grid">
        <div className="canvas-side">
          <p className="mono">Desk</p>
          <p>Invoices</p>
          <p>Clients</p>
        </div>
        <div className="canvas-main">
          <p className="mono">Preview</p>
          <p className="canvas-line">Invoice Tunde $500 for logo design, due in 7 days</p>
          <details className="tool-line" open>
            <summary>
              Read the invoice line
              <span className="badge badge-ok">Done</span>
            </summary>
            <dl className="tool-fields">
              <dt>Client</dt>
              <dd>Tunde</dd>
              <dt>Work</dt>
              <dd>Logo design</dd>
              <dt>Amount</dt>
              <dd className="numeric">500.00 USD</dd>
              <dt>Due</dt>
              <dd>In 7 days</dd>
            </dl>
          </details>
        </div>
        <div className="canvas-result">
          <p className="mono">Draft</p>
          <h3>Tunde</h3>
          <p>Logo design</p>
          <p className="numeric canvas-total">500.00 USD</p>
          <div className="canvas-actions" aria-hidden="true">
            <span className="btn btn-primary">Approve draft</span>
            <span className="btn btn-ghost">Dismiss</span>
          </div>
          <p className="canvas-note">Nothing in this preview is sent.</p>
        </div>
      </div>
    </div>
  );
}
