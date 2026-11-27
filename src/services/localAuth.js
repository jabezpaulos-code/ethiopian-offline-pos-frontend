import { getDb } from './localDb';

export async function loginOffline(username, password) {
    const db = await getDb();
    
    // Look for the user in the phone's database
    const res = await db.query(
        "SELECT * FROM users WHERE username = ? AND password_hash = ?",
        [username, password]
    );

    if (res.values.length === 0) {
        throw new Error("Invalid username or password");
    }

    const user = res.values[0];

    // Create a fake token for the offline session
    const fakeToken = "offline-token-" + user.id;
    
    return {
        token: fakeToken,
        user: {
            id: user.id,
            username: user.username,
            fullName: user.full_name,
            role: user.role
        }
    };
}