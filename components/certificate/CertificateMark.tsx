import styles from "./CertificateMark.module.css";

export function CertificateMark() {
  return (
    <div className={styles.mark}>
      <div className={styles.dots}>
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={`${styles.dot} ${styles.stem}`} />
        <span className={`${styles.dot} ${styles.stem}`} />
      </div>
    </div>
  );
}
