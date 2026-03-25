import styles from './SuccessModal.module.css';

interface Props {
  onClose: () => void;
  title?: string;
  message?: string;
}

export default function SuccessModal({ onClose, title, message }: Props) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === 'Escape') onClose();
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div
        className={styles.modal}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className={styles.checkmark}>&#10003;</div>
        <h3 className={styles.title}>{title ?? 'Split Completed!'}</h3>
        <p className={styles.text}>{message ?? 'The split request was submitted successfully.'}</p>
        <p className={styles.text}>You can now process another parcel.</p>
        <button className={styles.okBtn} onClick={onClose} autoFocus>
          OK
        </button>
      </div>
    </div>
  );
}
