import pool from "../config/database.js";

async function checkDatabase() {
    try {
        const result = await pool.query("SELECT NOW()");

        console.log("Database connected successfully");
        console.log(result.rows);
    } catch (error) {
        console.error("Database connection failed:", error);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

checkDatabase();