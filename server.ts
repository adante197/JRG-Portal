import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Email transporter setup
  const smtpConfigured = process.env.SMTP_USER && process.env.SMTP_PASS;
  
  if (!smtpConfigured) {
    console.warn("[SMTP] Warning: SMTP_USER or SMTP_PASS not configured. Email notifications will fail.");
    console.log("[SMTP] Tip: Set these in the Secrets panel in AI Studio.");
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || "587"),
    secure: process.env.SMTP_PORT === "465",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    // Enable debugging for easier troubleshooting
    debug: process.env.NODE_ENV !== "production",
    logger: process.env.NODE_ENV !== "production",
  });

  // Verify connection configuration on startup
  transporter.verify(function (error, success) {
    if (error) {
      console.error("SMTP Connection Error:", error.message);
      if (error.message.includes("535") || error.message.includes("Username and Password not accepted")) {
        console.log("Tip: If using Gmail, you MUST use an 'App Password' (16 characters) instead of your regular password.");
        console.log("Go to: https://myaccount.google.com/apppasswords");
      }
      console.log("Current SMTP_USER:", process.env.SMTP_USER ? `${process.env.SMTP_USER.substring(0, 3)}...${process.env.SMTP_USER.split('@')[1]}` : "Not configured");
    } else {
      console.log("SMTP Server is ready to take our messages");
    }
  });

  // API route for sending email notifications
  app.post("/api/notify-admin", async (req, res) => {
    console.log(`[API] Received notification request: type=${req.body.type}`);
    const { type, data } = req.body;
    
    // Combine all available recipient emails
    const adminEmails = process.env.ADMIN_EMAIL || "";
    const absenceEmails = process.env.ABSENCE_NOTIFICATION_EMAILS || "";
    
    // Create a unique list of recipients
    let recipientsList = Array.from(new Set([
      ...adminEmails.split(',').map(e => e.trim()),
      ...absenceEmails.split(',').map(e => e.trim())
    ])).filter(e => e.length > 0);

    let recipients = recipientsList.join(', ');

    if (!recipients) {
      console.error("[API] Error: No notification recipients configured in environment variables (ADMIN_EMAIL or ABSENCE_NOTIFICATION_EMAILS)");
      return res.status(500).json({ error: "Notification recipients not configured" });
    }

    console.log(`[API] Sending ${type} notification to: ${recipients}`);

    let subject = "";
    let html = "";

    if (type === "absence") {
      subject = `New Absence Notification: ${data.fullName}`;
      html = `
        <div style="font-family: sans-serif; padding: 20px; color: #333;">
          <h2 style="color: #1a1a1a;">New Absence Notification</h2>
          <p><strong>Name:</strong> ${data.fullName}</p>
          <p><strong>Email:</strong> ${data.email}</p>
          <p><strong>Voice/Section:</strong> ${data.voiceSection || 'N/A'}</p>
          <p><strong>Date of Absence:</strong> ${data.dateOfAbsence}</p>
          <p><strong>Event to Miss:</strong> ${data.eventToMiss}</p>
          <p><strong>Reason:</strong> ${data.reasonForAbsence || 'N/A'}</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #666;">Sent from JRGVC Member Portal</p>
        </div>
      `;
    } else if (type === "speakup") {
      subject = `New Speak-Up Space Submission: ${data.submissionType}`;
      html = `
        <div style="font-family: sans-serif; padding: 20px; color: #333;">
          <h2 style="color: #1a1a1a;">New Speak-Up Submission</h2>
          <p><strong>Type:</strong> ${data.submissionType}</p>
          <p><strong>Urgency:</strong> ${data.urgency}</p>
          <p><strong>Feeling:</strong> ${data.feeling}</p>
          <p><strong>Name:</strong> ${data.name || 'Anonymous'}</p>
          <p><strong>Message:</strong> ${data.message}</p>
          <p><strong>Wants Response:</strong> ${data.wantsResponse}</p>
          ${data.contactDetails ? `<p><strong>Contact Details:</strong> ${data.contactDetails}</p>` : ''}
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #666;">Sent from JRGVC Member Portal</p>
        </div>
      `;
    } else if (type === "deletion") {
      subject = `Log Deleted: ${data.itemType}`;
      html = `
        <div style="font-family: sans-serif; padding: 20px; color: #333;">
          <h2 style="color: #d32f2f;">Log Deletion Notification</h2>
          <p><strong>Item Type:</strong> ${data.itemType}</p>
          <p><strong>Item ID:</strong> ${data.itemId}</p>
          <p><strong>Deleted At:</strong> ${new Date().toLocaleString()}</p>
          <p><strong>Item Details:</strong></p>
          <pre style="background: #f5f5f5; padding: 10px; border-radius: 5px;">${JSON.stringify(data.itemData, null, 2)}</pre>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #666;">Sent from JRGVC Member Portal</p>
        </div>
      `;
    } else if (type === "login") {
      subject = `Admin Logged In: ${data.email}`;
      html = `
        <div style="font-family: sans-serif; padding: 20px; color: #333;">
          <h2 style="color: #1a1a1a;">Admin Login Notification</h2>
          <p><strong>Admin Email:</strong> ${data.email}</p>
          <p><strong>Login Time:</strong> ${data.timestamp ? new Date(data.timestamp).toLocaleString() : new Date().toLocaleString()}</p>
          <p style="background: #e8f5e9; padding: 10px; border-radius: 5px; color: #2e7d32;">
            <strong>Status:</strong> An administrator has successfully logged in and verified their identity.
          </p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #666;">Sent from JRGVC Member Portal</p>
        </div>
      `;
    }

    try {
      const info = await transporter.sendMail({
        from: `"JRGVC Portal" <${process.env.SMTP_USER}>`,
        to: recipients,
        subject,
        html,
      });
      console.log(`[API] Email sent successfully: ${info.messageId}`);
      res.json({ success: true, messageId: info.messageId });
    } catch (error: any) {
      console.error("[API] Error sending email:", error);
      res.status(500).json({ 
        error: "Failed to send email notification", 
        details: error.message,
        code: error.code
      });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
