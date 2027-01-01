# Imports and exports

An Admin or Coordinator can import records with **Viewer Privacy Mask** turned off. For a new cohort, register students first. Use the IDs assigned by LMS when importing their enrollments, placements or follow-ups.

## Prepare the file

Choose a template below and replace its example row. A file can contain up to 500 data rows, 50 columns and 3 MB. Include one header row and one entry per student. Save as UTF-8 CSV or put the data on the first worksheet of an XLSX workbook.

| Template | Required columns |
| --- | --- |
| [Students](../examples/LMS-Students-Template.xlsx) | Full Name, CNIC, Phone, City, Registration Date |
| [Enrollments](../examples/LMS-Enrollments-Template.xlsx) | Student ID, Batch Code, Enrollment Date |
| [Placements](../examples/LMS-Placements-Template.xlsx) | Student ID, Placement Type, Company, Job Title, Monthly Salary, City, Work Mode, Start Date, Placement Source, Course Relevance |
| [Follow-ups](../examples/LMS-Follow-ups-Template.xlsx) | Student ID, Retention Check, Method, Outcome, Notes |

Format CNICs and phone numbers as text to preserve leading zeros. Enter dates as `YYYY-MM-DD`. Use plain values without formulas or macros, and keep Excel's 1900 date system.

- **Students** accepts a 13-digit CNIC. Include a Batch Code to enroll the student at registration.
- **Placements** accepts Formal job, Freelance or Self-employed. Use On-site, Remote or Hybrid for Work Mode. Enter whole PKR amounts and set the optional Verified field to Yes or No.
- **Follow-ups** accepts 30, 90 or 180 for Retention Check. Choose Call, WhatsApp, Email or Visit for Method. See [the accepted values](../src/outcomes/tracking.ts) for the full set of outcomes and placement categories.

## Review and save

1. Open **Excel Import > New import**. Select the matching record type and choose the file.
2. Check the column matches. Map each source column only once, then choose **Validate rows**.
3. Download the rejected rows before saving. Check for duplicate CNICs, unknown IDs, repeated students and batches without enough seats.
4. Import the valid rows together. Correct and resubmit only the rejected rows.

**Import history > Roll back** can reverse an import if the affected profiles still match the saved records. Later edits can prevent rollback.

## Choose an export

Use a directory's CSV export for individual records. For a partner summary, open **Reports > Partner Export**. Select **Current tab** or **All reports**, then choose Excel, PDF, CSV or Print.

Partner reports omit student identifiers and personal notes. The privacy mask also hides employer names and pay. For names outside the standard PDF font's character set, use Excel or Print. To move the entire workspace, follow [backup and recovery](USER_GUIDE.md#backup-and-recovery).

