# Google Sheets Integration Setup (Service Account)

To enable automatic syncing of reports to Google Sheets using a Service Account, follow these steps:

## 1. Create Google Cloud Project & Service Account
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project or select an existing one.
3. Enable the **Google Sheets API**.
4. Go to **IAM & Admin > Service Accounts**.
5. Click **Create Service Account**.
6. Give it a name (e.g., "absence-sync") and click **Create and Continue**.
7. Skip optional roles and click **Done**.
8. Click on the newly created service account email.
9. Go to the **Keys** tab.
10. Click **Add Key > Create new key**.
11. Select **JSON** and click **Create**. This will download a JSON file.

## 2. Share your Google Sheet
1. Create a new Google Sheet or open an existing one.
2. Click the **Share** button.
3. Add the **Service Account Email** (from the JSON file or IAM console) as an **Editor**.
4. Copy the **Spreadsheet ID** from the URL:
   `docs.google.com/spreadsheets/d/[ID]/edit`

## 3. Configure Environment Variables
In AI Studio, go to **Settings > Secrets** and add:
- `GOOGLE_SHEETS_ID`: The ID of your spreadsheet.
- `GOOGLE_SERVICE_ACCOUNT_EMAIL`: The email of your service account.
- `GOOGLE_PRIVATE_KEY`: The `private_key` from your JSON file (include the full string with `\n`).

## 4. Automatic Sync
Once configured, the system will:
- Automatically append a new row for every absence submission.
- Automatically update the row when you approve or deny a request in the Admin Dashboard.
- Automatically send an email notification to the user when their request status is updated.
