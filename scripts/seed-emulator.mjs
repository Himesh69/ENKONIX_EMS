const AUTH_EMU = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const FS_EMU = 'http://127.0.0.1:8080/v1/projects/enkonix-6dd6c/databases/(default)/documents';

const ACCOUNTS = [
  { email: 'hr@enkonix.in', password: 'password123', role: 'super_admin', name: 'HR Admin' },
  { email: 'mgr.rbac@enkonix.com', password: 'password123', role: 'manager', name: 'RBAC Manager' },
  { email: 'emp.rbac@enkonix.com', password: 'password123', role: 'employee', name: 'RBAC Employee' },
];

async function seedAccount({ email, password, role, name }) {
  let localId;
  const signUpRes = await fetch(`${AUTH_EMU}/accounts:signUp?key=fake-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });

  if (signUpRes.ok) {
    localId = (await signUpRes.json()).localId;
  } else {
    const signInRes = await fetch(`${AUTH_EMU}/accounts:signInWithPassword?key=fake-key`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    if (!signInRes.ok) {
      throw new Error(`Failed to seed ${email}: ${await signInRes.text()}`);
    }
    localId = (await signInRes.json()).localId;
  }

  await fetch(`${FS_EMU}/users/${localId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        uid: { stringValue: localId },
        email: { stringValue: email },
        role: { stringValue: role },
        fullName: { stringValue: name },
      },
    }),
  });

  console.log(`Seeded ${email} (${role}) -> uid=${localId}`);
}

for (const acc of ACCOUNTS) {
  await seedAccount(acc);
}
