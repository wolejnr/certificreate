/** The values a certificate is generated from. Persisted by feature 7, so
 *  renaming a field orphans saved history. */
export interface CertificateData {
  recipientName: string;
  courseTitle: string;
  /** Display string, not a Date. Parsing and formatting are feature 8. */
  dateAwarded: string;
  instructorName: string;
}
