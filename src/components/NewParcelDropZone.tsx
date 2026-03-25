import { useDroppable } from '@dnd-kit/core';
import styles from './DestinationParcelCard.module.css';

export default function NewParcelDropZone() {
  const { isOver, setNodeRef } = useDroppable({
    id: 'new-parcel-zone',
    data: { type: 'new-parcel' },
  });

  return (
    <div
      ref={setNodeRef}
      className={`${styles.card} ${isOver ? styles.dropHover : ''}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 100,
        border: '2px dashed',
        borderColor: isOver ? 'var(--color-primary)' : 'var(--color-border)',
        background: isOver ? 'var(--color-drop-hover)' : 'transparent',
        cursor: 'default',
      }}
    >
      <span
        style={{
          fontSize: 48,
          fontWeight: 300,
          color: isOver ? 'var(--color-primary)' : 'var(--color-text-muted)',
          lineHeight: 1,
          transition: 'color 0.15s ease',
        }}
      >
        +
      </span>
    </div>
  );
}
