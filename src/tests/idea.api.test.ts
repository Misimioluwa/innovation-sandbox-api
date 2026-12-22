import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../app.js";
import pool from "../config/database.js";
import type { Idea } from "../models/idea.model.js";

beforeEach(async () => {
    const result = await pool.query(
        "SELECT current_database() AS database"
    );

    assert.equal(
        result.rows[0].database,
        "innovation_sandbox_test"
    );

    await pool.query(
        "TRUNCATE TABLE ideas RESTART IDENTITY"
    );

    await pool.query(`
        INSERT INTO ideas
            (title, description, submitted_by, category, votes, status)
        VALUES
            ('AI Travel Assistant',
             'An AI assistant that helps customers find suitable travel extras.',
             'Misimi', 'Artificial Intelligence', 12, 'Submitted'),

            ('Automated Cloud Cost Optimisation',
             'Identify underutilised cloud resources and recommend savings.',
             'John', 'Cloud Computing', 8, 'Under Review'),

            ('Intelligent Fraud Detection',
             'Identify suspicious booking activities using behavioural analysis.',
             'Sarah', 'Cyber Security', 15, 'Submitted')
    `);
});

after(async () => {
    await pool.end();
});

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

test("POST /api/ideas creates a new idea", async () => {
    const response = await request(app)
        .post("/api/ideas")
        .send({
            title: "Smart Airport Parking",
            description: "Predict parking availability.",
            submittedBy: "Misimi",
            category: "Artificial Intelligence"
        });

    assert.equal(response.status, 201);
    assert.equal(response.body.title, "Smart Airport Parking");
    assert.equal(response.body.votes, 0);
    assert.equal(response.body.status, "Submitted");
    assert.equal(typeof response.body.id, "number");
});

test("POST /api/ideas rejects an invalid title", async () => {
    const response = await request(app)
        .post("/api/ideas")
        .send({
            title: "",
            description: "Test description",
            submittedBy: "Misimi",
            category: "AI"
        });

    assert.equal(response.status, 400);
});

test("POST /api/ideas rejects title exceeding max length", async () => {
    const response = await request(app)
        .post("/api/ideas")
        .send({
            title: "a".repeat(201),
            description: "Test description",
            submittedBy: "Misimi",
            category: "AI"
        });

    assert.equal(response.status, 400);
});

test("POST /api/ideas returns 400 JSON for malformed JSON body", async () => {
    const response = await request(app)
        .post("/api/ideas")
        .set("Content-Type", "application/json")
        .send('{"title": "broken"');

    assert.equal(response.status, 400);
    assert.equal(response.body.error, "Invalid JSON payload");
});

test("PATCH /api/ideas/:id updates an existing idea", async () => {
    const response = await request(app)
        .patch("/api/ideas/1")
        .send({
            title: "Updated Title"
        });

    assert.equal(response.status, 200);
    assert.equal(response.body.title, "Updated Title");
});

test("PATCH /api/ideas/:id returns 404 for non-existent idea", async () => {
    const response = await request(app)
        .patch("/api/ideas/9999")
        .send({
            title: "Updated Title"
        });

    assert.equal(response.status, 404);
});

test("PATCH /api/ideas/:id with non-string title returns 400", async () => {
    const response = await request(app)
        .patch("/api/ideas/1")
        .send({
            title: 123
        });

    assert.equal(response.status, 400);
});

test("PATCH /api/ideas/:id with invalid status returns 400", async () => {
    const response = await request(app)
        .patch("/api/ideas/1")
        .send({
            status: "123"
        });

    assert.equal(response.status, 400);
});

test("PATCH /api/ideas/:id rejects protected votes property with 400", async () => {
    const response = await request(app)
        .patch("/api/ideas/1")
        .send({
            votes: 100
        });

    assert.equal(response.status, 400);
});

test("DELETE /api/ideas/:id deletes an existing idea", async () => {
    const response = await request(app).delete("/api/ideas/1");
    assert.equal(response.status, 204);

    const check = await request(app).get("/api/ideas/1");
    assert.equal(check.status, 404);
});

test("DELETE /api/ideas/:id for non-existent idea returns 404", async () => {
    const response = await request(app).delete("/api/ideas/9999");

    assert.equal(response.status, 404);
});

test("POST /api/ideas/:id/vote adds a vote to an existing idea", async () => {
    const response = await request(app).post("/api/ideas/1/vote");

    assert.equal(response.status, 200);
    assert.equal(response.body.votes, 13);
});

test("POST /api/ideas/:id/vote returns 404 for non-existent idea", async () => {
    const response = await request(app).post("/api/ideas/9999/vote");

    assert.equal(response.status, 404);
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
    assert.equal(response.body[0].status, "Under Review");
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
