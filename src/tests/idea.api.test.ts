import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import * as argon2 from "argon2";
import request from "supertest";
import app from "../app.js";
import pool from "../config/database.js";
import { generateToken } from "../utils/token.js";
import type { Idea } from "../models/idea.model.js";

const TEST_PASSWORD = "ExamplePassword123!";
const WRONG_PASSWORD = "WrongPassword12345!";

let passwordHash: string;

function authHeader(userId: number): string {
    return `Bearer ${generateToken(userId)}`;
}

before(async () => {
    // Hash once for the suite to avoid repeating expensive Argon2 work per test.
    passwordHash = await argon2.hash(TEST_PASSWORD);
});

beforeEach(async () => {
    const result = await pool.query(
        "SELECT current_database() AS database"
    );

    assert.equal(
        result.rows[0].database,
        "innovation_sandbox_test"
    );

    await pool.query(`
        TRUNCATE TABLE idea_votes, ideas, users
        RESTART IDENTITY
    `);

    // Seed three users with distinct permissions:
    // 1: Misimi (user, owns idea 1)
    // 2: John   (user, owns idea 2)
    // 3: Sarah  (admin, owns idea 3)
    await pool.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES
            ('Misimi', 'misimi@example.com', $1, 'user'),
            ('John', 'john@example.com', $1, 'user'),
            ('Sarah', 'sarah@example.com', $1, 'admin')`,
        [passwordHash]
    );

    await pool.query(`
        INSERT INTO ideas
            (title, description, submitted_by, category, votes, status, user_id)
        VALUES
            ('AI Travel Assistant',
             'An AI assistant that helps customers find suitable travel extras.',
             'Misimi', 'Artificial Intelligence', 12, 'Submitted', 1),

            ('Automated Cloud Cost Optimisation',
             'Identify underutilised cloud resources and recommend savings.',
             'John', 'Cloud Computing', 8, 'Under Review', 2),

            ('Intelligent Fraud Detection',
             'Identify suspicious booking activities using behavioural analysis.',
             'Sarah', 'Cyber Security', 15, 'Submitted', 3)
    `);
});

after(async () => {
    await pool.end();
});

// ---------------------------------------------------------------------------
// Health & public read endpoints
// ---------------------------------------------------------------------------

test("GET /health returns healthy status", async () => {
    const response = await request(app).get("/health");

    assert.equal(response.status, 200);
    assert.equal(response.body.status, "healthy");
});

test("GET /api/ideas returns all seeded ideas", async () => {
    const response = await request(app).get("/api/ideas");

    assert.equal(response.status, 200);
    assert(Array.isArray(response.body));
    assert.equal(response.body.length, 3);
});

test("GET /api/ideas/:id returns an idea by ID", async () => {
    const response = await request(app).get("/api/ideas/1");

    assert.equal(response.status, 200);
    assert.equal(response.body.id, 1);
    assert.equal(response.body.title, "AI Travel Assistant");
});

test("GET /api/ideas/:id returns 404 for non-existent idea", async () => {
    const response = await request(app).get("/api/ideas/9999");

    assert.equal(response.status, 404);
});

test("GET /api/ideas/:id returns 400 for invalid idea ID", async () => {
    const response = await request(app).get("/api/ideas/abc");

    assert.equal(response.status, 400);
});

test("GET /api/ideas performs case-insensitive search in SQL", async () => {
    const byTitle = await request(app)
        .get("/api/ideas")
        .query({ search: "ai travel" });

    assert.equal(byTitle.status, 200);
    assert.equal(byTitle.body.length, 1);
    assert.equal(byTitle.body[0].title, "AI Travel Assistant");

    const byDescription = await request(app)
        .get("/api/ideas")
        .query({ search: "BEHAVIOURAL ANALYSIS" });

    assert.equal(byDescription.status, 200);
    assert.equal(byDescription.body.length, 1);
    assert.equal(byDescription.body[0].title, "Intelligent Fraud Detection");

    const wildcardEscape = await request(app)
        .get("/api/ideas")
        .query({ search: "%" });

    assert.equal(wildcardEscape.status, 200);
    assert.equal(wildcardEscape.body.length, 0);
});

test("GET /api/ideas filters ideas by category", async () => {
    const response = await request(app)
        .get("/api/ideas")
        .query({ category: "Artificial Intelligence" });

    assert.equal(response.status, 200);
    assert.equal(response.body.length, 1);
    assert(
        response.body.every(
            (idea: Idea) => idea.category === "Artificial Intelligence"
        )
    );
});

test("GET /api/ideas filters ideas by status", async () => {
    const response = await request(app)
        .get("/api/ideas")
        .query({ status: "Under Review" });

    assert.equal(response.status, 200);
    assert.equal(response.body.length, 1);
    assert(
        response.body.every((idea: Idea) => idea.status === "Under Review")
    );
});

test("GET /api/ideas returns 400 for invalid query parameters", async () => {
    const response = await request(app)
        .get("/api/ideas")
        .query({ status: "InvalidStatus" });

    assert.equal(response.status, 400);
});

test("GET /api/ideas sorts ideas by votes descending", async () => {
    const response = await request(app)
        .get("/api/ideas")
        .query({ sort: "votes" });

    assert.equal(response.status, 200);
    assert.equal(response.body.length, 3);
    assert.deepEqual(
        response.body.map((idea: Idea) => idea.votes),
        [15, 12, 8]
    );
});

test("GET /api/ideas combines status filter and votes sort", async () => {
    const response = await request(app)
        .get("/api/ideas")
        .query({ status: "Submitted", sort: "votes" });

    assert.equal(response.status, 200);
    assert.deepEqual(
        response.body.map((idea: Idea) => idea.votes),
        [15, 12]
    );
});

// ---------------------------------------------------------------------------
// Authenticated CRUD & validation tests
// ---------------------------------------------------------------------------

test("POST /api/ideas creates a new idea for authenticated user", async () => {
    const response = await request(app)
        .post("/api/ideas")
        .set("Authorization", authHeader(1))
        .send({
            title: "Smart Airport Parking",
            description: "Predict parking availability.",
            category: "Artificial Intelligence"
        });

    assert.equal(response.status, 201);
    assert.equal(response.body.title, "Smart Airport Parking");
    assert.equal(response.body.submittedBy, "Misimi");
    assert.equal(response.body.userId, 1);
    assert.equal(response.body.votes, 0);
    assert.equal(response.body.status, "Submitted");
    assert.equal(typeof response.body.id, "number");
});

test("POST /api/ideas rejects an invalid title", async () => {
    const response = await request(app)
        .post("/api/ideas")
        .set("Authorization", authHeader(1))
        .send({
            title: "",
            description: "Test description",
            category: "AI"
        });

    assert.equal(response.status, 400);
});

test("POST /api/ideas rejects title exceeding max length", async () => {
    const response = await request(app)
        .post("/api/ideas")
        .set("Authorization", authHeader(1))
        .send({
            title: "a".repeat(201),
            description: "Test description",
            category: "AI"
        });

    assert.equal(response.status, 400);
});

test("POST /api/ideas returns 400 JSON for malformed JSON body", async () => {
    const response = await request(app)
        .post("/api/ideas")
        .set("Authorization", authHeader(1))
        .set("Content-Type", "application/json")
        .send('{"title": "broken"');

    assert.equal(response.status, 400);
    assert.equal(response.body.error, "Invalid JSON payload");
});

test("PATCH /api/ideas/:id returns 404 for non-existent idea", async () => {
    const response = await request(app)
        .patch("/api/ideas/9999")
        .set("Authorization", authHeader(1))
        .send({ title: "Updated Title" });

    assert.equal(response.status, 404);
});

test("PATCH /api/ideas/:id with non-string title returns 400", async () => {
    const response = await request(app)
        .patch("/api/ideas/1")
        .set("Authorization", authHeader(1))
        .send({ title: 123 });

    assert.equal(response.status, 400);
});

test("PATCH /api/ideas/:id with invalid status returns 400 for admin", async () => {
    const response = await request(app)
        .patch("/api/ideas/1")
        .set("Authorization", authHeader(3))
        .send({ status: "123" });

    assert.equal(response.status, 400);
});

test("PATCH /api/ideas/:id rejects protected votes property with 400", async () => {
    const response = await request(app)
        .patch("/api/ideas/1")
        .set("Authorization", authHeader(1))
        .send({ votes: 100 });

    assert.equal(response.status, 400);
});

test("DELETE /api/ideas/:id deletes an existing idea for its owner", async () => {
    const response = await request(app)
        .delete("/api/ideas/1")
        .set("Authorization", authHeader(1));
    assert.equal(response.status, 204);

    const check = await request(app).get("/api/ideas/1");
    assert.equal(check.status, 404);
});

test("DELETE /api/ideas/:id for non-existent idea returns 404", async () => {
    const response = await request(app)
        .delete("/api/ideas/9999")
        .set("Authorization", authHeader(1));

    assert.equal(response.status, 404);
});

test("POST /api/ideas/:id/vote returns 404 for non-existent idea", async () => {
    const response = await request(app)
        .post("/api/ideas/9999/vote")
        .set("Authorization", authHeader(1));

    assert.equal(response.status, 404);
});

// ---------------------------------------------------------------------------
// Security test suite — Authentication
// ---------------------------------------------------------------------------

test("POST /api/auth/register creates a new user (201)", async () => {
    const response = await request(app).post("/api/auth/register").send({
        name: "Alex Rivera",
        email: "alex@example.com",
        password: TEST_PASSWORD
    });

    assert.equal(response.status, 201);
    assert.equal(response.body.name, "Alex Rivera");
    assert.equal(response.body.email, "alex@example.com");
    assert.equal(response.body.role, "user");
    assert.equal(typeof response.body.id, "number");
});

test("POST /api/auth/register rejects duplicate email (409)", async () => {
    const response = await request(app).post("/api/auth/register").send({
        name: "Misimi Duplicate",
        email: "misimi@example.com",
        password: TEST_PASSWORD
    });

    assert.equal(response.status, 409);
});

test("POST /api/auth/login succeeds with valid credentials (200)", async () => {
    const response = await request(app).post("/api/auth/login").send({
        email: "misimi@example.com",
        password: TEST_PASSWORD
    });

    assert.equal(response.status, 200);
    assert.equal(typeof response.body.accessToken, "string");
    assert.equal(response.body.user.id, 1);
    assert.equal(response.body.user.email, "misimi@example.com");
    assert.equal(response.body.user.role, "user");
});

test("POST /api/auth/login rejects incorrect password (401)", async () => {
    const response = await request(app).post("/api/auth/login").send({
        email: "misimi@example.com",
        password: WRONG_PASSWORD
    });

    assert.equal(response.status, 401);
});

test("GET /api/auth/me rejects an invalid JWT (401)", async () => {
    const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", "Bearer invalid.jwt.token");

    assert.equal(response.status, 401);
});

test("GET /api/auth/me returns authenticated user profile (200)", async () => {
    const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", authHeader(1));

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
        id: 1,
        name: "Misimi",
        email: "misimi@example.com",
        role: "user"
    });
});

// ---------------------------------------------------------------------------
// Security test suite — Authorisation
// ---------------------------------------------------------------------------

test("Unauthenticated user cannot modify or delete an idea (401)", async () => {
    const [createRes, updateRes, deleteRes] = await Promise.all([
        request(app).post("/api/ideas").send({
            title: "Unauth Idea",
            description: "Should fail",
            category: "AI"
        }),
        request(app).patch("/api/ideas/1").send({ title: "Unauth Edit" }),
        request(app).delete("/api/ideas/1")
    ]);

    assert.equal(createRes.status, 401);
    assert.equal(updateRes.status, 401);
    assert.equal(deleteRes.status, 401);
});

test("Owner can update their own idea (200)", async () => {
    const response = await request(app)
        .patch("/api/ideas/1")
        .set("Authorization", authHeader(1))
        .send({ title: "Updated Title" });

    assert.equal(response.status, 200);
    assert.equal(response.body.title, "Updated Title");
});

test("Non-owner cannot update another user's idea (403)", async () => {
    const response = await request(app)
        .patch("/api/ideas/2")
        .set("Authorization", authHeader(1))
        .send({ title: "Unauthorised modification" });

    assert.equal(response.status, 403);
});

test("Non-owner cannot delete another user's idea (403)", async () => {
    const response = await request(app)
        .delete("/api/ideas/2")
        .set("Authorization", authHeader(1));

    assert.equal(response.status, 403);
});

test("Regular user cannot change idea status (403)", async () => {
    const response = await request(app)
        .patch("/api/ideas/1")
        .set("Authorization", authHeader(1))
        .send({ status: "Approved" });

    assert.equal(response.status, 403);
});

test("Administrator can change idea status (200)", async () => {
    const response = await request(app)
        .patch("/api/ideas/1")
        .set("Authorization", authHeader(3))
        .send({ status: "Approved" });

    assert.equal(response.status, 200);
    assert.equal(response.body.status, "Approved");
});

// ---------------------------------------------------------------------------
// Security test suite — Voting & data integrity
// ---------------------------------------------------------------------------

test("Authenticated user's first vote succeeds (200)", async () => {
    const response = await request(app)
        .post("/api/ideas/1/vote")
        .set("Authorization", authHeader(1));

    assert.equal(response.status, 200);
    assert.equal(response.body.votes, 13);
});

test("User cannot vote twice for the same idea (409)", async () => {
    const firstVote = await request(app)
        .post("/api/ideas/1/vote")
        .set("Authorization", authHeader(1));

    const secondVote = await request(app)
        .post("/api/ideas/1/vote")
        .set("Authorization", authHeader(1));

    assert.equal(firstVote.status, 200);
    assert.equal(secondVote.status, 409);
});

test("Different users can vote for the same idea", async () => {
    const user1Vote = await request(app)
        .post("/api/ideas/1/vote")
        .set("Authorization", authHeader(1));

    const user2Vote = await request(app)
        .post("/api/ideas/1/vote")
        .set("Authorization", authHeader(2));

    assert.equal(user1Vote.status, 200);
    assert.equal(user1Vote.body.votes, 13);
    assert.equal(user2Vote.status, 200);
    assert.equal(user2Vote.body.votes, 14);
});

test("Concurrent duplicate votes are prevented", async () => {
    const responses = await Promise.all([
        request(app)
            .post("/api/ideas/1/vote")
            .set("Authorization", authHeader(1)),
        request(app)
            .post("/api/ideas/1/vote")
            .set("Authorization", authHeader(1))
    ]);

    const statuses = responses.map((r) => r.status).sort();
    assert.deepEqual(statuses, [200, 409]);

    const idea = await request(app).get("/api/ideas/1");
    assert.equal(idea.body.votes, 13);
});

test("Password hash is never exposed in register, login, or profile responses", async () => {
    const registerRes = await request(app).post("/api/auth/register").send({
        name: "Privacy Check",
        email: "privacy@example.com",
        password: TEST_PASSWORD
    });

    const loginRes = await request(app).post("/api/auth/login").send({
        email: "privacy@example.com",
        password: TEST_PASSWORD
    });

    const meRes = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${loginRes.body.accessToken}`);

    for (const payload of [registerRes.body, loginRes.body.user, meRes.body]) {
        assert.equal("passwordHash" in payload, false);
        assert.equal("password_hash" in payload, false);
        assert.equal("password" in payload, false);
    }
});
