const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ALICE_UID = "alice_driver_123";
const BOB_UID = "bob_driver_456";

const [emulatorHost, emulatorPortStr] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085").split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

function validUserSavePayload(uid, timestamp = new Date(Date.now() - 2000)) {
  return {
    userId: uid,
    displayName: "Sahin Pilotu",
    coins: 2500,
    bestScore: 4200,
    totalCopsWrecked: 3,
    totalNearMiss: 11,
    carWearPct: 12,
    ownedCars: ["sahin", "serce"],
    selectedCarId: "serce",
    selectedCity: "istanbul",
    selectedWeather: "clear",
    selectedGameMode: "endless",
    selectedChapter: 1,
    language: "tr",
    graphicsQuality: "high",
    customState: {
      colorHex: "#F4F7FC",
      rim: "cms40",
      tint: 0.5,
      lip: true,
      spoiler: "ducktail",
      underglow: "cyan",
      stance: "basik",
      livery: "double_stripe",
      sticker: "Babam Sağolsun",
      charm: "nazar",
      upgrades: { turbo: 1, diff: 1, bumper: 0, tire: 1 },
    },
    chapterStars: { "1": 3, "13": 2 },
    calibrationState: {
      sensitivity: 1.0,
      handbrakeThreshold: "med",
      controlMode: "classic",
      haptics: true,
    },
    audioState: {
      masterMuted: false,
      masterVol: 1.0,
      musicVol: 0.65,
      engineVol: 0.75,
      sfxVol: 0.85,
      policeVol: 0.80,
      ambienceVol: 0.60,
      culturalAmbience: true,
      radioStation: "arabesk",
      menuRadioEnabled: false,
      audioFocus: "balanced",
      subtitles: true,
    },
    accessibilityFlags: {
      photosensitiveSafe: false,
      retroMode: false,
      brandSafe: false,
      colorblindSafe: false,
      reduceShake: false,
    },
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function validRunPayload(timestamp = new Date(Date.now() - 1000)) {
  return {
    city: "istanbul",
    gameMode: "endless",
    carId: "sahin",
    score: 5400,
    bestDrift: 1250,
    copsWrecked: 2,
    nearMiss: 7,
    elapsedSec: 114,
    earnedCoins: 516,
    victory: true,
    createdAt: timestamp,
  };
}

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  if (testEnv) {
    await testEnv.clearFirestore();
  }
});

test("Unauthenticated users are denied on users and runs", async () => {
  const unauthDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(unauthDb.collection("users").doc(ALICE_UID).get());
  await assertFails(unauthDb.collection("users").doc(ALICE_UID).set(validUserSavePayload(ALICE_UID)));
  await assertFails(unauthDb.collection("users").doc(ALICE_UID).collection("runs").get());
  await assertFails(unauthDb.collection("users").doc(ALICE_UID).collection("runs").doc("run_1").set(validRunPayload()));
});

test("Owner can create and partially update UserSave; immutable/ghost/invalid fields rejected", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const docRef = aliceDb.collection("users").doc(ALICE_UID);
  const created = new Date(Date.now() - 10000);

  await assertSucceeds(docRef.set(validUserSavePayload(ALICE_UID, created)));

  // Partial update aligned with Kotlin FirestoreProgressRepository
  await assertSucceeds(
    docRef.update({
      coins: 3200,
      bestScore: 8100,
      selectedCity: "izmir",
      updatedAt: new Date(Date.now() - 1000),
    })
  );

  // Reject immutable createdAt or userId overwrite
  await assertFails(
    docRef.update({
      createdAt: new Date(Date.now() - 500),
      updatedAt: new Date(Date.now() - 500),
    })
  );
  await assertFails(
    docRef.update({
      userId: BOB_UID,
      updatedAt: new Date(Date.now() - 500),
    })
  );

  // Reject ghost field / privilege escalation
  await assertFails(
    docRef.update({
      isAdmin: true,
      updatedAt: new Date(Date.now() - 500),
    })
  );

  // Reject invalid enum or future timestamp
  await assertFails(
    docRef.update({
      selectedCity: "konya",
      updatedAt: new Date(Date.now() - 500),
    })
  );
  await assertFails(
    docRef.update({
      coins: 9999,
      updatedAt: new Date(Date.now() + 60000),
    })
  );
});

test("Cross-user isolation prevents Bob from reading or modifying Alice save and runs", async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const adminDb = ctx.firestore();
    await adminDb.collection("users").doc(ALICE_UID).set(validUserSavePayload(ALICE_UID));
    await adminDb.collection("users").doc(ALICE_UID).collection("runs").doc("run_alice_1").set(validRunPayload());
  });

  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
  await assertFails(bobDb.collection("users").get());
  await assertFails(bobDb.collection("users").doc(ALICE_UID).get());
  await assertFails(bobDb.collection("users").doc(ALICE_UID).set(validUserSavePayload(BOB_UID)));
  await assertFails(bobDb.collection("users").doc(ALICE_UID).update({ coins: 999999, updatedAt: new Date(Date.now() - 1000) }));
  await assertFails(bobDb.collection("users").doc(ALICE_UID).delete());
  await assertFails(bobDb.collection("users").doc(ALICE_UID).collection("runs").get());
  await assertFails(bobDb.collection("users").doc(ALICE_UID).collection("runs").doc("run_alice_1").get());
  await assertFails(bobDb.collection("users").doc(ALICE_UID).collection("runs").doc("run_bob_inject").set(validRunPayload()));
  await assertFails(bobDb.collection("users").doc(ALICE_UID).collection("runs").doc("run_alice_1").delete());
});

test("Owner RunRecord subcollection supports empty/populated list, create, delete, and rejects update or @DocumentId injection", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const runsCol = aliceDb.collection("users").doc(ALICE_UID).collection("runs");

  // Empty subcollection query must succeed (does not dereference existing())
  await assertSucceeds(runsCol.orderBy("createdAt", "desc").limit(15).get());

  // Valid create matching Kotlin RunRecord write map (no 'id' field)
  await assertSucceeds(runsCol.doc("run_1").set(validRunPayload()));
  await assertSucceeds(runsCol.orderBy("createdAt", "desc").limit(15).get());

  // Reject update (immutable logs)
  await assertFails(runsCol.doc("run_1").update({ score: 999999 }));

  // Reject @DocumentId 'id' pollution in write map
  await assertFails(
    runsCol.doc("run_2").set({
      id: "run_2",
      ...validRunPayload(),
    })
  );

  // Owner delete succeeds
  await assertSucceeds(runsCol.doc("run_1").delete());
});
