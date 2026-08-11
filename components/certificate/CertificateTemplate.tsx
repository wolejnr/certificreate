import type { CertificateData } from "@/types/certificate";
import { CertificateMark } from "./CertificateMark";
import styles from "./CertificateTemplate.module.css";

interface CertificateTemplateProps {
  data: CertificateData;
}

export function CertificateTemplate({ data }: CertificateTemplateProps) {
  return (
    <div className={styles.stage}>
      <div className={styles.certificate}>
        <span className={`${styles.corner} ${styles.topLeft}`} />
        <span className={`${styles.corner} ${styles.topRight}`} />
        <span className={`${styles.corner} ${styles.bottomLeft}`} />
        <span className={`${styles.corner} ${styles.bottomRight}`} />
        <div className={styles.frame} />

        <div className={styles.body}>
          <h1 className={styles.title}>Certificate</h1>
          <p className={styles.subtitle}>of Completion</p>
          <p className={styles.certify}>This is to certify that</p>

          <div className={styles.nameBlock}>
            <p className={styles.name}>{data.recipientName}</p>
            <div className={styles.rule} />
          </div>

          <p className={styles.completed}>
            Has completed the following Traversy Media course:
          </p>
          <p className={styles.course}>{data.courseTitle}</p>

          <div className={styles.footer}>
            <div className={styles.signature}>
              <p className={styles.signatureValue}>{data.instructorName}</p>
              <div className={styles.rule} />
              <p className={styles.signatureCaption}>Instructor</p>
            </div>

            <CertificateMark />

            <div className={styles.signature}>
              <p className={styles.signatureValue}>{data.dateAwarded}</p>
              <div className={styles.rule} />
              <p className={styles.signatureCaption}>Date</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
