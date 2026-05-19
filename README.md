# 🍱 MessManager — Setup Guide

A mess management dashboard to track daily meals per company, calculate costs, and generate monthly billing reports. Uses **Firebase Firestore** as the free online database.

---

## 📁 Files
```
mess-dashboard/
├── index.html   ← main page
├── style.css    ← styling
├── app.js       ← all logic + Firebase
└── README.md    ← this file
```

---

## 🔥 STEP 1 — Create a Free Firebase Project

1. Go to **https://console.firebase.google.com**
2. Click **"Add project"**
3. Name it: `mess-manager` → click Continue → Disable Google Analytics (optional) → Create project

---

## 🗄️ STEP 2 — Create Firestore Database

1. In your Firebase project, click **"Firestore Database"** on the left sidebar
2. Click **"Create database"**
3. Choose **"Start in test mode"** (allows read/write for 30 days — enough to get started)
4. Choose a location (e.g. `asia-south1` for India) → Enable

---

## 🔑 STEP 3 — Get Your Firebase Config

1. In Firebase Console → click the **gear icon ⚙️** → **Project settings**
2. Scroll down to **"Your apps"** section
3. Click the **</>** (web) icon to register a web app
4. Name it: `mess-dashboard` → click **Register app**
5. You'll see a config like this — **copy all of it**:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "mess-manager-xxxx.firebaseapp.com",
  projectId: "mess-manager-xxxx",
  storageBucket: "mess-manager-xxxx.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456:web:abcdef"
};
```

---

## ✏️ STEP 4 — Paste Config into app.js

Open `app.js` and replace the placeholder block at the top:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",           ← replace this
  authDomain: "YOUR_PROJECT_ID...", ← replace this
  projectId: "YOUR_PROJECT_ID",     ← replace this
  storageBucket: "...",             ← replace this
  messagingSenderId: "...",         ← replace this
  appId: "..."                      ← replace this
};
```

---

## 🌐 STEP 5 — Host on GitHub Pages (Free)

### 5a. Create a GitHub account
- Go to **https://github.com** → Sign up (free)

### 5b. Create a new repository
1. Click **"New repository"** (+ icon top right)
2. Name: `mess-dashboard`
3. Set to **Public**
4. Click **Create repository**

### 5c. Upload your files
1. Click **"uploading an existing file"** link
2. Drag and drop all 3 files: `index.html`, `style.css`, `app.js`
3. Click **"Commit changes"**

### 5d. Enable GitHub Pages
1. In your repo → **Settings** → **Pages** (left sidebar)
2. Under "Branch" → select **main** → click **Save**
3. Wait 1–2 minutes
4. Your site will be live at:
   `https://YOUR_GITHUB_USERNAME.github.io/mess-dashboard/`

---

## 🔒 STEP 6 — Secure Firestore (Important!)

After 30 days, test mode expires. Add proper rules:

1. Firebase Console → Firestore → **Rules** tab
2. Replace the rules with:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;  // change this later for login-based auth
    }
  }
}
```

For now this is fine since only you know the URL. Later you can add Firebase Authentication for login.

---

## ✅ How to Use the Dashboard

| Tab | What to do |
|-----|-----------|
| **Meal Rates** | Set ₹ per person for Veg / Non-Veg / Special. Save once. |
| **Companies** | Add all companies you supply meals to. |
| **Daily Entry** | Every day — pick company, enter veg/non-veg count, click Add. |
| **History** | View all past entries, filter by company/date range. |
| **Monthly Report** | Pick a month → see company-wise breakdown + grand total. |

---

## 🆓 Cost Summary

| Service | Cost |
|---------|------|
| Firebase Firestore | Free (1 GB storage, 50k reads/day) |
| GitHub Pages hosting | Free |
| **Total** | **₹0/month** |

---

## ❓ Common Issues

**"Cannot read properties of undefined"**
→ You forgot to paste your Firebase config into app.js

**Site loads but data doesn't save**
→ Check Firestore rules are in "test mode"

**Page shows but styles look broken**
→ Make sure all 3 files (index.html, style.css, app.js) are in the same folder
