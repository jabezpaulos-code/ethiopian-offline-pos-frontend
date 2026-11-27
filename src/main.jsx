import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { getDb } from './services/localDb';

// Temporary test
getDb().then(async (db) => {
    const res = await db.query("SELECT name FROM sqlite_master WHERE type='table'");
    console.log("SQLITE IS WORKING. Tables:", res.values);
}).catch(err => {
    console.error("SQLITE FAILED:", err);
});
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)