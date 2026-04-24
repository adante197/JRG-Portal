import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import admin from 'firebase-admin';
import { initializeApp } from "firebase/app";
import { getFirestore, collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, query, where, limit, writeBatch, runTransaction, Timestamp, serverTimestamp } from "firebase/firestore";
import fs from "fs";

dotenv.config();

// Initialize Firebase
let db: any;
let adminDb: any;
try {
  const firebaseConfig = JSON.parse(fs.readFileSync("./firebase-applet-config.json", "utf8"));
  console.log("[Firebase] Initializing for database:", firebaseConfig.firestoreDatabaseId);

  // Set project ID in environment to help Discovery
  if (firebaseConfig.projectId) {
    process.env.GOOGLE_CLOUD_PROJECT = firebaseConfig.projectId;
  }
  
  // Initialize Admin SDK
  if (admin.apps.length === 0) {
    console.log("[Firebase] Initializing Admin app...");
    admin.initializeApp({
      projectId: firebaseConfig.projectId
    });
  }
  
  // Explicitly initialize Admin Firestore with database ID
  const { getFirestore: getAdminFirestore } = await import('firebase-admin/firestore');
  adminDb = getAdminFirestore(admin.app(), firebaseConfig.firestoreDatabaseId);
  
  // Set global settings
  adminDb.settings({ 
    ignoreUndefinedProperties: true
  });
  
  console.log(`[Firebase] Admin Firestore initialized for database: ${firebaseConfig.firestoreDatabaseId}`);

  // Use client-side SDK for Firestore
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
  console.log(`[Firebase] Firestore Client initialized successfully for database: ${firebaseConfig.firestoreDatabaseId}`);

  // Diagnostic Test
  setTimeout(async () => {
    console.log("[Diagnostic] Running health check...");
    
    // Test Client SDK
    try {
      const testSnap = await getDocs(query(collection(db, 'members'), limit(1)));
      console.log(`[Diagnostic] Database Access: SUCCESS (Found ${testSnap.size} members)`);
    } catch (err: any) {
      console.error(`[Diagnostic] Database Access: FAILED -`, err.message);
      console.log("[Diagnostic] Tip: Check if the database instance ID is correct and if security rules are deployed.");
    }
  }, 3000);
} catch (error: any) {
  console.error("Firebase Initialization Error:", error.message);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper to get date/time in PH timezone
const getPhTime = (date: Date = new Date()) => {
  return new Date(date.toLocaleString("en-US", { timeZone: "Asia/Manila" }));
};

const formatPhDateTime = (date: Date | string | number = new Date()) => {
  return new Date(date).toLocaleString('en-PH', {
    timeZone: 'Asia/Manila',
    dateStyle: 'medium',
    timeStyle: 'short'
  });
};

const getPhDateString = (offsetDays = 0) => {
  const date = new Date();
  if (offsetDays !== 0) {
    date.setDate(date.getDate() + offsetDays);
  }
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Firestore connection check API
  app.get("/api/check-firestore", async (req, res) => {
    const envProjectId = process.env.GOOGLE_CLOUD_PROJECT || process.env.GCP_PROJECT;
    let configProjectId = "unknown";
    try {
      const firebaseConfig = JSON.parse(fs.readFileSync("./firebase-applet-config.json", "utf8"));
      configProjectId = firebaseConfig.projectId;
      const testSnap = await getDocs(query(collection(db, 'notifications'), limit(1)));
      const membersSnap = await getDocs(query(collection(db, 'members'), limit(1)));
      res.json({ 
        status: "ok", 
        dbInitialized: db != null,
        configProjectId: configProjectId,
        envProjectId: envProjectId,
        activeProjectId: configProjectId,
        databaseId: firebaseConfig.firestoreDatabaseId || "(default)",
        notificationsFound: testSnap.size,
        membersFound: membersSnap.size
      });
    } catch (error: any) {
      res.status(500).json({ 
        status: "error", 
        message: error.message,
        projectId: configProjectId,
        envProjectId: envProjectId
      });
    }
  });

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

  async function sendAbsenceReminders() {
    console.log("[Reminders] Checking for upcoming absences...");
    
    if (!db) {
      console.error("[Reminders] Error: Firestore database is not initialized. Skipping reminder task.");
      return;
    }

    try {
      // Calculate tomorrow's date in YYYY-MM-DD format based on PH time
      const tomorrowStr = getPhDateString(1);
      
      console.log(`[Reminders] Checking PH Tomorrow: ${tomorrowStr}`);

      // Query for all notifications and filter in memory to avoid index requirements
      // and rule out query-specific permission issues (like 'where' requiring indexes)
      const snapshot = await getDocs(collection(db, 'notifications'));
      
      const approvedAbsences = snapshot.docs.filter((doc: any) => {
        const data = doc.data();
        return data.dateOfAbsence === tomorrowStr && data.status === 'Approved';
      });

      if (approvedAbsences.length === 0) {
        console.log("[Reminders] No approved absences found for tomorrow.");
        return;
      }

      console.log(`[Reminders] Found ${approvedAbsences.length} approved absences for tomorrow.`);

      for (const doc of approvedAbsences) {
        const data = doc.data();
        
        // Skip if reminder already sent (extra safety)
        if (data.reminderSent) continue;

        try {
          await transporter.sendMail({
            from: `"JRGVC Portal" <${process.env.SMTP_USER}>`,
            to: data.email,
            subject: `Reminder: Upcoming Absence Tomorrow`,
            html: `
              <div style="font-family: sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 12px;">
                <div style="text-align: center; margin-bottom: 20px;">
                  <img src="cid:logo" alt="JRGVC Logo" style="width: 100px; height: auto;" />
                </div>
                <h2 style="color: #1a1a1a; text-align: center;">Absence Reminder</h2>
                <p>Hello <strong>${data.fullName}</strong>,</p>
                <p>This is a friendly reminder that you have a registered absence for tomorrow, <strong>${data.dateOfAbsence}</strong>.</p>
                
                <div style="background: #f9f9f9; padding: 15px; border-radius: 8px; border-left: 4px solid #1a1a1a; margin: 20px 0;">
                  <p style="margin: 0;"><strong>Event:</strong> ${data.eventToMiss}</p>
                  <p style="margin: 5px 0 0 0;"><strong>Reason:</strong> ${data.reasonForAbsence || 'N/A'}</p>
                </div>
                
                <p>If there are any changes to your plans, please inform the board as soon as possible.</p>
                
                <p>Thank you.</p>
                <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
                <p style="font-size: 12px; color: #666; text-align: center;">This is an automated reminder from JRGVC Member Portal.</p>
              </div>
            `,
            attachments: [{
              filename: 'logo.png',
              path: path.join(process.cwd(), 'public', 'logo.png'),
              cid: 'logo'
            }]
          });

          // Mark as sent
          await updateDoc(doc.ref, { reminderSent: true });
          console.log(`[Reminders] Sent reminder to ${data.email} for absence on ${data.dateOfAbsence}`);
        } catch (mailError: any) {
          console.error(`[Reminders] Failed to send reminder to ${data.email}:`, mailError.message);
        }
      }
    } catch (error: any) {
      console.error("[Reminders] Error in reminder task:", error.message);
      if (error.message.includes("PERMISSION_DENIED")) {
        console.error("[Reminders] Permission Denied Details:");
        console.error("- Database ID:", db?.databaseId || "unknown");
        console.error("- Project ID:", process.env.GOOGLE_CLOUD_PROJECT || "unknown");
        console.error("- Tip: Ensure the service account has 'Cloud Datastore User' role.");
      }
    }
  }

  // Reminder Interval (Check every 12 hours)
  setInterval(sendAbsenceReminders, 12 * 60 * 60 * 1000);
  
  // Initial Sync on Startup
  setTimeout(sendAbsenceReminders, 10000);

  // Leave Credit Automation & Initialization
  async function initializeMembers() {
    if (!db) return;
    try {
      console.log("[Members] Checking for member initialization and duplicates...");
      const snap = await getDocs(collection(db, 'members'));
      const existingEmails = new Set();
      const duplicatesToDelete: any[] = [];
      const totalCount = snap.size;
      
      snap.docs.forEach(doc => {
        const data = doc.data();
        const email = data.email?.toLowerCase().trim();
        if (email) {
          if (existingEmails.has(email)) {
            duplicatesToDelete.push(doc.ref);
          } else {
            existingEmails.add(email);
          }
        }
      });

      if (duplicatesToDelete.length > 0) {
        console.log(`[Members] Found ${duplicatesToDelete.length} duplicate entries. Cleaning up...`);
        const batch = writeBatch(db);
        duplicatesToDelete.forEach(ref => batch.delete(ref));
        await batch.commit();
        console.log("[Members] Cleanup complete.");
      }

      if (totalCount === 0) {
        console.log("[Members] No members found. Initializing member list...");
        const membersData = [
          // SOPRANO
          { fullName: "CABURAL, VIÑE APRIL ROSE", email: "vinieaprilrose@gmail.com", voiceGroup: "Soprano", role: "Regular" },
          { fullName: "GACAD, THEA EUGENIA", email: "theaeugeniagacad@gmail.com", voiceGroup: "Soprano", role: "Trainee" },
          { fullName: "HUGO, STEPHANIE", email: "stephaniehugo387@gmail.com", voiceGroup: "Soprano", role: "Regular" },
          { fullName: "IGANO, JEANE AILANA", email: "msjeaneailana@gmail.com", voiceGroup: "Soprano", role: "Trainee" },
          { fullName: "PACAÑA, MARY JOYCE", email: "maryjoycepacana@gmail.com", voiceGroup: "Soprano", role: "Regular" },
          { fullName: "TECSON, DHANIELLA", email: "ella.tecson06@gmail.com", voiceGroup: "Soprano", role: "Regular" },
          { fullName: "UNABIA, ANGELI GAYLE", email: "angeligayleunabia22@gmail.com", voiceGroup: "Soprano", role: "Trainee" },
          // ALTO
          { fullName: "ALIMOREN, REYMART", email: "alimoren11@gmail.com", voiceGroup: "Alto", role: "Regular" },
          { fullName: "AMOLO, ARIEL", email: "arielaballeamolo@gmail.com", voiceGroup: "Alto", role: "Regular" },
          { fullName: "BASMAYOR, LYRA", email: "lyrabasmayor20@gmail.com", voiceGroup: "Alto", role: "Trainee" },
          { fullName: "BELDORO, LORRAINE MARIE", email: "lorrainemarie4@gmail.com", voiceGroup: "Alto", role: "Regular" },
          { fullName: "CABO, CHRISTINE MARIE", email: "cabochristine049@gmail.com", voiceGroup: "Alto", role: "Trainee" },
          { fullName: "ENDIOLA, KATRIEL GUINEVERE", email: "endiolakatrielguinevere@gmail.com", voiceGroup: "Alto", role: "Trainee" },
          { fullName: "NACUA, LOURDES GWEN", email: "lourdesnacua@gmail.com", voiceGroup: "Alto", role: "Regular" },
          { fullName: "PACRIS, KHRYZHY RUSELL", email: "khryzhy.rssll@gmail.com", voiceGroup: "Alto", role: "Trainee" },
          // TENOR
          { fullName: "ADANTE, TAKASHI", email: "ashadante186@gmail.com", voiceGroup: "Tenor", role: "Regular" },
          { fullName: "CAVAN, VINCE EMANUELLE", email: "vincecavan61@gmail.com", voiceGroup: "Tenor", role: "Regular" },
          { fullName: "FRANCISCO, FRANCIS VAL", email: "francisvalfrancisco@gmail.com", voiceGroup: "Tenor", role: "Trainee" },
          { fullName: "MALTO, JHON ALREY", email: "jhonalreymalto@gmail.com", voiceGroup: "Tenor", role: "Regular" },
          { fullName: "QUIZEO, JHONREY", email: "equizeo@gmail.com", voiceGroup: "Tenor", role: "Trainee" },
          { fullName: "RALLOS, WILSON JR", email: "getwilsoons29@gmail.com", voiceGroup: "Tenor", role: "Regular" },
          { fullName: "ROJAS, VINCE RAYMUND", email: "rojasvinceraymund@gmail.com", voiceGroup: "Tenor", role: "Trainee" },
          { fullName: "TAMPUS, JOHN STEPHEN", email: "tampusstephen5@gmail.com", voiceGroup: "Tenor", role: "Trainee" },
          { fullName: "TECSON, ROVIC", role: "Regular", email: "rovictecson@gmail.com", voiceGroup: "Tenor" },
          // BASS
          { fullName: "ABONALES, RONDOE", email: "rcabonales@gmail.com", voiceGroup: "Bass", role: "Regular" },
          { fullName: "ARMECIN, KIRBY IAN", email: "kirbyianarmecin@gmail.com", voiceGroup: "Bass", role: "Regular" },
          { fullName: "DECON, SCOTT MARL", email: "scottmarldecon@gmail.com", voiceGroup: "Bass", role: "Regular" },
          { fullName: "DIABELOS, JAY FORD", email: "hansonveco@gmail.com", voiceGroup: "Bass", role: "Regular" },
          { fullName: "GUTUAL, GILBERT", email: "gutual.gs@gmail.com", voiceGroup: "Bass", role: "Regular" },
          { fullName: "MALOLOY-ON, JACOB", email: "jacobmaloloyon@gmail.com", voiceGroup: "Bass", role: "Regular" },
          { fullName: "MALOLOY-ON, JEROME", email: "maloloyonjerome189@gmail.com", voiceGroup: "Bass", role: "Regular" },
          { fullName: "PALERMO, KAINE DERRICK", email: "palermoderrick@gmail.com", voiceGroup: "Bass", role: "Regular" },
          { fullName: "RATA, MARK JOSEPH", email: "ratamarkjoseph.apple@gmail.com", voiceGroup: "Bass", role: "Trainee" }
        ];

        for (const m of membersData) {
          await addDoc(collection(db, 'members'), {
            ...m,
            email: m.email.toLowerCase().trim(),
            leaveCredits: 0,
            lastCreditUpdate: serverTimestamp()
          });
        }
        console.log("[Members] Initialization complete.");
      }

      // Always ensure Admin user profile exists
      try {
        const adminEmail = "Adante197@gmail.com";
        const adminSnap = await getDocs(query(collection(db, 'users'), where('email', '==', adminEmail)));
        if (adminSnap.empty) {
          await addDoc(collection(db, 'users'), {
            uid: "takashiadante101472062", 
            email: adminEmail,
            role: "admin"
          });
          console.log("[Users] Admin profile created.");
        }
      } catch (e: any) {
        console.warn("[Users] Admin profile check skip:", e.message);
      }
    } catch (error: any) {
      console.error("[Members] Initialization Error:", error.message);
    }
  }

  async function processMonthlyCredits() {
    if (!db) return;
    try {
      const phNow = getPhTime();
      const membersSnap = await getDocs(collection(db, 'members'));
      let count = 0;
      const batch = writeBatch(db);

      for (const memberDoc of membersSnap.docs) {
        const data = memberDoc.data();
        const lastUpdate = data.lastCreditUpdate ? data.lastCreditUpdate.toDate() : new Date(0);
        const lastPhUpdate = getPhTime(lastUpdate);
        
        const monthsDiff = (phNow.getFullYear() - lastPhUpdate.getFullYear()) * 12 + (phNow.getMonth() - lastPhUpdate.getMonth());

        if (monthsDiff > 0) {
          batch.update(memberDoc.ref, {
            leaveCredits: (data.leaveCredits || 0) + monthsDiff,
            lastCreditUpdate: serverTimestamp()
          });
          count++;
        }
      }

      if (count > 0) {
        await batch.commit();
        console.log(`[Credits] Added monthly credits to ${count} members.`);
      }
    } catch (error: any) {
      console.error("[Credits] Automation Error:", error.message);
    }
  }

  // Run initialization and credit check
  setTimeout(async () => {
    await initializeMembers();
    await processMonthlyCredits();
  }, 5000);

  // Check for monthly credits every 24 hours
  setInterval(processMonthlyCredits, 24 * 60 * 60 * 1000);

  // API to get current member balance
  app.get("/api/members/me", async (req, res) => {
    const { email } = req.query;
    if (!email) return res.status(400).json({ error: "Email is required" });

    try {
      const emailStr = (email as string).toLowerCase().trim();
      const memberQuery = query(collection(db, 'members'), where("email", "==", emailStr));
      const snap = await getDocs(memberQuery);
      
      if (snap.empty) {
        return res.status(404).json({ error: "Member not found" });
      }

      const member = snap.docs[0].data();
      res.json({ leaveCredits: member.leaveCredits });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // API route for submitting absence notifications
  app.post("/api/absences", async (req, res) => {
    console.log("[API] Received absence submission");
    const { data } = req.body;
    if (!data) return res.status(400).json({ error: "Data is required" });

    try {
      const email = data.email.toLowerCase().trim();
      const memberQuery = query(collection(db, 'members'), where("email", "==", email));
      const memberSnap = await getDocs(memberQuery);

      if (memberSnap.empty) {
        return res.status(404).json({ error: "You are not registered in the system member list." });
      }

      const memberDoc = memberSnap.docs[0];
      const memberData = memberDoc.data();
      const isLeaveCreditUsage = data.reasonForAbsence === 'Monthly Leave Credits';

      if (isLeaveCreditUsage && (memberData.leaveCredits || 0) <= 0) {
        return res.status(403).json({ error: "You have no remaining leave credits." });
      }

      // Deduct credit (if applicable) and add notification atomically using Client SDK
      const notificationData = {
        ...data,
        createdAt: serverTimestamp(),
        status: 'Pending'
      };

      let newDocId = "";
      await runTransaction(db, async (transaction: any) => {
        if (isLeaveCreditUsage) {
          transaction.update(memberDoc.ref, {
            leaveCredits: memberData.leaveCredits - 1
          });
        }
        const newNotificationRef = doc(collection(db, 'notifications'));
        newDocId = newNotificationRef.id;
        transaction.set(newNotificationRef, notificationData);
      });
      
      // Notify admin via email
      const adminEmails = process.env.ADMIN_EMAIL || "";
      const absenceEmails = process.env.ABSENCE_NOTIFICATION_EMAILS || "";
      let recipientsList = Array.from(new Set([
        ...adminEmails.split(',').map(e => e.trim()),
        ...absenceEmails.split(',').map(e => e.trim())
      ])).filter(e => e.length > 0);
      let recipients = recipientsList.join(', ');

      if (recipients && smtpConfigured) {
        await transporter.sendMail({
          from: `"JRGVC Portal" <${process.env.SMTP_USER}>`,
          to: recipients,
          subject: `New Absence Notification: ${data.fullName}`,
          html: `
            <div style="font-family: sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 12px;">
              <div style="text-align: center; margin-bottom: 20px;">
                <img src="cid:logo" alt="JRGVC Logo" style="width: 100px; height: auto;" />
              </div>
              <h2 style="color: #1a1a1a; text-align: center;">New Absence Notification</h2>
              <p><strong>Name:</strong> ${data.fullName}</p>
              <p><strong>Email:</strong> ${data.email}</p>
              <p><strong>Voice/Section:</strong> ${data.voiceSection || 'N/A'}</p>
              <p><strong>Date of Absence:</strong> ${data.dateOfAbsence}</p>
              <p><strong>Event to Miss:</strong> ${data.eventToMiss}</p>
              <p><strong>Reason:</strong> ${data.reasonForAbsence || 'N/A'}</p>
              <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
              <p style="font-size: 12px; color: #666; text-align: center;">Sent from JRGVC Member Portal</p>
            </div>
          `,
          attachments: [{
            filename: 'logo.png',
            path: path.join(process.cwd(), 'public', 'logo.png'),
            cid: 'logo'
          }]
        });
      }
      
      res.json({ success: true, id: newDocId });
    } catch (error: any) {
      console.error("Submission Error:", error);
      res.status(500).json({ error: error.message });
    }
  });
  
  // API route for costume requests
  app.post("/api/costume-requests", async (req, res) => {
    console.log("[API] Received costume request submission");
    const { data } = req.body;
    if (!data) return res.status(400).json({ error: "Data is required" });
    
    try {
      // Add to Firestore using Admin SDK for server-side security/atomicity if needed
      // Actually using client-side SDK initialized on server is fine here as configured
      const collectionRef = collection(db, 'costume_requests');
      const docRef = await addDoc(collectionRef, {
        ...data,
        submittedAt: serverTimestamp(),
        status: 'Pending'
      });
      
      // Send confirmation email to user
      if (data.email && smtpConfigured) {
        await transporter.sendMail({
          from: `"JRGVC Costume Committee" <${process.env.SMTP_USER}>`,
          to: data.email,
          subject: `Choir Costume Request - ${data.fullName}`,
          html: `
            <div style="font-family: sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 12px;">
              <div style="text-align: center; margin-bottom: 20px;">
                <img src="cid:logo" alt="JRGVC Logo" style="width: 100px; height: auto;" />
              </div>
              <p>Dear <strong>${data.fullName}</strong>,</p>
              <p>Thank you for submitting your Choir Costume Request Form.</p>
              <p>We have successfully received your submission, and it is now in line for review by the Costume Committee. Our team will carefully assess the details to ensure proper coordination for your assigned costume requirements.</p>
              <p>Once the review process is complete, you will receive an update regarding approval status, fitting schedules, and any further instructions if needed.</p>
              <p>If you have any urgent updates or corrections to your submission, please do not hesitate to reach out to the committee.</p>
              <p>We appreciate your cooperation and attention to detail in helping us maintain a well-prepared and unified choir presentation.</p>
              <p>Warm regards,<br>Jose R. Gullas Visayas Chorale Costume Committee</p>
              <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
              <div style="font-size: 11px; color: #888;">
                <p><strong>Submission Summary:</strong></p>
                <p>Event: ${data.eventName} (${data.eventDate})</p>
                <p>Category: ${data.category}</p>
                <p>Size: ${data.preferredSize === 'Others' ? data.preferredSizeSpecify : data.preferredSize}</p>
              </div>
            </div>
          `,
          attachments: [{
            filename: 'logo.png',
            path: path.join(process.cwd(), 'public', 'logo.png'),
            cid: 'logo'
          }]
        });
      }
      
      res.json({ success: true, id: docRef.id });
    } catch (error: any) {
      console.error("Costume Request Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // API route for updating absence status
  // API route for bulk updating absence status - MUST BE BEFORE Parametric Routes
  app.patch("/api/absences/bulk/status", async (req, res) => {
    console.log("[API] Received bulk absence status update");
    const { ids, status, adminRemarks } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: "IDs array is required" });

    try {
      const results = await Promise.all(ids.map(async (id) => {
        try {
          const docRef = doc(db, 'notifications', id);
          const docSnap = await getDoc(docRef);
          
          if (!docSnap.exists()) return { id, success: false, error: "Not found" };

          const data = docSnap.data();
          const updateData: any = { status };
          if (adminRemarks !== undefined) {
            updateData.adminRemarks = adminRemarks;
          }

          await updateDoc(docRef, updateData);
          
          // Notify user via email
          if (data.email && smtpConfigured) {
            const isApproved = status === "Approved";
            const statusColor = isApproved ? "#2e7d32" : "#d32f2f";
            const statusBg = isApproved ? "#e8f5e9" : "#ffebee";
            
            await transporter.sendMail({
              from: `"JRGVC Portal" <${process.env.SMTP_USER}>`,
              to: data.email,
              subject: `Absence Request ${isApproved ? "Approved" : "Denied"}`,
              html: `
                <div style="font-family: sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 12px;">
                  <div style="text-align: center; margin-bottom: 20px;">
                    <img src="cid:logo" alt="JRGVC Logo" style="width: 100px; height: auto;" />
                  </div>
                  <h2 style="color: #1a1a1a; text-align: center;">Absence Request Update</h2>
                  <p>Hello <strong>${data.fullName}</strong>,</p>
                  <p>Your absence request for <strong>${data.eventToMiss}</strong> on <strong>${data.dateOfAbsence}</strong> has been <strong>${status.toLowerCase()}</strong>.</p>
                  
                  <div style="background: ${statusBg}; padding: 15px; border-radius: 8px; border-left: 4px solid ${statusColor}; margin: 20px 0;">
                    <p style="margin: 0; color: ${statusColor}; font-weight: bold;">Status: ${status}</p>
                    ${adminRemarks ? `<p style="margin: 10px 0 0 0; color: #555;"><strong>Remarks:</strong> ${adminRemarks}</p>` : ''}
                  </div>
                  
                  <p>${isApproved ? "We have updated our records accordingly." : "If you have any questions, please contact the board."}</p>
                  
                  <p>Thank you.</p>
                  <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
                  <p style="font-size: 12px; color: #666; text-align: center;">This is an automated notification from JRGVC Member Portal.</p>
                </div>
              `,
              attachments: [{
                filename: 'logo.png',
                path: path.join(process.cwd(), 'public', 'logo.png'),
                cid: 'logo'
              }]
            });
          }
          return { id, success: true };
        } catch (err: any) {
          return { id, success: false, error: err.message };
        }
      }));
      
      res.json({ success: true, results });
    } catch (error: any) {
      console.error("Bulk Update Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // API route for bulk deleting absence notifications - MUST BE BEFORE Parametric Routes
  app.delete("/api/absences/bulk", async (req, res) => {
    console.log("[API] Received bulk absence deletion");
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: "IDs array is required" });

    try {
      const batch = writeBatch(db);
      ids.forEach(id => {
        const docRef = doc(db, 'notifications', id);
        batch.delete(docRef);
      });
      await batch.commit();
      res.json({ success: true });
    } catch (error: any) {
      console.error("Bulk Delete Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // API route for updating single absence status - Parametric Route
  app.patch("/api/absences/:id/status", async (req, res) => {
    const { id } = req.params;
    const { status, adminRemarks } = req.body;

    try {
      const docRef = doc(db, 'notifications', id);
      const docSnap = await getDoc(docRef);
      
      if (!docSnap.exists()) {
        return res.status(404).json({ error: "Notification not found" });
      }

      const data = docSnap.data();
      const updateData: any = { status };
      if (adminRemarks !== undefined) {
        updateData.adminRemarks = adminRemarks;
      }

      await updateDoc(docRef, updateData);
      
      // Notify user via email
      if (data.email && smtpConfigured) {
        const isApproved = status === "Approved";
        const statusColor = isApproved ? "#2e7d32" : "#d32f2f";
        const statusBg = isApproved ? "#e8f5e9" : "#ffebee";
        
        await transporter.sendMail({
          from: `"JRGVC Portal" <${process.env.SMTP_USER}>`,
          to: data.email,
          subject: `Absence Request ${isApproved ? "Approved" : "Denied"}`,
          html: `
            <div style="font-family: sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 12px;">
              <div style="text-align: center; margin-bottom: 20px;">
                <img src="cid:logo" alt="JRGVC Logo" style="width: 100px; height: auto;" />
              </div>
              <h2 style="color: #1a1a1a; text-align: center;">Absence Request Update</h2>
              <p>Hello <strong>${data.fullName}</strong>,</p>
              <p>Your absence request for <strong>${data.eventToMiss}</strong> on <strong>${data.dateOfAbsence}</strong> has been <strong>${status.toLowerCase()}</strong>.</p>
              
              <div style="background: ${statusBg}; padding: 15px; border-radius: 8px; border-left: 4px solid ${statusColor}; margin: 20px 0;">
                <p style="margin: 0; color: ${statusColor}; font-weight: bold;">Status: ${status}</p>
                ${adminRemarks ? `<p style="margin: 10px 0 0 0; color: #555;"><strong>Remarks:</strong> ${adminRemarks}</p>` : ''}
              </div>
              
              <p>${isApproved ? "We have updated our records accordingly." : "If you have any questions, please contact the board."}</p>
              
              <p>Thank you.</p>
              <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
              <p style="font-size: 12px; color: #666; text-align: center;">This is an automated notification from JRGVC Member Portal.</p>
            </div>
          `,
          attachments: [{
            filename: 'logo.png',
            path: path.join(process.cwd(), 'public', 'logo.png'),
            cid: 'logo'
          }]
        });
      }
      
      res.json({ success: true });
    } catch (error: any) {
      console.error("Update Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // API route for bulk updating member credits
  app.patch("/api/members/bulk/credits", async (req, res) => {
    console.log("[API] Received bulk member credit adjustment");
    const { ids, adjustment, mode } = req.body; // mode: 'add' or 'set'
    
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: "Member IDs array is required" });
    if (adjustment === undefined) return res.status(400).json({ error: "Adjustment value is required" });

    if (!db) return res.status(500).json({ error: "Database not initialized" });

    try {
      const batch = writeBatch(db);
      const results = await Promise.all(ids.map(async (id) => {
        try {
          const docRef = doc(db, 'members', id);
          if (mode === 'set') {
            batch.update(docRef, { 
              leaveCredits: Number(adjustment),
              lastCreditUpdate: serverTimestamp() 
            });
          } else {
            // For 'add', we need current value, so transaction or individual updates are better
            // but for simplicity in bulk, we can do it via transaction if count is small
            // however, batch is faster for 'set'. 
            // Let's use a transaction for 'add' to ensure correctness
            return { id, needsTransaction: true };
          }
          return { id, success: true };
        } catch (err: any) {
          return { id, success: false, error: err.message };
        }
      }));

      // Filter those that need transaction (mode === 'add')
      const toUpdateWithTransaction = results.filter(r => r.needsTransaction);
      
      if (toUpdateWithTransaction.length > 0) {
        await runTransaction(db, async (transaction) => {
          // Perform all reads first
          const snaps = [];
          for (const item of toUpdateWithTransaction) {
            const docRef = doc(db, 'members', item.id);
            snaps.push(await transaction.get(docRef));
          }
          
          // Perform all writes second
          for (const docSnap of snaps) {
            if (docSnap.exists()) {
              const currentCredits = docSnap.data().leaveCredits || 0;
              transaction.update(docSnap.ref, { 
                leaveCredits: currentCredits + Number(adjustment),
                lastCreditUpdate: serverTimestamp()
              });
            }
          }
        });
      }

      // Commit the batch if we had 'set' operations
      if (mode === 'set') {
        await batch.commit();
      }

      res.json({ success: true });
    } catch (error: any) {
      console.error("Bulk Credit Update Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // API route for updating member info
  app.patch("/api/members/:id", async (req, res) => {
    const { id } = req.params;
    console.log(`[API] Received member update request for id: ${id}`);
    const { fullName, email, voiceGroup, role, leaveCredits } = req.body;
    
    if (!db) {
      console.error("[API] Error: Database not initialized for update");
      return res.status(500).json({ error: "Database not initialized" });
    }

    try {
      const memberRef = doc(db, 'members', id);
      const docSnap = await getDoc(memberRef);
      
      if (!docSnap.exists()) {
        console.warn(`[API] Member with id ${id} not found`);
        return res.status(404).json({ error: "Member not found" });
      }

      const emailLower = email?.toLowerCase().trim();
      
      // Check if email already exists for ANOTHER member
      if (emailLower) {
        const existing = await getDocs(query(collection(db, 'members'), where('email', '==', emailLower)));
        const otherMember = existing.docs.find(d => d.id !== id);
        if (otherMember) {
          console.warn(`[API] Member with email ${emailLower} already exists (id: ${otherMember.id})`);
          return res.status(400).json({ error: "A member with this email already exists" });
        }
      }

      const updateData: any = {};
      if (fullName !== undefined) updateData.fullName = fullName;
      if (emailLower !== undefined) updateData.email = emailLower;
      if (voiceGroup !== undefined) updateData.voiceGroup = voiceGroup;
      if (role !== undefined) updateData.role = role;
      if (leaveCredits !== undefined) updateData.leaveCredits = Number(leaveCredits);
      
      console.log(`[API] Updating member ${id} with:`, updateData);
      await updateDoc(memberRef, updateData);
      console.log(`[API] Member ${id} updated successfully`);
      res.json({ success: true });
    } catch (error: any) {
      console.error("[API] Member update error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // API route for adding a new member
  app.post("/api/members", async (req, res) => {
    console.log("[API] Received member creation request");
    const { fullName, email, voiceGroup, role, leaveCredits } = req.body;
    
    if (!db) {
      console.error("[API] Error: Database not initialized for creation");
      return res.status(500).json({ error: "Database not initialized" });
    }
    
    if (!fullName || !email || !voiceGroup || !role) {
      console.warn("[API] Missing required fields for member creation");
      return res.status(400).json({ error: "Missing required fields" });
    }

    try {
      const emailLower = email.toLowerCase().trim();
      
      // Check if email already exists
      const existing = await getDocs(query(collection(db, 'members'), where('email', '==', emailLower)));
      if (!existing.empty) {
        console.warn(`[API] Member with email ${emailLower} already exists`);
        return res.status(400).json({ error: "A member with this email already exists" });
      }

      const memberData = {
        fullName: fullName.trim(),
        email: emailLower,
        voiceGroup,
        role,
        leaveCredits: Number(leaveCredits) || 0,
        createdAt: serverTimestamp()
      };

      console.log("[API] Creating new member:", memberData);
      const docRef = await addDoc(collection(db, 'members'), memberData);
      console.log(`[API] Member created with ID: ${docRef.id}`);
      res.json({ success: true, id: docRef.id });
    } catch (error: any) {
      console.error("[API] Member creation error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // API route for deleting a member
  app.delete("/api/members/:id", async (req, res) => {
    console.log("[API] Received member deletion request for:", req.params.id);
    const { id } = req.params;
    
    if (!db) return res.status(500).json({ error: "Database not initialized" });

    try {
      await deleteDoc(doc(db, 'members', id));
      res.json({ success: true });
    } catch (error: any) {
      console.error("[API] Member deletion error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  async function sendGeneralReminders() {
    console.log("[Reminders] Triggering general absence notification reminder to all members...");
    
    if (!db) {
      console.error("[Reminders] Error: Firestore database is not initialized.");
      return { success: false, message: "Database not initialized" };
    }

    try {
      // Fetch all unique emails from notifications
      const snapshot = await getDocs(collection(db, 'notifications'));
      const emails = new Set<string>();
      
      snapshot.docs.forEach((doc: any) => {
        const data = doc.data();
        if (data.email && data.email.trim()) {
          emails.add(data.email.trim().toLowerCase());
        }
      });

      // Also check users collection if it exists
      try {
        const userSnapshot = await getDocs(collection(db, 'users'));
        userSnapshot.docs.forEach((doc: any) => {
          const data = doc.data();
          if (data.email && data.email.trim()) {
            emails.add(data.email.trim().toLowerCase());
          }
        });
      } catch (e) {
        console.warn("[Reminders] Could not fetch emails from 'users' collection, skipping.");
      }

      // Include emails from environment variable
      const manualEmails = process.env.MEMBER_EMAILS || "";
      if (manualEmails) {
        manualEmails.split(',').forEach(email => {
          const trimmed = email.trim().toLowerCase();
          if (trimmed) emails.add(trimmed);
        });
      }

      const emailList = Array.from(emails);
      
      if (emailList.length === 0) {
        console.log("[Reminders] No recipients found.");
        return { success: false, message: "No recipients found" };
      }

      console.log(`[Reminders] Sending general reminder to ${emailList.length} unique recipients.`);

      let sentCount = 0;
      let errorCount = 0;

      for (const email of emailList) {
        try {
          await transporter.sendMail({
            from: `"JRGVC Portal" <${process.env.SMTP_USER}>`,
            to: email,
            subject: `Reminder: Absence Notification`,
            html: `
              <div style="font-family: sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 12px;">
                <div style="text-align: center; margin-bottom: 20px;">
                  <img src="cid:logo" alt="JRGVC Logo" style="width: 100px; height: auto;" />
                </div>
                <h2 style="color: #1a1a1a; text-align: center;">Absence Notification Reminder</h2>
                <p>Hello,</p>
                <p style="font-size: 16px; line-height: 1.5;">
                  <strong>Reminder: Please don’t forget to submit a notification if you are going to be absent.</strong>
                </p>
                <p>Submitting your absence early helps the organization plan better for rehearsals and performances.</p>
                <p>You can submit your notification through the member portal.</p>
                <p>Thank you.</p>
                <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
                <p style="font-size: 12px; color: #666; text-align: center;">This is an automated reminder from JRGVC Member Portal.</p>
              </div>
            `,
            attachments: [{
              filename: 'logo.png',
              path: path.join(process.cwd(), 'public', 'logo.png'),
              cid: 'logo'
            }]
          });
          sentCount++;
        } catch (mailError: any) {
          console.error(`[Reminders] Failed to send to ${email}:`, mailError.message);
          errorCount++;
        }
      }

      return { 
        success: true, 
        message: `Reminders sent successfully to ${sentCount} members${errorCount > 0 ? ` (${errorCount} failed)` : ''}`,
        count: sentCount
      };
    } catch (error: any) {
      console.error("[Reminders] Error in general reminder task:", error.message);
      throw error;
    }
  }

  // API route for manual reminder trigger
  app.post("/api/trigger-reminders", async (req, res) => {
    console.log("[API] Manual general reminder trigger received.");
    try {
      const result = await sendGeneralReminders();
      if (result.success) {
        res.json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error: any) {
      res.status(500).json({ error: "Reminder trigger failed", details: error.message });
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
        <div style="font-family: sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 12px;">
          <div style="text-align: center; margin-bottom: 20px;">
            <img src="cid:logo" alt="JRGVC Logo" style="width: 100px; height: auto;" />
          </div>
          <h2 style="color: #1a1a1a; text-align: center;">New Absence Notification</h2>
          <p><strong>Submitted At:</strong> ${formatPhDateTime()}</p>
          <p><strong>Name:</strong> ${data.fullName}</p>
          <p><strong>Email:</strong> ${data.email}</p>
          <p><strong>Voice/Section:</strong> ${data.voiceSection || 'N/A'}</p>
          <p><strong>Date of Absence:</strong> ${data.dateOfAbsence}</p>
          <p><strong>Event to Miss:</strong> ${data.eventToMiss}</p>
          <p><strong>Reason:</strong> ${data.reasonForAbsence || 'N/A'}</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #666; text-align: center;">Sent from JRGVC Member Portal</p>
        </div>
      `;
    } else if (type === "speakup") {
      subject = `New Speak-Up Space Submission: ${data.submissionType}`;
      html = `
        <div style="font-family: sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 12px;">
          <div style="text-align: center; margin-bottom: 20px;">
            <img src="cid:logo" alt="JRGVC Logo" style="width: 100px; height: auto;" />
          </div>
          <h2 style="color: #1a1a1a; text-align: center;">New Speak-Up Submission</h2>
          <p><strong>Submitted At:</strong> ${formatPhDateTime()}</p>
          <p><strong>Type:</strong> ${data.submissionType}</p>
          <p><strong>Urgency:</strong> ${data.urgency}</p>
          <p><strong>Feeling:</strong> ${data.feeling}</p>
          <p><strong>Name:</strong> ${data.name || 'Anonymous'}</p>
          <p><strong>Message:</strong> ${data.message}</p>
          <p><strong>Wants Response:</strong> ${data.wantsResponse}</p>
          ${data.contactDetails ? `<p><strong>Contact Details:</strong> ${data.contactDetails}</p>` : ''}
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #666; text-align: center;">Sent from JRGVC Member Portal</p>
        </div>
      `;
    } else if (type === "deletion") {
      subject = `Log Deleted: ${data.itemType}`;
      html = `
        <div style="font-family: sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 12px;">
          <div style="text-align: center; margin-bottom: 20px;">
            <img src="cid:logo" alt="JRGVC Logo" style="width: 100px; height: auto;" />
          </div>
          <h2 style="color: #d32f2f; text-align: center;">Log Deletion Notification</h2>
          <p><strong>Item Type:</strong> ${data.itemType}</p>
          <p><strong>Item ID:</strong> ${data.itemId}</p>
          <p><strong>Deleted At:</strong> ${formatPhDateTime()}</p>
          <p><strong>Item Details:</strong></p>
          <pre style="background: #f5f5f5; padding: 10px; border-radius: 5px;">${JSON.stringify(data.itemData, null, 2)}</pre>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #666; text-align: center;">Sent from JRGVC Member Portal</p>
        </div>
      `;
    } else if (type === "login") {
      subject = `Admin Logged In: ${data.email}`;
      html = `
        <div style="font-family: sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 12px;">
          <div style="text-align: center; margin-bottom: 20px;">
            <img src="cid:logo" alt="JRGVC Logo" style="width: 100px; height: auto;" />
          </div>
          <h2 style="color: #1a1a1a; text-align: center;">Admin Login Notification</h2>
          <p><strong>Admin Email:</strong> ${data.email}</p>
          <p><strong>Login Time:</strong> ${formatPhDateTime(data.timestamp)}</p>
          <p style="background: #e8f5e9; padding: 10px; border-radius: 5px; color: #2e7d32;">
            <strong>Status:</strong> An administrator has successfully logged in and verified their identity.
          </p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #666; text-align: center;">Sent from JRGVC Member Portal</p>
        </div>
      `;
    }

    try {
      const info = await transporter.sendMail({
        from: `"JRGVC Portal" <${process.env.SMTP_USER}>`,
        to: recipients,
        subject,
        html,
        attachments: [{
          filename: 'logo.png',
          path: path.join(process.cwd(), 'public', 'logo.png'),
          cid: 'logo'
        }]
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

  app.post("/api/notify-user", async (req, res) => {
    console.log(`[API] Received user notification request: type=${req.body.type}`);
    const { type, data } = req.body;
    
    if (!data.email) {
      return res.status(400).json({ error: "User email is required" });
    }

    let subject = "";
    let html = "";

    if (type === "absence_status") {
      const isApproved = data.status === "Approved";
      subject = `Absence Request ${isApproved ? "Approved" : "Denied"}`;
      
      const statusColor = isApproved ? "#2e7d32" : "#d32f2f";
      const statusBg = isApproved ? "#e8f5e9" : "#ffebee";
      
      html = `
        <div style="font-family: sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 12px;">
          <div style="text-align: center; margin-bottom: 20px;">
            <img src="cid:logo" alt="JRGVC Logo" style="width: 100px; height: auto;" />
          </div>
          <h2 style="color: #1a1a1a; text-align: center;">Absence Request Update</h2>
          <p>Hello <strong>${data.fullName}</strong>,</p>
          <p>Your absence request for <strong>${data.eventToMiss}</strong> on <strong>${data.dateOfAbsence}</strong> has been <strong>${data.status.toLowerCase()}</strong>.</p>
          
          <div style="background: ${statusBg}; padding: 15px; border-radius: 8px; border-left: 4px solid ${statusColor}; margin: 20px 0;">
            <p style="margin: 0; color: ${statusColor}; font-weight: bold;">Status: ${data.status}</p>
            ${data.adminRemarks ? `<p style="margin: 10px 0 0 0; color: #555;"><strong>Remarks:</strong> ${data.adminRemarks}</p>` : ''}
          </div>
          
          <p>${isApproved ? "We have updated our records accordingly." : "If you have any questions, please contact the board."}</p>
          
          <p>Thank you.</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #666; text-align: center;">This is an automated notification from JRGVC Member Portal.</p>
        </div>
      `;
    }

    try {
      const info = await transporter.sendMail({
        from: `"JRGVC Portal" <${process.env.SMTP_USER}>`,
        to: data.email,
        subject,
        html,
        attachments: [{
          filename: 'logo.png',
          path: path.join(process.cwd(), 'public', 'logo.png'),
          cid: 'logo'
        }]
      });
      console.log(`[API] User email sent successfully: ${info.messageId}`);
      res.json({ success: true, messageId: info.messageId });
    } catch (error: any) {
      console.error("[API] Error sending user email:", error);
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
