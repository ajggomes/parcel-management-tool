import { memo } from 'react';
import type { OriginalLine } from '../utils/types';
import { useDraggable } from '@dnd-kit/core';
import styles from './OriginalParcelTable.module.css';

interface Props {
  lines: OriginalLine[];
  selectedIds: Set<number>;
  onLineClick: (id: number, event: React.MouseEvent) => void;
}

const DraggableRow = memo(function DraggableRow({
  line,
  isSelected,
  onLineClick,
}: {
  line: OriginalLine;
  isSelected: boolean;
  onLineClick: (id: number, event: React.MouseEvent) => void;
}) {
  const isLocked = line.qtyRemaining === 0;

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `original-${line.id}`,
    data: { lineId: line.id, sourceType: 'original' },
    disabled: isLocked,
  });

  const rowClass = [
    styles.row,
    isLocked ? styles.locked : '',
    isSelected ? styles.selected : '',
    isDragging ? styles.dragging : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <tr
      ref={setNodeRef}
      className={rowClass}
      onClick={(e) => !isLocked && onLineClick(line.id, e)}
      {...(isLocked ? {} : { ...listeners, ...attributes })}
    >
      <td>{line.id}</td>
      <td>{line.ean || '(no EAN)'}</td>
      <td>{line.description}</td>
      <td>{line.storageAreaType}</td>
      <td>{line.qtyTotal}</td>
      <td className={line.qtyRemaining > 0 ? styles.remaining : styles.distributed}>
        {line.qtyRemaining}
      </td>
    </tr>
  );
});

export default function OriginalParcelTable({ lines, selectedIds, onLineClick }: Props) {
  return (
    <div className={styles.container}>
      <h3 className={styles.heading}>Original Parcel</h3>
      <div className={styles.tableWrapper}>
        <table>
          <thead>
            <tr>
              <th>Line</th>
              <th>EAN</th>
              <th>Description</th>
              <th>Storage</th>
              <th>Quantity</th>
              <th>Remaining</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <DraggableRow
                key={line.id}
                line={line}
                isSelected={selectedIds.has(line.id)}
                onLineClick={onLineClick}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
