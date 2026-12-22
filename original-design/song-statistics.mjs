
import {
  initializeApp,
  getApps
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getAuth,
  signInAnonymously
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
  getFirestore,
  doc,
  collection,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import config from "./guest-comment-config.mjs?v=2";

const appName = "soh-song-statistics";

const app = getApps().find(a => a.name === appName)
  || initializeApp(config, appName);

const auth = getAuth(app);
const db = getFirestore(app);

const COOLDOWN = 30 * 60 * 1000;

let authPromise = null;

export function songKey(title) {
  return String(title || "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function getGuest() {
  await auth.authStateReady();

  if (auth.currentUser?.isAnonymous) {
    return auth.currentUser;
  }

  if (!authPromise) {
    authPromise = signInAnonymously(auth)
      .then(result => result.user)
      .finally(() => {
        authPromise = null;
      });
  }

  return authPromise;
}

// Retrieve the global view count for one song.
export async function getSongViews(title) {
  const id = songKey(title);
  const snapshot = await getDoc(
    doc(db, "songStats", id)
  );

  return snapshot.exists()
    ? snapshot.data().views || 0
    : 0;
}

// Record one eligible song page view.
export async function recordSongView(title) {
  const id = songKey(title);

  if (!id || id.length > 150) {
    throw new Error("Invalid song identifier");
  }

  const user = await getGuest();

  const statsRef = doc(db, "songStats", id);

  const viewerRef = doc(
    db,
    "songStats",
    id,
    "viewers",
    user.uid
  );

  return runTransaction(db, async transaction => {
    const stats = await transaction.get(statsRef);
    const viewer = await transaction.get(viewerRef);

    const currentViews = stats.exists()
      ? stats.data().views || 0
      : 0;

    if (viewer.exists()) {
      const lastView = viewer.data().at?.toMillis();

      if (
        Number.isFinite(lastView)
        && Date.now() - lastView < COOLDOWN
      ) {
        return currentViews;
      }
    }

    transaction.set(statsRef, {
      views: currentViews + 1,
      updatedAt: serverTimestamp()
    });

    transaction.set(viewerRef, {
      at: serverTimestamp()
    });

    return currentViews + 1;
  });
}

// Retrieve global views for all recorded songs.
export async function getAllSongViews() {
  const snapshot = await getDocs(
    collection(db, "songStats")
  );

  const totals = Object.create(null);

  snapshot.forEach(item => {
    totals[item.id] = item.data().views || 0;
  });

  return totals;
}

// Rank catalogue songs by global views.
export async function getPopularSongs(songs, limit = 3) {
  const totals = await getAllSongViews();

  return songs
    .map(song => ({
      song,
      views: totals[songKey(song.title)] || 0
    }))
    .sort((a, b) =>
      b.views - a.views
      || a.song.title.localeCompare(b.song.title)
    )
    .slice(0, limit);
}
