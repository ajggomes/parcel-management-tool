import { useState, useEffect } from 'react';
import styles from './HomePage.module.css';

interface Props {
  onNavigate: (section: 'home' | 'parcel-split' | 'missing-items') => void;
}

function ParcelSplitGuideContent() {
  return (
    <>
      <h3>Prerequisites</h3>
      <p>
        Before loading a parcel, set the <strong>Commercial Entity</strong> and{' '}
        <strong>Society Code</strong> in the left sidebar. These values are locked into
        the session and attached to the output file.
      </p>

      <h3>1. Loading a Parcel</h3>
      <ol>
        <li>In the sidebar, click <strong>Parcel Split</strong>.</li>
        <li>
          Select the <strong>Year</strong> (current year or either of the two preceding years)
          and enter the <strong>Parcel Number</strong> (6–10 digits).
        </li>
        <li>
          Click <strong>Load</strong> (or press <strong>Enter</strong>). A spinner shows while
          the request is in progress. If no response arrives within 10 seconds an error is
          shown automatically.
        </li>
      </ol>

      <h3>2. The Split Workspace</h3>
      <p>
        The header shows four read-only chips: <strong>Year</strong>, <strong>Parcel</strong>,{' '}
        <strong>Order</strong>, and <strong>Warehouse</strong>. Two action buttons appear in
        the top-right corner:
      </p>
      <ul>
        <li><strong>Reset</strong> — discards all destination parcels and restores the original state.</li>
        <li><strong>Cancel</strong> — returns to the load form without saving.</li>
      </ul>

      <h3>3. Workspace Layout</h3>
      <p>
        <strong>Left — Original Parcel</strong> (sticky): a table listing every line in the
        source parcel with its article reference, description, and remaining quantity.
      </p>
      <p>
        <strong>Right — Destination Parcels</strong>: a stack of cards, one per destination
        parcel you create.
      </p>
      <p>
        The <strong>Summary Bar</strong> at the bottom of the screen is always visible.
      </p>

      <h3>4. Moving Lines</h3>
      <h4>Drag and Drop</h4>
      <p>Drag any row from the Original Parcel table and drop it onto:</p>
      <ul>
        <li>An existing <strong>Destination Parcel</strong> card — adds the line to that parcel.</li>
        <li>
          The <strong>+ New Parcel</strong> drop zone — creates a new parcel containing that line.
        </li>
      </ul>
      <p>
        You can also drag a line from one destination parcel card onto another card or
        onto <strong>+ New Parcel</strong>.
      </p>

      <h4>Split Quantity Dialog</h4>
      <p>
        When you drag an original line with <strong>more than 1 unit remaining</strong>, a dialog
        appears asking how many units to move:
      </p>
      <ul>
        <li>Use <strong>+</strong> / <strong>−</strong> (or type) to set a quantity.</li>
        <li><strong>Move</strong> — moves the chosen quantity.</li>
        <li><strong>Move All</strong> — moves all remaining units at once.</li>
        <li><strong>Cancel</strong> — cancels the drag.</li>
      </ul>

      <h4>Editing Quantities In-line</h4>
      <p>
        Click the quantity field of any line inside a destination parcel card to edit it
        directly. The <em>Remaining</em> counter in the original table updates immediately.
      </p>

      <h4>Removing Lines from a Destination Parcel</h4>
      <p>
        Click the <strong>×</strong> button on any destination line. The quantity is returned
        to the original table. Empty cards are removed automatically.
      </p>

      <h3>5. Multi-Select</h3>
      <p>
        Select multiple original lines to drag them together (always moves full remaining
        quantities):
      </p>
      <table>
        <thead>
          <tr><th>Action</th><th>Effect</th></tr>
        </thead>
        <tbody>
          <tr><td>Click</td><td>Select a single line (deselects others)</td></tr>
          <tr><td>Ctrl / Cmd + Click</td><td>Toggle a line in/out of the selection</td></tr>
          <tr><td>Shift + Click</td><td>Select a contiguous range</td></tr>
          <tr><td>Ctrl / Cmd + A</td><td>Select all lines with remaining quantity</td></tr>
          <tr><td>Escape</td><td>Clear the entire selection</td></tr>
        </tbody>
      </table>

      <h3>6. Undo / Redo</h3>
      <p>Every move, split, inline edit and removal is undoable (up to 50 steps).</p>
      <table>
        <thead>
          <tr><th>Shortcut</th><th>Action</th></tr>
        </thead>
        <tbody>
          <tr><td>Ctrl / Cmd + Z</td><td>Undo last action</td></tr>
          <tr><td>Ctrl / Cmd + Y</td><td>Redo</td></tr>
          <tr><td>Ctrl / Cmd + Shift + Z</td><td>Redo (alternative)</td></tr>
        </tbody>
      </table>

      <h3>7. Auto-Save</h3>
      <p>
        Your work is saved automatically to the browser's local storage approximately one second
        after any change. If you close and reopen the tab with the same parcel, the saved session
        is detected on load.
      </p>

      <h3>8. Summary Bar</h3>
      <ul>
        <li><strong>X of Y lines distributed</strong> — lines fully allocated (Remaining = 0).</li>
        <li><strong>N units remaining</strong> — total units not yet moved.</li>
        <li><strong>N destination parcel(s)</strong> — destination cards created.</li>
        <li><strong>Progress bar</strong> — percentage of total units distributed.</li>
      </ul>

      <h3>9. Concluding the Split</h3>
      <p>
        The <strong>Conclude Split</strong> button becomes active only when every original line
        has been fully distributed. Click it to submit the result to the API. A spinner shows
        during submission. On success, the output JSON file is offered for download automatically.
      </p>
      <p>Output file name: <code>{'{entity}_{societyCode}_{year}{parcelNumber}_splited.json'}</code></p>

      <h3>10. Keyboard Shortcuts Summary</h3>
      <table>
        <thead>
          <tr><th>Shortcut</th><th>Action</th></tr>
        </thead>
        <tbody>
          <tr><td>Enter (in Parcel Number field)</td><td>Load parcel</td></tr>
          <tr><td>Ctrl / Cmd + Z</td><td>Undo</td></tr>
          <tr><td>Ctrl / Cmd + Y</td><td>Redo</td></tr>
          <tr><td>Ctrl / Cmd + Shift + Z</td><td>Redo (alternative)</td></tr>
          <tr><td>Ctrl / Cmd + A</td><td>Select all undistributed lines</td></tr>
          <tr><td>Escape</td><td>Clear selection / close dialogs</td></tr>
        </tbody>
      </table>
    </>
  );
}

function MissingItemsGuideContent() {
  return (
    <>
      <h3>Prerequisites</h3>
      <p>
        Before loading a parcel, set the <strong>Commercial Entity</strong> and{' '}
        <strong>Society Code</strong> in the left sidebar. These values are locked into
        the session and attached to the output files.
      </p>

      <h3>1. Loading a Parcel</h3>
      <ol>
        <li>In the sidebar, click <strong>Missing Items</strong>.</li>
        <li>
          Select the <strong>Year</strong> (current year or either of the two preceding years)
          and enter the <strong>Parcel Number</strong> (6–10 digits).
        </li>
        <li>
          Click <strong>Load</strong> (or press <strong>Enter</strong>). A spinner shows while
          the request is in progress. If no response arrives within 10 seconds an error is
          shown automatically.
        </li>
      </ol>

      <h3>2. The Viewer</h3>
      <p>
        The header shows four read-only chips: <strong>Year</strong>, <strong>Parcel</strong>,{' '}
        <strong>Order</strong>, and <strong>Warehouse</strong>. A <strong>Cancel</strong> button
        in the top-right returns to the load form.
      </p>
      <p>The table lists every line in the parcel with the following columns:</p>
      <table>
        <thead>
          <tr><th>Column</th><th>Description</th></tr>
        </thead>
        <tbody>
          <tr><td>Line #</td><td>Sequential line number</td></tr>
          <tr><td>EAN</td><td>Article barcode</td></tr>
          <tr><td>Description</td><td>Article name</td></tr>
          <tr><td>Storage</td><td>Storage area type</td></tr>
          <tr><td>Quantity</td><td>Total quantity in the parcel</td></tr>
          <tr><td>Missing Qty</td><td>Quantity flagged as missing (filled automatically)</td></tr>
          <tr><td>Missing</td><td>Checkbox to mark the line as missing</td></tr>
        </tbody>
      </table>

      <h3>3. Marking Items as Missing</h3>
      <p>Check the checkbox in the <strong>Missing</strong> column of any row:</p>
      <ul>
        <li>
          If the line has <strong>qty = 1</strong>, it is marked immediately and the row is
          highlighted in red.
        </li>
        <li>
          If the line has <strong>qty &gt; 1</strong>, a <strong>Missing Quantity</strong> dialog
          opens. Use the <strong>+</strong> / <strong>−</strong> buttons (or type directly) to
          enter how many units are missing, then click <strong>Confirm</strong> (or press{' '}
          <strong>Enter</strong>). Press <strong>Escape</strong> or click <strong>Cancel</strong> to
          dismiss without changes.
        </li>
        <li>Uncheck a row to clear its missing status.</li>
      </ul>

      <h3>4. Select All</h3>
      <p>
        Use the checkbox in the table header to select or deselect all lines at once. For lines
        with qty &gt; 1, the Missing Quantity dialog opens for each one in sequence.
      </p>

      <h3>5. Statistics Bar</h3>
      <p>The bar at the bottom of the table shows:</p>
      <ul>
        <li><strong>Total missing units</strong> — sum of all missing quantities across checked lines.</li>
        <li><strong>Total remaining units</strong> — sum of (quantity − missing qty) for all lines.</li>
      </ul>

      <h3>6. Concluding</h3>
      <p>
        The <strong>Conclude</strong> button becomes active when at least one line is checked as
        missing. Click it to generate two JSON files offered for download:
      </p>
      <table>
        <thead>
          <tr><th>File</th><th>Contents</th></tr>
        </thead>
        <tbody>
          <tr>
            <td><code>{'{entity}_{societyCode}_{year}{parcel}_missing.json'}</code></td>
            <td>Checked lines with their missing quantities</td>
          </tr>
          <tr>
            <td><code>{'{entity}_{societyCode}_{year}{parcel}_remaining.json'}</code></td>
            <td>All lines minus their missing quantities (fully missing lines are excluded)</td>
          </tr>
        </tbody>
      </table>
      <p>A spinner shows on the button while the files are being prepared and saved.</p>

      <h3>7. Keyboard Shortcuts</h3>
      <table>
        <thead>
          <tr><th>Shortcut</th><th>Action</th></tr>
        </thead>
        <tbody>
          <tr><td>Enter (in Parcel Number field)</td><td>Load parcel</td></tr>
          <tr><td>Enter (in Missing Quantity dialog)</td><td>Confirm missing quantity</td></tr>
          <tr><td>Escape (in Missing Quantity dialog)</td><td>Cancel without changes</td></tr>
        </tbody>
      </table>
    </>
  );
}

export default function HomePage({ onNavigate }: Props) {
  const [activeGuide, setActiveGuide] = useState<'parcel-split' | 'missing-items' | null>(null);

  useEffect(() => {
    if (!activeGuide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveGuide(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeGuide]);

  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>Parcel Management Tool</h1>
      <div className={styles.tools}>
        <div className={styles.toolCard}>
          <h2 className={styles.toolTitle}>Parcel Split</h2>
          <p className={styles.toolDesc}>
            Split a parcel into multiple destination parcels and distribute its article lines across them.
          </p>
          <div className={styles.cardFooter}>
            <button className={styles.toolBtn} onClick={() => onNavigate('parcel-split')}>
              Open
            </button>
            <button className={styles.guideLink} onClick={() => setActiveGuide('parcel-split')}>
              User Guide
            </button>
          </div>
        </div>
        <div className={styles.toolCard}>
          <h2 className={styles.toolTitle}>Missing Items</h2>
          <p className={styles.toolDesc}>
            Flag missing items in a parcel and generate separate files for missing and remaining lines.
          </p>
          <div className={styles.cardFooter}>
            <button className={styles.toolBtn} onClick={() => onNavigate('missing-items')}>
              Open
            </button>
            <button className={styles.guideLink} onClick={() => setActiveGuide('missing-items')}>
              User Guide
            </button>
          </div>
        </div>
      </div>

      {activeGuide !== null && (
        <div className={styles.modalOverlay} onClick={() => setActiveGuide(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>
                {activeGuide === 'parcel-split' ? 'Parcel Split' : 'Missing Items'} — User Guide
              </h2>
              <button
                className={styles.modalClose}
                onClick={() => setActiveGuide(null)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <div className={styles.modalBody}>
              {activeGuide === 'parcel-split' ? (
                <ParcelSplitGuideContent />
              ) : (
                <MissingItemsGuideContent />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
