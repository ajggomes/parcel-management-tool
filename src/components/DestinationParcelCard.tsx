import { useState, memo } from 'react';
import { useDroppable, useDraggable } from '@dnd-kit/core';
import type { DestinationParcel } from '../utils/types';
import styles from './DestinationParcelCard.module.css';

interface Props {
  parcel: DestinationParcel;
  displayIndex: number;
  onRemoveLine: (parcelId: number, lineId: number) => void;
  onQuantityChange: (parcelId: number, lineId: number, newQty: number, oldQty: number) => void;
}

const DraggableDestLine = memo(function DraggableDestLine({
  line,
  parcelId,
  index,
  onRemove,
  onQuantityChange,
}: {
  line: { id: number; ean: string; description: string; quantity: number };
  parcelId: number;
  index: number;
  onRemove: () => void;
  onQuantityChange: (newQty: number, oldQty: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(String(line.quantity));

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `dest-${parcelId}-${line.id}`,
    data: { lineId: line.id, sourceType: 'destination', sourceParcelId: parcelId },
  });

  const handleQtyClick = () => {
    setEditValue(String(line.quantity));
    setEditing(true);
  };

  const handleQtyConfirm = () => {
    const newQty = parseInt(editValue, 10);
    if (!isNaN(newQty) && newQty > 0 && newQty !== line.quantity) {
      onQuantityChange(newQty, line.quantity);
    }
    setEditing(false);
  };

  const handleQtyKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleQtyConfirm();
    if (e.key === 'Escape') setEditing(false);
  };

  return (
    <tr
      ref={setNodeRef}
      className={`${styles.destRow} ${isDragging ? styles.dragging : ''}`}
      {...listeners}
      {...attributes}
    >
      <td className={styles.lineNumCell}>{index + 1}</td>
      <td className={styles.lineNumCell}>{line.id}</td>
      <td>{line.ean || '(no EAN)'}</td>
      <td className={styles.descCell}>{line.description}</td>
      <td className={styles.qtyCell} onClick={handleQtyClick}>
        {editing ? (
          <input
            type="number"
            className={styles.qtyInput}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={handleQtyConfirm}
            onKeyDown={handleQtyKeyDown}
            min={1}
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className={styles.qtyValue}>{line.quantity}</span>
        )}
      </td>
      <td className={styles.removeBtnCell}>
        <button
          className={styles.removeBtn}
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
        >
          Remove
        </button>
      </td>
    </tr>
  );
});

export default function DestinationParcelCard({ parcel, displayIndex, onRemoveLine, onQuantityChange }: Props) {
  const { isOver, setNodeRef } = useDroppable({
    id: `parcel-${parcel.id}`,
    data: { parcelId: parcel.id, type: 'destination' },
  });

  return (
    <div
      ref={setNodeRef}
      className={`${styles.card} ${isOver ? styles.dropHover : ''}`}
    >
      <div className={styles.header}>
        <strong>Parcel #{displayIndex}</strong>
        <span className={styles.lineCount}>
          {parcel.lines.length} {parcel.lines.length === 1 ? 'line' : 'lines'}
        </span>
      </div>

      {parcel.lines.length === 0 ? (
        <div className={styles.empty}>Drop lines here</div>
      ) : (
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Line</th>
              <th>Orig. Line</th>
              <th>EAN</th>
              <th>Description</th>
              <th>Qty</th>
              <th className={styles.removeBtnCell}></th>
            </tr>
          </thead>
          <tbody>
            {parcel.lines.map((line, index) => (
              <DraggableDestLine
                key={line.id}
                line={line}
                parcelId={parcel.id}
                index={index}
                onRemove={() => onRemoveLine(parcel.id, line.id)}
                onQuantityChange={(newQty, oldQty) =>
                  onQuantityChange(parcel.id, line.id, newQty, oldQty)
                }
              />
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
